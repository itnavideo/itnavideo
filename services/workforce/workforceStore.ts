import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import type {
  AgentRole,
  CreativeBrief,
  QualityInspectionResult,
  StudioType,
  WorkforceRunStatus,
  WorkforceScope,
} from './types';

function createLocalRunId(): string {
  return `wf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function createWorkforceRun(params: {
  userId?: string;
  scope?: WorkforceScope;
  studioType: StudioType;
  goal: string;
  maxRetries?: number;
}): Promise<string> {
  const fallbackId = createLocalRunId();
  if (!isSupabaseServerConfigured()) return fallbackId;

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('agent_workforce_runs')
      .insert({
        user_id: params.userId || null,
        scope: params.scope ?? 'product',
        studio_type: params.studioType,
        goal: params.goal.slice(0, 1000),
        status: 'planning',
        max_retries: params.maxRetries ?? 2,
      })
      .select('id')
      .single();

    if (error || !data?.id) {
      return fallbackId;
    }
    return String(data.id);
  } catch {
    return fallbackId;
  }
}

export async function updateWorkforceRun(
  runId: string,
  patch: {
    status?: WorkforceRunStatus;
    creativeBrief?: CreativeBrief;
    retryCount?: number;
    finalQualityScore?: number;
    renderJobId?: string;
    completedAt?: string;
  }
): Promise<void> {
  if (!isSupabaseServerConfigured() || runId.startsWith('wf_')) return;

  try {
    const supabase = createSupabaseServerClient();
    const updatePayload: Record<string, unknown> = {};
    if (patch.status) updatePayload.status = patch.status;
    if (patch.creativeBrief) updatePayload.creative_brief_json = patch.creativeBrief;
    if (typeof patch.retryCount === 'number') updatePayload.retry_count = patch.retryCount;
    if (typeof patch.finalQualityScore === 'number') updatePayload.final_quality_score = patch.finalQualityScore;
    if (patch.renderJobId) updatePayload.render_job_id = patch.renderJobId;
    if (patch.completedAt) updatePayload.completed_at = patch.completedAt;

    await supabase.from('agent_workforce_runs').update(updatePayload).eq('id', runId);
  } catch {
    // Non-blocking persistence
  }
}

export async function recordAgentTask(params: {
  runId: string;
  agentRole: AgentRole;
  status: 'completed' | 'failed' | 'skipped';
  inputSummary: string;
  outputArtifact?: Record<string, unknown>;
  durationMs: number;
}): Promise<void> {
  if (!isSupabaseServerConfigured() || params.runId.startsWith('wf_')) return;

  try {
    const supabase = createSupabaseServerClient();
    await supabase.from('agent_tasks').insert({
      run_id: params.runId,
      agent_role: params.agentRole,
      status: params.status,
      input_summary: params.inputSummary.slice(0, 500),
      output_artifact_json: params.outputArtifact ?? {},
      duration_ms: Math.max(0, Math.round(params.durationMs)),
    });
  } catch {
    // Non-blocking persistence
  }
}

export async function recordQualityInspection(params: {
  runId: string;
  cycleNumber: number;
  renderId?: string;
  inspection: QualityInspectionResult;
}): Promise<void> {
  if (!isSupabaseServerConfigured() || params.runId.startsWith('wf_')) return;

  try {
    const supabase = createSupabaseServerClient();
    await supabase.from('agent_quality_inspections').insert({
      run_id: params.runId,
      cycle_number: params.cycleNumber,
      render_id: params.renderId ?? null,
      audio_metrics_json: params.inspection.audioMetrics,
      visual_score: params.inspection.overallScore,
      defects_json: params.inspection.defects,
      passed: params.inspection.passed,
    });
  } catch {
    // Non-blocking persistence
  }
}

export async function readBrandMemory(
  userId: string | undefined,
  studioType: StudioType
): Promise<Record<string, unknown>> {
  if (!userId || !isSupabaseServerConfigured()) return {};

  try {
    const supabase = createSupabaseServerClient();
    const { data } = await supabase
      .from('agent_memory')
      .select('memory_key, value_json')
      .eq('memory_scope', 'brand')
      .eq('user_id', userId)
      .eq('studio_type', studioType);

    if (!data) return {};
    const out: Record<string, unknown> = {};
    for (const row of data) {
      if (row.memory_key) out[row.memory_key] = row.value_json;
    }
    return out;
  } catch {
    return {};
  }
}

export async function writeWorkforceMemory(params: {
  scope: 'brand' | 'global';
  userId?: string;
  studioType: StudioType;
  key: string;
  value: Record<string, unknown>;
  confidence?: number;
}): Promise<void> {
  if (!isSupabaseServerConfigured()) return;
  if (params.scope === 'brand' && !params.userId) return;

  try {
    const supabase = createSupabaseServerClient();
    await supabase.from('agent_memory').upsert(
      {
        memory_scope: params.scope,
        user_id: params.scope === 'brand' ? params.userId : null,
        studio_type: params.studioType,
        memory_key: params.key,
        value_json: params.value,
        confidence: params.confidence ?? 0.85,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'memory_scope,user_id,studio_type,memory_key' }
    );
  } catch {
    // Non-blocking persistence
  }
}

