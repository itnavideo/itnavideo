/**
 * Universal Creative Dashboard Duration & Upload Policy
 *
 * - 9:16 Videos: Accept uploads > 90s (up to 50 min). Users can pick start/end
 *   timestamps; defaults to first 90s (0:00–1:30) if none selected.
 * - 16:9 Videos: Accept uploads > 5m (up to 50 min). Users can pick start/end
 *   timestamps; defaults to first 5m (0:00–5:00) if none selected.
 * - Long Videos: Allow uploads up to 50 minutes (3000s) so creators can reuse
 *   one long recording to generate multiple 90s/5m videos from different sections.
 */

export const MAX_LONG_UPLOAD_SECONDS = 50 * 60; // 50 minutes (3000s)
export const MAX_SHORTS_WINDOW_SECONDS = 90; // 9:16 max clip window
export const MAX_LANDSCAPE_WINDOW_SECONDS = 5 * 60; // 16:9 max clip window (5 min)

export function getMaxWindowSecondsForAspectRatio(aspectRatio?: string): number {
  return aspectRatio === "16:9" ? MAX_LANDSCAPE_WINDOW_SECONDS : MAX_SHORTS_WINDOW_SECONDS;
}

export function clampSelectedDurationWindow(params: {
  totalDurationSeconds: number;
  maxWindowSeconds: number;
  startSeconds?: number;
  endSeconds?: number;
}): { startSeconds: number; endSeconds: number; durationSeconds: number } {
  const total = Math.max(1, Number(params.totalDurationSeconds) || params.maxWindowSeconds);
  const maxWindow = Math.max(1, Number(params.maxWindowSeconds) || MAX_SHORTS_WINDOW_SECONDS);

  const safeStart = Math.max(0, Math.min(Math.max(0, total - 1), Number(params.startSeconds) || 0));
  const rawEnd =
    params.endSeconds !== undefined && Number.isFinite(params.endSeconds) && params.endSeconds > safeStart
      ? params.endSeconds
      : safeStart + maxWindow;

  const safeEnd = Math.min(total, safeStart + maxWindow, Math.max(safeStart + 1, rawEnd));
  return {
    startSeconds: Math.round(safeStart),
    endSeconds: Math.round(safeEnd),
    durationSeconds: Math.max(1, Math.round(safeEnd - safeStart)),
  };
}
