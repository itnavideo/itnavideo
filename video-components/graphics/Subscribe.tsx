import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type SubscribeStyleId =
  | 'youtube-pill'
  | 'channel-bar'
  | 'floating-bell'
  | 'end-screen-card';

export interface SubscribeProps {
  channelName?: string;
  handle?: string;
  ctaLabel?: string;
  variant?: SubscribeStyleId;
  fontFamily?: string;
  sceneFrame?: number;
}

export function Subscribe({
  channelName = 'Itnavideo',
  handle = '@itnavideo',
  ctaLabel = 'Subscribe',
  variant = 'youtube-pill',
  fontFamily = 'Inter, "Plus Jakarta Sans", sans-serif',
  sceneFrame,
}: SubscribeProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 14, mass: 0.75, stiffness: 175 } });
  const bellRing = Math.sin(frame * 0.45) * interpolate(frame, [10, 28, 45], [0, 14, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  if (variant === 'channel-bar') {
    return (
      <div
        style={{
          opacity: p,
          transform: `translateY(${interpolate(p, [0, 1], [24, 0]).toFixed(1)}px)`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 18,
          padding: '12px 20px',
          borderRadius: 999,
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          border: '1.5px solid rgba(255,255,255,0.14)',
          boxShadow: '0 18px 40px rgba(0,0,0,0.35)',
          fontFamily,
        }}
      >
        <div style={{ width: 42, height: 42, borderRadius: 999, backgroundColor: '#EA580C', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 18 }}>
          {channelName.slice(0, 1).toUpperCase()}
        </div>
        <div style={{ textAlign: 'left' }}>
          <div style={{ color: '#FFFFFF', fontSize: 17, fontWeight: 800, lineHeight: 1.1 }}>{channelName}</div>
          <div style={{ color: '#94A3B8', fontSize: 13, fontWeight: 600 }}>{handle}</div>
        </div>
        <div style={{ marginLeft: 8, padding: '10px 20px', borderRadius: 999, backgroundColor: '#FF0000', color: '#FFFFFF', fontSize: 15, fontWeight: 800 }}>
          {ctaLabel}
        </div>
        <span style={{ display: 'inline-block', fontSize: 20, transform: `rotate(${bellRing.toFixed(1)}deg)` }}>🔔</span>
      </div>
    );
  }

  if (variant === 'floating-bell') {
    return (
      <div
        style={{
          opacity: p,
          transform: `scale(${interpolate(p, [0, 1], [0.85, 1]).toFixed(4)})`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 24px',
          borderRadius: 18,
          backgroundColor: '#FFFFFF',
          border: '1.5px solid rgba(15,23,42,0.1)',
          boxShadow: '0 16px 36px rgba(15,23,42,0.18)',
          fontFamily,
        }}
      >
        <span style={{ display: 'inline-block', fontSize: 22, transform: `rotate(${bellRing.toFixed(1)}deg)` }}>🔔</span>
        <span style={{ color: '#0F172A', fontSize: 18, fontWeight: 800 }}>Turn On Notifications</span>
      </div>
    );
  }

  if (variant === 'end-screen-card') {
    return (
      <div
        style={{
          opacity: p,
          transform: `scale(${interpolate(p, [0, 1], [0.92, 1]).toFixed(4)})`,
          padding: '28px 36px',
          borderRadius: 24,
          backgroundColor: 'rgba(15, 23, 42, 0.94)',
          border: '1.5px solid rgba(255,255,255,0.14)',
          textAlign: 'center',
          fontFamily,
          boxShadow: '0 24px 60px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ color: '#FFFFFF', fontSize: 28, fontWeight: 900 }}>{channelName}</div>
        <div style={{ color: '#94A3B8', fontSize: 16, fontWeight: 600, marginTop: 4 }}>{handle}</div>
        <div style={{ marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 10, padding: '12px 28px', borderRadius: 999, backgroundColor: '#FF0000', color: '#FFFFFF', fontSize: 18, fontWeight: 800 }}>
          <span>▶</span>
          <span>{ctaLabel}</span>
        </div>
      </div>
    );
  }

  // Default: youtube-pill
  return (
    <div
      style={{
        opacity: p,
        transform: `scale(${interpolate(p, [0, 1], [0.8, 1]).toFixed(4)})`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 26px',
        borderRadius: 999,
        backgroundColor: '#FF0000',
        color: '#FFFFFF',
        fontFamily,
        fontSize: 20,
        fontWeight: 900,
        boxShadow: '0 14px 32px rgba(255, 0, 0, 0.35)',
      }}
    >
      <span>{ctaLabel}</span>
      <span style={{ display: 'inline-block', transform: `rotate(${bellRing.toFixed(1)}deg)` }}>🔔</span>
    </div>
  );
}

export const SUBSCRIBE_CATALOG: Array<{
  id: string;
  variant: SubscribeStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'cta:subscribe-pill', variant: 'youtube-pill', label: 'YouTube Subscribe Pill', description: 'Red subscribe pill with ringing bell', intents: ['cta'] },
  { id: 'cta:subscribe-channel-bar', variant: 'channel-bar', label: 'Channel Subscribe Bar', description: 'Avatar + channel handle + subscribe CTA', intents: ['cta'] },
  { id: 'cta:subscribe-bell', variant: 'floating-bell', label: 'Notification Bell Card', description: 'Clean turn-on-notifications prompt', intents: ['cta'] },
  { id: 'cta:subscribe-endscreen', variant: 'end-screen-card', label: 'End Screen Subscribe Card', description: 'Centered YouTube end-screen CTA card', intents: ['cta'] },
];

let registered = false;

export function registerUnifiedSubscribe(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<SubscribeProps>[] =>
    SUBSCRIBE_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'graphic',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        channelName: req.headingText || 'Itnavideo',
        variant: entry.variant,
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: Subscribe,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<SubscribeProps>[]);
}

registerUnifiedSubscribe();
