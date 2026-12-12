import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { headingSpring } from '@/Visual Library/engine/16x9/shared/headingMotion';
import {
  computeAdaptiveHeadingSize,
  formatIndexBadge,
  resolveHeadingAccent,
} from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 6. NumberedChapterHeading
 * Composition: Oversized tabular index ("01") + vertical hairline divider + chapter title.
 * Animation: Index drops in from top, divider grows from center, title slides in from right.
 */
export function NumberedChapterHeading({
  text,
  indexNumber,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'coral',
  sceneFrame,
  durationSec,
  fontSize,
  maxWidth = 1480,
  className = '',
  style = {},
}: MainHeadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 72);
  const badge = formatIndexBadge(indexNumber);

  const numSpring = headingSpring(ds.localFrame, ds.fps, 0, 'snappy');
  const ruleSpring = headingSpring(ds.localFrame, ds.fps, 5, 'snappy');
  const titleSpring = headingSpring(ds.localFrame, ds.fps, 9, 'smooth');

  return (
    <div
      className={className}
      style={{
        maxWidth,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: '32px',
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: headingFont,
          fontSize: `${Math.round(size * 1.15)}px`,
          fontWeight: 900,
          lineHeight: 0.95,
          fontVariantNumeric: 'tabular-nums',
          color: accent.solid,
          opacity: numSpring,
          transform: `translateY(${interpolate(numSpring, [0, 1], [-36, 0])}px)`,
          flexShrink: 0,
        }}
      >
        {badge}
      </div>

      <div
        style={{
          width: '2px',
          height: `${Math.round(size * 1.1)}px`,
          backgroundColor: ds.surface.borderStrong,
          transform: `scaleY(${ruleSpring})`,
          transformOrigin: 'center center',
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
          opacity: titleSpring,
          transform: `translateX(${interpolate(titleSpring, [0, 1], [36, 0])}px)`,
        }}
      >
        {text}
      </div>
    </div>
  );
}
