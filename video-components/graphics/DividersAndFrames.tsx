import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type DividerFrameStyleId =
  | 'hairline-expand'
  | 'gradient-beam'
  | 'corner-viewfinder'
  | 'split-divider'
  | 'polaroid-frame';

export interface DividersAndFramesProps {
  variant?: DividerFrameStyleId;
  accentColor?: string;
  children?: React.ReactNode;
  caption?: string;
  sceneFrame?: number;
  width?: number | string;
}

export function DividersAndFrames({
  variant = 'hairline-expand',
  accentColor = '#EA580C',
  children,
  caption,
  sceneFrame,
  width = '100%',
}: DividersAndFramesProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, mass: 0.8, stiffness: 140 } });

  if (variant === 'gradient-beam') {
    return (
      <div
        style={{
          width,
          height: 3,
          borderRadius: 999,
          transform: `scaleX(${p.toFixed(4)})`,
          background: `linear-gradient(90deg, transparent 0%, ${accentColor} 50%, transparent 100%)`,
        }}
      />
    );
  }

  if (variant === 'split-divider') {
    return (
      <div style={{ width: 3, height: '100%', minHeight: 160, transform: `scaleY(${p.toFixed(4)})`, backgroundColor: accentColor, opacity: 0.65, borderRadius: 999 }} />
    );
  }

  if (variant === 'corner-viewfinder') {
    const cornerSize = 26;
    const border = `3px solid ${accentColor}`;
    return (
      <div style={{ position: 'relative', padding: 20, opacity: p }}>
        <div style={{ position: 'absolute', top: 0, left: 0, width: cornerSize, height: cornerSize, borderTop: border, borderLeft: border }} />
        <div style={{ position: 'absolute', top: 0, right: 0, width: cornerSize, height: cornerSize, borderTop: border, borderRight: border }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: cornerSize, height: cornerSize, borderBottom: border, borderLeft: border }} />
        <div style={{ position: 'absolute', bottom: 0, right: 0, width: cornerSize, height: cornerSize, borderBottom: border, borderRight: border }} />
        {children}
      </div>
    );
  }

  if (variant === 'polaroid-frame') {
    return (
      <div
        style={{
          opacity: p,
          transform: `rotate(${interpolate(p, [0, 1], [-4, -1.5]).toFixed(2)}deg) scale(${interpolate(p, [0, 1], [0.94, 1]).toFixed(4)})`,
          backgroundColor: '#FFFFFF',
          padding: '16px 16px 36px',
          borderRadius: 8,
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.2)',
          border: '1px solid rgba(15, 23, 42, 0.08)',
        }}
      >
        {children}
        {caption && (
          <div style={{ marginTop: 14, textAlign: 'center', fontSize: 18, fontWeight: 700, color: '#334155' }}>
            {caption}
          </div>
        )}
      </div>
    );
  }

  // Default: hairline-expand
  return (
    <div
      style={{
        width,
        height: 2,
        backgroundColor: accentColor,
        opacity: 0.75,
        transform: `scaleX(${p.toFixed(4)})`,
        transformOrigin: 'left center',
        borderRadius: 999,
      }}
    />
  );
}

export const DIVIDER_FRAME_CATALOG: Array<{
  id: string;
  variant: DividerFrameStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'frame:hairline-expand', variant: 'hairline-expand', label: 'Expanding Hairline Rule', description: 'Clean animated horizontal divider rule', intents: ['editorial', 'chapter'] },
  { id: 'frame:gradient-beam', variant: 'gradient-beam', label: 'Gradient Light Beam', description: 'Center-out glowing accent divider', intents: ['tech', 'hook'] },
  { id: 'frame:corner-viewfinder', variant: 'corner-viewfinder', label: 'Viewfinder Frame', description: 'Camera corner-bracket frame wrapper', intents: ['tech', 'hook'] },
  { id: 'frame:split-divider', variant: 'split-divider', label: 'Vertical Split Divider', description: 'Clean vertical column divider line', intents: ['comparison', 'process'] },
  { id: 'frame:polaroid-frame', variant: 'polaroid-frame', label: 'Polaroid Photo Frame', description: 'Tilted editorial photo card frame', intents: ['story', 'editorial'] },
];

let registered = false;

export function registerUnifiedDividersAndFrames(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<DividersAndFramesProps>[] =>
    DIVIDER_FRAME_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'graphic',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        variant: entry.variant,
        accentColor: req.runtime?.palette?.accent || '#EA580C',
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: DividersAndFrames,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<DividersAndFramesProps>[]);
}

registerUnifiedDividersAndFrames();
