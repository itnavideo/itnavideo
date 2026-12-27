import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export interface CameraMotionProps {
  children: React.ReactNode;
  sceneFrame?: number;
  durationSec?: number;
  intensity?: number;
}

export interface ParallaxMotionProps extends CameraMotionProps {
  /** Depth multiplier (e.g. 0.25 for background, 0.7 for midground, 1.2 for foreground) */
  depth?: number;
  direction?: 'horizontal' | 'vertical';
}

export interface ObjectMotionProps {
  children: React.ReactNode;
  sceneFrame?: number;
  durationSec?: number;
  delayFrames?: number;
}

export interface TextTransitionProps {
  children: React.ReactNode;
  sceneFrame?: number;
  durationSec?: number;
}

export type VideoAnimationType =
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'camera-drift'
  | 'parallax'
  | 'whip-pan'
  | 'handheld-float'
  | 'zoom-punch'
  | 'pop-up'
  | 'bounce'
  | 'rotate'
  | 'position-move'
  | 'fade-in-out'
  | 'slide-in-out'
  | 'slide-left'
  | 'slide-right'
  | 'blur-reveal'
  | 'flip-3d'
  | 'elastic-snap'
  | 'image-reveal'
  | 'iris-reveal'
  | 'diagonal-wipe'
  | 'shake-impact'
  | 'skew-snap'
  | 'flip-y'
  | 'swing-pendulum'
  | 'zoom-out-fade'
  | 'slide-down-exit'
  | 'typewriter'
  | 'word-stagger'
  | 'text-slide-fade'
  | 'text-mask-wipe';

function useNormalizedProgress(sceneFrame?: number, durationSec = 5): number {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  return interpolate(frame, [0, totalFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

// ── 1. CAMERA & SCENE MOTIONS ──────────────────────────────────────────────

export function ZoomInMotion({ children, sceneFrame, durationSec, intensity = 0.12 }: CameraMotionProps) {
  const p = useNormalizedProgress(sceneFrame, durationSec);
  const scale = interpolate(p, [0, 1], [1, 1 + intensity]);
  return <div style={{ width: '100%', height: '100%', transform: `scale(${scale})` }}>{children}</div>;
}

export function ZoomOutMotion({ children, sceneFrame, durationSec, intensity = 0.12 }: CameraMotionProps) {
  const p = useNormalizedProgress(sceneFrame, durationSec);
  const scale = interpolate(p, [0, 1], [1 + intensity, 1]);
  return <div style={{ width: '100%', height: '100%', transform: `scale(${scale})` }}>{children}</div>;
}

export function PanLeftMotion({ children, sceneFrame, durationSec, intensity = 60 }: CameraMotionProps) {
  const p = useNormalizedProgress(sceneFrame, durationSec);
  const x = interpolate(p, [0, 1], [0, -intensity]);
  return <div style={{ width: '100%', height: '100%', transform: `translateX(${x}px) scale(1.06)` }}>{children}</div>;
}

export function PanRightMotion({ children, sceneFrame, durationSec, intensity = 60 }: CameraMotionProps) {
  const p = useNormalizedProgress(sceneFrame, durationSec);
  const x = interpolate(p, [0, 1], [-intensity, 0]);
  return <div style={{ width: '100%', height: '100%', transform: `translateX(${x}px) scale(1.06)` }}>{children}</div>;
}

export function CameraDriftMotion({ children, sceneFrame, durationSec }: CameraMotionProps) {
  const p = useNormalizedProgress(sceneFrame, durationSec);
  const scale = interpolate(p, [0, 1], [1.0, 1.07]);
  const x = interpolate(p, [0, 1], [-18, 18]);
  const y = interpolate(p, [0, 1], [10, -10]);
  return (
    <div style={{ width: '100%', height: '100%', transform: `translate(${x}px, ${y}px) scale(${scale})` }}>
      {children}
    </div>
  );
}

export function ParallaxLayerMotion({
  children,
  sceneFrame,
  durationSec,
  depth = 0.6,
  direction = 'horizontal',
}: ParallaxMotionProps) {
  const p = useNormalizedProgress(sceneFrame, durationSec);
  const travel = 48 * depth;
  const offset = interpolate(p, [0, 1], [-travel / 2, travel / 2]);
  const transform = direction === 'horizontal' ? `translateX(${offset}px)` : `translateY(${offset}px)`;
  return <div style={{ width: '100%', height: '100%', transform }}>{children}</div>;
}

export function WhipPanMotion({ children, sceneFrame, intensity = 120 }: CameraMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 14, mass: 0.65, stiffness: 220 } });
  const x = interpolate(p, [0, 1], [intensity, 0]);
  const blur = interpolate(p, [0, 0.7, 1], [6, 1, 0], { extrapolateRight: 'clamp' });
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        transform: `translateX(${x}px) scale(1.04)`,
        filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined,
      }}
    >
      {children}
    </div>
  );
}

