import { interpolate } from '@/services/engine/runtime';

/**
 * Returns a Remotion `<Audio volume={...} />` callback that smoothly fades
 * background music in over 1 second and out over 2 seconds so endings never cut abruptly.
 * Safe for very short clips (clamps fade windows to at most half the clip length).
 */
export function createBgmFadeVolume(
  targetVolume: number,
  fps: number,
  durationInFrames: number,
  fadeInSeconds = 1,
  fadeOutSeconds = 2
): (frame: number) => number {
  const safeTarget = Math.max(0, Math.min(1, Number.isFinite(targetVolume) ? targetVolume : 0.12));
  const safeFps = Math.max(1, fps || 30);
  const safeTotal = Math.max(2, durationInFrames || safeFps);
  const fadeInFrames = Math.min(Math.round(safeFps * fadeInSeconds), Math.floor(safeTotal * 0.4));
  const fadeOutFrames = Math.min(Math.round(safeFps * fadeOutSeconds), Math.floor(safeTotal * 0.5));
  const fadeOutStart = Math.max(fadeInFrames, safeTotal - fadeOutFrames);

  return (frame: number) => {
    const fadeIn =
      fadeInFrames > 0
        ? interpolate(frame, [0, fadeInFrames], [0, safeTarget], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : safeTarget;
    const fadeOut =
      fadeOutFrames > 0
        ? interpolate(frame, [fadeOutStart, safeTotal], [safeTarget, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : safeTarget;
    return Math.min(fadeIn, fadeOut);
  };
}

