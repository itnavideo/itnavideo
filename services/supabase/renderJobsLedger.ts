import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server';

export type RenderJobState =
  | 'reserved'
  | 'dispatching'
  | 'rendering'
  | 'uploading'
  | 'completed'
  | 'cancelling'
  | 'cancelled'
  | 'failed';

export type RenderCreditState = 'reserved' | 'committed' | 'released';

export interface RenderJobRecord {
  render_id: string;
  user_id: string;
  provider: 'aws_lambda' | 'gcp_cloud_run';
  mode: string;
  title?: string | null;
  state: RenderJobState;
  credit_state: RenderCreditState;
  reserved_credit_units: number;
  bucket_name?: string | null;
  output_key?: string | null;
  execution_name?: string | null;
  payload_hash?: string | null;
  idempotency_key?: string | null;
  overall_progress?: number | null;
  error_message?: string | null;
  created_at?: string;
  updated_at?: string;
  settled_at?: string | null;
}

export async function getRenderJobByRenderId(
  renderId: string
): Promise<RenderJobRecord | null> {
  if (!renderId || !isSupabaseServerConfigured()) return null;
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('render_jobs')
      .select('*')
      .eq('render_id', renderId)
      .maybeSingle();
    if (error || !data) return null;
    return data as RenderJobRecord;
  } catch (err) {
    console.warn('[RENDER_JOBS_LEDGER] getRenderJobByRenderId error:', err);
    return null;
  }
}

/**
 * Inserts a new durable render job reservation in Supabase `render_jobs`.
 * Fails silently with a warning if the migration has not been applied yet.
 */
export async function createRenderJobRecord(input: {
  renderId: string;
  userId: string;
  provider: 'aws_lambda' | 'gcp_cloud_run';
  mode: string;
  title?: string;
  reservedCreditUnits: number;
  bucketName?: string;
  executionName?: string;
  payloadHash?: string;
  idempotencyKey?: string;
}): Promise<{ ok: boolean; duplicate?: boolean }> {
  if (!isSupabaseServerConfigured()) return { ok: false };
  try {
    const supabase = createSupabaseServerClient();
    const { error } = await supabase.from('render_jobs').insert({
      render_id: input.renderId,
      user_id: input.userId,
      provider: input.provider,
      mode: input.mode,
      title: input.title || null,
      state: 'rendering',
      credit_state: 'reserved',
      reserved_credit_units: Math.max(0, Math.round(input.reservedCreditUnits)),
      bucket_name: input.bucketName || null,
      execution_name: input.executionName || null,
      payload_hash: input.payloadHash || null,
      idempotency_key: input.idempotencyKey || null,
    });
    if (error) {
      if (error.code === '23505') return { ok: false, duplicate: true };
      console.warn('[RENDER_JOBS_LEDGER] createRenderJobRecord skipped:', error.message);
      return { ok: false };
    }
    return { ok: true };
  } catch (err) {
    console.warn('[RENDER_JOBS_LEDGER] createRenderJobRecord error:', err);
    return { ok: false };
  }
}

/**
 * Atomically transitions a render job to a terminal state (`completed` | `failed` | `cancelled`)
 * and settles its credit reservation (`committed` | `released`) exactly once.
 * Returns `shouldApplyLegacySettlement: true` when either this call won the atomic transition
 * OR the `render_jobs` table is not yet provisioned (backward compatibility).
 */
export async function settleRenderJobAtomically(input: {
  renderId: string;
  nextState: 'completed' | 'failed' | 'cancelled';
  nextCreditState: 'committed' | 'released';
  outputKey?: string;
  errorMessage?: string;
}): Promise<{ shouldApplyLegacySettlement: boolean; alreadySettled: boolean }> {
  if (!isSupabaseServerConfigured()) {
    return { shouldApplyLegacySettlement: true, alreadySettled: false };
  }
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.rpc('settle_render_job', {
      p_render_id: input.renderId,
      p_next_state: input.nextState,
      p_next_credit_state: input.nextCreditState,
      p_output_key: input.outputKey || null,
      p_error_message: input.errorMessage || null,
    });
    if (error) {
      // Migration not applied yet -> allow legacy app_settings ledger fallback
      console.warn('[RENDER_JOBS_LEDGER] settle_render_job RPC fallback:', error.message);
      return { shouldApplyLegacySettlement: true, alreadySettled: false };
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      // Legacy pre-migration renderId without a render_jobs row -> allow legacy settlement
      return { shouldApplyLegacySettlement: true, alreadySettled: false };
    }
    return {
      shouldApplyLegacySettlement: Boolean(row.settled),
      alreadySettled: !row.settled,
    };
  } catch (err) {
    console.warn('[RENDER_JOBS_LEDGER] settleRenderJobAtomically error:', err);
    return { shouldApplyLegacySettlement: true, alreadySettled: false };
  }
}

export async function getRenderJobRecord(renderId: string): Promise<RenderJobRecord | null> {
  if (!isSupabaseServerConfigured() || !renderId) return null;
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('render_jobs')
      .select('*')
      .eq('render_id', renderId)
      .maybeSingle();
    if (error || !data) return null;
    return data as RenderJobRecord;
  } catch {
    return null;
  }
}

