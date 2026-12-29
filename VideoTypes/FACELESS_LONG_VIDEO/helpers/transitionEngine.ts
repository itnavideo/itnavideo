import type React from 'react';
import { lerp as interpolate } from '../engine/nativePrimitives';
import { MOTION_CURVES, computeShutterBlurPx } from '../config/designSystem';
import type { DynamicTransitionEvent } from '../layers/overlays/MultiLayerTransitionOverlay';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';

export function getSceneTiming(
  sc: SceneBlueprintItem | undefined,
  idx: number,
  fps: number,
  sceneCount: number,
  durationSeconds: number
) {
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const safeDurationSec = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 60;
  const totalVideoFrames = Math.max(1, Math.round(safeDurationSec * safeFps));
  const safeIdx = Number.isFinite(idx) && idx >= 0 ? Math.floor(idx) : 0;
  const safeSceneCount = Number.isFinite(sceneCount) && sceneCount > 0 ? Math.floor(sceneCount) : 1;

  // 1. Explicit frame timing (validate post-rounding and clamp to composition total frames)
  const rawExplicitStart = (sc as any)?.visualStartFrame;
  const rawExplicitEnd = (sc as any)?.visualEndFrame;
  if (
    rawExplicitStart !== undefined &&
    rawExplicitStart !== null &&
    rawExplicitEnd !== undefined &&
    rawExplicitEnd !== null
  ) {
    const expStartNum = Number(rawExplicitStart);
    const expEndNum = Number(rawExplicitEnd);
    if (Number.isFinite(expStartNum) && Number.isFinite(expEndNum)) {
      const startFrame = Math.max(0, Math.min(totalVideoFrames - 1, Math.round(expStartNum)));
      const endFrame = Math.min(totalVideoFrames, Math.round(expEndNum));
      if (endFrame > startFrame) {
        return {
          startSec: startFrame / safeFps,
          endSec: endFrame / safeFps,
          startFrame,
          endFrame,
          totalFrames: Math.max(1, endFrame - startFrame),
        };
      }
    }
  }

  // 2. Fallback narration/duration timing (validated & clamped to [0, totalVideoFrames])
  const rawStartSec = Number(
    sc?.narrationSegment?.startSeconds ?? (sc?.narrationSegment as any)?.start ?? safeIdx * 5
  );
  const startSec = Number.isFinite(rawStartSec) && rawStartSec >= 0 ? Math.min(safeDurationSec, rawStartSec) : 0;

  const rawSceneDur = Number(sc?.duration);
  const safeSceneDur = Number.isFinite(rawSceneDur) && rawSceneDur > 0 ? rawSceneDur : 5;
  const fallbackEnd = startSec + safeSceneDur;

  const rawEndNum = Number(
    sc?.narrationSegment?.endSeconds ?? (sc?.narrationSegment as any)?.end ?? fallbackEnd
  );
  const candidateEndSec =
    Number.isFinite(rawEndNum) && rawEndNum > startSec ? rawEndNum : fallbackEnd;

  const clampedEndSec =
    safeIdx === safeSceneCount - 1 && safeDurationSec > candidateEndSec
      ? safeDurationSec
      : Math.min(safeDurationSec, candidateEndSec);

  const startFrame = Math.max(0, Math.min(totalVideoFrames - 1, Math.round(startSec * safeFps)));
  const endFrame = Math.min(
    totalVideoFrames,
    Math.max(startFrame + 1, Math.round(clampedEndSec * safeFps))
  );

  return {
    startSec: startFrame / safeFps,
    endSec: endFrame / safeFps,
    startFrame,
    endFrame,
    totalFrames: Math.max(1, endFrame - startFrame),
  };
}

