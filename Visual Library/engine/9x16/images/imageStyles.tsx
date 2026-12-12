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
import { type AssetManifest9x16, register9x16Assets } from '../register9x16';

export interface ShortsImageProps {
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

function ShortsCardFrameImage(props: ShortsImageProps) {
  return <CinematicPhotoFrame {...props} borderRadius={24} effect={props.effect || 'zoom'} />;
}

function ShortsPanImage(props: ShortsImageProps) {
  return <CinematicPhotoFrame {...props} borderRadius={24} effect={props.effect || 'pan'} />;
}

function ShortsParallaxImage(props: ShortsImageProps) {
  return <CinematicPhotoFrame {...props} borderRadius={24} effect={props.effect || 'parallax'} />;
}

function ShortsFocusZoomImage(props: ShortsImageProps) {
  return <CinematicPhotoFrame {...props} borderRadius={24} effect={props.effect || 'focus-zoom'} />;
}

function ShortsMaskedRevealImage(props: ShortsImageProps) {
  return <CinematicPhotoFrame {...props} borderRadius={24} effect={props.effect || 'mask-iris'} />;
}

function ShortsWipeImage(props: ShortsImageProps) {
  return <CinematicPhotoFrame {...props} borderRadius={24} effect={props.effect || 'wipe-up'} />;
}

function ShortsMatchCutImage(props: ShortsImageProps) {
  return <CinematicPhotoFrame {...props} borderRadius={24} effect={props.effect || 'match-cut'} />;
}

/* ── 9:16 TRANSPARENT ALPHA CUTOUTS (Strictly Frameless / No Box) ── */

function ShortsFloatingCutoutImage(props: ShortsImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'float'} />;
}

function ShortsSpotlightCutoutImage(props: ShortsImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'rim-light'} rimLight />;
}

function ShortsStickerPopCutoutImage(props: ShortsImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'pop-in'} outline />;
}

function ShortsIndependentMoveCutoutImage(props: ShortsImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'independent-move'} />;
}

function ShortsLayeredCutoutImage(props: ShortsImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'layered'} rimLight />;
}

function ShortsAssemblyCutoutImage(props: ShortsImageProps) {
  return <TransparentCutoutSubject {...props} cutoutEffect={props.cutoutEffect || 'assembly'} />;
}

let registered = false;

export function register9x16ImageStyles(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest9x16<ShortsImageProps>[] = [
    {
      id: 'image:shorts-card-frame',
      category: 'image',
      label: 'Shorts Framed Card (Cinematic Zoom)',
      description: 'Vertical rounded frame with cinematic zoom & crossfade for normal opaque images',
      intents: ['concept', 'story', 'editorial'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ShortsCardFrameImage,
    },
    {
      id: 'image:shorts-pan',
      category: 'image',
      label: 'Shorts Cinematic Pan',
      description: 'Smooth camera pan for 9:16 normal opaque photos',
      intents: ['story', 'concept', 'chapter'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ShortsPanImage,
    },
    {
      id: 'image:shorts-parallax',
      category: 'image',
      label: 'Shorts Parallax Depth',
      description: 'Dual-layer parallax depth motion for 9:16 normal opaque photos',
      intents: ['hook', 'concept', 'story'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ShortsParallaxImage,
    },
    {
      id: 'image:shorts-focus-zoom',
      category: 'image',
      label: 'Shorts Rack Focus Zoom',
      description: 'Blur-to-sharp rack focus zoom for 9:16 normal opaque photos',
      intents: ['hook', 'stat', 'concept'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ShortsFocusZoomImage,
    },
    {
      id: 'image:shorts-masked-reveal',
      category: 'image',
      label: 'Shorts Iris Mask Reveal',
      description: 'Animated iris mask reveal for 9:16 normal opaque photos',
      intents: ['hook', 'chapter', 'story'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ShortsMaskedRevealImage,
    },
    {
      id: 'image:shorts-wipe',
      category: 'image',
      label: 'Shorts Wipe Transition',
      description: 'Vertical wipe reveal & transition for 9:16 normal opaque photos',
      intents: ['process', 'comparison', 'chapter'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ShortsWipeImage,
    },
    {
      id: 'image:shorts-match-cut',
      category: 'image',
      label: 'Shorts Match Cut',
      description: 'Snappy match-cut scale snap & photo transition for 9:16 normal photos',
      intents: ['comparison', 'story', 'cta'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'opaque' },
      component: ShortsMatchCutImage,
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
      description: 'Frameless transparent PNG cutout with rim light & radial glow for 9:16 Shorts',
      intents: ['hook', 'stat', 'cta'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: ShortsSpotlightCutoutImage,
    },
    {
      id: 'image:shorts-sticker-pop',
      category: 'image',
      label: 'Shorts Sticker Pop Cutout',
      description: 'Transparent PNG cutout with alpha outline and pop-in bounce for 9:16 Shorts',
      intents: ['hook', 'comparison', 'cta'],
      visualWeight: 'light',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: ShortsStickerPopCutoutImage,
    },
    {
      id: 'image:shorts-cutout-independent-move',
      category: 'image',
      label: 'Shorts Independent Subject Glide',
      description: 'Transparent PNG moving independently with idle breathing for 9:16 Shorts',
      intents: ['story', 'concept', 'process'],
      visualWeight: 'light',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: ShortsIndependentMoveCutoutImage,
    },
    {
      id: 'image:shorts-cutout-layered',
      category: 'image',
      label: 'Shorts Layered Rim-Lit Cutout',
      description: 'Multi-plane parallax ring + rim light behind transparent PNG for 9:16 Shorts',
      intents: ['tech', 'concept', 'hook'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: ShortsLayeredCutoutImage,
    },
    {
      id: 'image:shorts-cutout-assembly',
      category: 'image',
      label: 'Shorts Object Assembly Cutout',
      description: 'Staggered multi-part or banded assembly of transparent PNG for 9:16 Shorts',
      intents: ['process', 'tech', 'concept'],
      visualWeight: 'medium',
      constraints: { requiresImage: true, imageMode: 'transparent' },
      component: ShortsAssemblyCutoutImage,
    },
  ];

  register9x16Assets<ShortsImageProps>(manifests);
}

register9x16ImageStyles();
