import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type BadgePillStyleId =
  | 'verified-stamp'
  | 'breaking-pill'
  | 'vs-badge'
  | 'chapter-tag'
  | 'stat-delta-pill'
  | 'cta-pill';

export interface BadgesAndPillsProps {
  label: string;
  variant?: BadgePillStyleId;
  accentColor?: string;
  fontFamily?: string;
  sceneFrame?: number;
}

export function BadgesAndPills({
  label = 'FEATURED',
  variant = 'chapter-tag',
  accentColor = '#EA580C',
  fontFamily = 'Inter, "Plus Jakarta Sans", sans-serif',
  sceneFrame,
}: BadgesAndPillsProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 14, mass: 0.7, stiffness: 185 } });

  if (variant === 'vs-badge') {
    return (
      <div
        style={{
          transform: `scale(${interpolate(p, [0, 1], [0.5, 1]).toFixed(4)})`,
          opacity: p,
          width: 76,
          height: 76,
          borderRadius: 999,
          background: 'linear-gradient(135deg, #EA580C 0%, #D97706 100%)',
          color: '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily,
          fontSize: 28,
          fontWeight: 900,
          boxShadow: '0 12px 30px rgba(234, 88, 12, 0.35)',
          border: '3px solid #FFFFFF',
        }}
      >
        {label || 'VS'}
      </div>
    );
  }

  if (variant === 'verified-stamp') {
    return (
      <div
        style={{
          transform: `scale(${interpolate(p, [0, 1], [1.45, 1]).toFixed(4)}) rotate(-4deg)`,
          opacity: p,
          padding: '8px 20px',
          borderRadius: 10,
          border: `3px solid ${accentColor}`,
          color: accentColor,
          fontFamily,
          fontSize: 20,
          fontWeight: 900,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          display: 'inline-block',
        }}
      >
        ✓ {label}
      </div>
    );
  }

  if (variant === 'breaking-pill') {
    return (
      <div
        style={{
          opacity: p,
          transform: `translateY(${interpolate(p, [0, 1], [-10, 0]).toFixed(1)}px)`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 18px',
          borderRadius: 999,
          backgroundColor: '#DC2626',
          color: '#FFFFFF',
          fontFamily,
          fontSize: 15,
          fontWeight: 800,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        }}
      >
        <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
        <span>{label}</span>
      </div>
    );
  }

  if (variant === 'stat-delta-pill') {
    return (
      <div
        style={{
          opacity: p,
          transform: `scale(${interpolate(p, [0, 1], [0.85, 1]).toFixed(4)})`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 16px',
          borderRadius: 999,
          backgroundColor: '#05966920',
          border: '1.5px solid #059669',
          color: '#059669',
          fontFamily,
          fontSize: 18,
          fontWeight: 800,
        }}
      >
        <span>↗</span>
        <span>{label}</span>
      </div>
    );
  }

  if (variant === 'cta-pill') {
    return (
      <div
        style={{
          opacity: p,
          transform: `scale(${interpolate(p, [0, 1], [0.9, 1]).toFixed(4)})`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 28px',
          borderRadius: 999,
          background: `linear-gradient(90deg, ${accentColor} 0%, #D97706 100%)`,
          color: '#FFFFFF',
          fontFamily,
          fontSize: 20,
          fontWeight: 800,
          boxShadow: '0 10px 28px rgba(234, 88, 12, 0.3)',
        }}
      >
        <span>{label}</span>
        <span>→</span>
      </div>
    );
  }

  // Default: chapter-tag
  return (
    <div
      style={{
        opacity: p,
        display: 'inline-flex',
        alignItems: 'center',
        padding: '6px 16px',
        borderRadius: 999,
        backgroundColor: `${accentColor}18`,
        border: `1px solid ${accentColor}55`,
        color: accentColor,
        fontFamily,
        fontSize: 15,
        fontWeight: 800,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
      }}
    >
      {label}
    </div>
  );
}

export const BADGE_PILL_CATALOG: Array<{
  id: string;
  variant: BadgePillStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'badge:verified-stamp', variant: 'verified-stamp', label: 'Verified Stamp', description: 'Tilted bordered stamp badge', intents: ['hook', 'comparison'] },
  { id: 'badge:breaking-pill', variant: 'breaking-pill', label: 'Breaking Live Pill', description: 'High-contrast red live indicator pill', intents: ['hook', 'story'] },
  { id: 'badge:vs-badge', variant: 'vs-badge', label: 'VS Battle Badge', description: 'Circular versus badge for comparisons', intents: ['comparison'] },
  { id: 'badge:chapter-tag', variant: 'chapter-tag', label: 'Chapter Tag Pill', description: 'Subtle tinted chapter/section label', intents: ['chapter', 'editorial'] },
  { id: 'badge:stat-delta-pill', variant: 'stat-delta-pill', label: 'Growth Delta Pill', description: 'Emerald upward metric delta badge', intents: ['stat', 'metric'] },
  { id: 'badge:cta-pill', variant: 'cta-pill', label: 'Action CTA Pill', description: 'Gradient call-to-action button pill', intents: ['cta', 'hook'] },
];

let registered = false;

export function registerUnifiedBadgesAndPills(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<BadgesAndPillsProps>[] =>
    BADGE_PILL_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'graphic',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        label: req.headingText || 'FEATURED',
        variant: entry.variant,
        accentColor: req.runtime?.palette?.accent || '#EA580C',
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: BadgesAndPills,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<BadgesAndPillsProps>[]);
}

registerUnifiedBadgesAndPills();
