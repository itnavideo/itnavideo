import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { headingSpring } from '@/Visual Library/engine/16x9/shared/headingMotion';
import {
  computeAdaptiveHeadingSize,
  resolveHeadingAccent,
} from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 3. LeftAccentBarHeading
 * Composition: Vox-style vertical accent bar anchored beside the headline.
 * Animation: Vertical bar grows top-to-bottom (scaleY 0->1), then text wipes out horizontally via clipPath.
 */
export function LeftAccentBarHeading({
  text,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'coral',
  sceneFrame,
  durationSec,
  fontSize,
  maxWidth = 1400,
  className = '',
  style = {},
}: MainHeadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 74);

  const barGrow = headingSpring(ds.localFrame, ds.fps, 0, 'snappy');
  const wipeProgress = headingSpring(ds.localFrame, ds.fps, 6, 'smooth');
  const clipRight = interpolate(wipeProgress, [0, 1], [100, 0]);
  const slideX = interpolate(wipeProgress, [0, 1], [-28, 0]);

  return (
    <div
      className={className}
      style={{
        maxWidth,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: '28px',
        ...style,
      }}
    >
      <div
        style={{
          width: '10px',
          borderRadius: '6px',
          backgroundColor: accent.solid,
          transform: `scaleY(${barGrow})`,
          transformOrigin: 'top center',
          flexShrink: 0,
        }}
      />
      <div
        style={{
          fontFamily: headingFont,
          fontSize: `${size}px`,
          fontWeight: 800,
          lineHeight: 1.12,
          letterSpacing: '-0.02em',
          color: ds.surface.textPrimary,
          clipPath: `inset(0 ${clipRight}% 0 0)`,
          transform: `translateX(${slideX}px)`,
        }}
      >
        {text}
      </div>
    </div>
  );
}
