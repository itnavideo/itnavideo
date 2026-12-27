import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import type { AssetPaletteInput } from '@/video-components/core/types';
import { CREATIVE_FONT_STACKS } from '../../fonts/fontCatalog';
import { type AssetManifest16x9, register16x9Assets } from '../register16x9';

export interface DefinitionCalloutProps {
  term: string;
  definition: string;
  headingFont?: string;
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  maxWidth?: number;
}

export interface FloatingPointerCalloutProps {
  label: string;
  direction?: 'left' | 'right';
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
}

/**
 * Left-accented definition & key-takeaway callout box.
 */
export function DefinitionCallout({
  term,
  definition,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  maxWidth = 960,
}: DefinitionCalloutProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 16, mass: 0.8, stiffness: 145 },
  });
  const isDark = palette?.isDark !== false;
  const accent = palette?.accent || '#EA580C';

  return (
    <div
      style={{
        maxWidth,
        padding: '26px 32px',
        borderRadius: '18px',
        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
        border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.10)',
        borderLeft: `6px solid ${accent}`,
        boxShadow: isDark ? '0 20px 50px rgba(0,0,0,0.35)' : '0 16px 40px rgba(15,23,42,0.08)',
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [18, 0])}px)`,
      }}
    >
      <div
        style={{
          fontFamily: headingFont,
          fontSize: '30px',
          fontWeight: 800,
          color: accent,
          marginBottom: '8px',
        }}
      >
        {term}
      </div>
      <div
        style={{
          fontFamily: bodyFont,
          fontSize: '26px',
          fontWeight: 500,
          lineHeight: 1.4,
          color: isDark ? '#E2E8F0' : '#334155',
        }}
      >
        {definition}
      </div>
    </div>
  );
}

/**
 * Animated SVG pointer arrow + compact callout badge for highlighting visuals.
 */
export function FloatingPointerCallout({
  label,
  direction = 'left',
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
}: FloatingPointerCalloutProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const pop = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 14, mass: 0.75, stiffness: 170 },
  });
  const arrowDraw = interpolate(frame, [6, 20], [80, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const accent = palette?.accent || '#EA580C';
  const isDark = palette?.isDark !== false;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: direction === 'left' ? 'row' : 'row-reverse',
        alignItems: 'center',
        gap: '12px',
        opacity: pop,
        transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
      }}
    >
      <svg
        width="64"
        height="32"
        viewBox="0 0 64 32"
        style={{ transform: direction === 'right' ? 'scaleX(-1)' : undefined }}
      >
        <path
          d="M 60 16 Q 34 6 6 16"
          fill="none"
          stroke={accent}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="80"
          strokeDashoffset={arrowDraw}
        />
        <path
          d="M 14 10 L 4 16 L 14 22"
          fill="none"
          stroke={accent}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div
        style={{
          padding: '10px 20px',
          borderRadius: '12px',
          backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
          border: `1.5px solid ${accent}`,
          fontFamily: bodyFont,
          fontSize: '22px',
          fontWeight: 700,
          color: isDark ? '#F8FAFC' : '#0F172A',
          boxShadow: '0 10px 24px rgba(0,0,0,0.22)',
        }}
      >
        {label}
      </div>
    </div>
  );
}

const HANDWRITING_FONT_STACK = CREATIVE_FONT_STACKS.handwriting;

export interface HandwrittenAnnotationCalloutProps {
  label: string;
  direction?: 'left' | 'right';
  showArrow?: boolean;
  showHandwriting?: boolean;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
}

/**
 * Selective hand-drawn SVG arrow and/or handwriting annotation.
 * Supports handwriting-only, arrow-only, or both, positioned by the scene composer.
 */
export function HandwrittenAnnotationCallout({
  label,
  direction = 'left',
  showArrow = true,
  showHandwriting = true,
  palette,
  sceneFrame,
}: HandwrittenAnnotationCalloutProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const pop = spring({
    frame: Math.max(0, frame - 5),
    fps,
    config: { damping: 15, mass: 0.75, stiffness: 155 },
  });
  const arrowDraw = interpolate(frame, [5, 22], [110, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const accent = palette?.accent || palette?.primary || '#F59E0B';
  const isDark = palette?.isDark !== false;

  if (!showArrow && !showHandwriting) return null;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: direction === 'left' ? 'row' : 'row-reverse',
        alignItems: 'center',
        gap: '14px',
        opacity: pop,
        transform: `rotate(-1.8deg) scale(${interpolate(pop, [0, 1], [0.9, 1])})`,
      }}
    >
      {showArrow && (
        <svg
          width="84"
          height="46"
          viewBox="0 0 84 46"
          style={{ transform: direction === 'right' ? 'scaleX(-1)' : undefined, flexShrink: 0 }}
        >
          {/* Organic hand-drawn curved shaft */}
          <path
            d="M 78 32 C 56 12, 30 10, 8 24"
            fill="none"
            stroke={accent}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="110"
            strokeDashoffset={arrowDraw}
          />
          {/* Hand-sketched arrowhead */}
          <path
            d="M 18 15 C 13 19, 9 22, 6 25 C 11 26, 16 28, 21 31"
            fill="none"
            stroke={accent}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="45"
            strokeDashoffset={interpolate(frame, [14, 24], [45, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          />
        </svg>
      )}

      {showHandwriting && label && (
        <div
          style={{
            fontFamily: HANDWRITING_FONT_STACK,
            fontSize: '34px',
            fontWeight: 700,
            lineHeight: 1.15,
            color: isDark ? '#FEF3C7' : '#1E293B',
            textShadow: isDark ? '0 4px 16px rgba(0,0,0,0.45)' : 'none',
            borderBottom: `2.5px dashed ${accent}AA`,
            paddingBottom: '4px',
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
}

let registered = false;

export function register16x9TextCallouts(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<any>[] = [
    {
      id: 'callout:definition-box',
      category: 'callout',
      label: 'Definition Callout Box',
      description: 'Left-accented key takeaway or term definition card',
      intents: ['concept', 'editorial', 'context'],
      visualWeight: 'medium',
      constraints: { allowedDensities: ['minimal', 'split'] },
      component: DefinitionCallout,
    },
    {
      id: 'callout:pointer-badge',
      category: 'callout',
      label: 'Pointer Arrow Callout',
      description: 'Animated SVG arrow with compact callout label',
      intents: ['tech', 'stat', 'concept'],
      visualWeight: 'light',
      constraints: { allowedDensities: ['minimal', 'split', 'dense'] },
      component: FloatingPointerCallout,
    },
    {
      id: 'callout:handwritten-note',
      category: 'callout',
      label: 'Handwritten Note & Arrow',
      description: 'Selective handwriting font + hand-drawn SVG arrow to highlight or explain a detail',
      intents: ['concept', 'stat', 'hook'],
      visualWeight: 'light',
      constraints: { allowedDensities: ['minimal', 'split'] },
      component: HandwrittenAnnotationCallout,
    },
  ];

  register16x9Assets(manifests);
}

register16x9TextCallouts();