export async function listRecentRenderJobsForUser(
  userId: string,
  limit = 24
): Promise<RenderJobRecord[]> {
  if (!isSupabaseServerConfigured() || !userId) return [];
  try {
    const supabase = createSupabaseServerClient();
    const cutoffIso = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('render_jobs')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', cutoffIso)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error || !Array.isArray(data)) return [];
    return data as RenderJobRecord[];
  } catch {
    return [];
  }
}

const monotonicProgressCache = new Map<string, number>();

/**
 * Ensures reported overall progress never goes backwards (`max(old, new)`),
 * caps below 1.0 until final output verification succeeds, and persists best-effort
 * to `render_jobs.overall_progress`.
 */
export async function updateRenderJobProgressMonotonic(
  renderId: string,
  candidateProgress: number,
  isCompleteAndVerified: boolean,
  dbPreviousProgress?: number
): Promise<number> {
  const cleanId = String(renderId || '').trim();
  if (!cleanId) return 0;

  const clamped = isCompleteAndVerified
    ? 1
    : Math.max(0, Math.min(0.99, Number.isFinite(candidateProgress) ? candidateProgress : 0));

  const prevCached = monotonicProgressCache.get(cleanId) ?? 0;
  const prevDb =
    typeof dbPreviousProgress === 'number' && Number.isFinite(dbPreviousProgress)
      ? dbPreviousProgress
      : 0;
  const nextProgress = Math.max(prevCached, prevDb, clamped);
  monotonicProgressCache.set(cleanId, nextProgress);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createSupabaseServerClient();
      const shouldUpdateTimestamp = nextProgress > prevDb;
      await supabase
        .from('render_jobs')
        .update(
          shouldUpdateTimestamp
            ? { overall_progress: nextProgress, updated_at: new Date().toISOString() }
            : { overall_progress: nextProgress }
        )
        .eq('render_id', cleanId);
    } catch {
      // Non-blocking if column is not yet migrated
    }
  }

  return nextProgress;
}

export interface StalledRenderJobAlert {
  renderId: string;
  mode: string;
  provider: 'aws_lambda' | 'gcp_cloud_run';
  state: RenderJobState;
  progress: number;
  stalledForSec: number;
  thresholdSec: number;
  userId: string;
}

/**
 * Lists recent render jobs within the 48-hour R2 retention window for auditing & stall detection.
 */
export async function listRecentRenderJobs(
  hoursBack = 48,
  limit = 100
): Promise<RenderJobRecord[]> {
  if (!isSupabaseServerConfigured()) return [];
  try {
    const supabase = createSupabaseServerClient();
    const cutoffIso = new Date(Date.now() - hoursBack * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('render_jobs')
      .select('*')
      .gte('created_at', cutoffIso)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error || !Array.isArray(data)) return [];
    return data as RenderJobRecord[];
  } catch (err) {
    console.warn('[RENDER_JOBS_LEDGER] listRecentRenderJobs error:', err);
    return [];
  }
}

/**
 * Lists all currently active (non-terminal) render jobs for 60-second continuous monitoring.
 */
export async function listActiveRenderJobs(limit = 50): Promise<RenderJobRecord[]> {
  if (!isSupabaseServerConfigured()) return [];
  try {
    const supabase = createSupabaseServerClient();
    const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('render_jobs')
      .select('*')
      .in('state', ['reserved', 'dispatching', 'rendering', 'uploading'])
      .gte('created_at', cutoffIso)
      .order('created_at', { ascending: true })
      .limit(limit);
    if (error || !Array.isArray(data)) return [];
    return data as RenderJobRecord[];
  } catch (err) {
    console.warn('[RENDER_JOBS_LEDGER] listActiveRenderJobs error:', err);
    return [];
  }
}

/**
 * Checks all active (non-terminal) render jobs across all 15 video types to detect
 * frozen/fake progress based on each video type's dedicated stall threshold.
 */
export async function detectStalledRenderJobs(
  getThresholdSec: (mode: string) => number
): Promise<StalledRenderJobAlert[]> {
  const recent = await listRecentRenderJobs(48, 200);
  const nowMs = Date.now();
  const alerts: StalledRenderJobAlert[] = [];

  for (const job of recent) {
    if (job.state === 'completed' || job.state === 'cancelled' || job.state === 'failed') {
      continue;
    }
    const updatedMs = Date.parse(job.updated_at || job.created_at || '');
    if (!Number.isFinite(updatedMs)) continue;
    const stalledForSec = Math.round((nowMs - updatedMs) / 1000);
    const thresholdSec = getThresholdSec(job.mode);
    if (stalledForSec >= thresholdSec) {
      alerts.push({
        renderId: job.render_id,
        mode: job.mode,
        provider: job.provider,
        state: job.state,
        progress: Number(job.overall_progress || 0),
        stalledForSec,
        thresholdSec,
        userId: job.user_id,
      });
    }
  }
  return alerts;
}

