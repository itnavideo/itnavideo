import { interpolate, spring } from '@/services/engine/runtime';

/**
 * Deterministic spring helper for heading & subheading sub-elements.
 */
export function headingSpring(
  localFrame: number,
  fps: number,
  delayFrames = 0,
  preset: 'snappy' | 'smooth' | 'heavy' = 'snappy'
): number {
  const configs = {
    snappy: { damping: 15, mass: 0.7, stiffness: 170 },
    smooth: { damping: 18, mass: 0.9, stiffness: 120 },
    heavy: { damping: 14, mass: 1.1, stiffness: 140 },
  } as const;

  return spring({
    frame: Math.max(0, localFrame - delayFrames),
    fps,
    config: configs[preset],
  });
}

/**
 * Clamped linear progress (0 -> 1) between startFrame and endFrame.
 */
export function frameProgress(
  localFrame: number,
  startFrame: number,
  endFrame: number
): number {
  return interpolate(localFrame, [startFrame, endFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

/**
 * Maps flex alignment from 'left' | 'center' | 'right'.
 */
export function resolveTextAlignFlex(align: 'left' | 'center' | 'right' = 'left'): {
  alignItems: 'flex-start' | 'center' | 'flex-end';
  justifyContent: 'flex-start' | 'center' | 'flex-end';
  textAlign: 'left' | 'center' | 'right';
} {
  if (align === 'center') {
    return { alignItems: 'center', justifyContent: 'center', textAlign: 'center' };
  }
  if (align === 'right') {
    return { alignItems: 'flex-end', justifyContent: 'flex-end', textAlign: 'right' };
  }
  return { alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left' };
}
