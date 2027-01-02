#!/usr/bin/env node
/**
 * 60-Second Continuous Video Monitoring Worker
 * Calls /api/cron/audit-r2-exports every 60 seconds so active user renders are
 * continuously checked, verified, and recovered without duplicate monitoring systems.
 */
import 'dotenv/config';

const APP_URL = (process.env.ITNAVIDEO_APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
const CRON_SECRET = (process.env.CRON_SECRET || '').trim();
const INTERVAL_MS = 60_000;

if (!CRON_SECRET) {
  console.error('[CONTINUOUS_MONITOR] Missing CRON_SECRET in environment.');
  process.exit(1);
}

async function runSweep() {
  try {
    const res = await fetch(`${APP_URL}/api/cron/audit-r2-exports?limit=10`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${CRON_SECRET}`,
        'Content-Type': 'application/json',
      },
    });
    const data = await res.json();
    console.log(
      `[CONTINUOUS_MONITOR ${new Date().toISOString()}] active=${data.activeJobsMonitored ?? 0} stalled=${data.stalledJobsCount ?? 0} audited=${data.auditedCount ?? 0}`
    );
  } catch (err) {
    console.error('[CONTINUOUS_MONITOR] Sweep error:', err instanceof Error ? err.message : err);
  }
}

console.log(`[CONTINUOUS_MONITOR] Started 60s loop against ${APP_URL}`);
void runSweep();
setInterval(() => void runSweep(), INTERVAL_MS);

