import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AssetPaletteInput } from '../../engine/types';
import { type AssetManifest16x9, register16x9Assets } from '../register16x9';

export interface CreativeImageProps {
  src: string;
  caption?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  durationSec?: number;
}

function useImageMotion(sceneFrame?: number, durationSec = 5) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const enter = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 16, mass: 0.85, stiffness: 135 },
  });
  const totalFrames = Math.max(30, Math.round(durationSec * fps));
  const kenBurns = interpolate(frame, [0, totalFrames], [1.0, 1.05], {
    extrapolateRight: 'clamp',
  });
  const floatY = Math.sin((frame / fps) * Math.PI * 0.9) * 8;
  return { frame, enter, kenBurns, floatY };
}

/* ── OPAQUE / NORMAL IMAGES (Always Framed / Boxed) ── */

function CardFrameImage({ src, palette, sceneFrame, durationSec }: CreativeImageProps) {
  const { enter, kenBurns } = useImageMotion(sceneFrame, durationSec);
  const isDark = palette?.isDark !== false;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: '22px',
        overflow: 'hidden',
        border: isDark ? '1.5px solid rgba(255,255,255,0.14)' : '1.5px solid rgba(15,23,42,0.12)',
        boxShadow: isDark ? '0 24px 60px rgba(0,0,0,0.45)' : '0 20px 50px rgba(15,23,42,0.14)',
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
      }}
    >
      <Img
        src={src}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${kenBurns})`,
        }}
      />
    </div>
  );
}

function BrowserFrameImage({ src, caption, palette, sceneFrame }: CreativeImageProps) {
  const { enter } = useImageMotion(sceneFrame);
  const isDark = palette?.isDark !== false;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: '18px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: isDark ? '#18181B' : '#FFFFFF',
        border: isDark ? '1.5px solid rgba(255,255,255,0.14)' : '1.5px solid rgba(15,23,42,0.12)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
      }}
    >
      <div
        style={{
          height: '40px',
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(15,23,42,0.08)',
        }}
      >
        <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#EF4444' }} />
        <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
        <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#10B981' }} />
        {caption ? (
          <span style={{ marginLeft: 12, fontSize: 13, opacity: 0.6, color: isDark ? '#E4E4E7' : '#334155' }}>
            {caption}
          </span>
        ) : null}
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    </div>
  );
}

function PolaroidTiltImage({ src, caption, palette, sceneFrame }: CreativeImageProps) {
  const { enter } = useImageMotion(sceneFrame);
  const isDark = palette?.isDark !== false;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '18px 18px 46px 18px',
        borderRadius: '14px',
        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
        border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(15,23,42,0.1)',
        boxShadow: '0 24px 55px rgba(0,0,0,0.3)',
        opacity: enter,
        transform: `rotate(${interpolate(enter, [0, 1], [-5, -1.8])}deg) scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ flex: 1, borderRadius: '8px', overflow: 'hidden' }}>
        <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      {caption ? (
        <div
          style={{
            marginTop: '12px',
            fontSize: '20px',
            fontWeight: 600,
            textAlign: 'center',
            color: isDark ? '#E2E8F0' : '#1E293B',
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
}

/* ── TRANSPARENT ALPHA CUTOUTS (Strictly Frameless / No Box) ── */

function FloatingCutoutImage({ src, sceneFrame }: CreativeImageProps) {
  const { enter, floatY } = useImageMotion(sceneFrame);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: enter,
        transform: `translateY(${floatY}px) scale(${interpolate(enter, [0, 1], [0.88, 1])})`,
      }}
    >
      <Img
        src={src}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          filter: 'drop-shadow(0 24px 36px rgba(0,0,0,0.42))',
        }}
      />
    </div>
  );
}

function SpotlightCutoutImage({ src, palette, sceneFrame }: CreativeImageProps) {
  const { enter, floatY } = useImageMotion(sceneFrame);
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
          width: '72%',
          height: '72%',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accent}44 0%, transparent 70%)`,
          filter: 'blur(24px)',
        }}
      />
      <Img
        src={src}
        style={{
          position: 'relative',
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          transform: `translateY(${floatY * 0.7}px) scale(${interpolate(enter, [0, 1], [0.9, 1])})`,
          filter: 'drop-shadow(0 20px 32px rgba(0,0,0,0.45))',
        }}
      />
    </div>
  );
}

function StickerPopCutoutImage({ src, palette, sceneFrame }: CreativeImageProps) {
  const { enter } = useImageMotion(sceneFrame);
  const isDark = palette?.isDark !== false;
  const edge = isDark ? 'rgba(255,255,255,0.85)' : 'rgba(15,23,42,0.25)';
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.72, 1])}) rotate(${interpolate(enter, [0, 1], [-6, 0])}deg)`,
      }}
    >
      <Img
        src={src}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          filter: `drop-shadow(0 0 2px ${edge}) drop-shadow(0 18px 28px rgba(0,0,0,0.38))`,
        }}
      />
    </div>
  );
}

let registered = false;

export function register16x9ImageStyles(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<CreativeImageProps>[] = [
    {
      id: 'image:card-frame',
      category: 'image',
      label: 'Framed Photo Card',
      description: 'Rounded editorial frame with Ken Burns drift for normal opaque images',
      intents: ['concept', 'story', 'editorial'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: CardFrameImage,
    },
    {
      id: 'image:browser-frame',
      category: 'image',
      label: 'Browser Window Frame',
      description: 'Clean browser container for opaque screenshots and web visuals',
      intents: ['tech', 'process', 'comparison'],
      visualWeight: 'heavy',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: BrowserFrameImage,
    },
    {
      id: 'image:polaroid-tilt',
      category: 'image',
      label: 'Polaroid Tilt Frame',
      description: 'Editorial tilted photo card with caption strip for normal images',
      intents: ['story', 'quote', 'editorial'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: PolaroidTiltImage,
    },
    {
      id: 'image:floating-cutout',
      category: 'image',
      label: 'Floating Alpha Cutout',
      description: 'Frameless transparent PNG cutout with soft drop shadow and float',
      intents: ['concept', 'hook', 'tech'],
      visualWeight: 'light',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: FloatingCutoutImage,
    },
    {
      id: 'image:spotlight-cutout',
      category: 'image',
      label: 'Spotlight Alpha Cutout',
      description: 'Frameless transparent PNG cutout with radial accent glow behind',
      intents: ['hook', 'stat', 'concept'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: SpotlightCutoutImage,
    },
    {
      id: 'image:sticker-pop',
      category: 'image',
      label: 'Sticker Pop Cutout',
      description: 'Frameless transparent PNG cutout with snappy pop entrance',
      intents: ['hook', 'comparison', 'cta'],
      visualWeight: 'light',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: StickerPopCutoutImage,
    },
  ];

  register16x9Assets<CreativeImageProps>(manifests);
}

register16x9ImageStyles();
