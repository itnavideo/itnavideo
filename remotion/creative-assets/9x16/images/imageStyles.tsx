import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AssetPaletteInput } from '../../engine/types';
import { type AssetManifest9x16, register9x16Assets } from '../register9x16';

export interface ShortsImageProps {
  src: string;
  caption?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  durationSec?: number;
}

function useShortsImageMotion(sceneFrame?: number, durationSec = 4) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const enter = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: { damping: 15, mass: 0.8, stiffness: 155 },
  });
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const zoom = interpolate(frame, [0, totalFrames], [1.0, 1.06], {
    extrapolateRight: 'clamp',
  });
  const floatY = Math.sin((frame / fps) * Math.PI * 1.0) * 7;
  return { enter, zoom, floatY };
}

/* ── 9:16 OPAQUE / NORMAL IMAGES (Always Framed) ── */

function ShortsCardFrameImage({ src, palette, sceneFrame, durationSec }: ShortsImageProps) {
  const { enter, zoom } = useShortsImageMotion(sceneFrame, durationSec);
  const isDark = palette?.isDark !== false;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: '24px',
        overflow: 'hidden',
        border: isDark ? '2px solid rgba(255,255,255,0.16)' : '2px solid rgba(15,23,42,0.12)',
        boxShadow: '0 20px 50px rgba(0,0,0,0.42)',
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
      }}
    >
      <Img
        src={src}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
        }}
      />
    </div>
  );
}

/* ── 9:16 TRANSPARENT ALPHA CUTOUTS (Strictly Frameless / No Box) ── */

function ShortsFloatingCutoutImage({ src, sceneFrame }: ShortsImageProps) {
  const { enter, floatY } = useShortsImageMotion(sceneFrame);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: enter,
        transform: `translateY(${floatY}px) scale(${interpolate(enter, [0, 1], [0.85, 1])})`,
      }}
    >
      <Img
        src={src}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          filter: 'drop-shadow(0 22px 34px rgba(0,0,0,0.45))',
        }}
      />
    </div>
  );
}

function ShortsSpotlightCutoutImage({ src, palette, sceneFrame }: ShortsImageProps) {
  const { enter, floatY } = useShortsImageMotion(sceneFrame);
  const accent = palette?.accent || '#EA580C';
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: enter,
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: '70%',
          height: '70%',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accent}48 0%, transparent 70%)`,
          filter: 'blur(22px)',
        }}
      />
      <Img
        src={src}
        style={{
          position: 'relative',
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          transform: `translateY(${floatY * 0.7}px) scale(${interpolate(enter, [0, 1], [0.88, 1])})`,
          filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.45))',
        }}
      />
    </div>
  );
}

let registered = false;

export function register9x16ImageStyles(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest9x16<ShortsImageProps>[] = [
    {
      id: 'image:shorts-card-frame',
      category: 'image',
      label: 'Shorts Framed Card',
      description: 'Vertical rounded frame with subtle zoom for normal opaque images',
      intents: ['concept', 'story', 'editorial'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ShortsCardFrameImage,
    },
    {
      id: 'image:shorts-floating-cutout',
      category: 'image',
      label: 'Shorts Floating Cutout',
      description: 'Frameless transparent PNG cutout for 9:16 Shorts',
      intents: ['hook', 'concept', 'tech'],
      visualWeight: 'light',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: ShortsFloatingCutoutImage,
    },
    {
      id: 'image:shorts-spotlight-cutout',
      category: 'image',
      label: 'Shorts Spotlight Cutout',
      description: 'Frameless transparent PNG cutout with radial glow for 9:16 Shorts',
      intents: ['hook', 'stat', 'cta'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: ShortsSpotlightCutoutImage,
    },
  ];

  register9x16Assets<ShortsImageProps>(manifests);
}

register9x16ImageStyles();
