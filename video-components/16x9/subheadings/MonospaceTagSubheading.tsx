import React from 'react';
import { interpolate } from '@/services/engine/runtime';
import { useVideoDesignSystem } from '@/video-components/16x9/designSystem';
import { headingSpring } from '@/video-components/16x9/shared/headingMotion';
import type { SubheadingProps } from '@/video-components/16x9/subheadings/types';

/**
 * 5. MonospaceTagSubheading
 * Supporting role: Technical "[ LABEL ]" micro-header with subtle tracking settle.
 */
export function MonospaceTagSubheading({
  text,
  bodyFont = 'JetBrains Mono, Inter, monospace',
  palette,
  sceneFrame,
  durationSec,
  fontSize = 22,
  className = '',
  style = {},
}: SubheadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const p = headingSpring(ds.localFrame, ds.fps, 2, 'snappy');
  const tracking = interpolate(p, [0, 1], [0.24, 0.14]);

  return (
    <div
      className={className}
      style={{
        fontFamily: bodyFont,
        fontSize: `${fontSize}px`,
        fontWeight: 600,
        letterSpacing: `${tracking}em`,
        textTransform: 'uppercase',
        color: ds.surface.textMuted,
        opacity: p,
        ...style,
      }}
    >
      [ {text} ]
    </div>
  );
}
