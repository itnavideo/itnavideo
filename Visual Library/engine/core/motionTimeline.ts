/**
 * Frame-deterministic timeline & GSAP-compatible easing engine for Visual Library.
 * Works identically in browser previews and headless/Node renderers via seek(timeSeconds).
 */

export type MotionEaseName =
  | 'linear'
  | 'power2.out'
  | 'power3.out'
  | 'power2.inOut'
  | 'sine.inOut'
  | 'back.out'
  | 'elastic.out';

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function easeValue(t: number, ease: MotionEaseName = 'power2.out'): number {
  const x = clamp01(t);
  switch (ease) {
    case 'linear':
      return x;
    case 'power2.out':
      return 1 - (1 - x) * (1 - x);
    case 'power3.out':
      return 1 - Math.pow(1 - x, 3);
    case 'power2.inOut':
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case 'sine.inOut':
      return -(Math.cos(Math.PI * x) - 1) / 2;
    case 'back.out': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    case 'elastic.out': {
      if (x === 0 || x === 1) return x;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
    }
    default:
      return x;
  }
}

export function interpolateRange(
  timeSeconds: number,
  startSec: number,
  endSec: number,
  from: number,
  to: number,
  ease: MotionEaseName = 'power2.out'
): number {
  if (endSec <= startSec) {
    return timeSeconds >= startSec ? to : from;
  }
  const raw = (timeSeconds - startSec) / (endSec - startSec);
  const eased = easeValue(raw, ease);
  return from + (to - from) * eased;
}

export interface MotionTweenVars {
  opacity?: [number, number];
  x?: [number, number];
  y?: [number, number];
  scale?: [number, number];
  rotation?: [number, number];
  strokeProgress?: [number, number];
}

export interface MotionTrackSegment {
  targetId: string;
  startSec: number;
  durationSec: number;
  vars: MotionTweenVars;
  ease: MotionEaseName;
}

export interface EvaluatedMotionProps {
  opacity: number;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  strokeProgress: number;
  progress: number;
}

export interface MotionTimeline {
  durationSeconds: number;
  to: (
    targetId: string,
    startSec: number,
    durationSec: number,
    vars: MotionTweenVars,
    ease?: MotionEaseName
  ) => MotionTimeline;
  seek: (timeSeconds: number) => Record<string, EvaluatedMotionProps>;
  seekTarget: (targetId: string, timeSeconds: number) => EvaluatedMotionProps;
  seekFrame: (frame: number, fps?: number) => Record<string, EvaluatedMotionProps>;
}

const DEFAULT_EVALUATED_PROPS: EvaluatedMotionProps = {
  opacity: 1,
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  strokeProgress: 1,
  progress: 0,
};

/**
 * Creates a deterministic timeline whose state at any timestamp can be evaluated via `seek(timeSeconds)`.
 */
export function createMotionTimeline(durationSeconds: number): MotionTimeline {
  const segments: MotionTrackSegment[] = [];

  const timeline: MotionTimeline = {
    durationSeconds: Math.max(0.01, durationSeconds),
    to(targetId, startSec, durationSec, vars, ease = 'power2.out') {
      segments.push({
        targetId,
        startSec,
        durationSec: Math.max(0.01, durationSec),
        vars,
        ease,
      });
      return timeline;
    },
    seekTarget(targetId, timeSeconds) {
      const state: EvaluatedMotionProps = { ...DEFAULT_EVALUATED_PROPS };
      for (const seg of segments) {
        if (seg.targetId !== targetId) continue;
        const endSec = seg.startSec + seg.durationSec;
        const raw = seg.durationSec > 0 ? clamp01((timeSeconds - seg.startSec) / seg.durationSec) : 1;
        state.progress = Math.max(state.progress, raw);

        if (seg.vars.opacity) {
          state.opacity = interpolateRange(timeSeconds, seg.startSec, endSec, seg.vars.opacity[0], seg.vars.opacity[1], seg.ease);
        }
        if (seg.vars.x) {
          state.x = interpolateRange(timeSeconds, seg.startSec, endSec, seg.vars.x[0], seg.vars.x[1], seg.ease);
        }
        if (seg.vars.y) {
          state.y = interpolateRange(timeSeconds, seg.startSec, endSec, seg.vars.y[0], seg.vars.y[1], seg.ease);
        }
        if (seg.vars.scale) {
          state.scale = interpolateRange(timeSeconds, seg.startSec, endSec, seg.vars.scale[0], seg.vars.scale[1], seg.ease);
        }
        if (seg.vars.rotation) {
          state.rotation = interpolateRange(timeSeconds, seg.startSec, endSec, seg.vars.rotation[0], seg.vars.rotation[1], seg.ease);
        }
        if (seg.vars.strokeProgress) {
          state.strokeProgress = interpolateRange(timeSeconds, seg.startSec, endSec, seg.vars.strokeProgress[0], seg.vars.strokeProgress[1], seg.ease);
        }
      }
      return state;
    },
    seek(timeSeconds) {
      const targetIds = new Set(segments.map((s) => s.targetId));
      const result: Record<string, EvaluatedMotionProps> = {};
      for (const id of targetIds) {
        result[id] = timeline.seekTarget(id, timeSeconds);
      }
      return result;
    },
    seekFrame(frame, fps = 30) {
      return timeline.seek(Math.max(0, frame) / Math.max(1, fps));
    },
  };

  return timeline;
}

export interface KineticWordState {
  isActive: boolean;
  isPast: boolean;
  opacity: number;
  scale: number;
  translateY: number;
}

/**
 * Deterministic word-level kinetic caption evaluator shared across 16:9 and 9:16 studios.
 */
export function computeKineticWordState(
  wordStartSec: number,
  wordEndSec: number,
  currentTimeSec: number,
  animationStyle: 'mrbeast' | 'handwriting' | 'bouncy' | 'smooth' | 'capsule' | 'decodingyt' = 'smooth'
): KineticWordState {
  const isActive = currentTimeSec >= wordStartSec && currentTimeSec <= wordEndSec;
  const localT = clamp01((currentTimeSec - wordStartSec) / Math.max(0.08, Math.min(0.22, wordEndSec - wordStartSec || 0.15)));

  if (currentTimeSec < wordStartSec) {
    return {
      isActive: false,
      isPast: false,
      opacity: animationStyle === 'smooth' ? 0.55 : 0.35,
      scale: 0.96,
      translateY: animationStyle === 'smooth' ? 4 : 8,
    };
  }

  if (isActive) {
    const ease: MotionEaseName =
      animationStyle === 'bouncy' || animationStyle === 'mrbeast' ? 'back.out' : 'power3.out';
    const eased = easeValue(localT, ease);
    const peakScale = animationStyle === 'mrbeast' ? 1.16 : animationStyle === 'bouncy' ? 1.12 : 1.06;
    return {
      isActive: true,
      isPast: false,
      opacity: 1,
      scale: 0.96 + (peakScale - 0.96) * eased,
      translateY: (1 - eased) * 6,
    };
  }

  return {
    isActive: false,
    isPast: true,
    opacity: 0.92,
    scale: 1,
    translateY: 0,
  };
}
