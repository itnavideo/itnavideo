import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export type KeyframeEasing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'snappy';

export interface KeyframeStop {
  /** Normalized time 0..1 (or seconds when timeUnit === 'seconds') */
  at: number;
  x?: number;       // px
  y?: number;       // px
  scale?: number;   // multiplier (default 1)
  rotate?: number;  // degrees (default 0)
  opacity?: number; // 0..1 (default 1)
  blur?: number;    // px (default 0)
}

export interface KeyframeEvaluation {
  x: number;
  y: number;
  scale: number;
  rotate: number;
  opacity: number;
  blur: number;
  transform: string;
  filter?: string;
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
  key: keyof Omit<KeyframeStop, 'at'>,
  defaultVal: number,
  easingFn: (n: number) => number
): number {
  const filtered = stops
    .filter((s) => typeof s[key] === 'number')
    .sort((a, b) => a.at - b.at);

  if (filtered.length === 0) return defaultVal;
  if (filtered.length === 1) return Number(filtered[0][key]);

  const inputRange = filtered.map((s) => s.at);
  const outputRange = filtered.map((s) => Number(s[key]));

  return interpolate(t, inputRange, outputRange, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easingFn,
  });
}

/**
 * Pure keyframe evaluator for any multi-stop timeline (0..1 normalized or seconds).
 */
export function evaluateKeyframes(
  t: number,
  keyframes: KeyframeStop[],
  easing: KeyframeEasing = 'easeInOut'
): KeyframeEvaluation {
  const easingFn = resolveEasing(easing);
  const x = interpolateProperty(t, keyframes, 'x', 0, easingFn);
  const y = interpolateProperty(t, keyframes, 'y', 0, easingFn);
  const scale = interpolateProperty(t, keyframes, 'scale', 1, easingFn);
  const rotate = interpolateProperty(t, keyframes, 'rotate', 0, easingFn);
  const opacity = interpolateProperty(t, keyframes, 'opacity', 1, easingFn);
  const blur = interpolateProperty(t, keyframes, 'blur', 0, easingFn);

  return {
    x,
    y,
    scale,
    rotate,
    opacity,
    blur,
    transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(4)}) rotate(${rotate.toFixed(2)}deg)`,
    filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined,
  };
}

/**
 * React hook for frame-accurate Remotion keyframing.
 */
export function useKeyframes(
  keyframes: KeyframeStop[],
  options: {
    durationSec?: number;
    sceneFrame?: number;
    timeUnit?: 'normalized' | 'seconds';
    easing?: KeyframeEasing;
  } = {}
): KeyframeEvaluation {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = options.sceneFrame ?? globalFrame;
  const durationSec = options.durationSec ?? 5;
  const totalFrames = Math.max(1, Math.round(durationSec * fps));

  const t =
    options.timeUnit === 'seconds'
      ? frame / fps
      : Math.min(1, Math.max(0, frame / totalFrames));

  return evaluateKeyframes(t, keyframes, options.easing ?? 'easeInOut');
}

export interface KeyframeMotionProps {
  keyframes: KeyframeStop[];
  children: React.ReactNode;
  durationSec?: number;
  sceneFrame?: number;
  timeUnit?: 'normalized' | 'seconds';
  easing?: KeyframeEasing;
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
  style,
}: KeyframeMotionProps) {
  const kf = useKeyframes(keyframes, { durationSec, sceneFrame, timeUnit, easing });
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        opacity: kf.opacity,
        transform: kf.transform,
        filter: kf.filter,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
