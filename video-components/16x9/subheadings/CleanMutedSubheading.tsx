import React from 'react';
import { interpolate } from '@/services/engine/runtime';
import { useVideoDesignSystem } from '@/video-components/16x9/designSystem';
import { headingSpring, resolveTextAlignFlex } from '@/video-components/16x9/shared/headingMotion';
import type { SubheadingProps } from '@/video-components/16x9/subheadings/types';

/**
 * 1. CleanMutedSubheading
 * Supporting role: Quiet, legible secondary text that never competes with the hero heading.
 */
export function CleanMutedSubheading({
  text,
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  durationSec,
  align = 'left',
  fontSize = 34,
  className = '',
  style = {},
}: SubheadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const { textAlign } = resolveTextAlignFlex(align);
  const p = headingSpring(ds.localFrame, ds.fps, 6, 'smooth');

  return (
    <div
      className={className}
      style={{
        fontFamily: bodyFont,
        fontSize: `${fontSize}px`,
        fontWeight: 500,
        lineHeight: 1.4,
        textAlign,
        color: ds.surface.textSecondary,
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [12, 0])}px)`,
        ...style,
      }}
    >
      {text}
    </div>
  );
}