export function normalizeTransitionKey(raw?: string): string {
  const norm = String(raw || '').toLowerCase().trim();
  if (!norm) return '';
  if (norm === 'hard-cut' || norm === 'cut' || norm === 'standard-cut') return 'cut';
  if (norm === 'jump-cut' || norm === 'jump_cut' || norm === 'jump') return 'jump-cut';
  if (norm === 'match-cut' || norm === 'match_cut' || norm === 'match') return 'match-cut';
  if (norm === 'action-cut' || norm === 'action_cut' || norm === 'cut-on-action') return 'action-cut';
  if (norm === 'cross-cut' || norm === 'cross_cut' || norm === 'parallel-cut') return 'cross-cut';
  if (norm === 'smash-cut' || norm === 'smash_cut' || norm === 'smash') return 'smash-cut';
  if (norm === 'slide-push' || norm === 'slide' || norm === 'wipe') return 'slide-push';
  if (norm === 'zoom-whip' || norm === 'zoom' || norm === 'zoom_blur') return 'zoom-whip';
  if (norm === 'whip-pan' || norm === 'whip' || norm === 'whip_pan') return 'whip-pan';
  if (norm === 'zoom-through') return 'zoom-through';
  if (norm === 'blur-dissolve') return 'blur-dissolve';
  if (norm === 'glitch-cut') return 'glitch-cut';
  if (norm === 'flash-cut') return 'flash-cut';
  if (norm === 'iris-circle') return 'iris-circle';
  if (norm === 'fade_to_black' || norm === 'dip_to_black') return 'fade_to_black';
  if (norm === 'crossfade' || norm === 'dissolve') return 'crossfade';
  return norm;
}

export interface TransitionPairResult {
  incoming: React.CSSProperties;
  outgoing: React.CSSProperties;
  isFadeToBlack: boolean;
  blackOverlayOpacity: number;
}

