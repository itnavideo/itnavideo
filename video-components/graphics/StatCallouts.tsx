import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { AssetPaletteInput, CreativeAssetIntent } from '@/video-components/core/types';

export type StatCalloutStyleId =
  | 'hero-counter'
  | 'growth-arrow-stat'
  | 'progress-ring-stat'
  | 'split-metric'
  | 'benchmark-bar'
  | 'delta-card';

export interface StatCalloutsProps {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  sublabel?: string;
  delta?: string;
  variant?: StatCalloutStyleId;
  headingFont?: string;
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
}

export function StatCallouts({
  value = 0,
  prefix = '',
  suffix = '',
  label,
  sublabel,
  delta = '+24%',
  variant = 'hero-counter',
  headingFont = 'Montserrat, sans-serif',
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
}: StatCalloutsProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, mass: 0.8, stiffness: 150 } });
  const countProgress = interpolate(frame, [0, 30], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const animatedVal = Math.round(value * countProgress).toLocaleString('en-US');

  const isDark = palette?.isDark !== false;
  const accent = palette?.accent || '#EA580C';
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#475569';
  const cardBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.95)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.1)';

  if (variant === 'progress-ring-stat') {
    const pct = Math.max(0, Math.min(100, value));
    const radius = 64;
    const circ = 2 * Math.PI * radius;
    const offset = circ * (1 - (pct / 100) * countProgress);
    return (
      <div style={{ opacity: p, display: 'flex', alignItems: 'center', gap: 28, padding: '24px 32px', borderRadius: 24, backgroundColor: cardBg, border: `1.5px solid ${cardBorder}` }}>
        <svg width={156} height={156} viewBox="0 0 156 156">
          <circle cx={78} cy={78} r={radius} fill="none" stroke={cardBorder} strokeWidth={12} />
          <circle cx={78} cy={78} r={radius} fill="none" stroke={accent} strokeWidth={12} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} transform="rotate(-90 78 78)" />
          <text x={78} y={86} textAnchor="middle" fill={textColor} fontSize={32} fontWeight={800} fontFamily={headingFont}>
            {prefix}{animatedVal}{suffix || '%'}
          </text>
        </svg>
        <div>
          <div style={{ fontFamily: headingFont, fontSize: 30, fontWeight: 800, color: textColor }}>{label}</div>
          {sublabel && <div style={{ fontFamily: bodyFont, fontSize: 18, color: mutedColor, marginTop: 6 }}>{sublabel}</div>}
        </div>
      </div>
    );
  }

  if (variant === 'benchmark-bar') {
    const barPct = Math.max(8, Math.min(100, value)) * countProgress;
    return (
      <div style={{ opacity: p, width: '100%', maxWidth: 760, padding: '26px 32px', borderRadius: 22, backgroundColor: cardBg, border: `1.5px solid ${cardBorder}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
          <span style={{ fontFamily: headingFont, fontSize: 26, fontWeight: 700, color: textColor }}>{label}</span>
          <span style={{ fontFamily: headingFont, fontSize: 44, fontWeight: 900, color: accent }}>{prefix}{animatedVal}{suffix}</span>
        </div>
        <div style={{ width: '100%', height: 18, borderRadius: 999, backgroundColor: cardBorder, overflow: 'hidden' }}>
          <div style={{ width: `${barPct.toFixed(1)}%`, height: '100%', borderRadius: 999, backgroundColor: accent }} />
        </div>
      </div>
    );
  }

  if (variant === 'delta-card' || variant === 'growth-arrow-stat') {
    return (
      <div style={{ opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.92, 1]).toFixed(4)})`, padding: '28px 36px', borderRadius: 24, backgroundColor: cardBg, border: `1.5px solid ${cardBorder}`, display: 'inline-flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontFamily: headingFont, fontSize: 64, fontWeight: 900, color: textColor, lineHeight: 1 }}>
            {prefix}{animatedVal}{suffix}
          </span>
          <span style={{ padding: '6px 14px', borderRadius: 999, backgroundColor: '#05966922', border: '1px solid #059669', color: '#10B981', fontFamily: bodyFont, fontSize: 18, fontWeight: 800 }}>
            ↗ {delta}
          </span>
        </div>
        <span style={{ fontFamily: bodyFont, fontSize: 22, fontWeight: 600, color: mutedColor }}>{label}</span>
      </div>
    );
  }

  if (variant === 'split-metric') {
    return (
      <div style={{ opacity: p, display: 'flex', alignItems: 'center', gap: 24, padding: '24px 32px', borderRadius: 22, backgroundColor: cardBg, borderLeft: `6px solid ${accent}`, border: `1px solid ${cardBorder}` }}>
        <span style={{ fontFamily: headingFont, fontSize: 60, fontWeight: 900, color: accent, lineHeight: 1 }}>
          {prefix}{animatedVal}{suffix}
        </span>
        <div>
          <div style={{ fontFamily: headingFont, fontSize: 26, fontWeight: 800, color: textColor }}>{label}</div>
          {sublabel && <div style={{ fontFamily: bodyFont, fontSize: 17, color: mutedColor, marginTop: 4 }}>{sublabel}</div>}
        </div>
      </div>
    );
  }

  // Default: hero-counter
  return (
    <div style={{ opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.9, 1]).toFixed(4)})`, textAlign: 'center' }}>
      <div style={{ fontFamily: headingFont, fontSize: 92, fontWeight: 900, color: accent, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
        {prefix}{animatedVal}{suffix}
      </div>
      <div style={{ marginTop: 12, fontFamily: bodyFont, fontSize: 28, fontWeight: 700, color: textColor }}>{label}</div>
      {sublabel && <div style={{ marginTop: 6, fontFamily: bodyFont, fontSize: 18, color: mutedColor }}>{sublabel}</div>}
    </div>
  );
}

export const STAT_CALLOUT_CATALOG: Array<{
  id: string;
  variant: StatCalloutStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'stat:hero-counter', variant: 'hero-counter', label: 'Hero Stat Counter', description: 'Oversized animated KPI counter', intents: ['stat', 'metric', 'hook'] },
  { id: 'stat:growth-arrow', variant: 'growth-arrow-stat', label: 'Growth Arrow Stat', description: 'KPI number paired with upward trend pill', intents: ['stat', 'metric'] },
  { id: 'stat:progress-ring', variant: 'progress-ring-stat', label: 'Progress Ring Stat', description: 'Circular SVG ring gauge with percentage', intents: ['stat', 'metric'] },
  { id: 'stat:split-metric', variant: 'split-metric', label: 'Split Metric Card', description: 'Left-aligned big figure with label', intents: ['stat', 'concept'] },
  { id: 'stat:benchmark-bar', variant: 'benchmark-bar', label: 'Benchmark Progress Bar', description: 'Animated horizontal benchmark fill bar', intents: ['stat', 'comparison'] },
  { id: 'stat:delta-card', variant: 'delta-card', label: 'Delta KPI Card', description: 'Compact metric card with growth badge', intents: ['stat', 'cta'] },
];

let registered = false;

export function registerUnifiedStatCallouts(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<StatCalloutsProps>[] =>
    STAT_CALLOUT_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'number',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'medium',
      adaptProps: (req) => ({
        value: req.numberStat?.value ?? 100,
        prefix: req.numberStat?.prefix,
        suffix: req.numberStat?.suffix,
        label: req.numberStat?.label || req.headingText || '',
        variant: entry.variant,
        headingFont: req.runtime?.headingFont,
        bodyFont: req.runtime?.bodyFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: StatCallouts,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<StatCalloutsProps>[]);
}

registerUnifiedStatCallouts();
