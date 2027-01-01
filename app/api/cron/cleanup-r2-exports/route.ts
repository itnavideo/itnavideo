import { DeleteObjectsCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { NextRequest, NextResponse } from 'next/server';
import { getR2Bucket, getR2Client, isR2StorageConfigured } from '@/lib/aws/mediaStorage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours
const CLEANUP_PREFIXES = ['outputs/', 'temp-media/renders/'];

function isAuthorizedCron(req: NextRequest): boolean {
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) return false;
  const auth = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  return auth === secret;
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isR2StorageConfigured()) {
    return NextResponse.json({ ok: true, skipped: true, reason: 'R2 not configured', deletedCount: 0 });
  }

  const r2 = getR2Client();
  const bucket = getR2Bucket();
  const cutoff = Date.now() - MAX_AGE_MS;
  let deletedCount = 0;

  for (const prefix of CLEANUP_PREFIXES) {
    let continuationToken: string | undefined;
    do {
      const listed = await r2.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        })
      );

      const expired = (listed.Contents || [])
        .filter((obj) => obj.Key && obj.LastModified && obj.LastModified.getTime() < cutoff)
        .map((obj) => ({ Key: obj.Key! }));

      if (expired.length > 0) {
        await r2.send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: { Objects: expired, Quiet: true },
          })
        );
        deletedCount += expired.length;
      }

      continuationToken = listed.IsTruncated ? listed.NextContinuationToken : undefined;
    } while (continuationToken);
  }

  return NextResponse.json({
    ok: true,
    deletedCount,
    retentionHours: 48,
  });
}

