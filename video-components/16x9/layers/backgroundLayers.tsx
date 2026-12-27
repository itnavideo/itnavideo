import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import type { AssetPaletteInput } from '@/video-components/core/types';
import { type AssetManifest16x9, register16x9Assets } from '../register16x9';

export interface BackgroundLayerProps {
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  durationSec?: number;
}

export function MovingGridLayer({ palette, sceneFrame, durationSec = 5 }: BackgroundLayerProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(30, Math.round(durationSec * fps));
  const offset = interpolate(frame, [0, totalFrames], [0, 64]);
  const isDark = palette?.isDark !== false;
  const line = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
        backgroundSize: '64px 64px',
        backgroundPosition: `${offset}px ${offset * 0.5}px`,
      }}
    />
  );
}

export function AmbientGlowLayer({ palette, sceneFrame }: BackgroundLayerProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const accent = palette?.accent || '#EA580C';
  const driftX = Math.sin((frame / fps) * 0.7) * 60;
  const driftY = Math.cos((frame / fps) * 0.5) * 40;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          width: '720px',
          height: '720px',
          left: '18%',
          top: '12%',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accent}24 0%, transparent 70%)`,
          transform: `translate(${driftX}px, ${driftY}px)`,
          filter: 'blur(40px)',
        }}
      />
    </div>
  );
}

export function AnimatedShapesLayer({ palette, sceneFrame }: BackgroundLayerProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const isDark = palette?.isDark !== false;
  const stroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const t = frame / fps;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          width: '140px',
          height: '140px',
          left: '8%',
          top: '18%',
          borderRadius: '28px',
          border: `2px solid ${stroke}`,
          transform: `translateY(${Math.sin(t * 1.1) * 18}px) rotate(${t * 10}deg)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: '96px',
          height: '96px',
          right: '10%',
          bottom: '20%',
          borderRadius: '50%',
          border: `2px solid ${stroke}`,
          transform: `translateY(${Math.cos(t * 0.9) * 16}px)`,
        }}
      />
    </div>
  );
}

let registered = false;

export function register16x9BackgroundLayers(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<BackgroundLayerProps>[] = [
    { id: 'layer:moving-grid', category: 'layer', label: 'Moving Grid Layer', description: 'Subtle panning 64px architectural grid background', intents: ['tech', 'stat', 'concept'], visualWeight: 'light', component: MovingGridLayer },
    { id: 'layer:ambient-glow', category: 'layer', label: 'Ambient Glow Orbs', description: 'Drifting soft radial accent glow background', intents: ['hook', 'story', 'editorial'], visualWeight: 'light', component: AmbientGlowLayer },
    { id: 'layer:animated-shapes', category: 'layer', label: 'Animated Geometric Shapes', description: 'Low-contrast floating geometric shapes layer', intents: ['concept', 'process', 'story'], visualWeight: 'light', component: AnimatedShapesLayer },
  ];

  register16x9Assets<BackgroundLayerProps>(manifests);
}

register16x9BackgroundLayers();
