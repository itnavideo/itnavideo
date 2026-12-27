import React from 'react';
import { useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type ProgressIndicatorStyleId =
  | 'top-slim-bar'
  | 'chapter-segmented-bar'
  | 'circular-timer'
  | 'step-dots';

export interface ProgressIndicatorsProps {
  variant?: ProgressIndicatorStyleId;
  accentColor?: string;
  trackColor?: string;
  segments?: number;
  activeSegmentIndex?: number;
}

export function ProgressIndicators({
  variant = 'top-slim-bar',
  accentColor = '#EA580C',
  trackColor = 'rgba(255,255,255,0.18)',
  segments = 5,
  activeSegmentIndex,
}: ProgressIndicatorsProps) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames)));

  if (variant === 'circular-timer') {
    const r = 20;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - progress);
    return (
      <svg width={52} height={52} viewBox="0 0 52 52">
        <circle cx={26} cy={26} r={r} fill="none" stroke={trackColor} strokeWidth={4} />
        <circle cx={26} cy={26} r={r} fill="none" stroke={accentColor} strokeWidth={4} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} transform="rotate(-90 26 26)" />
      </svg>
    );
  }

  if (variant === 'step-dots') {
    const activeIdx = activeSegmentIndex ?? Math.min(segments - 1, Math.floor(progress * segments));
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        {Array.from({ length: segments }).map((_, i) => (
          <span
            key={i}
            style={{
              width: i === activeIdx ? 22 : 8,
              height: 8,
              borderRadius: 999,
              backgroundColor: i <= activeIdx ? accentColor : trackColor,
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'chapter-segmented-bar') {
    const activeIdx = activeSegmentIndex ?? Math.min(segments - 1, Math.floor(progress * segments));
    return (
      <div style={{ position: 'absolute', top: 18, left: 32, right: 32, display: 'flex', gap: 6, pointerEvents: 'none' }}>
        {Array.from({ length: segments }).map((_, i) => (
          <div key={i} style={{ flex: 1, height: 4, borderRadius: 999, backgroundColor: i <= activeIdx ? accentColor : trackColor }} />
        ))}
      </div>
    );
  }

  // Default: top-slim-bar
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 5, backgroundColor: trackColor, pointerEvents: 'none' }}>
      <div style={{ width: `${(progress * 100).toFixed(2)}%`, height: '100%', backgroundColor: accentColor }} />
    </div>
  );
}

export const PROGRESS_INDICATOR_CATALOG: Array<{
  id: string;
  variant: ProgressIndicatorStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'progress:top-slim-bar', variant: 'top-slim-bar', label: 'Top Slim Progress Bar', description: 'Edge-to-edge thin retention progress bar', intents: ['editorial', 'process'] },
  { id: 'progress:chapter-segmented-bar', variant: 'chapter-segmented-bar', label: 'Segmented Chapter Bar', description: 'Stories-style multi-segment progress bar', intents: ['chapter', 'story'] },
  { id: 'progress:circular-timer', variant: 'circular-timer', label: 'Circular Timer Ring', description: 'Compact corner circular countdown ring', intents: ['hook', 'stat'] },
  { id: 'progress:step-dots', variant: 'step-dots', label: 'Step Progress Dots', description: 'Minimal pill-dot sequence indicator', intents: ['process', 'concept'] },
];

let registered = false;

export function registerUnifiedProgressIndicators(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<ProgressIndicatorsProps>[] =>
    PROGRESS_INDICATOR_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'layer',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        variant: entry.variant,
        accentColor: req.runtime?.palette?.accent || '#EA580C',
      }),
      component: ProgressIndicators,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<ProgressIndicatorsProps>[]);
}

registerUnifiedProgressIndicators();
