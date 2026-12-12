import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { headingSpring, resolveTextAlignFlex } from '@/Visual Library/engine/16x9/shared/headingMotion';
import {
  computeAdaptiveHeadingSize,
  splitIntoBalancedLines,
} from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 2. MaskLineRevealHeading
 * Composition: Multi-line stacked editorial title with tight leading.
 * Animation: Each line rises from behind an overflow:hidden curtain (translateY 115% -> 0).
 */
export function MaskLineRevealHeading({
  text,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  durationSec,
  align = 'left',
  fontSize,
  maxWidth = 1400,
  className = '',
  style = {},
}: MainHeadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const { alignItems, textAlign } = resolveTextAlignFlex(align);
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 80);
  const lines = splitIntoBalancedLines(text, 4);

  return (
    <div
      className={className}
      style={{
        maxWidth,
        display: 'flex',
        flexDirection: 'column',
        alignItems,
        textAlign,
        gap: '6px',
        ...style,
      }}
    >
      {lines.map((line, idx) => {
        const p = headingSpring(ds.localFrame, ds.fps, idx * 6, 'smooth');
        const yPct = interpolate(p, [0, 1], [115, 0]);
        return (
          <div
            key={idx}
            style={{
              overflow: 'hidden',
              paddingBottom: '6px',
            }}
          >
            <div
              style={{
                fontFamily: headingFont,
                fontSize: `${size}px`,
                fontWeight: 900,
                lineHeight: 1.06,
                letterSpacing: '-0.03em',
                color: ds.surface.textPrimary,
                transform: `translateY(${yPct}%)`,
                opacity: interpolate(p, [0, 0.25, 1], [0, 1, 1]),
              }}
            >
              {line}
            </div>
          </div>
        );
      })}
    </div>
  );
}
