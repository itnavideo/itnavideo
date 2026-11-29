import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { type AssetManifest16x9, register16x9Assets } from '../register16x9';

export interface ObjectMotionProps {
  children: React.ReactNode;
  sceneFrame?: number;
  durationSec?: number;
  delayFrames?: number;
}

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

export function CharacterMotion({ children, sceneFrame }: ObjectMotionProps) {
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

let registered = false;

export function register16x9ObjectMotions(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<any>[] = [
    { id: 'animation:pop-up', category: 'animation', label: 'Pop-Up Motion', description: 'Snappy scale pop-up entrance', intents: ['hook', 'stat', 'cta'], visualWeight: 'light', component: PopUpMotion },
    { id: 'animation:bounce', category: 'animation', label: 'Bounce Motion', description: 'Elastic bounce entrance', intents: ['hook', 'story'], visualWeight: 'light', component: BounceMotion },
    { id: 'animation:rotate', category: 'animation', label: 'Rotate Motion', description: 'Subtle continuous tilt rotation', intents: ['concept', 'story'], visualWeight: 'light', component: RotateMotion },
    { id: 'animation:position-move', category: 'animation', label: 'Position Move', description: 'Diagonal XY entrance glide', intents: ['process', 'concept'], visualWeight: 'light', component: PositionMoveMotion },
    { id: 'animation:fade-in-out', category: 'animation', label: 'Fade In & Out', description: 'Clean entrance and exit opacity transition', intents: ['editorial', 'context'], visualWeight: 'light', component: FadeInOutMotion },
    { id: 'animation:slide-in-out', category: 'animation', label: 'Slide In & Out', description: 'Vertical slide entrance and exit', intents: ['chapter', 'process'], visualWeight: 'light', component: SlideInOutMotion },
    { id: 'animation:image-reveal', category: 'animation', label: 'Center Curtain Reveal', description: 'Center-out clip-path reveal for images and cards', intents: ['hook', 'story', 'editorial'], visualWeight: 'light', component: ImageRevealMotion },
    { id: 'animation:hand-draw-line', category: 'animation', label: 'Hand-Draw SVG Line', description: 'Animated stroke-dashoffset hand-drawn path', intents: ['process', 'concept', 'tech'], visualWeight: 'light', component: HandDrawLine },
    { id: 'animation:character-motion', category: 'animation', label: 'Character Idle & Bob', description: 'Breathing scale and gentle bobbing rig for characters', intents: ['story', 'concept'], visualWeight: 'light', component: CharacterMotion },
  ];

  register16x9Assets(manifests);
}

register16x9ObjectMotions();
