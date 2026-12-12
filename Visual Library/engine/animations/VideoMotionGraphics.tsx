import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AssetPaletteInput, CreativeAssetIntent } from '@/Visual Library/engine/core/types';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import { safeResolveMediaSrc } from '@/remotion/utils/safeMedia';

// ── 1. CINEMATIC PHOTO MOTION ──────────────────────────────────────────────

export type CinematicPhotoEffect =
  | 'zoom'
  | 'pan'
  | 'parallax'
  | 'focus-zoom'
  | 'mask-iris'
  | 'mask-diagonal'
  | 'wipe-left'
  | 'wipe-up'
  | 'match-cut'
  | 'crossfade';

export interface CinematicPhotoProps {
  src: string;
  previousSrc?: string;
  effect?: CinematicPhotoEffect;
  focusPoint?: { x: number; y: number };
  caption?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  durationSec?: number;
  borderRadius?: number;
}

export function CinematicPhotoFrame({
  src,
  previousSrc,
  effect = 'zoom',
  focusPoint = { x: 50, y: 45 },
  palette,
  sceneFrame,
  durationSec = 5,
  borderRadius = 22,
}: CinematicPhotoProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const progress = Math.min(1, Math.max(0, frame / totalFrames));
  const isDark = palette?.isDark !== false;
  const safeSrc = safeResolveMediaSrc(src);
  const safePrevSrc = previousSrc ? safeResolveMediaSrc(previousSrc) : '';

  const enter = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config: { damping: 16, mass: 0.85, stiffness: 135 },
  });

  const transitionProgress = spring({
    frame,
    fps,
    config: { damping: 18, mass: 0.75, stiffness: 160 },
  });

  let scale = interpolate(progress, [0, 1], [1.0, 1.09]);
  let translateX = 0;
  let translateY = 0;
  let blurPx = 0;
  let clipPath: string | undefined;

  switch (effect) {
    case 'pan': {
      scale = 1.08;
      translateX = interpolate(progress, [0, 1], [-2.5, 2.5]);
      translateY = interpolate(progress, [0, 1], [0.8, -0.8]);
      break;
    }
    case 'parallax': {
      scale = interpolate(progress, [0, 1], [1.05, 1.1]);
      translateX = interpolate(progress, [0, 1], [2.0, -2.0]);
      translateY = interpolate(progress, [0, 1], [-1.0, 1.0]);
      break;
    }
    case 'focus-zoom': {
      const rack = spring({ frame, fps, config: { damping: 16, mass: 0.85, stiffness: 125 } });
      scale = interpolate(rack, [0, 1], [1.1, 1.02]) + progress * 0.03;
      blurPx = interpolate(rack, [0, 0.75, 1], [4, 0.6, 0], { extrapolateRight: 'clamp' });
      break;
    }
    case 'mask-iris': {
      const radius = interpolate(enter, [0, 1], [8, 90]);
      clipPath = `circle(${radius.toFixed(1)}% at ${focusPoint.x}% ${focusPoint.y}%)`;
      scale = interpolate(progress, [0, 1], [1.04, 1.1]);
      break;
    }
    case 'mask-diagonal': {
      const reveal = interpolate(enter, [0, 1], [0, 130]);
      const p1 = Math.min(100, reveal).toFixed(1);
      const p2 = Math.max(0, Math.min(100, reveal - 25)).toFixed(1);
      clipPath = `polygon(0% 0%, ${p1}% 0%, ${p2}% 100%, 0% 100%)`;
      scale = 1.08;
      break;
    }
    case 'wipe-left': {
      const rightInset = interpolate(enter, [0, 1], [100, 0]);
      clipPath = `inset(0% ${rightInset.toFixed(1)}% 0% 0% round ${borderRadius}px)`;
      scale = interpolate(progress, [0, 1], [1.05, 1.0]);
      break;
    }
    case 'wipe-up': {
      const topInset = interpolate(enter, [0, 1], [100, 0]);
      clipPath = `inset(${topInset.toFixed(1)}% 0% 0% 0% round ${borderRadius}px)`;
      scale = interpolate(progress, [0, 1], [1.06, 1.01]);
      break;
    }
    case 'match-cut': {
      const snap = spring({ frame, fps, config: { damping: 14, mass: 0.7, stiffness: 185 } });
      scale = interpolate(snap, [0, 1], [1.22, 1.02]) + progress * 0.03;
      break;
    }
    case 'crossfade':
    case 'zoom':
    default: {
      scale = interpolate(progress, [0, 1], [1.0, 1.09]);
      break;
    }
  }

  const origin = `${focusPoint.x}% ${focusPoint.y}%`;
  const fgTransform = `translate(${translateX.toFixed(2)}%, ${translateY.toFixed(2)}%) scale(${scale.toFixed(4)})`;
  const bgParallaxTransform = `translate(${(-translateX * 0.55).toFixed(2)}%, ${(-translateY * 0.55).toFixed(2)}%) scale(1.22)`;

  if (!safeSrc) {
    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: `${borderRadius}px`,
          border: isDark ? '1.5px solid rgba(255,255,255,0.14)' : '1.5px solid rgba(15,23,42,0.12)',
          background: isDark
            ? 'linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))'
            : 'linear-gradient(135deg, rgba(15,23,42,0.05), rgba(15,23,42,0.02))',
          opacity: enter,
        }}
      />
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: `${borderRadius}px`,
        overflow: 'hidden',
        border: isDark ? '1.5px solid rgba(255,255,255,0.14)' : '1.5px solid rgba(15,23,42,0.12)',
        boxShadow: isDark ? '0 24px 60px rgba(0,0,0,0.45)' : '0 20px 50px rgba(15,23,42,0.14)',
        opacity: safePrevSrc ? 1 : enter,
        clipPath,
      }}
    >
      {effect === 'parallax' && (
        <Img
          src={safeSrc}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'blur(14px) brightness(0.6)',
            transform: bgParallaxTransform,
            transformOrigin: origin,
          }}
        />
      )}

      {safePrevSrc && transitionProgress < 0.99 && (
        <Img
          src={safePrevSrc}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 1 - transitionProgress,
            transform: `scale(${interpolate(transitionProgress, [0, 1], [1.04, 1.12])})`,
            transformOrigin: origin,
          }}
        />
      )}

      <Img
        src={safeSrc}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: safePrevSrc ? transitionProgress : 1,
          transform: fgTransform,
          transformOrigin: origin,
          filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
        }}
      />
    </div>
  );
}

