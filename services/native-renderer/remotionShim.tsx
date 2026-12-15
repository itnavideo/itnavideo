import React, { createContext, useContext } from 'react';
import { clamp, springProgress } from './nativeMotion';

export interface RemotionShimConfig {
  frame: number;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
}

export const RemotionShimContext = createContext<RemotionShimConfig>({
  frame: 0,
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 150,
});

export function useCurrentFrame(): number {
  return useContext(RemotionShimContext).frame;
}

export function useVideoConfig(): {
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  id: string;
} {
  const ctx = useContext(RemotionShimContext);
  return {
    fps: ctx.fps,
    width: ctx.width,
    height: ctx.height,
    durationInFrames: ctx.durationInFrames,
    id: 'NATIVE-SHIM',
  };
}

export const Easing = {
  linear: (t: number) => t,
  ease: (t: number) => t * t * (3 - 2 * t),
  exp: (t: number) => (t <= 0 ? 0 : Math.pow(2, 10 * (t - 1))),
  cubic: (t: number) => t * t * t,
  quad: (t: number) => t * t,
  sin: (t: number) => 1 - Math.cos((t * Math.PI) / 2),
  circle: (t: number) => 1 - Math.sqrt(Math.max(0, 1 - t * t)),
  poly: (n: number) => (t: number) => Math.pow(t, n),
  back: (s = 1.70158) => (t: number) => t * t * ((s + 1) * t - s),
  elastic: () => (t: number) => t,
  bounce: (t: number) => t,
  in: (fn: (t: number) => number) => fn,
  out: (fn: (t: number) => number) => (t: number) => 1 - fn(1 - t),
  inOut: (fn: (t: number) => number) => (t: number) =>
    t < 0.5 ? fn(2 * t) / 2 : 1 - fn(2 * (1 - t)) / 2,
  bezier: (x1: number, y1: number, x2: number, y2: number) => {
    return (t: number) => {
      const u = 1 - t;
      return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
    };
  },
};

export function interpolate(
  input: number,
  inputRange: readonly number[],
  outputRange: readonly number[],
  options?: {
    extrapolateLeft?: 'extend' | 'clamp' | 'identity';
    extrapolateRight?: 'extend' | 'clamp' | 'identity';
    easing?: (t: number) => number;
  }
): number {
  const n = Math.min(inputRange.length, outputRange.length);
  if (n === 0) return 0;
  if (n === 1) return outputRange[0];

  let seg = 0;
  for (let i = 0; i < n - 1; i++) {
    if (input >= inputRange[i]) seg = i;
  }
  const inMin = inputRange[seg];
  const inMax = inputRange[seg + 1];
  const outMin = outputRange[seg];
  const outMax = outputRange[seg + 1];
  if (inMax === inMin) return outMax;

  let t = (input - inMin) / (inMax - inMin);
  if (t < 0 && (options?.extrapolateLeft ?? 'extend') === 'clamp') t = 0;
  if (t > 1 && (options?.extrapolateRight ?? 'extend') === 'clamp') t = 1;
  if (options?.easing && t >= 0 && t <= 1) t = options.easing(t);
  return outMin + t * (outMax - outMin);
}

export function spring(params: {
  frame: number;
  fps: number;
  config?: { damping?: number; stiffness?: number; mass?: number };
  delay?: number;
  durationInFrames?: number;
}): number {
  const f = Math.max(0, (params.frame || 0) - (params.delay || 0));
  const damping = params.config?.damping ?? 14;
  const stiffness = params.config?.stiffness ?? 120;
  const mass = params.config?.mass ?? 1;
  return springProgress(f, params.fps || 30, damping, stiffness, mass);
}

export const AbsoluteFill: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { children?: React.ReactNode }
> = ({ style, children, ...rest }) => (
  <div
    {...rest}
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      ...style,
    }}
  >
    {children}
  </div>
);

export const Sequence: React.FC<{
  from?: number;
  durationInFrames?: number;
  children?: React.ReactNode;
}> = ({ from = 0, durationInFrames, children }) => {
  const ctx = useContext(RemotionShimContext);
  const localFrame = ctx.frame - from;
  if (localFrame < 0) return null;
  if (durationInFrames !== undefined && localFrame >= durationInFrames) return null;
  return (
    <RemotionShimContext.Provider
      value={{
        ...ctx,
        frame: localFrame,
        durationInFrames: durationInFrames ?? ctx.durationInFrames,
      }}
    >
      {children}
    </RemotionShimContext.Provider>
  );
};

export const Img: React.FC<React.ImgHTMLAttributes<HTMLImageElement>> = (props) => <img {...props} />;
export const Loop: React.FC<{ children?: React.ReactNode }> = ({ children }) => <>{children}</>;
export const Audio: React.FC<Record<string, unknown>> = () => null;
export const OffthreadVideo: React.FC<Record<string, unknown>> = () => null;
export const Composition: React.FC<Record<string, unknown>> = () => null;
export const staticFile = (p: string) => p;
export const delayRender = () => 1;
export const continueRender = () => {};
export const cancelRender = () => {};

/** Deterministic seeded PRNG matching Remotion's random(seed) contract */
export function random(seed: string | number): number {
  const s = String(seed ?? '');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h += h << 13;
  h ^= h >>> 7;
  h += h << 3;
  h ^= h >>> 17;
  h += h << 5;
  return (h >>> 0) / 4294967296;
}

