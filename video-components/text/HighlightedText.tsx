import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type HighlightStyleId =
  | 'marker-tape'
  | 'svg-underline'
  | 'hand-circle'
  | 'inverted-box'
  | 'gradient-text'
  | 'soft-glow';

export interface HighlightedTextProps {
  text: string;
  variant?: HighlightStyleId;
  accentColor?: string;
  textColor?: string;
  sceneFrame?: number;
  delayFrames?: number;
  fontFamily?: string;
  fontSize?: number;
}

/**
 * Reusable inline highlighted text & marker strokes for 16:9 & 9:16 videos.
 */
export function HighlightedText({
  text,
  variant = 'marker-tape',
  accentColor = '#FACC15',
  textColor = '#0F172A',
  sceneFrame,
  delayFrames = 4,
  fontFamily,
  fontSize,
}: HighlightedTextProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 16, mass: 0.75, stiffness: 160 } });

  const baseStyle: React.CSSProperties = {
    position: 'relative',
    display: 'inline-block',
    fontFamily,
    fontSize,
    fontWeight: 800,
    lineHeight: 1.15,
  };

  if (variant === 'inverted-box') {
    const scaleX = interpolate(p, [0, 1], [0, 1]);
    return (
      <span style={{ ...baseStyle, padding: '2px 12px', color: '#FFFFFF' }}>
        <span
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: accentColor === '#FACC15' ? '#EA580C' : accentColor,
            borderRadius: 8,
            transform: `scaleX(${scaleX.toFixed(4)})`,
            transformOrigin: 'left center',
            zIndex: 0,
          }}
        />
        <span style={{ position: 'relative', zIndex: 1 }}>{text}</span>
      </span>
    );
  }

  if (variant === 'gradient-text') {
    return (
      <span
        style={{
          ...baseStyle,
          background: 'linear-gradient(90deg, #EA580C 0%, #F59E0B 50%, #EC4899 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          opacity: p,
        }}
      >
        {text}
      </span>
    );
  }

  if (variant === 'soft-glow') {
    return (
      <span
        style={{
          ...baseStyle,
          color: accentColor,
          textShadow: `0 0 ${Math.round(p * 14)}px ${accentColor}55`,
          opacity: p,
        }}
      >
        {text}
      </span>
    );
  }

  if (variant === 'svg-underline') {
    const dashOffset = interpolate(p, [0, 1], [220, 0]);
    return (
      <span style={{ ...baseStyle, color: textColor }}>
        <span>{text}</span>
        <svg
          viewBox="0 0 200 16"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: -6,
            width: '100%',
            height: 12,
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          <path
            d="M 2 10 Q 100 2 198 11"
            fill="none"
            stroke={accentColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="220"
            strokeDashoffset={dashOffset}
          />
        </svg>
      </span>
    );
  }

  if (variant === 'hand-circle') {
    const dashOffset = interpolate(p, [0, 1], [460, 0]);
    return (
      <span style={{ ...baseStyle, padding: '2px 14px', color: textColor }}>
        <span>{text}</span>
        <svg
          viewBox="0 0 220 80"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: '-10% -6%',
            width: '112%',
            height: '120%',
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          <ellipse
            cx="110"
            cy="40"
            rx="102"
            ry="32"
            fill="none"
            stroke={accentColor}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="460"
            strokeDashoffset={dashOffset}
          />
        </svg>
      </span>
    );
  }

  // Default: marker-tape
  const widthPct = interpolate(p, [0, 1], [0, 104]);
  return (
    <span style={{ ...baseStyle, padding: '0 6px', color: textColor }}>
      <span
        style={{
          position: 'absolute',
          left: '-2%',
          bottom: '8%',
          height: '44%',
          width: `${widthPct.toFixed(1)}%`,
          backgroundColor: accentColor,
          opacity: 0.72,
          borderRadius: 6,
          zIndex: 0,
        }}
      />
      <span style={{ position: 'relative', zIndex: 1 }}>{text}</span>
    </span>
  );
}

export const HIGHLIGHT_STYLE_CATALOG: Array<{
  id: string;
  variant: HighlightStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'highlight:marker-tape', variant: 'marker-tape', label: 'Marker Tape Sweep', description: 'Highlighter marker swipe behind keyword', intents: ['hook', 'editorial'] },
  { id: 'highlight:svg-underline', variant: 'svg-underline', label: 'SVG Brush Underline', description: 'Animated hand-drawn underline stroke', intents: ['concept', 'hook'] },
  { id: 'highlight:hand-circle', variant: 'hand-circle', label: 'Hand-Drawn Circle', description: 'Animated marker loop around keyword', intents: ['stat', 'hook'] },
  { id: 'highlight:inverted-box', variant: 'inverted-box', label: 'Inverted Contrast Box', description: 'Solid punch-in contrast box behind text', intents: ['hook', 'comparison'] },
  { id: 'highlight:gradient-text', variant: 'gradient-text', label: 'Gradient Emphasis', description: 'Warm orange-to-pink gradient text fill', intents: ['hook', 'cta'] },
  { id: 'highlight:soft-glow', variant: 'soft-glow', label: 'Subtle Accent Glow', description: 'Clean restrained accent glow highlight', intents: ['tech', 'stat'] },
];

let registered = false;

export function registerUnifiedHighlightedText(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<HighlightedTextProps>[] =>
    HIGHLIGHT_STYLE_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'text',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        text: req.headingText || '',
        variant: entry.variant,
        accentColor: req.runtime?.palette?.accent || '#EA580C',
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: HighlightedText,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<HighlightedTextProps>[]);
}

registerUnifiedHighlightedText();