// ── 2. TRANSPARENT CUTOUT MOTION ───────────────────────────────────────────

export type TransparentCutoutEffect =
  | 'float'
  | 'pop-in'
  | 'independent-move'
  | 'rim-light'
  | 'outline'
  | 'layered'
  | 'assembly'
  | 'idle';

export interface TransparentCutoutProps {
  src: string;
  parts?: string[];
  cutoutEffect?: TransparentCutoutEffect;
  outline?: boolean;
  rimLight?: boolean;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  durationSec?: number;
}

export function TransparentCutoutSubject({
  src,
  parts,
  cutoutEffect = 'float',
  outline = false,
  rimLight = false,
  palette,
  sceneFrame,
  durationSec = 5,
}: TransparentCutoutProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const progress = Math.min(1, Math.max(0, frame / totalFrames));
  const isDark = palette?.isDark !== false;
  const accent = palette?.accent || palette?.primary || '#6366F1';

  const enter = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config:
      cutoutEffect === 'pop-in'
        ? { damping: 10, mass: 0.7, stiffness: 210 }
        : { damping: 15, mass: 0.85, stiffness: 135 },
  });

  const idleBreath = 1 + Math.sin((frame / fps) * Math.PI * 0.8) * 0.01;
  const idleSwayDeg = Math.sin((frame / fps) * Math.PI * 0.6) * 0.6;
  const floatY = Math.sin((frame / fps) * Math.PI * 0.9) * 6;

  let tx = 0;
  let ty = cutoutEffect === 'idle' ? floatY * 0.35 : floatY;
  let scale = interpolate(enter, [0, 1], [0.9, 1]) * idleBreath;
  let rotateDeg = idleSwayDeg;

  if (cutoutEffect === 'pop-in') {
    scale = interpolate(enter, [0, 1], [0.68, 1]) * idleBreath;
    rotateDeg = interpolate(enter, [0, 1], [-4, 0]) + idleSwayDeg * 0.5;
    ty = floatY * 0.4;
  } else if (cutoutEffect === 'independent-move') {
    const glide = spring({ frame, fps, config: { damping: 17, stiffness: 105 } });
    tx = interpolate(glide, [0, 1], [36, 0]) + Math.sin(progress * Math.PI * 2) * 10;
    ty = interpolate(glide, [0, 1], [18, 0]) + floatY * 0.6;
  }

  const filters: string[] = [];
  if (outline || cutoutEffect === 'outline') {
    const edgeColor = isDark ? 'rgba(255,255,255,0.82)' : 'rgba(15,23,42,0.24)';
    filters.push(`drop-shadow(0 0 1.5px ${edgeColor})`);
  }
  if (rimLight || cutoutEffect === 'rim-light') {
    filters.push(`drop-shadow(-2px -2px 6px ${accent}77)`);
  }
  filters.push('drop-shadow(0 18px 28px rgba(0,0,0,0.34))');
  const alphaFilter = filters.join(' ');

  const assemblySlices = parts && parts.length > 1
    ? parts.map((p) => safeResolveMediaSrc(p)).filter(Boolean)
    : null;
  const safeCutoutSrc = safeResolveMediaSrc(src);

  if (!safeCutoutSrc && (!assemblySlices || assemblySlices.length === 0)) {
    return null;
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {(rimLight || cutoutEffect === 'rim-light' || cutoutEffect === 'layered') && (
        <div
          style={{
            position: 'absolute',
            width: '74%',
            height: '74%',
            borderRadius: '9999px',
            background: `radial-gradient(circle, ${accent}48 0%, transparent 72%)`,
            filter: 'blur(26px)',
            opacity: enter,
            transform: `translate(${(-tx * 0.35).toFixed(1)}px, ${(-floatY * 0.4).toFixed(1)}px) scale(${(0.92 + enter * 0.12).toFixed(3)})`,
            zIndex: 0,
          }}
        />
      )}

      {cutoutEffect === 'layered' && (
        <div
          style={{
            position: 'absolute',
            width: '62%',
            height: '62%',
            borderRadius: '9999px',
            border: `1.5px dashed ${accent}55`,
            opacity: enter * 0.75,
            transform: `translate(${(tx * 0.3).toFixed(1)}px, ${(floatY * 0.35).toFixed(1)}px) rotate(${(progress * 28).toFixed(1)}deg)`,
            zIndex: 1,
          }}
        />
      )}

      {cutoutEffect === 'assembly' ? (
        <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
          {assemblySlices && assemblySlices.length > 0 ? (
            assemblySlices.map((partSrc, idx) => {
              const partSpring = spring({ frame: Math.max(0, frame - idx * 5), fps, config: { damping: 14, stiffness: 150 } });
              const partOffset = (idx % 2 === 0 ? -1 : 1) * interpolate(partSpring, [0, 1], [36, 0]);
              return (
                <Img
                  key={idx}
                  src={partSrc}
                  style={{
                    position: idx === 0 ? 'relative' : 'absolute',
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    opacity: partSpring,
                    transform: `translate(${partOffset.toFixed(1)}px, ${(floatY * 0.5).toFixed(1)}px) scale(${interpolate(partSpring, [0, 1], [0.82, 1]).toFixed(3)})`,
                    filter: alphaFilter,
                  }}
                />
              );
            })
          ) : (
            [0, 1, 2].map((band) => {
              const bandSpring = spring({ frame: Math.max(0, frame - band * 4), fps, config: { damping: 15, stiffness: 145 } });
              const topPct = band * 33.33;
              const bottomPct = Math.max(0, 100 - (band + 1) * 33.33);
              const slideX = (band === 1 ? 1 : -1) * interpolate(bandSpring, [0, 1], [44, 0]);
              return (
                <Img
                  key={band}
                  src={safeCutoutSrc}
                  style={{
                    position: band === 0 ? 'relative' : 'absolute',
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    clipPath: `inset(${topPct.toFixed(2)}% 0% ${bottomPct.toFixed(2)}% 0%)`,
                    opacity: bandSpring,
                    transform: `translate(${slideX.toFixed(1)}px, ${(floatY * 0.5).toFixed(1)}px) scale(${idleBreath.toFixed(4)})`,
                    filter: alphaFilter,
                  }}
                />
              );
            })
          )}
        </div>
      ) : (
        <Img
          src={safeCutoutSrc}
          style={{
            position: 'relative',
            zIndex: 2,
            maxWidth: '100%',
            maxHeight: '100%',
            objectFit: 'contain',
            opacity: enter,
            transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${scale.toFixed(4)}) rotate(${rotateDeg.toFixed(2)}deg)`,
            filter: alphaFilter,
          }}
        />
      )}
    </div>
  );
}

// ── 3. REUSABLE MOTION GRAPHICS PRIMITIVES ─────────────────────────────────

export interface HandDrawLineProps {
  pathD: string;
  width?: number;
  height?: number;
  strokeColor?: string;
  strokeWidth?: number;
  pathLength?: number;
  sceneFrame?: number;
  delayFrames?: number;
}

export function HandDrawLine({
  pathD,
  width = 320,
  height = 80,
  strokeColor = '#EA580C',
  strokeWidth = 5,
  pathLength = 420,
  sceneFrame,
  delayFrames = 0,
}: HandDrawLineProps) {
  const globalFrame = useCurrentFrame();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const dashOffset = interpolate(frame, [0, 22], [pathLength, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
      <path
        d={pathD}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathLength}
        strokeDashoffset={dashOffset}
      />
    </svg>
  );
}

export interface MotionGraphicWrapperProps {
  children: React.ReactNode;
  sceneFrame?: number;
  delayFrames?: number;
  accentColor?: string;
}

export function CharacterMotion({ children, sceneFrame }: MotionGraphicWrapperProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const enter = spring({ frame: Math.max(0, frame), fps, config: { damping: 15, stiffness: 150 } });
  const breathScale = 1 + Math.sin((frame / fps) * Math.PI * 1.4) * 0.018;
  const bobY = Math.sin((frame / fps) * Math.PI * 2.1) * 4;
  return (
    <div style={{ opacity: enter, transform: `translateY(${bobY}px) scale(${breathScale})`, transformOrigin: 'bottom center' }}>
      {children}
    </div>
  );
}

export function FloatCardMotion({ children, sceneFrame, delayFrames = 0 }: MotionGraphicWrapperProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 140 } });
  const bobY = Math.sin((frame / fps) * Math.PI * 1.2) * 5;
  return (
    <div style={{ opacity: enter, transform: `translateY(${bobY.toFixed(2)}px) scale(${interpolate(enter, [0, 1], [0.94, 1]).toFixed(4)})` }}>
      {children}
    </div>
  );
}

export function PulseGlowMotion({ children, sceneFrame, accentColor = '#EA580C' }: MotionGraphicWrapperProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const pulse = 1 + Math.sin((frame / fps) * Math.PI * 1.8) * 0.025;
  const glowOpacity = 0.25 + (Math.sin((frame / fps) * Math.PI * 1.8) * 0.5 + 0.5) * 0.35;
  return (
    <div style={{ position: 'relative', transform: `scale(${pulse.toFixed(4)})` }}>
      <div
        style={{
          position: 'absolute',
          inset: -10,
          borderRadius: 20,
          background: accentColor,
          opacity: glowOpacity,
          filter: 'blur(18px)',
          pointerEvents: 'none',
        }}
      />
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  );
}

export function SpotlightSweepMotion({ children, sceneFrame }: MotionGraphicWrapperProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const sweepX = interpolate(frame % Math.round(fps * 3.5), [0, Math.round(fps * 3.5)], [-40, 140]);
  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      {children}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(110deg, transparent ${sweepX - 18}%, rgba(255,255,255,0.22) ${sweepX}%, transparent ${sweepX + 18}%)`,
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}

export interface StaggerRevealProps {
  children: React.ReactNode[];
  staggerFrames?: number;
  sceneFrame?: number;
}

export function StaggerRevealMotion({ children, staggerFrames = 6, sceneFrame }: StaggerRevealProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;

  return (
    <>
      {React.Children.map(children, (child, idx) => {
        const p = spring({
          frame: Math.max(0, frame - idx * staggerFrames),
          fps,
          config: { damping: 16, mass: 0.75, stiffness: 155 },
        });
        return (
          <div key={idx} style={{ opacity: p, transform: `translateY(${interpolate(p, [0, 1], [18, 0]).toFixed(1)}px)` }}>
            {child}
          </div>
        );
      })}
    </>
  );
}

export interface MetricCountUpProps {
  target: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  sceneFrame?: number;
  durationFrames?: number;
}

export function MetricCountUp({
  target,
  prefix = '',
  suffix = '',
  decimals = 0,
  sceneFrame,
  durationFrames = 32,
}: MetricCountUpProps) {
  const globalFrame = useCurrentFrame();
  const frame = sceneFrame ?? globalFrame;
  const val = interpolate(frame, [0, durationFrames], [0, target], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const formatted = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString('en-US');
  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

// ── 4. UNIFIED REGISTRY (16:9 + 9:16) ──────────────────────────────────────

type MotionGraphicCatalogEntry = {
  id: string;
  category: 'animation';
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
  component: React.ComponentType<any>;
};

export const VIDEO_MOTION_GRAPHICS_CATALOG: MotionGraphicCatalogEntry[] = [
  { id: 'animation:hand-draw-line', category: 'animation', label: 'Hand-Draw SVG Line', description: 'Animated stroke-dashoffset hand-drawn path', intents: ['process', 'concept', 'tech'], component: HandDrawLine },
  { id: 'animation:character-motion', category: 'animation', label: 'Character Idle & Bob', description: 'Breathing scale and gentle bobbing rig for characters', intents: ['story', 'concept'], component: CharacterMotion },
  { id: 'animation:float-card', category: 'animation', label: 'Floating Card Motion', description: 'Gentle levitation & spring entrance for UI cards', intents: ['concept', 'tech', 'stat'], component: FloatCardMotion },
  { id: 'animation:pulse-glow', category: 'animation', label: 'Pulse Glow Aura', description: 'Subtle breathing scale with ambient accent aura', intents: ['hook', 'cta', 'stat'], component: PulseGlowMotion },
  { id: 'animation:spotlight-sweep', category: 'animation', label: 'Spotlight Sheen Sweep', description: 'Diagonal glass sheen sweep across cards and badges', intents: ['hook', 'editorial', 'cta'], component: SpotlightSweepMotion },
  { id: 'animation:stagger-reveal', category: 'animation', label: 'Staggered List Reveal', description: 'Sequential spring reveal for multi-item lists & grids', intents: ['process', 'comparison'], component: StaggerRevealMotion },
  { id: 'animation:metric-count-up', category: 'animation', label: 'Metric Count-Up', description: 'Animated numeric counter for stats & KPIs', intents: ['stat', 'hook'], component: MetricCountUp },
];

let registered = false;

export function registerUnifiedMotionGraphics(): void {
  if (registered) return;
  registered = true;

  const entries16x9: AssetManifest16x9<any>[] = VIDEO_MOTION_GRAPHICS_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  }));
  const entries9x16: AssetManifest9x16<any>[] = VIDEO_MOTION_GRAPHICS_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  }));

  register16x9Assets(entries16x9);
  register9x16Assets(entries9x16);
}

registerUnifiedMotionGraphics();
