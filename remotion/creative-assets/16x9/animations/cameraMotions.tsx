import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { type AssetManifest16x9, register16x9Assets } from '../register16x9';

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

let registered = false;

export function register16x9CameraMotions(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<any>[] = [
    { id: 'animation:zoom-in', category: 'animation', label: 'Camera Zoom In', description: 'Smooth continuous zoom-in camera motion', intents: ['hook', 'concept', 'story'], visualWeight: 'light', component: ZoomInMotion },
    { id: 'animation:zoom-out', category: 'animation', label: 'Camera Zoom Out', description: 'Smooth continuous zoom-out reveal motion', intents: ['chapter', 'editorial', 'story'], visualWeight: 'light', component: ZoomOutMotion },
    { id: 'animation:pan-left', category: 'animation', label: 'Camera Pan Left', description: 'Horizontal pan left motion', intents: ['story', 'process'], visualWeight: 'light', component: PanLeftMotion },
    { id: 'animation:pan-right', category: 'animation', label: 'Camera Pan Right', description: 'Horizontal pan right motion', intents: ['story', 'process'], visualWeight: 'light', component: PanRightMotion },
    { id: 'animation:camera-drift', category: 'animation', label: 'Ken Burns Camera Drift', description: 'Combined subtle pan + zoom Ken Burns motion', intents: ['story', 'editorial', 'concept'], visualWeight: 'light', component: CameraDriftMotion },
    { id: 'animation:parallax', category: 'animation', label: 'Parallax Depth Motion', description: 'Depth-scaled parallax layer drift', intents: ['story', 'tech', 'concept'], visualWeight: 'light', component: ParallaxLayerMotion },
  ];

  register16x9Assets(manifests);
}

register16x9CameraMotions();
