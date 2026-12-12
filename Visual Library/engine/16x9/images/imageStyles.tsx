import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AssetPaletteInput } from '@/Visual Library/engine/core/types';
import {
  type CinematicPhotoEffect,
  CinematicPhotoFrame,
} from '../../animations/VideoMotionGraphics';
import {
  type TransparentCutoutEffect,
  TransparentCutoutSubject,
} from '../../animations/VideoMotionGraphics';
import { type AssetManifest16x9, register16x9Assets } from '../register16x9';

export interface CreativeImageProps {
  src: string;
  previousSrc?: string;
  effect?: CinematicPhotoEffect;
  focusPoint?: { x: number; y: number };
  cutoutEffect?: TransparentCutoutEffect;
  outline?: boolean;
  rimLight?: boolean;
  parts?: string[];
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

function CardFrameImage(props: CreativeImageProps) {
  return <CinematicPhotoFrame {...props} effect={props.effect || 'zoom'} />;
}

function PanFrameImage(props: CreativeImageProps) {
  return <CinematicPhotoFrame {...props} effect={props.effect || 'pan'} />;
}

function ParallaxFrameImage(props: CreativeImageProps) {
  return <CinematicPhotoFrame {...props} effect={props.effect || 'parallax'} />;
}

function FocusZoomImage(props: CreativeImageProps) {
  return <CinematicPhotoFrame {...props} effect={props.effect || 'focus-zoom'} />;
}

function MaskedRevealImage(props: CreativeImageProps) {
  return <CinematicPhotoFrame {...props} effect={props.effect || 'mask-iris'} />;
}

function WipeTransitionImage(props: CreativeImageProps) {
  return <CinematicPhotoFrame {...props} effect={props.effect || 'wipe-left'} />;
}

function MatchCutImage(props: CreativeImageProps) {
  return <CinematicPhotoFrame {...props} effect={props.effect || 'match-cut'} />;
}

function BrowserFrameImage({ src, caption, palette, sceneFrame, durationSec }: CreativeImageProps) {
  const { enter, kenBurns } = useImageMotion(sceneFrame, durationSec);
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
        {src ? (
          <Img
            src={src}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${kenBurns.toFixed(4)})`,
              transformOrigin: 'center center',
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function PolaroidTiltImage({ src, caption, palette, sceneFrame, durationSec }: CreativeImageProps) {
  const { enter, kenBurns, floatY } = useImageMotion(sceneFrame, durationSec);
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
        transform: `translateY(${(floatY * 0.45).toFixed(1)}px) rotate(${interpolate(enter, [0, 1], [-5, -1.8])}deg) scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ flex: 1, borderRadius: '8px', overflow: 'hidden' }}>
        {src ? (
          <Img
            src={src}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${kenBurns.toFixed(4)})`,
              transformOrigin: 'center center',
            }}
          />
        ) : null}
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

function FloatingCutoutImage(props: CreativeImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'float'} />;
}

function SpotlightCutoutImage(props: CreativeImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'rim-light'} rimLight />;
}

function StickerPopCutoutImage(props: CreativeImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'pop-in'} outline />;
}

function IndependentMoveCutoutImage(props: CreativeImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'independent-move'} />;
}

function LayeredCutoutImage(props: CreativeImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'layered'} rimLight />;
}

function AssemblyCutoutImage(props: CreativeImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'assembly'} />;
}

let registered = false;

export function register16x9ImageStyles(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<CreativeImageProps>[] = [
    {
      id: 'image:card-frame',
      category: 'image',
      label: 'Framed Photo Card (Cinematic Zoom)',
      description: 'Rounded editorial frame with Ken Burns zoom & crossfade for normal opaque images',
      intents: ['concept', 'story', 'editorial'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: CardFrameImage,
    },
    {
      id: 'image:cinematic-pan',
      category: 'image',
      label: 'Cinematic Pan Frame',
      description: 'Smooth horizontal/vertical camera pan across normal opaque photos',
      intents: ['story', 'concept', 'chapter'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: PanFrameImage,
    },
    {
      id: 'image:parallax-depth',
      category: 'image',
      label: 'Parallax Depth Photo',
      description: 'Dual-layer parallax depth motion for normal opaque photos',
      intents: ['concept', 'hook', 'story'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ParallaxFrameImage,
    },
    {
      id: 'image:focus-zoom',
      category: 'image',
      label: 'Rack Focus Zoom',
      description: 'Blur-to-sharp rack focus zoom onto subject focus point',
      intents: ['hook', 'stat', 'concept'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: FocusZoomImage,
    },
    {
      id: 'image:masked-reveal',
      category: 'image',
      label: 'Iris Mask Reveal',
      description: 'Animated iris/diagonal mask reveal for normal opaque photos',
      intents: ['hook', 'chapter', 'story'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: MaskedRevealImage,
    },
    {
      id: 'image:wipe-transition',
      category: 'image',
      label: 'Directional Wipe Transition',
      description: 'Crisp directional wipe reveal and image transition for normal photos',
      intents: ['process', 'comparison', 'chapter'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: WipeTransitionImage,
    },
    {
      id: 'image:match-cut',
      category: 'image',
      label: 'Match Cut Photo Transition',
      description: 'Snappy match-cut scale snap with outgoing-to-incoming photo crossfade',
      intents: ['comparison', 'story', 'cta'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: MatchCutImage,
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
      description: 'Frameless transparent PNG cutout with alpha outline and snappy pop entrance',
      intents: ['hook', 'comparison', 'cta'],
      visualWeight: 'light',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: StickerPopCutoutImage,
    },
    {
      id: 'image:cutout-independent-move',
      category: 'image',
      label: 'Independent Subject Glide',
      description: 'Transparent PNG moving independently across canvas with idle breathing',
      intents: ['story', 'concept', 'process'],
      visualWeight: 'light',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: IndependentMoveCutoutImage,
    },
    {
      id: 'image:cutout-layered',
      category: 'image',
      label: 'Layered Rim-Lit Cutout',
      description: 'Multi-plane parallax ring + rim-light alpha glow behind transparent PNG',
      intents: ['tech', 'concept', 'hook'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: LayeredCutoutImage,
    },
    {
      id: 'image:cutout-assembly',
      category: 'image',
      label: 'Object Assembly Cutout',
      description: 'Staggered multi-part or banded assembly of transparent PNG subject',
      intents: ['process', 'tech', 'concept'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: AssemblyCutoutImage,
    },
  ];

  register16x9Assets<CreativeImageProps>(manifests);
}

register16x9ImageStyles();
