import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { headingSpring, resolveTextAlignFlex } from '@/Visual Library/engine/16x9/shared/headingMotion';
import {
  computeAdaptiveHeadingSize,
  resolveHeadingAccent,
  splitHeadingByHighlight,
} from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 4. SplitWeightHeading
 * Composition: Typographic contrast pairing thin/light words (300) with an ultra-bold (900) focal word.
 * Animation: Light words fade in softly; heavy keyword punches in with scale(1.2 -> 1) spring.
 */
export function SplitWeightHeading({
  text,
  highlightWords,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'indigo',
  sceneFrame,
  durationSec,
  align = 'left',
  fontSize,
  maxWidth = 1400,
  className = '',
  style = {},
}: MainHeadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const { textAlign } = resolveTextAlignFlex(align);
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 78);

  const lightFade = headingSpring(ds.localFrame, ds.fps, 0, 'smooth');
  const boldPunch = headingSpring(ds.localFrame, ds.fps, 7, 'heavy');
  const segments = splitHeadingByHighlight(text, highlightWords, true);

  return (
    <div
      className={className}
      style={{
        maxWidth,
        textAlign,
        fontFamily: headingFont,
        fontSize: `${size}px`,
        lineHeight: 1.14,
        letterSpacing: '-0.025em',
        color: ds.surface.textPrimary,
        ...style,
      }}
    >
      {segments.map((seg, i) => {
        if (!seg.isHighlighted) {
          return (
            <span
              key={i}
              style={{
                fontWeight: 300,
                opacity: interpolate(lightFade, [0, 1], [0, 0.88]),
              }}
            >
              {seg.text}
            </span>
          );
        }
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              fontWeight: 900,
              color: accent.solid,
              opacity: boldPunch,
              transform: `scale(${interpolate(boldPunch, [0, 1], [1.22, 1])})`,
              transformOrigin: 'center bottom',
            }}
          >
            {seg.text}
          </span>
        );
      })}
    </div>
  );
}
