import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import type { HtmlAnimationPreset } from './types';

export interface MotionFrameContainerProps {
  children: React.ReactNode;
  preset?: HtmlAnimationPreset;
  speed?: number;
  sceneFrame?: number;
  scale?: number;
  maxWidth?: number;
  entranceDelayFrames?: number;
}

/**
 * Reusable frame-accurate animation wrapper supporting 11 motion presets:
 * fade | slide | scale | bounce | reveal | rotate | pulse | morph | float | spin | glow
 */
export const MotionFrameContainer: React.FC<MotionFrameContainerProps> = ({
  children,
  preset = 'scale',
  speed = 1,
  sceneFrame,
  scale: userScale = 1,
  maxWidth = 1360,
  entranceDelayFrames = 0,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rawFrame = sceneFrame ?? ctxFrame;
  const elapsedAfterDelay = rawFrame - Math.max(0, entranceDelayFrames);
  const f = Math.max(0, elapsedAfterDelay * Math.max(0.25, speed));

  const sp = spring({
    frame: f,
    fps,
    config: preset === 'bounce' ? { damping: 10, stiffness: 180 } : { damping: 18, stiffness: 125 },
  });

  let opacity = elapsedAfterDelay < 0 ? 0 : interpolate(f, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  let transform = `scale(${userScale})`;
  let clipPath: string | undefined;
  let filter: string | undefined;

  if (preset === 'fade') {
    opacity = interpolate(f, [0, 16], [0, 1], { extrapolateRight: 'clamp' });
  } else if (preset === 'slide') {
    const y = interpolate(sp, [0, 1], [36, 0]);
    transform = `translateY(${y}px) scale(${userScale})`;
  } else if (preset === 'scale' || preset === 'bounce') {
    const s = interpolate(sp, [0, 1], [preset === 'bounce' ? 0.82 : 0.93, 1]) * userScale;
    transform = `scale(${s})`;
  } else if (preset === 'reveal') {
    const pct = interpolate(f, [0, 18], [100, 0], { extrapolateRight: 'clamp' });
    clipPath = `inset(0 ${pct}% 0 0 round 20px)`;
  } else if (preset === 'rotate') {
    const rotX = interpolate(sp, [0, 1], [10, 0]);
    const rotY = interpolate(sp, [0, 1], [-8, 0]);
    transform = `perspective(1200px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${userScale})`;
  } else if (preset === 'pulse') {
    const p = 1 + Math.sin(f / 7) * 0.035;
    transform = `scale(${p * userScale})`;
  } else if (preset === 'float') {
    const y = Math.sin(f / 10) * 10;
    transform = `translateY(${y}px) scale(${userScale})`;
  } else if (preset === 'spin') {
    const deg = interpolate(sp, [0, 1], [-12, 0]) + Math.sin(f / 20) * 2;
    transform = `rotate(${deg}deg) scale(${userScale})`;
  } else if (preset === 'morph') {
    const sx = 1 + Math.sin(f / 11) * 0.025;
    const sy = 1 - Math.sin(f / 11) * 0.025;
    transform = `scale(${sx * userScale}, ${sy * userScale})`;
  } else if (preset === 'glow') {
    const glowPx = 12 + (Math.sin(f / 8) + 1) * 10;
    filter = `drop-shadow(0 0 ${glowPx}px rgba(234, 88, 12, 0.45))`;
  }

  return (
    <div
      style={{
        width: '100%',
        maxWidth,
        margin: '0 auto',
        opacity,
        transform,
        clipPath,
        filter,
        userSelect: 'none',
        boxSizing: 'border-box',
      }}
    >
      {children}
    </div>
  );
};
