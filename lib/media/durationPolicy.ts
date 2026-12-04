/**
 * Central Media Upload & Render Window Duration Policy.
 * Single source of truth for all Itnavideo studios (16:9 & 9:16).
 */
export const MAX_UPLOAD_DURATION_MINUTES = 20;
export const MAX_UPLOAD_DURATION_SECONDS = MAX_UPLOAD_DURATION_MINUTES * 60; // 1200s (20 min)

export const MAX_RENDER_WINDOW_16_9_SECONDS = 5 * 60; // 300s (5 min)
export const MAX_RENDER_WINDOW_9_16_SECONDS = 90;     // 90s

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
