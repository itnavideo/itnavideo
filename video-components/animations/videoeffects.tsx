import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type VideoEffectType =
  | 'none'
  | 'film-grain'
  | 'vignette'
  | 'light-leak'
  | 'scanlines'
  | 'chromatic-edge'
  | 'spotlight'
  | 'letterbox'
  | 'dot-grid'
  | 'duotone-tint'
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

export function FilmGrainEffect({ intensity = 0.32 }: VideoEffectProps) {
  return (
    <svg
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        opacity: intensity,
        pointerEvents: 'none',
        mixBlendMode: 'soft-light',
      }}
    >
      <filter id="visual-library-film-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
        {/* Gentle tonal compression so 30–40% overlay feels organic, never noisy */}
        <feComponentTransfer>
          <feFuncR type="linear" slope="0.16" intercept="0.42" />
          <feFuncG type="linear" slope="0.16" intercept="0.42" />
          <feFuncB type="linear" slope="0.16" intercept="0.42" />
        </feComponentTransfer>
      </filter>
      <rect width="100%" height="100%" filter="url(#visual-library-film-grain)" />
    </svg>
  );
}

export function PaperTextureOverlay({ intensity = 0.35 }: VideoEffectProps) {
  return (
    <svg
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        opacity: intensity,
        pointerEvents: 'none',
        mixBlendMode: 'soft-light',
      }}
    >
      <filter id="visual-library-paper-texture">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncR type="linear" slope="0.22" intercept="0.39" />
          <feFuncG type="linear" slope="0.22" intercept="0.39" />
          <feFuncB type="linear" slope="0.22" intercept="0.39" />
        </feComponentTransfer>
      </filter>
      <rect width="100%" height="100%" filter="url(#visual-library-paper-texture)" />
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

export function LetterboxEffect({ intensity = 0.96 }: VideoEffectProps) {
  const { width, height } = useVideoConfig();
  const isLandscape = width > height;
  const barPct = isLandscape ? '9%' : '6%';
  return (
    <>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: barPct, backgroundColor: `rgba(0,0,0,${intensity})`, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: barPct, backgroundColor: `rgba(0,0,0,${intensity})`, pointerEvents: 'none' }} />
    </>
  );
}

export function DotGridEffect({ intensity = 0.14 }: VideoEffectProps) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: intensity,
        backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.55) 1.2px, transparent 1.2px)',
        backgroundSize: '24px 24px',
      }}
    />
  );
}

export function DuotoneTintEffect({ intensity = 0.18, accentColor = '#EA580C' }: VideoEffectProps) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: intensity,
        backgroundColor: accentColor,
        mixBlendMode: 'color',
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

function renderOverlayEffect(type: VideoEffectType, intensity?: number, accentColor?: string) {
  switch (type) {
    case 'film-grain':
      return <FilmGrainEffect intensity={intensity} />;
    case 'vignette':
      return <VignetteEffect intensity={intensity} />;
    case 'light-leak':
      return <LightLeakEffect intensity={intensity} accentColor={accentColor} />;
    case 'scanlines':
      return <ScanlineEffect intensity={intensity} />;
    case 'spotlight':
      return <SpotlightFocusEffect intensity={intensity} accentColor={accentColor} />;
    case 'chromatic-edge':
      return <ChromaticEdgeEffect intensity={intensity} />;
    case 'letterbox':
      return <LetterboxEffect intensity={intensity} />;
    case 'dot-grid':
      return <DotGridEffect intensity={intensity} />;
    case 'duotone-tint':
      return <DuotoneTintEffect intensity={intensity} accentColor={accentColor} />;
    default:
      return null;
  }
}

export function VideoEffect({ type = 'none', intensity, accentColor, children }: VideoEffectProps) {
  if (type === 'none') return <>{children}</>;
  if (type === 'cinematic-grade' || type === 'warm-vintage' || type === 'cool-tech' || type === 'bloom-glow') {
    return <ColorGradeFilter type={type}>{children}</ColorGradeFilter>;
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {children}
      {renderOverlayEffect(type, intensity, accentColor)}
    </div>
  );
}

export interface VideoEffectStackProps {
  effects: Array<VideoEffectType | { type: VideoEffectType; intensity?: number; accentColor?: string }>;
  children: React.ReactNode;
}

/**
 * Stack multiple color grades and overlay effects cleanly in one wrapper.
 */
export function VideoEffectStack({ effects, children }: VideoEffectStackProps) {
  const normalized = effects
    .map((e) => (typeof e === 'string' ? { type: e } : e))
    .filter((e) => e.type && e.type !== 'none');

  const grade = normalized.find(
    (e) => e.type === 'cinematic-grade' || e.type === 'warm-vintage' || e.type === 'cool-tech' || e.type === 'bloom-glow'
  );
  const overlays = normalized.filter((e) => e !== grade);

  const content = grade ? <ColorGradeFilter type={grade.type}>{children}</ColorGradeFilter> : children;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {content}
      {overlays.map((ov, idx) => (
        <React.Fragment key={`${ov.type}-${idx}`}>
          {renderOverlayEffect(ov.type, ov.intensity, ov.accentColor)}
        </React.Fragment>
      ))}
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
  { id: 'effect:letterbox', category: 'effect', label: 'Cinema Letterbox', description: 'Widescreen 2.35:1 cinema framing bars', intents: ['story', 'editorial'], component: LetterboxEffect },
  { id: 'effect:dot-grid', category: 'effect', label: 'Tech Dot Grid', description: 'Subtle SaaS & blueprint dot-matrix texture', intents: ['tech', 'process'], component: DotGridEffect },
  { id: 'effect:duotone-tint', category: 'effect', label: 'Duotone Brand Wash', description: 'Subtle accent color wash overlay', intents: ['hook', 'editorial'], component: DuotoneTintEffect },
  { id: 'effect:cinematic-grade', category: 'effect', label: 'Cinematic Grade', description: 'Balanced contrast and saturation boost', intents: ['story', 'hook'], component: ColorGradeFilter },
  { id: 'effect:warm-vintage', category: 'effect', label: 'Warm Vintage Grade', description: 'Warm nostalgic editorial film grade', intents: ['editorial', 'story'], component: ColorGradeFilter },
  { id: 'effect:cool-tech', category: 'effect', label: 'Cool Tech Grade', description: 'Crisp cool-toned SaaS & AI grade', intents: ['tech', 'concept'], component: ColorGradeFilter },
  { id: 'effect:bloom-glow', category: 'effect', label: 'Soft Bloom Grade', description: 'Bright clean high-key highlight grade', intents: ['hook', 'cta'], component: ColorGradeFilter },
];

let registered = false;

export function registerUnifiedVideoEffects(): void {
  if (registered) return;
  registered = true;

  const entries16x9 = VIDEO_EFFECTS_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  })) as unknown as AssetManifest16x9<any>[];
  const entries9x16 = VIDEO_EFFECTS_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  })) as unknown as AssetManifest9x16<any>[];

  register16x9Assets(entries16x9);
  register9x16Assets(entries9x16);
}

registerUnifiedVideoEffects();
