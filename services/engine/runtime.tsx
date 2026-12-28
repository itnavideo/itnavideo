import React, { createContext, useContext, useEffect, useState } from 'react';
import { clamp, springProgress } from '../native-renderer/nativeMotion';

/**
 * Itnavideo Native Video Engine Runtime
 * Original React frame-driven timeline & asset-readiness runtime.
 */

export interface EngineFrameConfig {
  frame: number;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  offsetFrame: number;
}

export interface EngineAudioCue {
  src: string;
  startFrame: number;
  durationInFrames?: number;
  volume: number;
}

interface EngineRuntimeState {
  holdHandles: Set<number>;
  nextHandle: number;
  pendingImages: Set<string>;
  audioCues: EngineAudioCue[];
  videoFrameMap: Record<string, string[]>;
  updateReady: () => void;
}

function getRuntime(): EngineRuntimeState {
  const g = globalThis as unknown as {
    __itnaEngineRuntime?: EngineRuntimeState;
    __ready?: boolean;
    __audioCues?: EngineAudioCue[];
    __videoFrameMap?: Record<string, string[]>;
  };
  if (!g.__itnaEngineRuntime) {
    const rt: EngineRuntimeState = {
      holdHandles: new Set<number>(),
      nextHandle: 1,
      pendingImages: new Set<string>(),
      audioCues: g.__audioCues || [],
      videoFrameMap: g.__videoFrameMap || {},
      updateReady: () => {
        const fontsOk =
          typeof document === 'undefined' ||
          !document.fonts ||
          document.fonts.status === 'loaded';
        g.__ready =
          rt.holdHandles.size === 0 && rt.pendingImages.size === 0 && fontsOk;
        g.__audioCues = rt.audioCues;
      },
    };
    g.__itnaEngineRuntime = rt;
    g.__ready = false;
  }
  return g.__itnaEngineRuntime;
}

export const EngineContext = createContext<EngineFrameConfig>({
  frame: 0,
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 150,
  offsetFrame: 0,
});

export function useFrame(): number {
  return useContext(EngineContext).frame;
}

export function useVideoInfo(): {
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  id: string;
} {
  const ctx = useContext(EngineContext);
  return {
    fps: ctx.fps,
    width: ctx.width,
    height: ctx.height,
    durationInFrames: ctx.durationInFrames,
    id: 'ITNA-NATIVE-ENGINE',
  };
}

export const EasingCurve = {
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
  step1: (t: number) => (t >= 1 ? 1 : 0),
  in: (fn: (t: number) => number) => fn,
  out: (fn: (t: number) => number) => (t: number) => 1 - fn(1 - t),
  inOut: (fn: (t: number) => number) => (t: number) =>
    t < 0.5 ? fn(2 * t) / 2 : 1 - fn(2 * (1 - t)) / 2,
  bezier: (_x1: number, y1: number, _x2: number, y2: number) => {
    return (t: number) => {
      const u = 1 - t;
      return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
    };
  },
};

