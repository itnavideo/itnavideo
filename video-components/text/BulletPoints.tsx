import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { AssetPaletteInput, CreativeAssetIntent } from '@/video-components/core/types';

export type BulletPointStyleId =
  | 'check-pill'
  | 'minimal-dot'
  | 'accent-bar'
  | 'card-row'
  | 'chevron-step'
  | 'timeline-dot';

export interface BulletPointsProps {
  items: string[];
  variant?: BulletPointStyleId;
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  fontSize?: number;
  maxWidth?: number;
  staggerFrames?: number;
}

export function BulletPoints({
  items = [],
  variant = 'check-pill',
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  fontSize = 32,
  maxWidth = 1040,
  staggerFrames = 6,
}: BulletPointsProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const isDark = palette?.isDark !== false;
  const textColor = isDark ? '#F1F5F9' : '#0F172A';
  const mutedBorder = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';
  const cardBg = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.92)';
  const accent = palette?.accent || '#EA580C';

  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: variant === 'card-row' ? 14 : 16,
        maxWidth,
        width: '100%',
        position: 'relative',
      }}
    >
      {variant === 'timeline-dot' && items.length > 1 && (
        <div
          style={{
            position: 'absolute',
            left: 11,
            top: 14,
            bottom: 14,
            width: 2,
            backgroundColor: `${accent}44`,
          }}
        />
      )}

      {items.slice(0, 6).map((item, idx) => {
        const p = spring({
          frame: Math.max(0, frame - idx * staggerFrames),
          fps,
          config: { damping: 16, mass: 0.75, stiffness: 155 },
        });
        const ty = interpolate(p, [0, 1], [16, 0]);

        if (variant === 'card-row') {
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${ty.toFixed(1)}px)`,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '14px 20px',
                borderRadius: 16,
                backgroundColor: cardBg,
                border: `1px solid ${mutedBorder}`,
                fontFamily: bodyFont,
                fontSize,
                fontWeight: 600,
                color: textColor,
                lineHeight: 1.35,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  backgroundColor: accent,
                  flexShrink: 0,
                }}
              />
              <span>{item}</span>
            </div>
          );
        }

        if (variant === 'accent-bar') {
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${ty.toFixed(1)}px)`,
                display: 'flex',
                alignItems: 'stretch',
                gap: 16,
                paddingLeft: 16,
                borderLeft: `4px solid ${accent}`,
                fontFamily: bodyFont,
                fontSize,
                fontWeight: 600,
                color: textColor,
                lineHeight: 1.35,
              }}
            >
              <span>{item}</span>
            </div>
          );
        }

        if (variant === 'chevron-step') {
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${ty.toFixed(1)}px)`,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                fontFamily: bodyFont,
                fontSize,
                fontWeight: 600,
                color: textColor,
                lineHeight: 1.35,
              }}
            >
              <span style={{ color: accent, fontWeight: 900, fontSize: fontSize * 0.95 }}>›</span>
              <span>{item}</span>
            </div>
          );
        }

        if (variant === 'timeline-dot') {
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${ty.toFixed(1)}px)`,
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                fontFamily: bodyFont,
                fontSize,
                fontWeight: 600,
                color: textColor,
                lineHeight: 1.35,
                position: 'relative',
              }}
            >
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  border: `3px solid ${accent}`,
                  flexShrink: 0,
                }}
              />
              <span>{item}</span>
            </div>
          );
        }

        if (variant === 'minimal-dot') {
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${ty.toFixed(1)}px)`,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                fontFamily: bodyFont,
                fontSize,
                fontWeight: 500,
                color: textColor,
                lineHeight: 1.4,
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 999,
                  backgroundColor: accent,
                  flexShrink: 0,
                }}
              />
              <span>{item}</span>
            </div>
          );
        }

        // Default: check-pill
        return (
          <div
            key={idx}
            style={{
              opacity: p,
              transform: `translateY(${ty.toFixed(1)}px)`,
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              fontFamily: bodyFont,
              fontSize,
              fontWeight: 600,
              color: textColor,
              lineHeight: 1.35,
            }}
          >
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 999,
                backgroundColor: `${accent}22`,
                border: `1.5px solid ${accent}`,
                color: accent,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              ✓
            </span>
            <span>{item}</span>
          </div>
        );
      })}
    </div>
  );
}

export const BULLET_STYLE_CATALOG: Array<{
  id: string;
  variant: BulletPointStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'bullets:check-pill', variant: 'check-pill', label: 'Check Pill Bullets', description: 'Accent checkmark badge list', intents: ['process', 'concept'], },
  { id: 'bullets:minimal-dot', variant: 'minimal-dot', label: 'Minimal Dot Bullets', description: 'Clean editorial bullet list', intents: ['editorial', 'context'], },
  { id: 'bullets:accent-bar', variant: 'accent-bar', label: 'Left Accent Bar Bullets', description: 'Vertical accent stripe per item', intents: ['comparison', 'concept'], },
  { id: 'bullets:card-row', variant: 'card-row', label: 'Card Row Bullets', description: 'Frosted card rows for key takeaways', intents: ['process', 'stat'], },
  { id: 'bullets:chevron-step', variant: 'chevron-step', label: 'Chevron Pointer Bullets', description: 'Crisp directional chevron bullets', intents: ['process', 'tech'], },
  { id: 'bullets:timeline-dot', variant: 'timeline-dot', label: 'Connected Timeline Bullets', description: 'Vertical rail connecting bullet points', intents: ['process', 'story'], },
];

let registered = false;

export function registerUnifiedBulletPoints(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<BulletPointsProps>[] =>
    BULLET_STYLE_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'text',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        items: req.bulletItems || [],
        variant: entry.variant,
        bodyFont: req.runtime?.bodyFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: BulletPoints,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<BulletPointsProps>[]);
}

registerUnifiedBulletPoints();
