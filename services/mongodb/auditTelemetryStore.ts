import { getMongoDb } from '@/lib/mongodb/client';
import type { StalledRenderJobAlert } from '@/services/supabase/renderJobsLedger';
import type { VideoTypeAuditReport } from '@/services/workforce/auditAgents';

/**
 * Persists 48-hour R2 export audit cycles and stalled-progress alerts to MongoDB Atlas
 * (with automatic 30-day TTL cleanup) and keeps the Atlas cluster active.
 */
export async function recordAuditRunToMongo(params: {
  stalledAlerts: StalledRenderJobAlert[];
  reports: VideoTypeAuditReport[];
  skippedCount: number;
}): Promise<boolean> {
  const db = await getMongoDb();
  if (!db) return false;

  try {
    await db.command({ ping: 1 });
    await db.collection('video_audit_reports').insertOne({
      createdAt: new Date(),
      stalledJobsCount: params.stalledAlerts.length,
      stalledAlerts: params.stalledAlerts,
      auditedCount: params.reports.length,
      passedCount: params.reports.filter((r) => r.passed).length,
      slowRendersCount: params.reports.filter((r) => r.isSlowRender).length,
      skippedCount: params.skippedCount,
      reports: params.reports.map((r) => ({
        renderId: r.renderId,
        mode: r.mode,
        agentName: r.agentName,
        passed: r.passed,
        overallScore: r.overallScore,
        renderElapsedSec: r.renderElapsedSec ?? null,
        isSlowRender: r.isSlowRender,
        findings: r.reverseEngineeredFindings,
        hasAudioStream: r.inspection.audioMetrics.hasAudioStream,
        durationSec: r.inspection.audioMetrics.durationSec,
      })),
    });
    return true;
  } catch (err) {
    console.warn('[MONGODB] recordAuditRunToMongo failed (non-blocking):', err instanceof Error ? err.message : err);
    return false;
  }
}

/**
 * Records best-effort AI workforce telemetry events to MongoDB.
 */
export async function recordWorkforceEventToMongo(event: {
  studioType: string;
  eventType: string;
  runId?: string;
  renderId?: string;
  metadata?: Record<string, unknown>;
}): Promise<boolean> {
  const db = await getMongoDb();
  if (!db) return false;

  try {
    await db.collection('workforce_telemetry').insertOne({
      createdAt: new Date(),
      ...event,
    });
    return true;
  } catch (err) {
    console.warn('[MONGODB] recordWorkforceEventToMongo failed (non-blocking):', err instanceof Error ? err.message : err);
    return false;
  }
}
