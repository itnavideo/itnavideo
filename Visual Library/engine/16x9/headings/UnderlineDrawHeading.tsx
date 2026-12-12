import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { frameProgress, headingSpring, resolveTextAlignFlex } from '@/Visual Library/engine/16x9/shared/headingMotion';
import {
  computeAdaptiveHeadingSize,
  resolveHeadingAccent,
  splitHeadingByHighlight,
} from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 8. UnderlineDrawHeading
 * Composition: Clean editorial title with an organic SVG stroke underline beneath the key word.
 * Animation: Text fades/settles cleanly, then SVG path draws left-to-right via strokeDashoffset.
 */
export function UnderlineDrawHeading({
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

  const textFade = headingSpring(ds.localFrame, ds.fps, 0, 'smooth');
  const draw = frameProgress(ds.localFrame, 10, 26);
  const dashOffset = interpolate(draw, [0, 1], [320, 0]);
  const segments = splitHeadingByHighlight(text, highlightWords, true);

  return (
    <div
      className={className}
      style={{
        maxWidth,
        textAlign,
        fontFamily: headingFont,
        fontSize: `${size}px`,
        fontWeight: 800,
        lineHeight: 1.18,
        letterSpacing: '-0.02em',
        color: ds.surface.textPrimary,
        opacity: textFade,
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
              paddingBottom: '10px',
            }}
          >
            {seg.text}
            <svg
              viewBox="0 0 300 18"
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                left: 0,
                bottom: 0,
                width: '100%',
                height: '14px',
                overflow: 'visible',
              }}
            >
              <path
                d="M 2 12 Q 150 2 298 10"
                fill="none"
                stroke={accent.solid}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="320"
                strokeDashoffset={dashOffset}
              />
            </svg>
          </span>
        );
      })}
    </div>
  );
}
