import { NextResponse } from 'next/server';
import { releaseReservedRenderUsageFromServer } from '@/services/billing/renderAccess';
import { settleRenderJobAtomically } from '@/services/supabase/renderJobsLedger';
import { cancelJob, cancelledJobs } from '@/lib/jobs/cancellationRegistry';
import { cancelGcp16x9Render } from '@/lib/gcp-renderer/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export { cancelledJobs };

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const renderId = String(body.renderId || body.jobId || '').trim();
    const bucketName = String(body.bucketName || '').trim();
    const userId = String(body.userId || '').trim();

    if (!renderId) {
      return NextResponse.json({ ok: false, error: 'renderId or jobId is required.' }, { status: 400 });
    }

    // Add render ID to persistent cancellation registry
    cancelJob(renderId);

    // Cancel active Cloud Run execution + update shared S3 status.json for 16:9 GCP renders
    if (renderId.startsWith('gcp-')) {
      try {
        await cancelGcp16x9Render(renderId, bucketName || undefined);
      } catch (gcpCancelErr) {
        console.warn('[JOB_CANCEL] GCP cancel warning:', gcpCancelErr);
      }
    }

    // Atomically mark cancelled and release reserved credit allocation once
    if (userId) {
      try {
        const settlement = await settleRenderJobAtomically({
          renderId,
          nextState: 'cancelled',
          nextCreditState: 'released',
          errorMessage: 'Cancelled by user',
        });
        if (settlement.shouldApplyLegacySettlement) {
          await releaseReservedRenderUsageFromServer({ userId, renderId });
        }
      } catch (err) {
        console.warn('[JOB_CANCEL] Credit release warning:', err);
      }
    }

    console.log(`[JOB_CANCELLED] Job ${renderId} was cancelled by user ${userId || 'anonymous'}`);

    return NextResponse.json({
      ok: true,
      cancelled: true,
      renderId,
      message: 'Process cancelled successfully. Render credits released.',
    });
  } catch (error) {
    console.error('[JOB_CANCEL_ERROR]', error);
    return NextResponse.json({ ok: false, error: 'Failed to cancel job process.' }, { status: 500 });
  }
}
