import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export type KeyframeEasing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'snappy';
export type KeyframeLoopMode = 'none' | 'repeat' | 'ping-pong';

export interface KeyframeStop {
  /** Normalized time 0..1 (or seconds when timeUnit === 'seconds') */
  at: number;
  x?: number;         // px
  y?: number;         // px
  scale?: number;     // multiplier (default 1)
  rotate?: number;    // degrees (default 0)
  skewX?: number;     // degrees (default 0)
  skewY?: number;     // degrees (default 0)
  opacity?: number;   // 0..1 (default 1)
  blur?: number;      // px (default 0)
  clipInset?: number; // percentage 0..50 horizontal/vertical inset (default 0)
  /** Optional segment easing override for this stop */
  easing?: KeyframeEasing;
}

export interface KeyframeEvaluation {
  x: number;
  y: number;
  scale: number;
  rotate: number;
  skewX: number;
  skewY: number;
  opacity: number;
  blur: number;
  clipInset: number;
  transform: string;
  filter?: string;
  clipPath?: string;
}

function resolveEasing(easing: KeyframeEasing): (t: number) => number {
  switch (easing) {
    case 'easeIn':
      return Easing.in(Easing.cubic);
    case 'easeOut':
      return Easing.out(Easing.cubic);
    case 'easeInOut':
      return Easing.inOut(Easing.cubic);
    case 'snappy':
      return Easing.bezier(0.22, 1, 0.36, 1);
    case 'linear':
    default:
      return Easing.linear;
  }
}

function interpolateProperty(
  t: number,
  stops: KeyframeStop[],
  key: keyof Omit<KeyframeStop, 'at' | 'easing'>,
  defaultVal: number,
  defaultEasing: KeyframeEasing
): number {
  const filtered = stops
    .filter((s) => typeof s[key] === 'number')
    .sort((a, b) => a.at - b.at);

  if (filtered.length === 0) return defaultVal;
  if (filtered.length === 1) return Number(filtered[0][key]);

  if (t <= filtered[0].at) return Number(filtered[0][key]);
  const last = filtered[filtered.length - 1];
  if (t >= last.at) return Number(last[key]);

  for (let i = 0; i < filtered.length - 1; i++) {
    const startStop = filtered[i];
    const endStop = filtered[i + 1];
    if (t >= startStop.at && t <= endStop.at) {
      const segEasing = resolveEasing(endStop.easing ?? startStop.easing ?? defaultEasing);
      return interpolate(
        t,
        [startStop.at, endStop.at],
        [Number(startStop[key]), Number(endStop[key])],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: segEasing }
      );
    }
  }

  return Number(last[key]);
}

/**
 * Pure keyframe evaluator for any multi-stop timeline (0..1 normalized or seconds).
 */
