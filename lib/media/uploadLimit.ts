/**
 * Central Media Upload & Render Window Duration Policy.
 * Single source of truth for all Itnavideo studios (16:9 & 9:16).
 */
export const MAX_UPLOAD_DURATION_MINUTES = 20;
export const MAX_UPLOAD_DURATION_SECONDS = MAX_UPLOAD_DURATION_MINUTES * 60; // 1200s (20 min)

export const MAX_RENDER_WINDOW_16_9_SECONDS = 5 * 60; // 300s (5 min)
export const MAX_RENDER_WINDOW_9_16_SECONDS = 90;     // 90s

// Backward-compatible aliases for dashboard studio components
export const MAX_LONG_UPLOAD_SECONDS = MAX_UPLOAD_DURATION_SECONDS;
export const MAX_SHORTS_WINDOW_SECONDS = MAX_RENDER_WINDOW_9_16_SECONDS;
export const MAX_LANDSCAPE_WINDOW_SECONDS = MAX_RENDER_WINDOW_16_9_SECONDS;

export function getMaxWindowSecondsForAspectRatio(aspectRatio: '16:9' | '9:16' | string): number {
  return aspectRatio === '16:9' ? MAX_RENDER_WINDOW_16_9_SECONDS : MAX_RENDER_WINDOW_9_16_SECONDS;
}

export function clampSelectedDurationWindow(params: {
  totalDurationSeconds: number;
  maxWindowSeconds: number;
  startSeconds?: number;
  endSeconds?: number;
}): { startSeconds: number; endSeconds: number; durationSeconds: number } {
  const total = Math.max(0, Number(params.totalDurationSeconds) || 0);
  const maxWin = Math.max(1, Number(params.maxWindowSeconds) || MAX_RENDER_WINDOW_9_16_SECONDS);
  const start = Math.max(0, Math.min(total, Number(params.startSeconds) || 0));
  const rawEnd = params.endSeconds !== undefined ? Number(params.endSeconds) : start + maxWin;
  const end = Math.max(start, Math.min(total, start + maxWin, Number.isFinite(rawEnd) ? rawEnd : start + maxWin));
  return {
    startSeconds: start,
    endSeconds: end,
    durationSeconds: Math.max(0, end - start),
  };
}

export interface DurationPolicyResult {
  allowed: boolean;
  needsWindowTrim: boolean;
  maxUploadSeconds: number;
  maxWindowSeconds: number;
  effectiveWindowEnd: number;
  reason?: string;
}

export function evaluateMediaDuration(
  durationSeconds: number,
  aspectRatio: '16:9' | '9:16'
): DurationPolicyResult {
  const maxWindowSeconds =
    aspectRatio === '16:9' ? MAX_RENDER_WINDOW_16_9_SECONDS : MAX_RENDER_WINDOW_9_16_SECONDS;

  if (durationSeconds > MAX_UPLOAD_DURATION_SECONDS) {
    return {
      allowed: false,
      needsWindowTrim: false,
      maxUploadSeconds: MAX_UPLOAD_DURATION_SECONDS,
      maxWindowSeconds,
      effectiveWindowEnd: maxWindowSeconds,
      reason: `Audio/video uploads support up to ${MAX_UPLOAD_DURATION_MINUTES} minutes (${MAX_UPLOAD_DURATION_SECONDS}s).`,
    };
  }

  return {
    allowed: true,
    needsWindowTrim: durationSeconds > maxWindowSeconds,
    maxUploadSeconds: MAX_UPLOAD_DURATION_SECONDS,
    maxWindowSeconds,
    effectiveWindowEnd: Math.min(durationSeconds || maxWindowSeconds, maxWindowSeconds),
  };
}
