import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { headingSpring, resolveTextAlignFlex } from '@/Visual Library/engine/16x9/shared/headingMotion';
import { computeAdaptiveHeadingSize } from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 11. KineticSkewHeading
 * Composition: High-energy bold display headline for fast hook/fact punches.
 * Animation: Horizontal velocity slam (translateX -90px -> 0) with skewX(-14deg -> 0deg) settle.
 */
export function KineticSkewHeading({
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
  const { textAlign } = resolveTextAlignFlex(align);
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 82);

  const slam = headingSpring(ds.localFrame, ds.fps, 0, 'snappy');
  const translateX = interpolate(slam, [0, 1], [-90, 0]);
  const skewX = interpolate(slam, [0, 1], [-14, 0]);

  return (
    <div
      className={className}
      style={{
        maxWidth,
        textAlign,
        fontFamily: headingFont,
        fontSize: `${size}px`,
        fontWeight: 900,
        lineHeight: 1.08,
        letterSpacing: '-0.03em',
        color: ds.surface.textPrimary,
        opacity: interpolate(slam, [0, 0.3, 1], [0, 1, 1]),
        transform: `translateX(${translateX}px) skewX(${skewX}deg)`,
        transformOrigin: 'left center',
        ...style,
      }}
    >
      {text}
    </div>
  );
}