export function HandheldFloatMotion({ children, sceneFrame }: CameraMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (sceneFrame ?? globalFrame) / fps;
  const x = Math.sin(t * 1.3) * 5 + Math.cos(t * 0.7) * 3;
  const y = Math.cos(t * 1.1) * 4;
  const rot = Math.sin(t * 0.9) * 0.45;
  return (
    <div style={{ width: '100%', height: '100%', transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(1.02)` }}>
      {children}
    </div>
  );
}

export function ZoomPunchMotion({ children, sceneFrame, durationSec = 5 }: CameraMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 13, mass: 0.7, stiffness: 190 } });
  const norm = useNormalizedProgress(sceneFrame, durationSec);
  const scale = interpolate(p, [0, 1], [1.18, 1.0]) + norm * 0.03;
  return <div style={{ width: '100%', height: '100%', transform: `scale(${scale.toFixed(4)})` }}>{children}</div>;
}

// ── 2. ELEMENT ENTRANCES, EXITS & REVEALS ──────────────────────────────────

export function PopUpMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 14, mass: 0.7, stiffness: 180 } });
  return (
    <div style={{ opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.72, 1])})` }}>
      {children}
    </div>
  );
}

export function BounceMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 9, mass: 0.75, stiffness: 190 } });
  return (
    <div style={{ opacity: Math.min(1, p * 1.4), transform: `translateY(${interpolate(p, [0, 1], [36, 0])}px) scale(${interpolate(p, [0, 1], [0.86, 1])})` }}>
      {children}
    </div>
  );
}

export function RotateMotion({ children, sceneFrame, durationSec = 5 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const deg = interpolate(frame, [0, totalFrames], [-8, 8], { extrapolateRight: 'clamp' });
  return <div style={{ transform: `rotate(${deg}deg)` }}>{children}</div>;
}

export function PositionMoveMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 16, mass: 0.85, stiffness: 130 } });
  return (
    <div style={{ opacity: p, transform: `translate(${interpolate(p, [0, 1], [-40, 0])}px, ${interpolate(p, [0, 1], [24, 0])}px)` }}>
      {children}
    </div>
  );
}

export function FadeInOutMotion({ children, sceneFrame, durationSec = 5 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const fadeIn = interpolate(frame, [0, 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const fadeOut = interpolate(frame, [totalFrames - 10, totalFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <div style={{ opacity: Math.min(fadeIn, fadeOut) }}>{children}</div>;
}

export function SlideInOutMotion({ children, sceneFrame, durationSec = 5 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const enter = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, stiffness: 145 } });
  const exit = interpolate(frame, [totalFrames - 10, totalFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const y = interpolate(enter, [0, 1], [36, 0]) + interpolate(exit, [0, 1], [0, -28]);
  return <div style={{ opacity: Math.min(enter, 1 - exit), transform: `translateY(${y}px)` }}>{children}</div>;
}

export function SlideLeftMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 16, mass: 0.8, stiffness: 150 } });
  return (
    <div style={{ opacity: p, transform: `translateX(${interpolate(p, [0, 1], [56, 0])}px)` }}>
      {children}
    </div>
  );
}

export function SlideRightMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 16, mass: 0.8, stiffness: 150 } });
  return (
    <div style={{ opacity: p, transform: `translateX(${interpolate(p, [0, 1], [-56, 0])}px)` }}>
      {children}
    </div>
  );
}

