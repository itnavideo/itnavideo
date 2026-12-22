import { clamp01, easeValue, interpolateRange } from '../core/motionTimeline';
import type {
  ThreeCameraPose,
  ThreeCameraPreset,
  ThreeDeviceMockupKind,
  ThreeTransformState,
} from './types';

/**
 * Deterministic 3D camera motion evaluator compatible with seek(timeSeconds).
 * Adjusts base distance cleanly for 16:9 widescreen vs 9:16 vertical framing.
 */
export function evaluate3DCameraPreset(
  preset: ThreeCameraPreset,
  timeSeconds: number,
  durationSeconds = 5,
  aspectRatio: '16:9' | '9:16' = '16:9'
): ThreeCameraPose {
  const dur = Math.max(0.1, durationSeconds);
  const t = clamp01(timeSeconds / dur);
  const eased = easeValue(t, 'sine.inOut');
  const baseZ = aspectRatio === '9:16' ? 5.6 : 4.2;

  switch (preset) {
    case 'dolly-push':
      return {
        position: {
          x: interpolateRange(timeSeconds, 0, dur, -0.25, 0.15, 'power2.out'),
          y: interpolateRange(timeSeconds, 0, dur, 0.2, 0.05, 'power2.out'),
          z: interpolateRange(timeSeconds, 0, dur, baseZ + 0.9, baseZ - 0.65, 'power2.out'),
        },
        lookAt: { x: 0, y: 0, z: 0 },
        fov: aspectRatio === '9:16' ? 48 : 42,
      };
    case 'pan-sweep':
      return {
        position: {
          x: interpolateRange(timeSeconds, 0, dur, -1.1, 1.1, 'sine.inOut'),
          y: 0.18,
          z: baseZ,
        },
        lookAt: {
          x: interpolateRange(timeSeconds, 0, dur, -0.2, 0.2, 'sine.inOut'),
          y: 0,
          z: 0,
        },
        fov: aspectRatio === '9:16' ? 48 : 42,
      };
    case 'hero-tilt':
      return {
        position: {
          x: Math.sin(eased * Math.PI * 0.5) * 0.6,
          y: interpolateRange(timeSeconds, 0, dur, -0.4, 0.45, 'power3.out'),
          z: baseZ - 0.25 * eased,
        },
        lookAt: { x: 0, y: 0, z: 0 },
        fov: aspectRatio === '9:16' ? 46 : 40,
      };
    case 'gentle-orbit':
    default: {
      const angle = (eased - 0.5) * 0.42;
      return {
        position: {
          x: Math.sin(angle) * baseZ,
          y: 0.22 + Math.sin(eased * Math.PI) * 0.15,
          z: Math.cos(angle) * baseZ,
        },
        lookAt: { x: 0, y: 0, z: 0 },
        fov: aspectRatio === '9:16' ? 48 : 42,
      };
    }
  }
}

/**
 * Deterministic 3D floating perspective card transform at `timeSeconds`.
 */
export function evaluate3DCardTransform(
  timeSeconds: number,
  startSec = 0,
  durationSec = 5
): ThreeTransformState {
  const enterEnd = startSec + Math.min(0.8, durationSec * 0.35);
  const floatPhase = Math.max(0, timeSeconds - startSec) * 1.4;

  return {
    position: {
      x: 0,
      y: interpolateRange(timeSeconds, startSec, enterEnd, -0.45, 0, 'power3.out') + Math.sin(floatPhase) * 0.06,
      z: 0,
    },
    rotation: {
      x: interpolateRange(timeSeconds, startSec, enterEnd, 0.25, 0.04, 'power2.out'),
      y: interpolateRange(timeSeconds, startSec, enterEnd, -0.35, 0.08, 'power2.out') + Math.cos(floatPhase * 0.7) * 0.05,
      z: 0,
    },
    scale: interpolateRange(timeSeconds, startSec, enterEnd, 0.86, 1, 'back.out'),
    opacity: interpolateRange(timeSeconds, startSec, startSec + 0.35, 0, 1, 'power2.out'),
  };
}

/**
 * Deterministic 3D device showcase mockup transform and dimensions.
 */
export function evaluate3DMockupTransform(
  mockupKind: ThreeDeviceMockupKind,
  timeSeconds: number,
  durationSeconds = 5,
  aspectRatio: '16:9' | '9:16' = '16:9'
): { transform: ThreeTransformState; bodyWidth: number; bodyHeight: number; depth: number } {
  const enterEnd = Math.min(0.9, durationSeconds * 0.35);
  const baseScale = aspectRatio === '9:16' ? 0.88 : 1;
  const floatPhase = Math.max(0, timeSeconds) * 1.1;

  const dims =
    mockupKind === 'phone'
      ? { bodyWidth: 1.25, bodyHeight: 2.35, depth: 0.12 }
      : mockupKind === 'tablet'
        ? { bodyWidth: 2.0, bodyHeight: 2.6, depth: 0.12 }
        : { bodyWidth: 3.1, bodyHeight: 1.9, depth: 0.14 };

  return {
    ...dims,
    transform: {
      position: {
        x: 0,
        y: Math.sin(floatPhase) * 0.05,
        z: 0,
      },
      rotation: {
        x: interpolateRange(timeSeconds, 0, enterEnd, 0.3, 0.06, 'power3.out'),
        y: interpolateRange(timeSeconds, 0, enterEnd, -0.5, -0.14, 'power3.out') + Math.sin(floatPhase * 0.6) * 0.06,
        z: 0,
      },
      scale: interpolateRange(timeSeconds, 0, enterEnd, 0.85 * baseScale, baseScale, 'back.out'),
      opacity: interpolateRange(timeSeconds, 0, 0.35, 0, 1, 'power2.out'),
    },
  };
}