export function computeTransitionPair(params: {
  transitionType: string;
  currentFramesSinceSceneStart: number;
  framesUntilSceneEnd: number;
  currentSceneIdx: number;
  sceneCount: number;
  pacingMult: number;
  transitionOverlapFrames: number;
  motionBlurShutterAngle: number;
}): TransitionPairResult {
  const {
    transitionType,
    currentFramesSinceSceneStart,
    framesUntilSceneEnd,
    currentSceneIdx,
    sceneCount,
    pacingMult,
    transitionOverlapFrames,
    motionBlurShutterAngle,
  } = params;

  const safePacingMult =
    Number.isFinite(pacingMult) && pacingMult > 0 ? Math.min(3, Math.max(0.25, pacingMult)) : 1.0;
  const safeOverlapFrames =
    Number.isFinite(transitionOverlapFrames) && transitionOverlapFrames >= 0
      ? Math.round(transitionOverlapFrames)
      : 0;
  const safeFramesSinceStart = Number.isFinite(currentFramesSinceSceneStart)
    ? Math.max(0, currentFramesSinceSceneStart)
    : 0;
  const safeFramesUntilEnd = Number.isFinite(framesUntilSceneEnd)
    ? Math.max(0, framesUntilSceneEnd)
    : 0;
  const safeShutterAngle = Number.isFinite(motionBlurShutterAngle)
    ? Math.max(0, Math.min(360, motionBlurShutterAngle))
    : 180;

  const f = (baseFrames: number) => Math.max(4, Math.round(baseFrames * safePacingMult));
  const isLastScene = currentSceneIdx >= Math.max(1, sceneCount) - 1;
  const outroFade =
    isLastScene && safeFramesUntilEnd < 10
      ? interpolate(safeFramesUntilEnd, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 1;

  const dur = Math.max(1, safeOverlapFrames > 0 ? safeOverlapFrames : f(12));
  const tIn = Math.min(1, safeFramesSinceStart / dur);
  const outOpacityHold = interpolate(tIn, [0, 0.35, 1], [1, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.easeInQuad,
  });

  if (transitionType === 'intro-zoom') {
    const scaleVal = interpolate(safeFramesSinceStart, [0, f(12)], [1.08, 1.0], {
      extrapolateRight: 'clamp',
      easing: MOTION_CURVES.easeOutExpo,
    });
    const op = interpolate(safeFramesSinceStart, [0, f(8)], [0, 1], {
      extrapolateRight: 'clamp',
      easing: MOTION_CURVES.easeOutExpo,
    });
    const introBlur = computeShutterBlurPx((1 - Math.min(1, safeFramesSinceStart / f(12))) * 8, safeShutterAngle, 5);
    return {
      incoming: { opacity: op * outroFade, transform: `scale(${scaleVal})`, filter: introBlur > 0 ? `blur(${introBlur}px)` : 'none' },
      outgoing: { opacity: 0 },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'cut') {
    return {
      incoming: { opacity: outroFade, transform: 'none', filter: 'none' },
      outgoing: { opacity: 0 },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'jump-cut') {
    const jumpScale = currentSceneIdx % 2 === 1 ? 1.12 : 1.0;
    return {
      incoming: {
        opacity: outroFade,
        transform: jumpScale !== 1.0 ? `scale(${jumpScale})` : 'none',
        transformOrigin: '50% 38%',
        filter: 'none',
      },
      outgoing: { opacity: 0 },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'match-cut') {
    const inScale = interpolate(tIn, [0, 1], [0.94, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
    const outScale = interpolate(tIn, [0, 1], [1.0, 1.08], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
    const inOp = interpolate(tIn, [0, 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    return {
      incoming: { opacity: inOp * outroFade, transform: `scale(${inScale})`, transformOrigin: '50% 38%', filter: 'none' },
      outgoing: { opacity: outOpacityHold, transform: `scale(${outScale})`, transformOrigin: '50% 38%', filter: 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'action-cut') {
    const inY = interpolate(tIn, [0, 1], [18, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const outY = interpolate(tIn, [0, 1], [0, -18], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const inScale = interpolate(tIn, [0, 1], [1.04, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const outScale = interpolate(tIn, [0, 1], [1.0, 0.97], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const actionBlur = computeShutterBlurPx(Math.abs(inY) * 0.4, safeShutterAngle, 5);
    const inOp = interpolate(tIn, [0, 0.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    return {
      incoming: { opacity: inOp * outroFade, transform: `translateY(${inY}px) scale(${inScale})`, filter: actionBlur > 0 ? `blur(${actionBlur}px)` : 'none' },
      outgoing: { opacity: outOpacityHold, transform: `translateY(${outY}px) scale(${outScale})`, filter: actionBlur > 0 ? `blur(${actionBlur}px)` : 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'cross-cut') {
    const dir = currentSceneIdx % 2 === 0 ? 1 : -1;
    const inX = interpolate(tIn, [0, 1], [dir * 22, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const outX = interpolate(tIn, [0, 1], [0, -dir * 22], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const inOp = interpolate(tIn, [0, 0.55], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    return {
      incoming: { opacity: inOp * outroFade, transform: `translateX(${inX}%)`, filter: 'none' },
      outgoing: { opacity: outOpacityHold, transform: `translateX(${outX}%)`, filter: 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'smash-cut') {
    const isImpactFrame = safeFramesSinceStart < 3;
    const smashScale = isImpactFrame
      ? interpolate(safeFramesSinceStart, [0, 3], [1.06, 1.0], { extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo })
      : 1.0;
    return {
      incoming: {
        opacity: outroFade,
        transform: smashScale !== 1.0 ? `scale(${smashScale})` : 'none',
        filter: isImpactFrame ? 'contrast(1.12)' : 'none',
      },
      outgoing: { opacity: 0 },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'slide-push') {
    const slideInX = interpolate(tIn, [0, 1], [34, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const slideOutX = interpolate(tIn, [0, 1], [0, -34], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const inScale = interpolate(tIn, [0, 1], [0.96, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const outScale = interpolate(tIn, [0, 1], [1, 0.94], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const inOp = interpolate(tIn, [0, 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const inShutterBlur = computeShutterBlurPx(Math.abs(slideInX) * 0.45, safeShutterAngle, 8);
    const outShutterBlur = computeShutterBlurPx(Math.abs(slideOutX) * 0.45, safeShutterAngle, 8);
    return {
      incoming: { opacity: inOp * outroFade, transform: `translateX(${slideInX}%) scale(${inScale})`, filter: inShutterBlur > 0 ? `blur(${inShutterBlur}px)` : 'none' },
      outgoing: { opacity: outOpacityHold, transform: `translateX(${slideOutX}%) scale(${outScale})`, filter: outShutterBlur > 0 ? `blur(${outShutterBlur}px)` : 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'whip-pan') {
    const whipInX = interpolate(tIn, [0, 1], [65, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const whipOutX = interpolate(tIn, [0, 1], [0, -65], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const inBlur = interpolate(tIn, [0, 0.5, 1], [14, 5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const outBlur = interpolate(tIn, [0, 0.6, 1], [0, 10, 16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const inOp = interpolate(tIn, [0, 0.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    return {
      incoming: { opacity: inOp * outroFade, transform: `translateX(${whipInX}%)`, filter: inBlur > 0.2 ? `blur(${inBlur}px)` : 'none' },
      outgoing: { opacity: outOpacityHold, transform: `translateX(${whipOutX}%)`, filter: outBlur > 0.2 ? `blur(${outBlur}px)` : 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'zoom-whip' || transitionType === 'zoom-through') {
    const isThrough = transitionType === 'zoom-through';
    const inScale = interpolate(tIn, [0, 1], [isThrough ? 0.80 : 1.18, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const outScale = interpolate(tIn, [0, 1], [1.0, isThrough ? 1.24 : 0.88], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const inBlur = interpolate(tIn, [0, 0.65, 1], [10, 3, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const outBlur = interpolate(tIn, [0, 1], [0, 10], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
    const inOp = interpolate(tIn, [0, 0.65], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    return {
      incoming: { opacity: inOp * outroFade, transform: `scale(${inScale})`, filter: inBlur > 0.2 ? `blur(${inBlur}px)` : 'none' },
      outgoing: { opacity: outOpacityHold, transform: `scale(${outScale})`, filter: outBlur > 0.2 ? `blur(${outBlur}px)` : 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'blur-dissolve') {
    const inBlur = interpolate(tIn, [0, 1], [16, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
    const outBlur = interpolate(tIn, [0, 1], [0, 16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
    const inOp = interpolate(tIn, [0, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    return {
      incoming: { opacity: inOp * outroFade, transform: 'none', filter: inBlur > 0.2 ? `blur(${inBlur}px)` : 'none' },
      outgoing: { opacity: outOpacityHold, transform: 'none', filter: outBlur > 0.2 ? `blur(${outBlur}px)` : 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'glitch-cut') {
    const sliceOffset = safeFramesSinceStart < 4 ? (safeFramesSinceStart % 2 === 0 ? 18 : -18) : 0;
    return {
      incoming: { opacity: (safeFramesSinceStart < 2 ? 0 : 1) * outroFade, transform: sliceOffset ? `translateX(${sliceOffset}px)` : 'none', filter: 'none' },
      outgoing: { opacity: safeFramesSinceStart < 4 ? 1 - tIn : 0, transform: sliceOffset ? `translateX(${-sliceOffset}px)` : 'none', filter: 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'flash-cut') {
    return {
      incoming: { opacity: interpolate(tIn, [0.25, 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo }) * outroFade, transform: 'none', filter: 'none' },
      outgoing: { opacity: interpolate(tIn, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad }), transform: 'none', filter: 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'iris-circle') {
    const radiusPct = interpolate(tIn, [0, 1], [0, 150], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
    return {
      incoming: { opacity: outroFade, clipPath: `circle(${radiusPct}% at 50% 50%)`, transform: 'none', filter: 'none' },
      outgoing: { opacity: 1 - tIn * 0.25, transform: 'none', filter: 'none' },
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }

  if (transitionType === 'fade_to_black') {
    const blackOpacity = interpolate(tIn, [0, 0.45, 1], [0.85, 0.95, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
    const op = interpolate(tIn, [0.35, 0.95], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    return {
      incoming: { opacity: op * outroFade, transform: 'none', filter: 'none' },
      outgoing: { opacity: interpolate(tIn, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad }), transform: 'none', filter: 'none' },
      isFadeToBlack: true,
      blackOverlayOpacity: blackOpacity,
    };
  }

  const dissolveOp = interpolate(tIn, [0, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
  const dissolveInScale = interpolate(tIn, [0, 1], [1.03, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
  const dissolveOutScale = interpolate(tIn, [0, 1], [1.0, 0.985], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
  return {
    incoming: { opacity: dissolveOp * outroFade, transform: `scale(${dissolveInScale})`, filter: 'none' },
    outgoing: { opacity: outOpacityHold, transform: `scale(${dissolveOutScale})`, filter: 'none' },
    isFadeToBlack: false,
    blackOverlayOpacity: 0,
  };
}

export function buildResolvedTransitionEvents(
  transitionEvents: DynamicTransitionEvent[] | undefined,
  transitionType: string,
  sceneBlueprint: SceneBlueprintItem[],
  fps: number,
  durationSeconds: number,
  transitionFrames = 10
): DynamicTransitionEvent[] {
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const safeDurationSec = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 60;

  if (Array.isArray(transitionEvents) && transitionEvents.length > 0) {
    return transitionEvents
      .filter((ev) => {
        if (!ev || !ev.type) return false;
        const trig = Number(ev.triggerSeconds);
        const dur = Number(ev.durationSeconds);
        return (
          Number.isFinite(trig) &&
          trig >= 0 &&
          trig < safeDurationSec &&
          Number.isFinite(dur) &&
          dur > 0
        );
      })
      .map((ev, idx) => {
        const trig = Number(ev.triggerSeconds);
        const maxDur = Math.max(0.05, safeDurationSec - trig);
        return {
          ...ev,
          id: ev.id || `tr-${idx}`,
          triggerSeconds: trig,
          durationSeconds: Math.min(maxDur, Math.min(3, Number(ev.durationSeconds))),
        };
      })
      .sort((a, b) => a.triggerSeconds - b.triggerSeconds);
  }

  if (transitionType === 'cut' || !Array.isArray(sceneBlueprint) || sceneBlueprint.length <= 1) return [];
  const overlayKind: DynamicTransitionEvent['type'] | null =
    transitionType === 'whip-pan'
      ? 'whip-pan-left'
      : transitionType === 'zoom-whip' || transitionType === 'zoom-through'
        ? 'zoom-snap'
        : transitionType === 'glitch-cut'
          ? 'glitch-cut'
          : transitionType === 'flash-cut'
            ? 'white-flash'
            : transitionType === 'film-burn' || transitionType === 'slow-shutter' || transitionType === 'vibrant-film'
              ? transitionType
              : null;
  if (!overlayKind) return [];

  const safeTransitionFrames = Math.max(4, Math.min(Math.round(safeFps * 2), Math.round(transitionFrames)));
  const frameBasedDurationSec = Number((safeTransitionFrames / safeFps).toFixed(4));

  return sceneBlueprint.slice(1).map((sc, idx) => {
    const timing = getSceneTiming(sc, idx + 1, safeFps, sceneBlueprint.length, safeDurationSec);
    const alternatedType: DynamicTransitionEvent['type'] =
      overlayKind === 'whip-pan-left' && idx % 2 === 1 ? 'whip-pan-right' : overlayKind;
    return {
      id: `auto-tr-${idx + 1}`,
      type: alternatedType,
      triggerSeconds: timing.startSec,
      durationSeconds: Math.min(frameBasedDurationSec, Math.max(0.05, safeDurationSec - timing.startSec)),
    };
  });
}
