import { NextRequest, NextResponse } from 'next/server';
import { createReadUrl, isR2StorageConfigured } from '@/lib/aws/mediaStorage';
import { listRecentFailedAuditsFromMongo, recordAuditRunToMongo } from '@/services/mongodb/auditTelemetryStore';
import { detectStalledRenderJobs, listRecentRenderJobs } from '@/services/supabase/renderJobsLedger';
import {
  getDedicatedAuditAgent,
  runDedicatedVideoTypeAudit,
  type VideoTypeAuditReport,
} from '@/services/workforce/auditAgents';
import { monitorActiveVideoJobs } from '@/services/workforce/continuousVideoMonitor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

function isAuthorizedCron(req: NextRequest): boolean {
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) return false;
  const auth = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  return auth === secret;
}

/**
 * 48-Hour R2 Export Auditor & Global Progress Watchdog
 * Runs dedicated per-video-type audit agents across all 15 studios:
 * 1) Detects stalled/fake progress on active renders.
 * 2) Audits completed exports in R2 (within 48h retention) & reverse-engineers defects/speed.
 */
async function handleAudit(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (req.nextUrl.searchParams.get('summary') === '1') {
    const summary = await listRecentFailedAuditsFromMongo(25);
    return NextResponse.json({ ok: true, ...summary });
  }

  const maxToAudit = Math.min(20, Math.max(1, Number(req.nextUrl.searchParams.get('limit') || 8)));

  // 0. Continuous 60-second Active Job Monitor (checks progress, verifies output, recovers/escalates)
  const activeMonitorResults = await monitorActiveVideoJobs(40);

  // 1. Progress Truth Watchdog across all active jobs (all 15 video types)
  const stalledAlerts = await detectStalledRenderJobs((mode) => getDedicatedAuditAgent(mode).stallThresholdSec);

  // 2. Audit recent completed R2 exports within the 48-hour retention window
  const recentJobs = await listRecentRenderJobs(48, 80);
  const completedWithOutput = recentJobs
    .filter((j) => j.state === 'completed' && Boolean(j.output_key))
    .slice(0, maxToAudit);

  const reports: VideoTypeAuditReport[] = [];
  const skipped: Array<{ renderId: string; mode: string; reason: string }> = [];

  for (const job of completedWithOutput) {
    try {
      const outputKey = String(job.output_key || '');
      let mp4Url = outputKey;
      if (!/^https?:\/\//i.test(outputKey)) {
        if (!isR2StorageConfigured()) {
          skipped.push({ renderId: job.render_id, mode: job.mode, reason: 'R2 not configured for key signing' });
          continue;
        }
        mp4Url = await createReadUrl(outputKey, 3600);
      }

      const createdMs = Date.parse(job.created_at || '');
      const settledMs = Date.parse(job.settled_at || job.updated_at || '');
      const renderElapsedSec =
        Number.isFinite(createdMs) && Number.isFinite(settledMs) && settledMs > createdMs
          ? Math.round((settledMs - createdMs) / 1000)
          : undefined;

      const report = await runDedicatedVideoTypeAudit({
        renderId: job.render_id,
        mode: job.mode,
        mp4Url,
        userId: job.user_id,
        renderElapsedSec,
      });
      reports.push(report);
    } catch (err) {
      skipped.push({
        renderId: job.render_id,
        mode: job.mode,
        reason: err instanceof Error ? err.message : 'Audit error',
      });
    }
  }

  const mongoLogged = await recordAuditRunToMongo({
    stalledAlerts,
    reports,
    skippedCount: skipped.length,
  });

  return NextResponse.json({
    ok: true,
    retentionWindowHours: 48,
    mongoLogged,
    activeJobsMonitored: activeMonitorResults.length,
    activeMonitorResults,
    stalledJobsCount: stalledAlerts.length,
    stalledAlerts,
    auditedCount: reports.length,
    passedCount: reports.filter((r) => r.passed).length,
    slowRendersCount: reports.filter((r) => r.isSlowRender).length,
    reports,
    skipped,
  });
}

export async function POST(req: NextRequest) {
  return handleAudit(req);
}

export async function GET(req: NextRequest) {
  return handleAudit(req);
}

