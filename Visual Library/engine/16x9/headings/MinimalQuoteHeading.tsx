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
 * 12. MinimalQuoteHeading
 * Composition: Oversized editorial quotation mark + indented statement + optional source attribution.
 * Animation: Quote glyph scales/rotates in, statement reveals softly, attribution fades in last.
 */
export function MinimalQuoteHeading({
  text,
  attribution,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'indigo',
  sceneFrame,
  durationSec,
  fontSize,
  maxWidth = 1320,
  className = '',
  style = {},
}: MainHeadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 64);

  const markSpring = headingSpring(ds.localFrame, ds.fps, 0, 'snappy');
  const bodySpring = headingSpring(ds.localFrame, ds.fps, 6, 'smooth');
  const attrSpring = headingSpring(ds.localFrame, ds.fps, 14, 'smooth');

  return (
    <div
      className={className}
      style={{
        maxWidth,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '18px',
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: headingFont,
          fontSize: `${Math.round(size * 1.6)}px`,
          fontWeight: 900,
          lineHeight: 0.65,
          color: accent.solid,
          opacity: markSpring,
          transform: `scale(${interpolate(markSpring, [0, 1], [0.6, 1])}) rotate(${interpolate(markSpring, [0, 1], [-12, 0])}deg)`,
          transformOrigin: 'left bottom',
          userSelect: 'none',
        }}
      >
        &ldquo;
      </div>

      <div
        style={{
          fontFamily: headingFont,
          fontSize: `${size}px`,
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: '-0.015em',
          color: ds.surface.textPrimary,
          opacity: bodySpring,
          transform: `translateY(${interpolate(bodySpring, [0, 1], [22, 0])}px)`,
        }}
      >
        {text}
      </div>

      {attribution ? (
        <div
          style={{
            fontFamily: headingFont,
            fontSize: `${Math.round(size * 0.42)}px`,
            fontWeight: 600,
            letterSpacing: '0.04em',
            color: ds.surface.textMuted,
            opacity: attrSpring,
            transform: `translateX(${interpolate(attrSpring, [0, 1], [-16, 0])}px)`,
          }}
        >
          &mdash; {attribution}
        </div>
      ) : null}
    </div>
  );
}
