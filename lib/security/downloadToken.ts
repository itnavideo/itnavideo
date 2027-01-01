import crypto from 'crypto';
import { createReadUrl, isR2StorageConfigured, mirrorS3RenderToR2 } from '@/lib/aws/mediaStorage';
import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { getRenderJobByRenderId } from '@/services/supabase/renderJobsLedger';

export interface DownloadTokenPayload {
  uid: string;
  vid: string;
  vt: string;
  fn: string;
  exp: number;
}

const DEFAULT_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

function getDownloadTokenSecret(): string {
  const secret =
    process.env.DOWNLOAD_TOKEN_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim();

  if (!secret) {
    throw new Error('Missing DOWNLOAD_TOKEN_SECRET or SUPABASE_SERVICE_ROLE_KEY environment variable.');
  }
  return secret;
}

function toBase64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

export function signDownloadToken(params: {
  userId: string;
  videoId: string;
  videoType?: string;
  fileName?: string;
  expiresInMs?: number;
}): { token: string; expiresAt: number } {
  const secret = getDownloadTokenSecret();
  const expiresAt = Date.now() + (params.expiresInMs ?? DEFAULT_EXPIRY_MS);
  const payload: DownloadTokenPayload = {
    uid: String(params.userId).trim(),
    vid: String(params.videoId).trim(),
    vt: String(params.videoType || 'video').trim(),
    fn: String(params.fileName || 'Itnavideo-Export.mp4').trim(),
    exp: expiresAt,
  };

  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', secret).update(encodedPayload).digest();
  return {
    token: `${encodedPayload}.${toBase64Url(sig)}`,
    expiresAt,
  };
}

export function verifyDownloadToken(token: string): DownloadTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  let secret: string;
  try {
    secret = getDownloadTokenSecret();
  } catch {
    return null;
  }

  const expectedSig = crypto.createHmac('sha256', secret).update(encodedPayload).digest();
  let providedSig: Buffer;
  try {
    providedSig = fromBase64Url(encodedSig);
  } catch {
    return null;
  }

  if (providedSig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(fromBase64Url(encodedPayload).toString('utf8')) as Partial<DownloadTokenPayload>;
    if (!parsed.uid || !parsed.vid || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return {
      uid: String(parsed.uid).trim(),
      vid: String(parsed.vid).trim(),
      vt: String(parsed.vt || 'video').trim(),
      fn: String(parsed.fn || 'Itnavideo-Export.mp4').trim(),
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export type ResolvedOwnedVideo =
  | {
      status: 'ok';
      videoId: string;
      videoType: string;
      title: string;
      outputUrl: string;
    }
  | { status: 'forbidden' }
  | { status: 'not_found' }
  | { status: 'not_ready' };

export async function resolveServerOwnedVideo(
  userId: string,
  videoId: string,
): Promise<ResolvedOwnedVideo> {
  const cleanUserId = String(userId || '').trim();
  const cleanVideoId = String(videoId || '').trim();
  if (!cleanUserId || !cleanVideoId) {
    return { status: 'not_found' };
  }

  if (!isSupabaseServerConfigured()) {
    throw new Error('Supabase server is not configured for video ownership verification.');
  }

  const job = await getRenderJobByRenderId(cleanVideoId);
  if (job && String(job.user_id).trim() !== cleanUserId) {
    return { status: 'forbidden' };
  }

  const supabase = createSupabaseServerClient();
  const { data: historyRow, error: historyError } = await supabase
    .from('render_history')
    .select('render_id,user_id,mode,title,output_file,expires_at')
    .eq('render_id', cleanVideoId)
    .maybeSingle();

  if (historyError) {
    throw new Error(`Failed to verify video ownership: ${historyError.message}`);
  }

  if (historyRow && String(historyRow.user_id || '').trim() !== cleanUserId) {
    return { status: 'forbidden' };
  }

  if (!job && !historyRow) {
    return { status: 'not_found' };
  }

  const rawOutputRef = String(job?.output_key || historyRow?.output_file || '').trim();
  let outputUrl = '';
  if (rawOutputRef) {
    const primaryUrl = /^https?:\/\//i.test(rawOutputRef) ? rawOutputRef : await createReadUrl(rawOutputRef, 900);
    const head = primaryUrl ? await fetch(primaryUrl, { method: 'HEAD', signal: AbortSignal.timeout(2500) }).catch(() => null) : null;
    if (head?.ok) {
      outputUrl = primaryUrl;
    } else {
      let objectKey = rawOutputRef.replace(/^\/+/, '');
      if (/^https?:\/\//i.test(rawOutputRef)) {
        try {
          objectKey = decodeURIComponent(new URL(rawOutputRef).pathname).replace(/^\/+/, '');
        } catch {
          objectKey = '';
        }
      }
      if (objectKey) {
        const bucket = (process.env.REMOTION_LAMBDA_BUCKET_NAME || process.env.AWS_ASSET_BUCKET || 'remotionlambda-useast1-2zq6twaok1').trim();
        outputUrl =
          (isR2StorageConfigured() ? await mirrorS3RenderToR2(bucket, objectKey) : null) ||
          (await createReadUrl(objectKey, 900, { preferS3: true }));
      } else {
        outputUrl = primaryUrl;
      }
    }
  }

  if (!outputUrl) {
    return { status: 'not_ready' };
  }

  return {
    status: 'ok',
    videoId: cleanVideoId,
    videoType: String(job?.mode || historyRow?.mode || 'video'),
    title: String(job?.title || historyRow?.title || 'Itnavideo Export'),
    outputUrl,
  };
}