export function BlurRevealMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 17, mass: 0.85, stiffness: 135 } });
  const blur = interpolate(p, [0, 1], [10, 0]);
  return (
    <div
      style={{
        opacity: p,
        filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined,
        transform: `scale(${interpolate(p, [0, 1], [0.96, 1])})`,
      }}
    >
      {children}
    </div>
  );
}

export function Flip3DMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 15, mass: 0.85, stiffness: 140 } });
  const rotX = interpolate(p, [0, 1], [28, 0]);
  return (
    <div style={{ opacity: p, transform: `perspective(900px) rotateX(${rotX.toFixed(2)}deg)` }}>
      {children}
    </div>
  );
}

export function ElasticSnapMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 8, mass: 0.65, stiffness: 220 } });
  return (
    <div style={{ opacity: Math.min(1, p * 1.5), transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})` }}>
      {children}
    </div>
  );
}

export function ImageRevealMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 17, mass: 0.9, stiffness: 125 } });
  const inset = interpolate(p, [0, 1], [50, 0]);
  return (
    <div style={{ clipPath: `inset(0 ${inset}% 0 ${inset}% round 18px)`, opacity: Math.min(1, p * 2) }}>
      {children}
    </div>
  );
}

export function IrisCircleRevealMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 17, mass: 0.9, stiffness: 120 } });
  const radius = interpolate(p, [0, 1], [6, 85]);
  return (
    <div style={{ clipPath: `circle(${radius.toFixed(1)}% at 50% 50%)`, opacity: Math.min(1, p * 2) }}>
      {children}
    </div>
  );
}

export function DiagonalWipeMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 16, mass: 0.85, stiffness: 135 } });
  const reveal = interpolate(p, [0, 1], [0, 130]);
  const p1 = Math.min(100, reveal).toFixed(1);
  const p2 = Math.max(0, Math.min(100, reveal - 25)).toFixed(1);
  return (
    <div style={{ clipPath: `polygon(0% 0%, ${p1}% 0%, ${p2}% 100%, 0% 100%)` }}>
      {children}
    </div>
  );
}

// ── 3. TEXT TRANSITIONS & KINETIC EXTRAS ───────────────────────────────────

export function ShakeImpactMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const decay = Math.exp(-frame / Math.max(4, fps * 0.22));
  const x = Math.sin(frame * 1.9) * 10 * decay;
  const y = Math.cos(frame * 2.4) * 6 * decay;
  const p = spring({ frame, fps, config: { damping: 14, stiffness: 200 } });
  return (
    <div style={{ opacity: Math.min(1, p * 2), transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${interpolate(p, [0, 1], [1.06, 1]).toFixed(4)})` }}>
      {children}
    </div>
  );
}

export function SkewSnapMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 15, mass: 0.7, stiffness: 185 } });
  const skewX = interpolate(p, [0, 1], [-14, 0]);
  const x = interpolate(p, [0, 1], [-48, 0]);
  return (
    <div style={{ opacity: p, transform: `translateX(${x.toFixed(1)}px) skewX(${skewX.toFixed(2)}deg)` }}>
      {children}
    </div>
  );
}

export function FlipYMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 16, mass: 0.85, stiffness: 140 } });
  const rotY = interpolate(p, [0, 1], [65, 0]);
  return (
    <div style={{ opacity: p, transform: `perspective(1000px) rotateY(${rotY.toFixed(2)}deg)` }}>
      {children}
    </div>
  );
}

export function SwingPendulumMotion({ children, sceneFrame }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const t = frame / fps;
  const enter = spring({ frame: Math.max(0, frame), fps, config: { damping: 15, stiffness: 150 } });
  const angle = Math.sin(t * Math.PI * 1.1) * 3.5;
  return (
    <div style={{ opacity: enter, transform: `rotate(${angle.toFixed(2)}deg)`, transformOrigin: 'top center' }}>
      {children}
    </div>
  );
}

