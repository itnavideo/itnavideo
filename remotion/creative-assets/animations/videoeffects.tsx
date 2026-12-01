import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '../engine/types';

export type VideoEffectType =
  | 'none'
  | 'film-grain'
  | 'vignette'
  | 'light-leak'
  | 'scanlines'
  | 'chromatic-edge'
  | 'spotlight'
  | 'cinematic-grade'
  | 'warm-vintage'
  | 'cool-tech'
  | 'bloom-glow';

export interface VideoEffectProps {
  type?: VideoEffectType;
  intensity?: number; // 0 to 1
  accentColor?: string;
  children?: React.ReactNode;
}

export function FilmGrainEffect({ intensity = 0.045 }: VideoEffectProps) {
  return (
    <svg
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        opacity: intensity,
        pointerEvents: 'none',
        mixBlendMode: 'overlay',
      }}
    >
      <filter id="creative-assets-film-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#creative-assets-film-grain)" />
    </svg>
  );
}

export function VignetteEffect({ intensity = 0.38 }: VideoEffectProps) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: `radial-gradient(circle at 50% 50%, transparent 52%, rgba(0, 0, 0, ${intensity}) 100%)`,
      }}
    />
  );
}

export function LightLeakEffect({ intensity = 0.28, accentColor = '#F97316' }: VideoEffectProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const x = 15 + Math.sin(t * 0.7) * 12;
  const y = 18 + Math.cos(t * 0.5) * 10;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        mixBlendMode: 'screen',
        opacity: intensity,
        background: `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, ${accentColor} 0%, rgba(251, 191, 36, 0.35) 28%, transparent 65%)`,
      }}
    />
  );
}

export function ScanlineEffect({ intensity = 0.08 }: VideoEffectProps) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: intensity,
        backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.18) 0px, rgba(255,255,255,0.18) 1px, transparent 1px, transparent 4px)',
      }}
    />
  );
}

export function SpotlightFocusEffect({ intensity = 0.42, accentColor = 'rgba(255,255,255,0.12)' }: VideoEffectProps) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: `radial-gradient(ellipse 65% 58% at 50% 45%, ${accentColor} 0%, transparent 55%, rgba(2, 6, 23, ${intensity}) 100%)`,
      }}
    />
  );
}

export function ColorGradeFilter({ type = 'cinematic-grade', children }: VideoEffectProps) {
  let filter = 'none';
  if (type === 'cinematic-grade') filter = 'contrast(1.06) saturate(1.08)';
  if (type === 'warm-vintage') filter = 'sepia(0.18) contrast(1.04) saturate(1.1) brightness(1.02)';
  if (type === 'cool-tech') filter = 'contrast(1.08) saturate(0.95) hue-rotate(-6deg)';
  if (type === 'bloom-glow') filter = 'contrast(1.03) brightness(1.05) saturate(1.12)';

  return (
    <div style={{ width: '100%', height: '100%', filter }}>
      {children}
    </div>
  );
}

export function ChromaticEdgeEffect({ intensity = 0.25 }: VideoEffectProps) {
  const frame = useCurrentFrame();
  const pulse = interpolate(Math.sin(frame * 0.12), [-1, 1], [2, 4]) * intensity * 2;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        boxShadow: `inset ${pulse.toFixed(1)}px 0 18px rgba(239, 68, 68, 0.2), inset -${pulse.toFixed(1)}px 0 18px rgba(56, 189, 248, 0.2)`,
      }}
    />
  );
}

export function VideoEffect({ type = 'none', intensity, accentColor, children }: VideoEffectProps) {
  if (type === 'none') return <>{children}</>;
  if (type === 'cinematic-grade' || type === 'warm-vintage' || type === 'cool-tech' || type === 'bloom-glow') {
    return <ColorGradeFilter type={type}>{children}</ColorGradeFilter>;
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {children}
      {type === 'film-grain' && <FilmGrainEffect intensity={intensity} />}
      {type === 'vignette' && <VignetteEffect intensity={intensity} />}
      {type === 'light-leak' && <LightLeakEffect intensity={intensity} accentColor={accentColor} />}
      {type === 'scanlines' && <ScanlineEffect intensity={intensity} />}
      {type === 'spotlight' && <SpotlightFocusEffect intensity={intensity} accentColor={accentColor} />}
      {type === 'chromatic-edge' && <ChromaticEdgeEffect intensity={intensity} />}
    </div>
  );
}

type VideoEffectCatalogEntry = {
  id: string;
  category: 'effect';
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
  component: React.ComponentType<any>;
};

export const VIDEO_EFFECTS_CATALOG: VideoEffectCatalogEntry[] = [
  { id: 'effect:film-grain', category: 'effect', label: 'Cinema Film Grain', description: 'Subtle organic 35mm film grain overlay', intents: ['editorial', 'story'], component: FilmGrainEffect },
  { id: 'effect:vignette', category: 'effect', label: 'Soft Vignette', description: 'Edge darkening focus vignette', intents: ['story', 'hook'], component: VignetteEffect },
  { id: 'effect:light-leak', category: 'effect', label: 'Warm Light Leak', description: 'Drifting organic lens light leak', intents: ['story', 'editorial'], component: LightLeakEffect },
  { id: 'effect:scanlines', category: 'effect', label: 'Tech Scanlines', description: 'Crisp subtle CRT/HUD scanline texture', intents: ['tech', 'concept'], component: ScanlineEffect },
  { id: 'effect:spotlight', category: 'effect', label: 'Center Spotlight', description: 'Radial center focus highlight', intents: ['hook', 'stat'], component: SpotlightFocusEffect },
  { id: 'effect:chromatic-edge', category: 'effect', label: 'Chromatic Edge', description: 'Subtle RGB split edge glow', intents: ['tech', 'hook'], component: ChromaticEdgeEffect },
];

let registered = false;

export function registerUnifiedVideoEffects(): void {
  if (registered) return;
  registered = true;

  const entries16x9: AssetManifest16x9<any>[] = VIDEO_EFFECTS_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  }));
  const entries9x16: AssetManifest9x16<any>[] = VIDEO_EFFECTS_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  }));

  register16x9Assets(entries16x9);
  register9x16Assets(entries9x16);
}

registerUnifiedVideoEffects();
