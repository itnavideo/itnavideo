import { getAwsNative9x16RenderProgress } from '@/lib/aws-renderer/client';
import { createReadUrl, isR2StorageConfigured, mirrorS3RenderToR2 } from '@/lib/aws/mediaStorage';
import { getGcp16x9RenderProgress } from '@/lib/gcp-renderer/client';
import { releaseReservedRenderUsageFromServer, recordRenderUsageFromServer } from '@/services/billing/renderAccess';
import { recordWorkforceEventToMongo } from '@/services/mongodb/auditTelemetryStore';
import {
  listActiveRenderJobs,
  settleRenderJobAtomically,
  updateRenderJobProgressMonotonic,
  type RenderJobRecord,
} from '@/services/supabase/renderJobsLedger';
import { getDedicatedAuditAgent, runDedicatedVideoTypeAudit } from '@/services/workforce/auditAgents';

export type FailureRootCause =
  | 'transient_capacity'
  | 'stalled_worker'
  | 'missing_or_unverified_output'
  | 'ffmpeg_or_mux_error'
  | 'asset_fetch_error'
  | 'unknown_fatal';

export interface ActiveJobMonitorResult {
  renderId: string;
  mode: string;
  provider: 'aws_lambda' | 'gcp_cloud_run';
  previousProgress: number;
  currentProgress: number;
  action: 'progressing' | 'verified_completed' | 'recovered_or_released' | 'escalated';
  rootCause?: FailureRootCause;
  outputVerified?: boolean;
  detail: string;
}

const recoveryAttemptCounts = new Map<string, number>();

export function diagnoseRenderIssue(message: string, stalledForSec: number, thresholdSec: number): FailureRootCause {
  const lower = message.toLowerCase();
  if (/rate|throttl|capacity|too many|timeout|etimedout|econnreset|temporar|503|502/.test(lower)) {
    return 'transient_capacity';
  }
  if (/ffmpeg|mux|audio|codec|ffprobe|avcodec/.test(lower)) {
    return 'ffmpeg_or_mux_error';
  }
  if (/nosuchkey|404|403|fetch|enotfound|asset|image|video|download/.test(lower)) {
    return 'asset_fetch_error';
  }
  if (stalledForSec >= thresholdSec) {
    return 'stalled_worker';
  }
  if (/missing|output/.test(lower)) {
    return 'missing_or_unverified_output';
  }
  return 'unknown_fatal';
}

async function verifyOutputAccessible(url: string): Promise<boolean> {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { method: 'HEAD', signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) return true;
    // Some presigned URLs only allow GET Range
    const getRes = await fetch(url, { method: 'GET', headers: { Range: 'bytes=0-1' } });
    return getRes.ok || getRes.status === 206;
  } catch {
    return false;
  }
}