export function evaluateKeyframes(
  t: number,
  keyframes: KeyframeStop[],
  easing: KeyframeEasing = 'easeInOut'
): KeyframeEvaluation {
  const x = interpolateProperty(t, keyframes, 'x', 0, easing);
  const y = interpolateProperty(t, keyframes, 'y', 0, easing);
  const scale = interpolateProperty(t, keyframes, 'scale', 1, easing);
  const rotate = interpolateProperty(t, keyframes, 'rotate', 0, easing);
  const skewX = interpolateProperty(t, keyframes, 'skewX', 0, easing);
  const skewY = interpolateProperty(t, keyframes, 'skewY', 0, easing);
  const opacity = interpolateProperty(t, keyframes, 'opacity', 1, easing);
  const blur = interpolateProperty(t, keyframes, 'blur', 0, easing);
  const clipInset = interpolateProperty(t, keyframes, 'clipInset', 0, easing);

  const skewPart =
    Math.abs(skewX) > 0.05 || Math.abs(skewY) > 0.05
      ? ` skew(${skewX.toFixed(2)}deg, ${skewY.toFixed(2)}deg)`
      : '';

  return {
    x,
    y,
    scale,
    rotate,
    skewX,
    skewY,
    opacity,
    blur,
    clipInset,
    transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(4)}) rotate(${rotate.toFixed(2)}deg)${skewPart}`,
    filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined,
    clipPath: clipInset > 0.1 ? `inset(0 ${clipInset.toFixed(1)}% 0 ${clipInset.toFixed(1)}% round 16px)` : undefined,
  };
}

/**
 * Ready-to-use reusable keyframe presets for 16:9 & 9:16 Creative Assets.
 */
export const KEYFRAME_PRESETS: Record<
  'kenBurnsSlow' | 'heroPopSettle' | 'calloutFloat' | 'focusRackPull' | 'driftExitUp' | 'curtainReveal',
  KeyframeStop[]
> = {
  kenBurnsSlow: [
    { at: 0, x: -16, y: 8, scale: 1.0, opacity: 1 },
    { at: 1, x: 16, y: -8, scale: 1.08, opacity: 1, easing: 'linear' },
  ],
  heroPopSettle: [
    { at: 0, y: 24, scale: 0.84, opacity: 0 },
    { at: 0.14, y: -4, scale: 1.03, opacity: 1, easing: 'snappy' },
    { at: 0.24, y: 0, scale: 1.0, opacity: 1, easing: 'easeOut' },
    { at: 1, y: 0, scale: 1.0, opacity: 1 },
  ],
  calloutFloat: [
    { at: 0, y: 0, rotate: -0.6 },
    { at: 0.5, y: -7, rotate: 0.6, easing: 'easeInOut' },
    { at: 1, y: 0, rotate: -0.6, easing: 'easeInOut' },
  ],
  focusRackPull: [
    { at: 0, scale: 1.12, blur: 6, opacity: 0.4 },
    { at: 0.18, scale: 1.0, blur: 0, opacity: 1, easing: 'snappy' },
    { at: 1, scale: 1.03, blur: 0, opacity: 1 },
  ],
  driftExitUp: [
    { at: 0, y: 18, opacity: 0 },
    { at: 0.12, y: 0, opacity: 1, easing: 'easeOut' },
    { at: 0.88, y: 0, opacity: 1 },
    { at: 1, y: -20, opacity: 0, easing: 'easeIn' },
  ],
  curtainReveal: [
    { at: 0, clipInset: 50, opacity: 0.2 },
    { at: 0.22, clipInset: 0, opacity: 1, easing: 'snappy' },
    { at: 1, clipInset: 0, opacity: 1 },
  ],
};

/**
 * React hook for frame-accurate Remotion keyframing with optional repeat / ping-pong loops.
 */
export function useKeyframes(
  keyframes: KeyframeStop[],
  options: {
    durationSec?: number;
    sceneFrame?: number;
    timeUnit?: 'normalized' | 'seconds';
    easing?: KeyframeEasing;
    loop?: KeyframeLoopMode;
    loopPeriodSec?: number;
  } = {}
): KeyframeEvaluation {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = options.sceneFrame ?? globalFrame;
  const durationSec = options.durationSec ?? 5;
  const totalFrames = Math.max(1, Math.round(durationSec * fps));
  const loopMode = options.loop ?? 'none';

  let t: number;
  if (options.timeUnit === 'seconds') {
    const rawSec = frame / fps;
    const period = Math.max(0.2, options.loopPeriodSec ?? durationSec);
    if (loopMode === 'repeat') {
      t = rawSec % period;
    } else if (loopMode === 'ping-pong') {
      const cycle = Math.floor(rawSec / period);
      const local = rawSec % period;
      t = cycle % 2 === 1 ? period - local : local;
    } else {
      t = rawSec;
    }
  } else {
    const periodFrames = Math.max(1, Math.round((options.loopPeriodSec ?? durationSec) * fps));
    if (loopMode === 'repeat') {
      t = (frame % periodFrames) / periodFrames;
    } else if (loopMode === 'ping-pong') {
      const cycle = Math.floor(frame / periodFrames);
      const local = (frame % periodFrames) / periodFrames;
      t = cycle % 2 === 1 ? 1 - local : local;
    } else {
      t = Math.min(1, Math.max(0, frame / totalFrames));
    }
  }

  return evaluateKeyframes(t, keyframes, options.easing ?? 'easeInOut');
}

export interface KeyframeMotionProps {
  keyframes: KeyframeStop[];
  children: React.ReactNode;
  durationSec?: number;
  sceneFrame?: number;
  timeUnit?: 'normalized' | 'seconds';
  easing?: KeyframeEasing;
  loop?: KeyframeLoopMode;
  loopPeriodSec?: number;
  style?: React.CSSProperties;
}

/**
 * Declarative keyframing wrapper for any 16:9 or 9:16 Creative Asset or layer.
 */
export function KeyframeMotion({
  keyframes,
  children,
  durationSec = 5,
  sceneFrame,
  timeUnit = 'normalized',
  easing = 'easeInOut',
  loop = 'none',
  loopPeriodSec,
  style,
}: KeyframeMotionProps) {
  const kf = useKeyframes(keyframes, {
    durationSec,
    sceneFrame,
    timeUnit,
    easing,
    loop,
    loopPeriodSec,
  });
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        opacity: kf.opacity,
        transform: kf.transform,
        filter: kf.filter,
        clipPath: kf.clipPath,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
