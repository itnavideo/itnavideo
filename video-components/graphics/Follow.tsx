import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type FollowStyleId =
  | 'instagram-follow'
  | 'tiktok-card'
  | 'minimal-handle'
  | 'creator-pill';

export interface FollowProps {
  handle?: string;
  platformLabel?: string;
  ctaLabel?: string;
  variant?: FollowStyleId;
  accentColor?: string;
  fontFamily?: string;
  sceneFrame?: number;
}

export function Follow({
  handle = '@itnavideo',
  platformLabel = 'Follow for more',
  ctaLabel = 'Follow',
  variant = 'creator-pill',
  accentColor = '#EA580C',
  fontFamily = 'Inter, "Plus Jakarta Sans", sans-serif',
  sceneFrame,
}: FollowProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 14, mass: 0.75, stiffness: 175 } });

  if (variant === 'instagram-follow') {
    return (
      <div
        style={{
          opacity: p,
          transform: `translateY(${interpolate(p, [0, 1], [18, 0]).toFixed(1)}px)`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 14,
          padding: '10px 20px',
          borderRadius: 999,
          background: 'linear-gradient(90deg, #F58529 0%, #DD2A7B 55%, #8134AF 100%)',
          color: '#FFFFFF',
          fontFamily,
          boxShadow: '0 14px 30px rgba(221, 42, 123, 0.32)',
        }}
      >
        <span style={{ fontSize: 17, fontWeight: 800 }}>{handle}</span>
        <span style={{ padding: '5px 14px', borderRadius: 999, backgroundColor: '#FFFFFF', color: '#0F172A', fontSize: 14, fontWeight: 900 }}>
          {ctaLabel}
        </span>
      </div>
    );
  }

  if (variant === 'tiktok-card') {
    return (
      <div
        style={{
          opacity: p,
          transform: `scale(${interpolate(p, [0, 1], [0.88, 1]).toFixed(4)})`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 22px',
          borderRadius: 18,
          backgroundColor: '#09090B',
          border: '1.5px solid rgba(255,255,255,0.16)',
          color: '#FFFFFF',
          fontFamily,
        }}
      >
        <div>
          <div style={{ fontSize: 17, fontWeight: 800 }}>{handle}</div>
          <div style={{ fontSize: 12, color: '#A1A1AA', fontWeight: 600 }}>{platformLabel}</div>
        </div>
        <span style={{ padding: '7px 16px', borderRadius: 10, backgroundColor: '#FE2C55', color: '#FFFFFF', fontSize: 14, fontWeight: 900 }}>
          + {ctaLabel}
        </span>
      </div>
    );
  }

  if (variant === 'minimal-handle') {
    return (
      <div
        style={{
          opacity: p,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 18px',
          borderRadius: 999,
          backgroundColor: 'rgba(15, 23, 42, 0.84)',
          border: '1px solid rgba(255,255,255,0.14)',
          color: '#FFFFFF',
          fontFamily,
          fontSize: 16,
          fontWeight: 700,
        }}
      >
        <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: accentColor }} />
        <span>{handle}</span>
      </div>
    );
  }

  // Default: creator-pill
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [16, 0]).toFixed(1)}px)`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14,
        padding: '10px 22px',
        borderRadius: 999,
        backgroundColor: '#FFFFFF',
        border: '1.5px solid rgba(15,23,42,0.12)',
        boxShadow: '0 14px 32px rgba(15,23,42,0.14)',
        fontFamily,
      }}
    >
      <span style={{ color: '#0F172A', fontSize: 17, fontWeight: 800 }}>{handle}</span>
      <span style={{ padding: '6px 16px', borderRadius: 999, backgroundColor: accentColor, color: '#FFFFFF', fontSize: 14, fontWeight: 800 }}>
        {ctaLabel}
      </span>
    </div>
  );
}

export const FOLLOW_CATALOG: Array<{
  id: string;
  variant: FollowStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'cta:follow-creator-pill', variant: 'creator-pill', label: 'Creator Follow Pill', description: 'Clean white follow pill with accent CTA', intents: ['cta'] },
  { id: 'cta:follow-instagram', variant: 'instagram-follow', label: 'Instagram Follow Pill', description: 'Gradient Instagram follow CTA badge', intents: ['cta'] },
  { id: 'cta:follow-tiktok', variant: 'tiktok-card', label: 'TikTok / Shorts Follow Card', description: 'Dark creator card with + Follow button', intents: ['cta'] },
  { id: 'cta:follow-handle', variant: 'minimal-handle', label: 'Minimal Creator Handle', description: 'Subtle floating @handle pill', intents: ['cta', 'editorial'] },
];

let registered = false;

export function registerUnifiedFollow(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<FollowProps>[] =>
    FOLLOW_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'graphic',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        handle: req.headingText || '@itnavideo',
        variant: entry.variant,
        accentColor: req.runtime?.palette?.accent || '#EA580C',
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: Follow,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<FollowProps>[]);
}

registerUnifiedFollow();
