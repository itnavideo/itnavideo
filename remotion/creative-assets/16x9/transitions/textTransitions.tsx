import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { type AssetManifest16x9, register16x9Assets } from '../register16x9';

export interface TextTransitionProps {
  children: React.ReactNode;
  sceneFrame?: number;
  durationSec?: number;
}

/**
 * Smooth slide + fade entrance and reverse exit over the final 300ms.
 */
export function SlideFadeTextTransition({
  children,
  sceneFrame,
  durationSec = 5,
}: TextTransitionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const exitFrames = Math.max(6, Math.round(0.3 * fps));

  const enterOpacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitOpacity = interpolate(
    frame,
    [totalFrames - exitFrames, totalFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const exitY = interpolate(
    frame,
    [totalFrames - exitFrames, totalFrames],
    [0, -18],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <div
      style={{
        opacity: Math.min(enterOpacity, exitOpacity),
        transform: `translateY(${exitY}px)`,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Clean clip-path wipe transition for text blocks (wipe in -> reverse wipe out).
 */
export function MaskWipeTextTransition({
  children,
  sceneFrame,
  durationSec = 5,
}: TextTransitionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const exitFrames = Math.max(6, Math.round(0.3 * fps));

  const enterRightInset = interpolate(frame, [0, 14], [100, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitLeftInset = interpolate(
    frame,
    [totalFrames - exitFrames, totalFrames],
    [0, 100],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <div
      style={{
        clipPath: `inset(0 ${enterRightInset}% 0 ${exitLeftInset}%)`,
      }}
    >
      {children}
    </div>
  );
}

let registered = false;

export function register16x9TextTransitions(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<TextTransitionProps>[] = [
    {
      id: 'transition:text-slide-fade',
      category: 'transition',
      label: 'Slide & Fade Text Transition',
      description: 'Clean 300ms exit fade/slide wrapper for text scenes',
      intents: ['hook', 'chapter', 'concept', 'editorial'],
      visualWeight: 'light',
      component: SlideFadeTextTransition,
    },
    {
      id: 'transition:text-mask-wipe',
      category: 'transition',
      label: 'Mask Wipe Text Transition',
      description: 'Clip-path horizontal wipe in and out for text blocks',
      intents: ['tech', 'chapter', 'comparison'],
      visualWeight: 'light',
      component: MaskWipeTextTransition,
    },
  ];

  register16x9Assets<TextTransitionProps>(manifests);
}

register16x9TextTransitions();