async function checkSingleActiveJob(job: RenderJobRecord): Promise<ActiveJobMonitorResult> {
  const agent = getDedicatedAuditAgent(job.mode);
  const bucketName =
    (job.bucket_name || '').trim() ||
    process.env.REMOTION_BUCKET_NAME ||
    process.env.REMOTION_S3_BUCKET ||
    process.env.S3_BUCKET_NAME ||
    process.env.AWS_S3_BUCKET ||
    'remotionlambda-useast1-2zq6twaok1';
  const prevProgress = Number(job.overall_progress || 0);
  const updatedMs = Date.parse(job.updated_at || job.created_at || '');
  const stalledForSec = Number.isFinite(updatedMs) ? Math.max(0, Math.round((Date.now() - updatedMs) / 1000)) : 0;

  try {
    const progress = job.render_id.startsWith('gcp-')
      ? await getGcp16x9RenderProgress(job.render_id, bucketName)
      : await getAwsNative9x16RenderProgress(job.render_id, bucketName);

    const renderErrors = progress.errors || [];
    const hasOutput = Boolean(progress.outputFile);
    const rawProgress = Math.max(0, Math.min(1, Number(progress.overallProgress || 0)));

    // 1. Completed candidate -> MUST verify output file is accessible before marking completed
    if (progress.done && hasOutput) {
      let finalUrl = String(progress.outputFile || '');
      if (progress.outKey && isR2StorageConfigured() && !job.render_id.startsWith('gcp-')) {
        const r2Url = await mirrorS3RenderToR2(bucketName, progress.outKey).catch(() => null);
        if (r2Url) finalUrl = r2Url;
      }
      if (!/^https?:\/\//i.test(finalUrl) && progress.outKey) {
        finalUrl = await createReadUrl(progress.outKey, 48 * 60 * 60, { preferS3: true });
      }

      const outputVerified = await verifyOutputAccessible(finalUrl);
      if (!outputVerified) {
        await recordWorkforceEventToMongo({
          studioType: job.mode,
          eventType: 'monitor_escalation',
          renderId: job.render_id,
          metadata: {
            rootCause: 'missing_or_unverified_output',
            detail: 'Render marked done but final MP4 URL failed accessibility check',
            userId: job.user_id,
          },
        });
        return {
          renderId: job.render_id,
          mode: job.mode,
          provider: job.provider,
          previousProgress: prevProgress,
          currentProgress: Math.min(0.99, prevProgress),
          action: 'escalated',
          rootCause: 'missing_or_unverified_output',
          outputVerified: false,
          detail: 'Output file unreachable — held back from completed state.',
        };
      }

      const settlement = await settleRenderJobAtomically({
        renderId: job.render_id,
        nextState: 'completed',
        nextCreditState: 'committed',
        outputKey: progress.outKey || finalUrl,
      });
      await updateRenderJobProgressMonotonic(job.render_id, 1, true, prevProgress);
      if (settlement.shouldApplyLegacySettlement) {
        await recordRenderUsageFromServer({
          userId: job.user_id,
          renderId: job.render_id,
          createdAt: new Date(),
          mode: job.mode,
          title: job.title || undefined,
        }).catch(() => {});
      }

      void runDedicatedVideoTypeAudit({
        renderId: job.render_id,
        mode: job.mode,
        mp4Url: finalUrl,
        userId: job.user_id,
      }).catch(() => {});

      return {
        renderId: job.render_id,
        mode: job.mode,
        provider: job.provider,
        previousProgress: prevProgress,
        currentProgress: 1,
        action: 'verified_completed',
        outputVerified: true,
        detail: 'Output MP4 verified accessible and job settled.',
      };
    }

    // 2. Fatal error or prolonged stall -> diagnose root cause & recover/escalate safely
    const fatalErr = renderErrors.find((e: { isFatal?: boolean; willRetry?: boolean }) => e.isFatal && e.willRetry === false);
    const isStalled = stalledForSec >= agent.stallThresholdSec;
    if (fatalErr || (progress.done && !hasOutput) || isStalled) {
      const errMsg = fatalErr?.message || renderErrors[0]?.message || (isStalled ? `Stalled for ${stalledForSec}s` : 'Missing output file');
      const rootCause = diagnoseRenderIssue(errMsg, stalledForSec, agent.stallThresholdSec);
      const attempts = recoveryAttemptCounts.get(job.render_id) || 0;

      // Only release credits & escalate if unrecoverable or already attempted recovery once (no duplicate billing)
      if (attempts >= 1 || rootCause !== 'transient_capacity') {
        const settlement = await settleRenderJobAtomically({
          renderId: job.render_id,
          nextState: 'failed',
          nextCreditState: 'released',
          errorMessage: `[Monitor:${rootCause}] ${errMsg}`,
        });
        if (settlement.shouldApplyLegacySettlement) {
          await releaseReservedRenderUsageFromServer({ userId: job.user_id, renderId: job.render_id }).catch(() => {});
        }
        await recordWorkforceEventToMongo({
          studioType: job.mode,
          eventType: 'monitor_escalation',
          renderId: job.render_id,
          metadata: {
            rootCause,
            stalledForSec,
            progress: rawProgress,
            errorMessage: errMsg,
            userId: job.user_id,
          },
        });
        return {
          renderId: job.render_id,
          mode: job.mode,
          provider: job.provider,
          previousProgress: prevProgress,
          currentProgress: rawProgress,
          action: 'escalated',
          rootCause,
          detail: `Escalated & released credits safely: ${errMsg}`,
        };
      }

      recoveryAttemptCounts.set(job.render_id, attempts + 1);
      await recordWorkforceEventToMongo({
        studioType: job.mode,
        eventType: 'monitor_recovery_attempt',
        renderId: job.render_id,
        metadata: { rootCause, stalledForSec, attempt: attempts + 1, errorMessage: errMsg },
      });
      return {
        renderId: job.render_id,
        mode: job.mode,
        provider: job.provider,
        previousProgress: prevProgress,
        currentProgress: rawProgress,
        action: 'recovered_or_released',
        rootCause,
        detail: `Transient issue (${rootCause}); keeping job under active 60s watch (attempt ${attempts + 1}).`,
      };
    }

    // 3. Normal in-flight progress update
    const nextProgress = await updateRenderJobProgressMonotonic(job.render_id, rawProgress, false, prevProgress);
    return {
      renderId: job.render_id,
      mode: job.mode,
      provider: job.provider,
      previousProgress: prevProgress,
      currentProgress: nextProgress,
      action: 'progressing',
      detail: `Rendering normally (${Math.round(nextProgress * 100)}%).`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || 'Monitor poll error');
    return {
      renderId: job.render_id,
      mode: job.mode,
      provider: job.provider,
      previousProgress: prevProgress,
      currentProgress: prevProgress,
      action: 'escalated',
      rootCause: diagnoseRenderIssue(msg, stalledForSec, agent.stallThresholdSec),
      detail: `Monitor poll exception: ${msg}`,
    };
  }
}

/**
 * Runs a single 60-second continuous monitoring sweep across all active render jobs
 * in batches (scalable for concurrent users without duplicate retries).
 */
export async function monitorActiveVideoJobs(maxJobs = 40): Promise<ActiveJobMonitorResult[]> {
  const activeJobs = await listActiveRenderJobs(maxJobs);
  if (activeJobs.length === 0) return [];

  const results: ActiveJobMonitorResult[] = [];
  const batchSize = 5;
  for (let i = 0; i < activeJobs.length; i += batchSize) {
    const slice = activeJobs.slice(i, i + batchSize);
    const settled = await Promise.all(slice.map((job) => checkSingleActiveJob(job)));
    results.push(...settled);
  }
  return results;
}

