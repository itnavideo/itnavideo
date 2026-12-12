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
 * 1. EditorialMarkerHeading
 * Composition: Hero headline with a slanted highlighter tape behind the key phrase.
 * Animation: Headline pops in with snappy spring, then marker tape sweeps L->R (scaleX 0->1).
 */
export function EditorialMarkerHeading({
  text,
  highlightWords,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'yellow',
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

  const textEntrance = headingSpring(ds.localFrame, ds.fps, 0, 'snappy');
  const sweepProgress = headingSpring(ds.localFrame, ds.fps, 9, 'snappy');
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
        lineHeight: 1.12,
        letterSpacing: '-0.025em',
        color: ds.surface.textPrimary,
        opacity: textEntrance,
        transform: `scale(${interpolate(textEntrance, [0, 1], [0.94, 1])})`,
        transformOrigin: align === 'center' ? 'center center' : 'left center',
        ...style,
      }}
    >
      {segments.map((seg, i) => {
        if (!seg.isHighlighted) {
          return <span key={i}>{seg.text}</span>;
        }
        return (
          <span
            key={i}
            style={{
              position: 'relative',
              display: 'inline-block',
              padding: '0 14px',
              margin: '0 2px',
              color: sweepProgress > 0.45 ? accent.textOnSolid : ds.surface.textPrimary,
              zIndex: 1,
            }}
          >
            <span
              style={{
                position: 'absolute',
                inset: '6% -2px 2% -2px',
                backgroundColor: accent.solid,
                borderRadius: '8px',
                transform: `scaleX(${sweepProgress}) rotate(-1.2deg)`,
                transformOrigin: 'left center',
                zIndex: -1,
              }}
            />
            {seg.text}
          </span>
        );
      })}
    </div>
  );
}
