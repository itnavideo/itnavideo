import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { frameProgress, headingSpring, resolveTextAlignFlex } from '@/Visual Library/engine/16x9/shared/headingMotion';
import { computeAdaptiveHeadingSize } from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 5. OutlineToFillHeading
 * Composition: Dual-layer stacked text — hollow stroke outline underneath, solid fill above.
 * Animation: Outline scales in first, then solid fill wipes across via diagonal clipPath.
 */
export function OutlineToFillHeading({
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
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 84);

  const outlinePop = headingSpring(ds.localFrame, ds.fps, 0, 'snappy');
  const fillWipe = frameProgress(ds.localFrame, 10, 26);
  const rightInset = interpolate(fillWipe, [0, 1], [100, 0]);
  const strokeColor = ds.surface.isDark ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.45)';

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        maxWidth,
        textAlign,
        fontFamily: headingFont,
        fontSize: `${size}px`,
        fontWeight: 900,
        lineHeight: 1.08,
        letterSpacing: '-0.03em',
        opacity: outlinePop,
        transform: `scale(${interpolate(outlinePop, [0, 1], [0.95, 1])})`,
        ...style,
      }}
    >
      {/* Hollow stroke base */}
      <span
        style={{
          color: 'transparent',
          WebkitTextStroke: `2.5px ${strokeColor}`,
          display: 'block',
        }}
      >
        {text}
      </span>

      {/* Solid fill wipe overlay */}
      <span
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          color: ds.surface.textPrimary,
          clipPath: `inset(0 ${rightInset}% 0 0)`,
          display: 'block',
        }}
      >
        {text}
      </span>
    </div>
  );
}