export function ZoomOutFadeMotion({ children, sceneFrame, durationSec = 5 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const enter = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, stiffness: 150 } });
  const exit = interpolate(frame, [totalFrames - 10, totalFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const scale = interpolate(exit, [0, 1], [1, 0.88]);
  return (
    <div style={{ opacity: Math.min(enter, 1 - exit), transform: `scale(${scale.toFixed(4)})` }}>
      {children}
    </div>
  );
}

export function SlideDownExitMotion({ children, sceneFrame, durationSec = 5 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const enter = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, stiffness: 150 } });
  const exit = interpolate(frame, [totalFrames - 10, totalFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const y = interpolate(enter, [0, 1], [-24, 0]) + interpolate(exit, [0, 1], [0, 36]);
  return (
    <div style={{ opacity: Math.min(enter, 1 - exit), transform: `translateY(${y.toFixed(1)}px)` }}>
      {children}
    </div>
  );
}

export function TypewriterRevealMotion({ children, sceneFrame, durationSec = 2.5, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const revealFrames = Math.max(15, Math.round(Math.min(2.5, durationSec) * fps));
  const rightInset = interpolate(frame, [0, revealFrames], [100, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ clipPath: `inset(0 ${rightInset.toFixed(1)}% 0 0)` }}>
      {children}
    </div>
  );
}

export function WordStaggerMotion({ children, sceneFrame, delayFrames = 0 }: ObjectMotionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const items = React.Children.toArray(children);
  return (
    <>
      {items.map((child, idx) => {
        const p = spring({
          frame: Math.max(0, frame - idx * 3),
          fps,
          config: { damping: 16, mass: 0.7, stiffness: 170 },
        });
        return (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              opacity: p,
              transform: `translateY(${interpolate(p, [0, 1], [14, 0]).toFixed(1)}px)`,
            }}
          >
            {child}
          </span>
        );
      })}
    </>
  );
}

