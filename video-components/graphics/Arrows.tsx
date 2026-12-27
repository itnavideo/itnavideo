import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type ArrowStyleId =
  | 'curved-callout'
  | 'loop-arrow'
  | 'straight-pointer'
  | 'dashed-flow'
  | 'double-chevron'
  | 'corner-pointer';

export interface ArrowsProps {
  variant?: ArrowStyleId;
  color?: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
  rotationDeg?: number;
  sceneFrame?: number;
  delayFrames?: number;
}

const ARROW_PATHS: Record<ArrowStyleId, { viewBox: string; paths: string[]; length: number; dashed?: boolean }> = {
  'curved-callout': {
    viewBox: '0 0 160 90',
    paths: ['M 12 72 Q 70 12 142 36', 'M 124 22 L 144 36 L 128 52'],
    length: 240,
  },
  'loop-arrow': {
    viewBox: '0 0 160 100',
    paths: ['M 14 78 C 52 14, 98 86, 80 44 C 68 18, 118 16, 146 42', 'M 130 28 L 147 43 L 129 56'],
    length: 340,
  },
  'straight-pointer': {
    viewBox: '0 0 160 60',
    paths: ['M 10 30 L 144 30', 'M 126 14 L 146 30 L 126 46'],
    length: 210,
  },
  'dashed-flow': {
    viewBox: '0 0 160 60',
    paths: ['M 10 30 L 142 30', 'M 126 15 L 145 30 L 126 45'],
    length: 210,
    dashed: true,
  },
  'double-chevron': {
    viewBox: '0 0 120 60',
    paths: ['M 20 12 L 46 30 L 20 48', 'M 58 12 L 84 30 L 58 48'],
    length: 160,
  },
  'corner-pointer': {
    viewBox: '0 0 140 100',
    paths: ['M 16 14 L 16 74 L 122 74', 'M 106 58 L 124 74 L 106 90'],
    length: 260,
  },
};

/**
 * Reusable animated SVG arrows for callouts, annotations & process flows (16:9 & 9:16).
 */
export function Arrows({
  variant = 'curved-callout',
  color = '#EA580C',
  width = 160,
  height = 90,
  strokeWidth = 4.5,
  rotationDeg = 0,
  sceneFrame,
  delayFrames = 4,
}: ArrowsProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = Math.max(0, (sceneFrame ?? globalFrame) - delayFrames);
  const p = spring({ frame, fps, config: { damping: 16, mass: 0.8, stiffness: 135 } });
  const spec = ARROW_PATHS[variant] || ARROW_PATHS['curved-callout'];
  const dashOffset = interpolate(p, [0, 1], [spec.length, 0]);

  return (
    <svg
      width={width}
      height={height}
      viewBox={spec.viewBox}
      style={{
        overflow: 'visible',
        transform: rotationDeg ? `rotate(${rotationDeg}deg)` : undefined,
        opacity: Math.min(1, p * 1.8),
      }}
    >
      {spec.paths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={spec.dashed && idx === 0 ? '10 10' : spec.length}
          strokeDashoffset={spec.dashed && idx === 0 ? 0 : dashOffset}
        />
      ))}
    </svg>
  );
}

export const ARROW_STYLE_CATALOG: Array<{
  id: string;
  variant: ArrowStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'arrow:curved-callout', variant: 'curved-callout', label: 'Curved Callout Arrow', description: 'Hand-drawn curved pointer arc', intents: ['editorial', 'hook'] },
  { id: 'arrow:loop-arrow', variant: 'loop-arrow', label: 'Loop Doodle Arrow', description: 'Playful looped annotation arrow', intents: ['story', 'concept'] },
  { id: 'arrow:straight-pointer', variant: 'straight-pointer', label: 'Straight Pointer', description: 'Clean direct horizontal pointer arrow', intents: ['process', 'comparison'] },
  { id: 'arrow:dashed-flow', variant: 'dashed-flow', label: 'Dashed Flow Arrow', description: 'Technical dashed connector arrow', intents: ['tech', 'process'] },
  { id: 'arrow:double-chevron', variant: 'double-chevron', label: 'Double Chevron', description: 'Fast-forward double chevron indicator', intents: ['hook', 'cta'] },
  { id: 'arrow:corner-pointer', variant: 'corner-pointer', label: 'L-Corner Pointer', description: 'Right-angle step connector arrow', intents: ['process', 'tech'] },
];

let registered = false;

export function registerUnifiedArrows(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<ArrowsProps>[] =>
    ARROW_STYLE_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'graphic',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        variant: entry.variant,
        color: req.runtime?.palette?.accent || '#EA580C',
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: Arrows,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<ArrowsProps>[]);
}

registerUnifiedArrows();
