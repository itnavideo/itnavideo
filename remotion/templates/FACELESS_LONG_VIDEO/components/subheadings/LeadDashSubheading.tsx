import React from 'react';
import { interpolate } from 'remotion';
import { useVideoDesignSystem } from '../../designSystem';
import { headingSpring } from '../shared/headingMotion';
import { resolveHeadingAccent } from '../shared/headingTypography';
import type { SubheadingProps } from './types';

/**
 * 4. LeadDashSubheading
 * Supporting role: Editorial em-dash lead-in for context lines or section subtitles.
 */
export function LeadDashSubheading({
  text,
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  accentTone = 'coral',
  sceneFrame,
  durationSec,
  fontSize = 30,
  className = '',
  style = {},
}: SubheadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const p = headingSpring(ds.localFrame, ds.fps, 6, 'smooth');

  return (
    <div
      className={className}
      style={{
        fontFamily: bodyFont,
        fontSize: `${fontSize}px`,
        fontWeight: 500,
        lineHeight: 1.4,
        color: ds.surface.textSecondary,
        opacity: p,
        transform: `translateX(${interpolate(p, [0, 1], [-14, 0])}px)`,
        ...style,
      }}
    >
      <span style={{ color: accent.solid, fontWeight: 700, marginRight: '10px' }}>
        &mdash;
      </span>
      {text}
    </div>
  );
}
