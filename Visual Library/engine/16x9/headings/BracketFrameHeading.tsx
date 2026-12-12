import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { headingSpring, resolveTextAlignFlex } from '@/Visual Library/engine/16x9/shared/headingMotion';
import {
  computeAdaptiveHeadingSize,
  resolveHeadingAccent,
} from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 7. BracketFrameHeading
 * Composition: Viewfinder-style 4 corner L-brackets framing the headline.
 * Animation: Brackets start tight inward and snap outward to lock around the text as it scales up.
 */
export function BracketFrameHeading({
  text,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'sky',
  sceneFrame,
  durationSec,
  align = 'center',
  fontSize,
  maxWidth = 1360,
  className = '',
  style = {},
}: MainHeadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const { textAlign } = resolveTextAlignFlex(align);
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 74);

  const lockSpring = headingSpring(ds.localFrame, ds.fps, 0, 'snappy');
  const textSpring = headingSpring(ds.localFrame, ds.fps, 4, 'smooth');
  const bracketOffset = interpolate(lockSpring, [0, 1], [28, 0]);
  const arm = 26;
  const stroke = `4px solid ${accent.solid}`;

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        display: 'inline-block',
        maxWidth,
        padding: '32px 48px',
        ...style,
      }}
    >
      {/* Top-Left */}
      <span
        style={{
          position: 'absolute',
          top: bracketOffset,
          left: bracketOffset,
          width: arm,
          height: arm,
          borderTop: stroke,
          borderLeft: stroke,
          opacity: lockSpring,
        }}
      />
      {/* Top-Right */}
      <span
        style={{
          position: 'absolute',
          top: bracketOffset,
          right: bracketOffset,
          width: arm,
          height: arm,
          borderTop: stroke,
          borderRight: stroke,
          opacity: lockSpring,
        }}
      />
      {/* Bottom-Left */}
      <span
        style={{
          position: 'absolute',
          bottom: bracketOffset,
          left: bracketOffset,
          width: arm,
          height: arm,
          borderBottom: stroke,
          borderLeft: stroke,
          opacity: lockSpring,
        }}
      />
      {/* Bottom-Right */}
      <span
        style={{
          position: 'absolute',
          bottom: bracketOffset,
          right: bracketOffset,
          width: arm,
          height: arm,
          borderBottom: stroke,
          borderRight: stroke,
          opacity: lockSpring,
        }}
      />

      <div
        style={{
          fontFamily: headingFont,
          fontSize: `${size}px`,
          fontWeight: 900,
          lineHeight: 1.12,
          letterSpacing: '-0.02em',
          textAlign,
          color: ds.surface.textPrimary,
          opacity: textSpring,
          transform: `scale(${interpolate(textSpring, [0, 1], [0.9, 1])})`,
        }}
      >
        {text}
      </div>
    </div>
  );
}
