import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AssetPaletteInput } from '../engine/types';

export type CinematicPhotoEffect =
  | 'zoom'
  | 'pan'
  | 'parallax'
  | 'focus-zoom'
  | 'mask-iris'
  | 'mask-diagonal'
  | 'wipe-left'
  | 'wipe-up'
  | 'match-cut'
  | 'crossfade';

export interface CinematicPhotoProps {
  src: string;
  previousSrc?: string;
  effect?: CinematicPhotoEffect;
  focusPoint?: { x: number; y: number };
  caption?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  durationSec?: number;
  borderRadius?: number;
}

export function CinematicPhotoFrame({
  src,
  previousSrc,
  effect = 'zoom',
  focusPoint = { x: 50, y: 45 },
  palette,
  sceneFrame,
  durationSec = 5,
  borderRadius = 22,
}: CinematicPhotoProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const progress = Math.min(1, Math.max(0, frame / totalFrames));
  const isDark = palette?.isDark !== false;

  const enter = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config: { damping: 16, mass: 0.85, stiffness: 135 },
  });

  const transitionProgress = spring({
    frame,
    fps,
    config: { damping: 18, mass: 0.75, stiffness: 160 },
  });

  // 1. Base camera transforms per effect
  let scale = interpolate(progress, [0, 1], [1.0, 1.09]);
  let translateX = 0;
  let translateY = 0;
  let blurPx = 0;
  let clipPath: string | undefined;

  switch (effect) {
    case 'pan': {
      scale = 1.08;
      translateX = interpolate(progress, [0, 1], [-2.5, 2.5]);
      translateY = interpolate(progress, [0, 1], [0.8, -0.8]);
      break;
    }
    case 'parallax': {
      scale = interpolate(progress, [0, 1], [1.05, 1.1]);
      translateX = interpolate(progress, [0, 1], [2.0, -2.0]);
      translateY = interpolate(progress, [0, 1], [-1.0, 1.0]);
      break;
    }
    case 'focus-zoom': {
      const rack = spring({
        frame,
        fps,
        config: { damping: 16, mass: 0.85, stiffness: 125 },
      });
      scale = interpolate(rack, [0, 1], [1.1, 1.02]) + progress * 0.03;
      blurPx = interpolate(rack, [0, 0.75, 1], [4, 0.6, 0], { extrapolateRight: 'clamp' });
      break;
    }
    case 'mask-iris': {
      const radius = interpolate(enter, [0, 1], [8, 90]);
      clipPath = `circle(${radius.toFixed(1)}% at ${focusPoint.x}% ${focusPoint.y}%)`;
      scale = interpolate(progress, [0, 1], [1.04, 1.1]);
      break;
    }
    case 'mask-diagonal': {
      const reveal = interpolate(enter, [0, 1], [0, 130]);
      const p1 = Math.min(100, reveal).toFixed(1);
      const p2 = Math.max(0, Math.min(100, reveal - 25)).toFixed(1);
      clipPath = `polygon(0% 0%, ${p1}% 0%, ${p2}% 100%, 0% 100%)`;
      scale = 1.08;
      break;
    }
    case 'wipe-left': {
      const rightInset = interpolate(enter, [0, 1], [100, 0]);
      clipPath = `inset(0% ${rightInset.toFixed(1)}% 0% 0% round ${borderRadius}px)`;
      scale = interpolate(progress, [0, 1], [1.05, 1.0]);
      break;
    }
    case 'wipe-up': {
      const topInset = interpolate(enter, [0, 1], [100, 0]);
      clipPath = `inset(${topInset.toFixed(1)}% 0% 0% 0% round ${borderRadius}px)`;
      scale = interpolate(progress, [0, 1], [1.06, 1.01]);
      break;
    }
    case 'match-cut': {
      const snap = spring({
        frame,
        fps,
        config: { damping: 14, mass: 0.7, stiffness: 185 },
      });
      scale = interpolate(snap, [0, 1], [1.22, 1.02]) + progress * 0.03;
      break;
    }
    case 'crossfade':
    case 'zoom':
    default: {
      scale = interpolate(progress, [0, 1], [1.0, 1.09]);
      break;
    }
  }

  const origin = `${focusPoint.x}% ${focusPoint.y}%`;
  const fgTransform = `translate(${translateX.toFixed(2)}%, ${translateY.toFixed(2)}%) scale(${scale.toFixed(4)})`;
  const bgParallaxTransform = `translate(${(-translateX * 0.55).toFixed(2)}%, ${(-translateY * 0.55).toFixed(2)}%) scale(1.22)`;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: `${borderRadius}px`,
        overflow: 'hidden',
        border: isDark ? '1.5px solid rgba(255,255,255,0.14)' : '1.5px solid rgba(15,23,42,0.12)',
        boxShadow: isDark ? '0 24px 60px rgba(0,0,0,0.45)' : '0 20px 50px rgba(15,23,42,0.14)',
        opacity: previousSrc ? 1 : enter,
        clipPath,
      }}
    >
      {/* Parallax depth plate when parallax effect is active */}
      {effect === 'parallax' && (
        <Img
          src={src}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'blur(14px) brightness(0.6)',
            transform: bgParallaxTransform,
            transformOrigin: origin,
          }}
        />
      )}

      {/* Outgoing image for crossfade / match-cut / wipe transitions */}
      {previousSrc && transitionProgress < 0.99 && (
        <Img
          src={previousSrc}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 1 - transitionProgress,
            transform: `scale(${interpolate(transitionProgress, [0, 1], [1.04, 1.12])})`,
            transformOrigin: origin,
          }}
        />
      )}

      {/* Active foreground photo */}
      <Img
        src={src}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: previousSrc ? transitionProgress : 1,
          transform: fgTransform,
          transformOrigin: origin,
          filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
        }}
      />
    </div>
  );
}
