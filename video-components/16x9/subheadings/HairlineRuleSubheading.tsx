import React from 'react';
import { interpolate } from '@/services/engine/runtime';
import { useVideoDesignSystem } from '@/video-components/16x9/designSystem';
import { headingSpring } from '@/video-components/16x9/shared/headingMotion';
import type { SubheadingProps } from '@/video-components/16x9/subheadings/types';

/**
 * 3. HairlineRuleSubheading
 * Supporting role: Expanding 1px horizontal rule paired with crisp supporting copy.
 */
export function HairlineRuleSubheading({
  text,
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  durationSec,
  fontSize = 28,
  className = '',
  style = {},
}: SubheadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const ruleGrow = headingSpring(ds.localFrame, ds.fps, 2, 'snappy');
  const textFade = headingSpring(ds.localFrame, ds.fps, 7, 'smooth');

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: '18px',
        ...style,
      }}
    >
      <div
        style={{
          width: '48px',
          height: '2px',
          backgroundColor: ds.surface.borderStrong,
          transform: `scaleX(${ruleGrow})`,
          transformOrigin: 'left center',
          flexShrink: 0,
        }}
      />
      <div
        style={{
          fontFamily: bodyFont,
          fontSize: `${fontSize}px`,
          fontWeight: 600,
          lineHeight: 1.35,
          color: ds.surface.textSecondary,
          opacity: textFade,
          transform: `translateX(${interpolate(textFade, [0, 1], [12, 0])}px)`,
        }}
      >
        {text}
      </div>
    </div>
  );
}