export function SlideFadeTextTransition({ children, sceneFrame, durationSec = 5 }: TextTransitionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const exitFrames = Math.max(6, Math.round(0.3 * fps));

  const enterOpacity = interpolate(frame, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exitOpacity = interpolate(frame, [totalFrames - exitFrames, totalFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exitY = interpolate(frame, [totalFrames - exitFrames, totalFrames], [0, -18], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div style={{ opacity: Math.min(enterOpacity, exitOpacity), transform: `translateY(${exitY}px)` }}>
      {children}
    </div>
  );
}

export function MaskWipeTextTransition({ children, sceneFrame, durationSec = 5 }: TextTransitionProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const exitFrames = Math.max(6, Math.round(0.3 * fps));

  const enterRightInset = interpolate(frame, [0, 14], [100, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exitLeftInset = interpolate(frame, [totalFrames - exitFrames, totalFrames], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div style={{ clipPath: `inset(0 ${enterRightInset}% 0 ${exitLeftInset}%)` }}>
      {children}
    </div>
  );
}

// ── 4. UNIVERSAL WRAPPER & CATALOG ─────────────────────────────────────────

const ANIMATION_COMPONENT_MAP: Record<VideoAnimationType, React.ComponentType<any>> = {
  'zoom-in': ZoomInMotion,
  'zoom-out': ZoomOutMotion,
  'pan-left': PanLeftMotion,
  'pan-right': PanRightMotion,
  'camera-drift': CameraDriftMotion,
  'parallax': ParallaxLayerMotion,
  'whip-pan': WhipPanMotion,
  'handheld-float': HandheldFloatMotion,
  'zoom-punch': ZoomPunchMotion,
  'pop-up': PopUpMotion,
  'bounce': BounceMotion,
  'rotate': RotateMotion,
  'position-move': PositionMoveMotion,
  'fade-in-out': FadeInOutMotion,
  'slide-in-out': SlideInOutMotion,
  'slide-left': SlideLeftMotion,
  'slide-right': SlideRightMotion,
  'blur-reveal': BlurRevealMotion,
  'flip-3d': Flip3DMotion,
  'elastic-snap': ElasticSnapMotion,
  'image-reveal': ImageRevealMotion,
  'iris-reveal': IrisCircleRevealMotion,
  'diagonal-wipe': DiagonalWipeMotion,
  'shake-impact': ShakeImpactMotion,
  'skew-snap': SkewSnapMotion,
  'flip-y': FlipYMotion,
  'swing-pendulum': SwingPendulumMotion,
  'zoom-out-fade': ZoomOutFadeMotion,
  'slide-down-exit': SlideDownExitMotion,
  'typewriter': TypewriterRevealMotion,
  'word-stagger': WordStaggerMotion,
  'text-slide-fade': SlideFadeTextTransition,
  'text-mask-wipe': MaskWipeTextTransition,
};

export interface VideoAnimationProps {
  type?: VideoAnimationType;
  children: React.ReactNode;
  sceneFrame?: number;
  durationSec?: number;
  delayFrames?: number;
  intensity?: number;
}

/**
 * Universal reusable animation wrapper for any 16:9 or 9:16 Creative Asset or studio template.
 */
export function VideoAnimation({
  type = 'pop-up',
  children,
  sceneFrame,
  durationSec,
  delayFrames,
  intensity,
}: VideoAnimationProps) {
  const Component = ANIMATION_COMPONENT_MAP[type] || PopUpMotion;
  return (
    <Component sceneFrame={sceneFrame} durationSec={durationSec} delayFrames={delayFrames} intensity={intensity}>
      {children}
    </Component>
  );
}

type AnimationCatalogEntry = {
  id: string;
  category: 'animation' | 'transition';
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
  component: React.ComponentType<any>;
};

export const VIDEO_ANIMATION_CATALOG: AnimationCatalogEntry[] = [
  { id: 'animation:zoom-in', category: 'animation', label: 'Camera Zoom In', description: 'Smooth continuous zoom-in camera motion', intents: ['hook', 'concept', 'story'], component: ZoomInMotion },
  { id: 'animation:zoom-out', category: 'animation', label: 'Camera Zoom Out', description: 'Smooth continuous zoom-out reveal motion', intents: ['chapter', 'editorial', 'story'], component: ZoomOutMotion },
  { id: 'animation:pan-left', category: 'animation', label: 'Camera Pan Left', description: 'Horizontal pan left motion', intents: ['story', 'process'], component: PanLeftMotion },
  { id: 'animation:pan-right', category: 'animation', label: 'Camera Pan Right', description: 'Horizontal pan right motion', intents: ['story', 'process'], component: PanRightMotion },
  { id: 'animation:camera-drift', category: 'animation', label: 'Ken Burns Camera Drift', description: 'Combined subtle pan + zoom Ken Burns motion', intents: ['story', 'editorial', 'concept'], component: CameraDriftMotion },
  { id: 'animation:parallax', category: 'animation', label: 'Parallax Depth Motion', description: 'Depth-scaled parallax layer drift', intents: ['story', 'tech', 'concept'], component: ParallaxLayerMotion },
  { id: 'animation:whip-pan', category: 'animation', label: 'Whip Pan', description: 'Fast horizontal whip-pan with motion blur', intents: ['hook', 'story'], component: WhipPanMotion },
  { id: 'animation:handheld-float', category: 'animation', label: 'Handheld Float', description: 'Organic subtle handheld camera drift', intents: ['story', 'editorial'], component: HandheldFloatMotion },
  { id: 'animation:zoom-punch', category: 'animation', label: 'Zoom Punch-In', description: 'Snappy spring punch-in for high-retention hooks', intents: ['hook', 'cta'], component: ZoomPunchMotion },
  { id: 'animation:pop-up', category: 'animation', label: 'Pop-Up Motion', description: 'Snappy scale pop-up entrance', intents: ['hook', 'stat', 'cta'], component: PopUpMotion },
  { id: 'animation:bounce', category: 'animation', label: 'Bounce Motion', description: 'Elastic bounce entrance', intents: ['hook', 'story'], component: BounceMotion },
  { id: 'animation:rotate', category: 'animation', label: 'Rotate Motion', description: 'Subtle continuous tilt rotation', intents: ['concept', 'story'], component: RotateMotion },
  { id: 'animation:position-move', category: 'animation', label: 'Position Move', description: 'Diagonal XY entrance glide', intents: ['process', 'concept'], component: PositionMoveMotion },
  { id: 'animation:fade-in-out', category: 'animation', label: 'Fade In & Out', description: 'Clean entrance and exit opacity transition', intents: ['editorial', 'context'], component: FadeInOutMotion },
  { id: 'animation:slide-in-out', category: 'animation', label: 'Slide In & Out', description: 'Vertical slide entrance and exit', intents: ['chapter', 'process'], component: SlideInOutMotion },
  { id: 'animation:slide-left', category: 'animation', label: 'Slide From Right', description: 'Crisp horizontal slide-in from right', intents: ['process', 'comparison'], component: SlideLeftMotion },
  { id: 'animation:slide-right', category: 'animation', label: 'Slide From Left', description: 'Crisp horizontal slide-in from left', intents: ['process', 'comparison'], component: SlideRightMotion },
  { id: 'animation:blur-reveal', category: 'animation', label: 'Blur Focus Reveal', description: 'Soft focus-pull blur-to-sharp entrance', intents: ['editorial', 'hook'], component: BlurRevealMotion },
  { id: 'animation:flip-3d', category: 'animation', label: '3D Perspective Flip', description: 'Perspective X-axis card reveal', intents: ['stat', 'concept'], component: Flip3DMotion },
  { id: 'animation:elastic-snap', category: 'animation', label: 'Elastic Snap', description: 'High-energy spring snap entrance', intents: ['hook', 'cta'], component: ElasticSnapMotion },
  { id: 'animation:image-reveal', category: 'animation', label: 'Center Curtain Reveal', description: 'Center-out clip-path reveal for images and cards', intents: ['hook', 'story', 'editorial'], component: ImageRevealMotion },
  { id: 'animation:iris-reveal', category: 'animation', label: 'Iris Circle Reveal', description: 'Circular iris clip-path reveal', intents: ['story', 'hook'], component: IrisCircleRevealMotion },
  { id: 'animation:diagonal-wipe', category: 'animation', label: 'Diagonal Wipe Reveal', description: 'Angled diagonal clip-path wipe', intents: ['story', 'tech'], component: DiagonalWipeMotion },
  { id: 'animation:shake-impact', category: 'animation', label: 'Shake Impact', description: 'Micro kinetic shake on hook or stat hit', intents: ['hook', 'stat'], component: ShakeImpactMotion },
  { id: 'animation:skew-snap', category: 'animation', label: 'Kinetic Skew Snap', description: 'Fast skewed horizontal snap entrance', intents: ['hook', 'cta'], component: SkewSnapMotion },
  { id: 'animation:flip-y', category: 'animation', label: '3D Horizontal Flip', description: 'Perspective Y-axis card flip entrance', intents: ['comparison', 'stat'], component: FlipYMotion },
  { id: 'animation:swing-pendulum', category: 'animation', label: 'Pendulum Swing', description: 'Gentle top-anchored pendulum swing', intents: ['story', 'concept'], component: SwingPendulumMotion },
  { id: 'animation:zoom-out-fade', category: 'animation', label: 'Zoom-Out Fade Exit', description: 'Clean scale-down exit fade', intents: ['editorial', 'context'], component: ZoomOutFadeMotion },
  { id: 'animation:slide-down-exit', category: 'animation', label: 'Slide-Down Exit', description: 'Smooth downward exit glide', intents: ['chapter', 'process'], component: SlideDownExitMotion },
  { id: 'animation:typewriter', category: 'animation', label: 'Typewriter Reveal', description: 'Left-to-right progressive typing wipe', intents: ['tech', 'editorial'], component: TypewriterRevealMotion },
  { id: 'animation:word-stagger', category: 'animation', label: 'Word Stagger', description: 'Sequential word-by-word spring rise', intents: ['hook', 'quote'], component: WordStaggerMotion },
  { id: 'transition:text-slide-fade', category: 'transition', label: 'Slide & Fade Text Transition', description: 'Clean 300ms exit fade/slide wrapper for text scenes', intents: ['hook', 'chapter', 'concept', 'editorial'], component: SlideFadeTextTransition },
  { id: 'transition:text-mask-wipe', category: 'transition', label: 'Mask Wipe Text Transition', description: 'Clip-path horizontal wipe in and out for text blocks', intents: ['tech', 'chapter', 'comparison'], component: MaskWipeTextTransition },
];

let registered = false;

export function registerUnifiedAnimations(): void {
  if (registered) return;
  registered = true;

  const entries16x9: AssetManifest16x9<any>[] = VIDEO_ANIMATION_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  }));
  const entries9x16: AssetManifest9x16<any>[] = VIDEO_ANIMATION_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  }));

  register16x9Assets(entries16x9);
  register9x16Assets(entries9x16);
}

registerUnifiedAnimations();
