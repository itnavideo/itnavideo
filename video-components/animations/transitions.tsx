import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type VideoTransitionType =
  | 'hard-cut'
  | 'crossfade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'wipe-left'
  | 'wipe-right'
  | 'wipe-up'
  | 'wipe-down'
  | 'zoom-through'
  | 'zoom-out-cut'
  | 'whip-pan'
  | 'iris-circle'
  | 'flash-cut'
  | 'glitch-cut'
  | 'blur-dissolve'
  | 'split-curtain'
  | 'flip-3d';

export interface VideoTransitionProps {
  type?: VideoTransitionType;
  children: React.ReactNode;
  sceneFrame?: number;
  durationSec?: number;
  transitionFrames?: number;
  exitEnabled?: boolean;
}

function useTransitionWindow(sceneFrame?: number, durationSec = 5, transitionFrames = 12) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const win = Math.max(6, transitionFrames);

  const enter = interpolate(frame, [0, win], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exit = interpolate(frame, [totalFrames - win, totalFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const enterSpring = spring({
    frame: Math.max(0, frame),
    fps,
    config: { damping: 17, mass: 0.8, stiffness: 150 },
  });

  return { frame, fps, totalFrames, enter, exit, enterSpring };
}

export function HardCutTransition({ children }: VideoTransitionProps) {
  return <div style={{ width: '100%', height: '100%' }}>{children}</div>;
}

export function CrossfadeTransition({ children, sceneFrame, durationSec, transitionFrames, exitEnabled = true }: VideoTransitionProps) {
  const { enter, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const opacity = exitEnabled ? Math.min(enter, 1 - exit) : enter;
  return <div style={{ width: '100%', height: '100%', opacity }}>{children}</div>;
}

export function SlidePushTransition({
  children,
  sceneFrame,
  durationSec,
  transitionFrames,
  exitEnabled = true,
  direction = 'left',
}: VideoTransitionProps & { direction?: 'left' | 'right' | 'up' | 'down' }) {
  const { enterSpring, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const axis = direction === 'left' || direction === 'right' ? 'X' : 'Y';
  const sign = direction === 'left' || direction === 'up' ? 1 : -1;
  const enterOffset = interpolate(enterSpring, [0, 1], [100 * sign, 0]);
  const exitOffset = exitEnabled ? interpolate(exit, [0, 1], [0, -100 * sign]) : 0;
  const totalOffset = enterOffset + exitOffset;
  return (
    <div style={{ width: '100%', height: '100%', transform: `translate${axis}(${totalOffset.toFixed(2)}%)` }}>
      {children}
    </div>
  );
}

export function WipeTransition({
  children,
  sceneFrame,
  durationSec,
  transitionFrames,
  exitEnabled = true,
  direction = 'left',
}: VideoTransitionProps & { direction?: 'left' | 'right' | 'up' | 'down' }) {
  const { enter, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const e = interpolate(enter, [0, 1], [100, 0]);
  const x = exitEnabled ? interpolate(exit, [0, 1], [0, 100]) : 0;

  let clipPath = `inset(0 ${e.toFixed(1)}% 0 ${x.toFixed(1)}%)`;
  if (direction === 'right') clipPath = `inset(0 ${x.toFixed(1)}% 0 ${e.toFixed(1)}%)`;
  if (direction === 'up') clipPath = `inset(${e.toFixed(1)}% 0 ${x.toFixed(1)}% 0)`;
  if (direction === 'down') clipPath = `inset(${x.toFixed(1)}% 0 ${e.toFixed(1)}% 0)`;

  return <div style={{ width: '100%', height: '100%', clipPath }}>{children}</div>;
}

export function ZoomThroughTransition({ children, sceneFrame, durationSec, transitionFrames, exitEnabled = true }: VideoTransitionProps) {
  const { enterSpring, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const enterScale = interpolate(enterSpring, [0, 1], [0.85, 1]);
  const exitScale = exitEnabled ? interpolate(exit, [0, 1], [1, 1.18]) : 1;
  const opacity = exitEnabled ? Math.min(enterSpring, 1 - exit) : enterSpring;
  return (
    <div style={{ width: '100%', height: '100%', opacity, transform: `scale(${(enterScale * exitScale).toFixed(4)})` }}>
      {children}
    </div>
  );
}

export function ZoomOutCutTransition({ children, sceneFrame, durationSec, transitionFrames, exitEnabled = true }: VideoTransitionProps) {
  const { enterSpring, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const enterScale = interpolate(enterSpring, [0, 1], [1.18, 1]);
  const exitScale = exitEnabled ? interpolate(exit, [0, 1], [1, 0.86]) : 1;
  const opacity = exitEnabled ? Math.min(enterSpring, 1 - exit) : enterSpring;
  return (
    <div style={{ width: '100%', height: '100%', opacity, transform: `scale(${(enterScale * exitScale).toFixed(4)})` }}>
      {children}
    </div>
  );
}

export function WhipPanTransition({ children, sceneFrame, durationSec, transitionFrames = 10, exitEnabled = true }: VideoTransitionProps) {
  const { frame, totalFrames, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const enterProgress = interpolate(frame, [0, transitionFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const enterX = interpolate(enterProgress, [0, 1], [90, 0]);
  const exitX = exitEnabled ? interpolate(exit, [0, 1], [0, -90]) : 0;
  const isBlurring = frame < transitionFrames || (exitEnabled && frame > totalFrames - transitionFrames);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        transform: `translateX(${(enterX + exitX).toFixed(1)}%) scale(${isBlurring ? 1.04 : 1})`,
        filter: isBlurring ? 'blur(5px)' : undefined,
      }}
    >
      {children}
    </div>
  );
}

export function IrisTransition({ children, sceneFrame, durationSec, transitionFrames, exitEnabled = true }: VideoTransitionProps) {
  const { enterSpring, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const enterRadius = interpolate(enterSpring, [0, 1], [0, 85]);
  const exitRadius = exitEnabled ? interpolate(exit, [0, 1], [85, 0]) : 85;
  const radius = Math.min(enterRadius, exitRadius);
  return <div style={{ width: '100%', height: '100%', clipPath: `circle(${radius.toFixed(1)}% at 50% 50%)` }}>{children}</div>;
}

export function FlashCutTransition({ children, sceneFrame, durationSec, transitionFrames = 8 }: VideoTransitionProps) {
  const { frame } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const flashOpacity = interpolate(frame, [0, 3, transitionFrames], [0.9, 0.55, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {children}
      {flashOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#FFFFFF',
            opacity: flashOpacity,
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
}

export function GlitchCutTransition({ children, sceneFrame, durationSec, transitionFrames = 8 }: VideoTransitionProps) {
  const { frame } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const active = frame < transitionFrames;
  const jitterX = active ? Math.sin(frame * 4.5) * 14 : 0;
  const skew = active ? Math.cos(frame * 3.8) * 5 : 0;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        transform: active ? `translateX(${jitterX.toFixed(1)}px) skewX(${skew.toFixed(2)}deg)` : undefined,
        filter: active ? 'contrast(1.18) saturate(1.25)' : undefined,
      }}
    >
      {children}
    </div>
  );
}

export function BlurDissolveTransition({ children, sceneFrame, durationSec, transitionFrames, exitEnabled = true }: VideoTransitionProps) {
  const { enter, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const opacity = exitEnabled ? Math.min(enter, 1 - exit) : enter;
  const blur = interpolate(opacity, [0, 1], [14, 0]);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        opacity,
        filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined,
      }}
    >
      {children}
    </div>
  );
}

export function SplitCurtainTransition({ children, sceneFrame, durationSec, transitionFrames, exitEnabled = true }: VideoTransitionProps) {
  const { enterSpring, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const enterInset = interpolate(enterSpring, [0, 1], [50, 0]);
  const exitInset = exitEnabled ? interpolate(exit, [0, 1], [0, 50]) : 0;
  const inset = Math.max(enterInset, exitInset);
  return <div style={{ width: '100%', height: '100%', clipPath: `inset(0 ${inset.toFixed(1)}% 0 ${inset.toFixed(1)}%)` }}>{children}</div>;
}

export function Flip3DTransition({ children, sceneFrame, durationSec, transitionFrames, exitEnabled = true }: VideoTransitionProps) {
  const { enterSpring, exit } = useTransitionWindow(sceneFrame, durationSec, transitionFrames);
  const enterRot = interpolate(enterSpring, [0, 1], [75, 0]);
  const exitRot = exitEnabled ? interpolate(exit, [0, 1], [0, -75]) : 0;
  const opacity = exitEnabled ? Math.min(enterSpring, 1 - exit) : enterSpring;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        opacity,
        transform: `perspective(1200px) rotateY(${(enterRot + exitRot).toFixed(2)}deg)`,
      }}
    >
      {children}
    </div>
  );
}

export function VideoTransition({ type = 'crossfade', ...rest }: VideoTransitionProps) {
  switch (type) {
    case 'hard-cut':
      return <HardCutTransition {...rest} />;
    case 'slide-left':
      return <SlidePushTransition {...rest} direction="left" />;
    case 'slide-right':
      return <SlidePushTransition {...rest} direction="right" />;
    case 'slide-up':
      return <SlidePushTransition {...rest} direction="up" />;
    case 'slide-down':
      return <SlidePushTransition {...rest} direction="down" />;
    case 'wipe-left':
      return <WipeTransition {...rest} direction="left" />;
    case 'wipe-right':
      return <WipeTransition {...rest} direction="right" />;
    case 'wipe-up':
      return <WipeTransition {...rest} direction="up" />;
    case 'wipe-down':
      return <WipeTransition {...rest} direction="down" />;
    case 'zoom-through':
      return <ZoomThroughTransition {...rest} />;
    case 'zoom-out-cut':
      return <ZoomOutCutTransition {...rest} />;
    case 'whip-pan':
      return <WhipPanTransition {...rest} />;
    case 'iris-circle':
      return <IrisTransition {...rest} />;
    case 'flash-cut':
      return <FlashCutTransition {...rest} />;
    case 'glitch-cut':
      return <GlitchCutTransition {...rest} />;
    case 'blur-dissolve':
      return <BlurDissolveTransition {...rest} />;
    case 'split-curtain':
      return <SplitCurtainTransition {...rest} />;
    case 'flip-3d':
      return <Flip3DTransition {...rest} />;
    case 'crossfade':
    default:
      return <CrossfadeTransition {...rest} />;
  }
}

type TransitionCatalogEntry = {
  id: string;
  category: 'transition';
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
  component: React.ComponentType<any>;
};

export const VIDEO_TRANSITIONS_CATALOG: TransitionCatalogEntry[] = [
  { id: 'transition:hard-cut', category: 'transition', label: 'Hard Cut', description: 'Direct instantaneous scene cut with zero fade', intents: ['hook', 'tech'], component: HardCutTransition },
  { id: 'transition:crossfade', category: 'transition', label: 'Crossfade Dissolve', description: 'Smooth opacity blend between scenes', intents: ['editorial', 'story', 'context'], component: CrossfadeTransition },
  { id: 'transition:slide-left', category: 'transition', label: 'Slide Push Left', description: 'Horizontal slide-in from right to left', intents: ['process', 'story'], component: SlidePushTransition },
  { id: 'transition:slide-right', category: 'transition', label: 'Slide Push Right', description: 'Horizontal slide-in from left to right', intents: ['process', 'story'], component: SlidePushTransition },
  { id: 'transition:slide-up', category: 'transition', label: 'Slide Push Up', description: 'Vertical upward slide push transition', intents: ['chapter', 'process'], component: SlidePushTransition },
  { id: 'transition:wipe-left', category: 'transition', label: 'Wipe Left', description: 'Crisp horizontal clip-path wipe', intents: ['tech', 'comparison'], component: WipeTransition },
  { id: 'transition:wipe-up', category: 'transition', label: 'Wipe Up', description: 'Crisp vertical upward wipe transition', intents: ['tech', 'chapter'], component: WipeTransition },
  { id: 'transition:wipe-down', category: 'transition', label: 'Wipe Down', description: 'Crisp vertical downward wipe transition', intents: ['tech', 'chapter'], component: WipeTransition },
  { id: 'transition:zoom-through', category: 'transition', label: 'Zoom Through', description: 'Dynamic camera zoom-through cut', intents: ['hook', 'story'], component: ZoomThroughTransition },
  { id: 'transition:zoom-out-cut', category: 'transition', label: 'Zoom-Out Cut', description: 'Smooth scale-down reverse zoom cut', intents: ['editorial', 'story'], component: ZoomOutCutTransition },
  { id: 'transition:whip-pan', category: 'transition', label: 'Whip Pan', description: 'Fast horizontal whip-pan with motion blur', intents: ['hook', 'story'], component: WhipPanTransition },
  { id: 'transition:iris-circle', category: 'transition', label: 'Iris Circle', description: 'Circular iris open & close transition', intents: ['story', 'hook'], component: IrisTransition },
  { id: 'transition:flash-cut', category: 'transition', label: 'White Flash Cut', description: 'Punchy broadcast white flash cut', intents: ['hook', 'cta'], component: FlashCutTransition },
  { id: 'transition:glitch-cut', category: 'transition', label: 'Digital Glitch Cut', description: 'Crisp digital slice & jitter cut for tech', intents: ['tech', 'hook'], component: GlitchCutTransition },
  { id: 'transition:blur-dissolve', category: 'transition', label: 'Blur Dissolve', description: 'Soft focus-blur crossfade transition', intents: ['editorial', 'chapter'], component: BlurDissolveTransition },
  { id: 'transition:split-curtain', category: 'transition', label: 'Split Curtain', description: 'Center-out curtain reveal & close', intents: ['chapter', 'editorial'], component: SplitCurtainTransition },
  { id: 'transition:flip-3d', category: 'transition', label: '3D Flip', description: 'Perspective Y-axis flip transition', intents: ['comparison', 'stat'], component: Flip3DTransition },
];

let registered = false;

export function registerUnifiedTransitions(): void {
  if (registered) return;
  registered = true;

  const entries16x9: AssetManifest16x9<any>[] = VIDEO_TRANSITIONS_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  }));
  const entries9x16: AssetManifest9x16<any>[] = VIDEO_TRANSITIONS_CATALOG.map((item) => ({
    ...item,
    visualWeight: 'light' as const,
  }));

  register16x9Assets(entries16x9);
  register9x16Assets(entries9x16);
}

registerUnifiedTransitions();
