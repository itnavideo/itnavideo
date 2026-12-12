import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { headingSpring } from '@/Visual Library/engine/16x9/shared/headingMotion';
import { resolveHeadingAccent } from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { SubheadingProps } from '@/Visual Library/engine/16x9/subheadings/types';

/**
 * 6. AccentDotSubheading
 * Supporting role: Small accent indicator dot + clean supporting sentence.
 */
export function AccentDotSubheading({
  text,
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'emerald',
  sceneFrame,
  durationSec,
  fontSize = 28,
  className = '',
  style = {},
}: SubheadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const dotSpring = headingSpring(ds.localFrame, ds.fps, 2, 'snappy');
  const textSpring = headingSpring(ds.localFrame, ds.fps, 6, 'smooth');

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: '14px',
        ...style,
      }}
    >
      <span
        style={{
          width: '10px',
          height: '10px',
          borderRadius: '999px',
          backgroundColor: accent.solid,
          transform: `scale(${dotSpring})`,
          flexShrink: 0,
        }}
      />
      <span
        style={{
          fontFamily: bodyFont,
          fontSize: `${fontSize}px`,
          fontWeight: 500,
          lineHeight: 1.35,
          color: ds.surface.textSecondary,
          opacity: textSpring,
          transform: `translateY(${interpolate(textSpring, [0, 1], [8, 0])}px)`,
        }}
      >
        {text}
      </span>
    </div>
  );
}
