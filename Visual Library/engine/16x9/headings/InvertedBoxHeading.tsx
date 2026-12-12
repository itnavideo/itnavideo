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
 * 10. InvertedBoxHeading
 * Composition: High-contrast solid block punch behind the key phrase with inverse text color.
 * Animation: Surrounding text slides in softly while the solid block snaps in with scale(0.8 -> 1).
 */
export function InvertedBoxHeading({
  text,
  highlightWords,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'coral',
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
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 76);

  const baseFade = headingSpring(ds.localFrame, ds.fps, 0, 'smooth');
  const boxPunch = headingSpring(ds.localFrame, ds.fps, 6, 'heavy');
  const segments = splitHeadingByHighlight(text, highlightWords, true);

  return (
    <div
      className={className}
      style={{
        maxWidth,
        textAlign,
        fontFamily: headingFont,
        fontSize: `${size}px`,
        fontWeight: 900,
        lineHeight: 1.2,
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
                opacity: baseFade,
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
              backgroundColor: accent.solid,
              color: accent.textOnSolid,
              padding: '6px 22px',
              margin: '0 4px',
              borderRadius: '10px',
              opacity: boxPunch,
              transform: `scale(${interpolate(boxPunch, [0, 1], [0.78, 1])})`,
              transformOrigin: 'center center',
            }}
          >
            {seg.text}
          </span>
        );
      })}
    </div>
  );
}
