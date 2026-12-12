import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { headingSpring } from '@/Visual Library/engine/16x9/shared/headingMotion';
import { resolveHeadingAccent } from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { SubheadingProps } from '@/Visual Library/engine/16x9/subheadings/types';

/**
 * 2. EyebrowPillSubheading
 * Supporting role: Compact bordered kicker pill placed above or below a main heading.
 */
export function EyebrowPillSubheading({
  text,
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'coral',
  sceneFrame,
  durationSec,
  fontSize = 20,
  className = '',
  style = {},
}: SubheadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const p = headingSpring(ds.localFrame, ds.fps, 0, 'snappy');

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '8px 18px',
        borderRadius: '999px',
        backgroundColor: accent.SoftBg,
        border: `1.5px solid ${accent.border}`,
        fontFamily: bodyFont,
        fontSize: `${fontSize}px`,
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: accent.textOnSoft,
        opacity: p,
        transform: `scale(${interpolate(p, [0, 1], [0.9, 1])})`,
        ...style,
      }}
    >
      {text}
    </div>
  );
}
