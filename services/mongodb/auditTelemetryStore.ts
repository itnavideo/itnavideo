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

/**
 * Fetches recent failed render events and failed/slow audit reports from MongoDB
 * so automated diagnosis agents or GitHub workflows can inspect live issues.
 */
export async function listRecentFailedAuditsFromMongo(limit = 25): Promise<{
  failedEvents: Array<Record<string, unknown>>;
  failedAuditRuns: Array<Record<string, unknown>>;
}> {
  const db = await getMongoDb();
  if (!db) return { failedEvents: [], failedAuditRuns: [] };

  try {
    const [failedEvents, failedAuditRuns] = await Promise.all([
      db
        .collection('workforce_telemetry')
        .find({ eventType: { $in: ['render_failed', 'render_audit_failed'] } })
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray(),
      db
        .collection('video_audit_reports')
        .find({
          $or: [
            { stalledJobsCount: { $gt: 0 } },
            { slowRendersCount: { $gt: 0 } },
            { 'reports.passed': false },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray(),
    ]);
    return { failedEvents, failedAuditRuns };
  } catch (err) {
    console.warn('[MONGODB] listRecentFailedAuditsFromMongo failed:', err instanceof Error ? err.message : err);
    return { failedEvents: [], failedAuditRuns: [] };
  }
}