export function lerp(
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

export function springValue(params: {
  frame: number;
  fps: number;
  from?: number;
  to?: number;
  config?: { damping?: number; stiffness?: number; mass?: number; overshootClamping?: boolean };
  delay?: number;
  durationInFrames?: number;
}): number {
  const f = Math.max(0, (params.frame || 0) - (params.delay || 0));
  const damping = params.config?.damping ?? 14;
  const stiffness = params.config?.stiffness ?? 120;
  const mass = params.config?.mass ?? 1;
  const p = springProgress(f, params.fps || 30, damping, stiffness, mass);
  const from = params.from ?? 0;
  const to = params.to ?? 1;
  return from + p * (to - from);
}

export function measureSpringDuration(params: {
  fps?: number;
  config?: { damping?: number; stiffness?: number; mass?: number };
}): number {
  const fps = params.fps || 30;
  const damping = params.config?.damping ?? 14;
  const stiffness = params.config?.stiffness ?? 120;
  const mass = params.config?.mass ?? 1;
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const omega0 = Math.sqrt(stiffness / mass);
  const settleSec = 4 / Math.max(0.1, zeta * omega0);
  return Math.max(1, Math.round(settleSec * fps));
}

export const Layer: React.FC<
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

export const Timeline: React.FC<{
  from?: number;
  durationInFrames?: number;
  name?: string;
  layout?: string;
  children?: React.ReactNode;
}> = ({ from = 0, durationInFrames, children }) => {
  const ctx = useContext(EngineContext);
  const localFrame = ctx.frame - from;
  if (localFrame < 0) return null;
  if (durationInFrames !== undefined && localFrame >= durationInFrames) return null;
  return (
    <EngineContext.Provider
      value={{
        ...ctx,
        frame: localFrame,
        offsetFrame: ctx.offsetFrame + from,
        durationInFrames: durationInFrames ?? ctx.durationInFrames,
      }}
    >
      {children}
    </EngineContext.Provider>
  );
};

const ClipSeriesItem: React.FC<{
  durationInFrames: number;
  offset?: number;
  children?: React.ReactNode;
}> = ({ children }) => <>{children}</>;

export const ClipSeries: React.FC<{ children?: React.ReactNode }> & {
  Sequence: typeof ClipSeriesItem;
} = ({ children }) => {
  const arr = React.Children.toArray(children);
  const items = arr.reduce<Array<{ node: React.ReactNode; from: number; dur: number; end: number }>>(
    (acc, child) => {
      if (!React.isValidElement<{ durationInFrames?: number; offset?: number; children?: React.ReactNode }>(child)) {
        return acc;
      }
      const prevEnd = acc.length > 0 ? acc[acc.length - 1].end : 0;
      const dur = Number(child.props.durationInFrames ?? 30);
      const offset = Number(child.props.offset ?? 0);
      const from = prevEnd + offset;
      acc.push({ node: child.props.children, from, dur, end: from + dur });
      return acc;
    },
    []
  );
  return (
    <>
      {items.map((item, idx) => (
        <Timeline key={idx} from={item.from} durationInFrames={item.dur}>
          {item.node}
        </Timeline>
      ))}
    </>
  );
};
ClipSeries.Sequence = ClipSeriesItem;

export const LoopLayer: React.FC<{
  durationInFrames: number;
  times?: number;
  children?: React.ReactNode;
}> = ({ durationInFrames, children }) => {
  const ctx = useContext(EngineContext);
  const dur = Math.max(1, durationInFrames || 1);
  return (
    <EngineContext.Provider
      value={{
        ...ctx,
        frame: ((ctx.frame % dur) + dur) % dur,
        durationInFrames: dur,
      }}
    >
      {children}
    </EngineContext.Provider>
  );
};

export const FreezeLayer: React.FC<{
  frame: number;
  active?: boolean;
  children?: React.ReactNode;
}> = ({ frame, active = true, children }) => {
  const ctx = useContext(EngineContext);
  if (!active) return <>{children}</>;
  return (
    <EngineContext.Provider value={{ ...ctx, frame }}>
      {children}
    </EngineContext.Provider>
  );
};

export const ImgAsset: React.FC<React.ImgHTMLAttributes<HTMLImageElement>> = ({ src, onLoad, onError, ...rest }) => {
  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const settledSrcRef = React.useRef<string | null>(null);
  useEffect(() => {
    if (!src || typeof src !== 'string') return;
    const rt = getRuntime();
    if (settledSrcRef.current === src || imgRef.current?.complete) {
      settledSrcRef.current = src;
      rt.pendingImages.delete(src);
      rt.updateReady();
      return;
    }
    rt.pendingImages.add(src);
    rt.updateReady();
    const safetyTimer = setTimeout(() => {
      settledSrcRef.current = src;
      rt.pendingImages.delete(src);
      rt.updateReady();
    }, 3000);
    return () => {
      clearTimeout(safetyTimer);
      rt.pendingImages.delete(src);
      rt.updateReady();
    };
  }, [src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...rest}
      ref={imgRef}
      alt={rest.alt ?? ''}
      src={src}
      onLoad={(e) => {
        if (typeof src === 'string') {
          settledSrcRef.current = src;
          const rt = getRuntime();
          rt.pendingImages.delete(src);
          rt.updateReady();
        }
        onLoad?.(e);
      }}
      onError={(e) => {
        if (typeof src === 'string') {
          settledSrcRef.current = src;
          const rt = getRuntime();
          rt.pendingImages.delete(src);
          rt.updateReady();
        }
        onError?.(e);
      }}
    />
  );
};

export const VideoAsset: React.FC<{
  src?: string;
  style?: React.CSSProperties;
  startFrom?: number;
  endAt?: number;
  muted?: boolean;
  volume?: number | ((f: number) => number);
  playbackRate?: number;
}> = ({ src, style, startFrom = 0 }) => {
  const ctx = useContext(EngineContext);
  const rt = getRuntime();
  const frames = src ? rt.videoFrameMap[src] : undefined;
  const idx = Math.max(0, ctx.frame + startFrom);
  if (frames && frames.length > 0) {
    const frameUrl = frames[Math.min(frames.length - 1, idx)];
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={frameUrl} style={{ objectFit: 'cover', width: '100%', height: '100%', ...style }} alt="" />;
  }
  return <div data-native-video-src={src || ''} style={{ width: '100%', height: '100%', backgroundColor: '#0F172A', ...style }} />;
};

export const AudioAsset: React.FC<{
  src?: string;
  volume?: number | ((f: number) => number);
  startFrom?: number;
  endAt?: number;
  loop?: boolean;
  loopVolumeCurveBehavior?: string;
  playbackRate?: number;
}> = ({ src, volume = 1 }) => {
  const ctx = useContext(EngineContext);
  useEffect(() => {
    if (!src) return;
    const rt = getRuntime();
    const vol = typeof volume === 'function' ? volume(0) : volume;
    const exists = rt.audioCues.some(
      (c) => c.src === src && c.startFrame === ctx.offsetFrame
    );
    if (!exists) {
      rt.audioCues.push({
        src,
        startFrame: ctx.offsetFrame,
        durationInFrames: ctx.durationInFrames,
        volume: clamp(Number(vol ?? 1), 0, 2),
      });
      rt.updateReady();
    }
  }, [src, ctx.offsetFrame, ctx.durationInFrames, volume]);
  return null;
};

export const registerTemplate: React.FC<{
  id?: string;
  component?: React.ComponentType<any>;
  durationInFrames?: number;
  fps?: number;
  width?: number;
  height?: number;
  defaultProps?: Record<string, any>;
  calculateMetadata?: (opts: {
    props: Record<string, any>;
    defaultProps: Record<string, any>;
    abortSignal: AbortSignal;
    compositionId: string;
  }) => Promise<Record<string, unknown>> | Record<string, unknown>;
  [key: string]: unknown;
}> = () => null;
export const registerRoot = (_Root: React.ComponentType<any>) => {};
export const useCurrentScale = (_opts?: unknown) => 1;
export const staticAsset = (p: string) => p;

export function holdRender(_label?: string): number {
  const rt = getRuntime();
  const id = rt.nextHandle++;
  rt.holdHandles.add(id);
  rt.updateReady();
  return id;
}

export function releaseRender(handle: number): void {
  const rt = getRuntime();
  rt.holdHandles.delete(handle);
  rt.updateReady();
}

export function abortRender(_err?: unknown): void {
  const rt = getRuntime();
  rt.holdHandles.clear();
  rt.updateReady();
}

export function preloadAsset(_src: string, _options?: Record<string, unknown>): { free: () => void; waitUntilDone: () => Promise<string> } {
  return {
    free: () => {},
    waitUntilDone: async () => '',
  };
}

export function getEngineEnvironment() {
  return { isRendering: true, isStudio: false, isPlayer: false };
}

export function useEngineEnvironment() {
  return { isRendering: true, isStudio: false, isPlayer: false };
}

export function useRenderHold() {
  return { delayRender: holdRender, continueRender: releaseRender, cancelRender: abortRender };
}

export function lerpColor(
  input: number,
  inputRange: readonly number[],
  outputRange: readonly string[]
): string {
  const parseHex = (hex: string): [number, number, number, number] => {
    const clean = String(hex || '#000000').trim().replace('#', '');
    if (clean.length === 3) {
      return [
        parseInt(clean[0] + clean[0], 16),
        parseInt(clean[1] + clean[1], 16),
        parseInt(clean[2] + clean[2], 16),
        1,
      ];
    }
    if (clean.length >= 6) {
      return [
        parseInt(clean.slice(0, 2), 16) || 0,
        parseInt(clean.slice(2, 4), 16) || 0,
        parseInt(clean.slice(4, 6), 16) || 0,
        clean.length === 8 ? (parseInt(clean.slice(6, 8), 16) || 255) / 255 : 1,
      ];
    }
    return [0, 0, 0, 1];
  };
  const n = Math.min(inputRange.length, outputRange.length);
  if (n === 0) return '#000000';
  if (n === 1) return outputRange[0];
  let seg = 0;
  for (let i = 0; i < n - 1; i++) {
    if (input >= inputRange[i]) seg = i;
  }
  const t = clamp((input - inputRange[seg]) / Math.max(1e-6, inputRange[seg + 1] - inputRange[seg]), 0, 1);
  const c1 = parseHex(outputRange[seg]);
  const c2 = parseHex(outputRange[seg + 1]);
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
  const a = Number((c1[3] + (c2[3] - c1[3]) * t).toFixed(3));
  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
}

export function randomSeeded(seed: string | number): number {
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

// ---------------------------------------------------------------------------
// Temporary compatibility aliases (kept strictly inside engine runtime)
// ---------------------------------------------------------------------------
export const useCurrentFrame = useFrame;
export const useVideoConfig = useVideoInfo;
export const interpolate = lerp;
export const interpolateColors = lerpColor;
export const spring = springValue;
export const measureSpring = measureSpringDuration;
export const Easing = EasingCurve;
export const AbsoluteFill = Layer;
export const Sequence = Timeline;
export const Series = ClipSeries;
export const Loop = LoopLayer;
export const Freeze = FreezeLayer;
export const Img = ImgAsset;
export const OffthreadVideo = VideoAsset;
export const Video = VideoAsset;
export const Audio = AudioAsset;
export const Composition = registerTemplate;
export const staticFile = staticAsset;
export const random = randomSeeded;
export const delayRender = holdRender;
export const continueRender = releaseRender;
export const cancelRender = abortRender;
export const prefetch = preloadAsset;
export const getRemotionEnvironment = getEngineEnvironment;
export const useRemotionEnvironment = useEngineEnvironment;
export const useDelayRender = useRenderHold;

export const NoReactInternals = {
  delayRender: holdRender,
  continueRender: releaseRender,
  cancelRender: abortRender,
  ENABLE_V5_BREAKING_CHANGES: false,
  validateDimension: (dim: unknown, propName: string, component: string) => {
    if (typeof dim !== 'number' || !Number.isFinite(dim) || dim <= 0) {
      throw new Error(`Invalid ${propName} (${String(dim)}) of ${component}`);
    }
  },
};

export const Internals = {
  useUnsafeVideoConfig: useVideoInfo,
  RemotionContext: EngineContext,
  useRemotionContexts: () => useContext(EngineContext),
  RemotionContextProvider: ({
    contexts,
    children,
  }: {
    contexts: EngineFrameConfig;
    children?: React.ReactNode;
  }) => (
    <EngineContext.Provider value={contexts}>
      {children}
    </EngineContext.Provider>
  ),
  Timeline: {
    TimelineContext: EngineContext,
  },
};

