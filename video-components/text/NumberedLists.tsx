import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { AssetPaletteInput, CreativeAssetIntent } from '@/video-components/core/types';

export type NumberedListStyleId =
  | 'circle-badge'
  | 'oversized-editorial'
  | 'vertical-rail'
  | 'pill-counter'
  | 'step-cards'
  | 'grid-numbers';

export interface NumberedListsProps {
  items: string[];
  variant?: NumberedListStyleId;
  headingFont?: string;
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  fontSize?: number;
  maxWidth?: number;
  staggerFrames?: number;
}

export function NumberedLists({
  items = [],
  variant = 'circle-badge',
  headingFont = 'Montserrat, sans-serif',
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  fontSize = 30,
  maxWidth = 1080,
  staggerFrames = 6,
}: NumberedListsProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const isDark = palette?.isDark !== false;
  const textColor = isDark ? '#F1F5F9' : '#0F172A';
  const cardBg = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.94)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';
  const accent = palette?.accent || '#EA580C';

  if (!Array.isArray(items) || items.length === 0) return null;

  const isGrid = variant === 'grid-numbers';

  return (
    <div
      style={{
        display: isGrid ? 'grid' : 'flex',
        gridTemplateColumns: isGrid ? 'repeat(2, minmax(0, 1fr))' : undefined,
        flexDirection: isGrid ? undefined : 'column',
        gap: isGrid ? 16 : 14,
        maxWidth,
        width: '100%',
        position: 'relative',
      }}
    >
      {variant === 'vertical-rail' && items.length > 1 && (
        <div
          style={{
            position: 'absolute',
            left: 19,
            top: 20,
            bottom: 20,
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
        const numLabel = String(idx + 1).padStart(2, '0');

        if (variant === 'oversized-editorial') {
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${ty.toFixed(1)}px)`,
                display: 'flex',
                alignItems: 'baseline',
                gap: 20,
                paddingBottom: 10,
                borderBottom: `1px solid ${cardBorder}`,
              }}
            >
              <span
                style={{
                  fontFamily: headingFont,
                  fontSize: fontSize * 1.35,
                  fontWeight: 900,
                  color: accent,
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1,
                }}
              >
                {numLabel}
              </span>
              <span style={{ fontFamily: bodyFont, fontSize, fontWeight: 600, color: textColor, lineHeight: 1.3 }}>
                {item}
              </span>
            </div>
          );
        }

        if (variant === 'pill-counter') {
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${ty.toFixed(1)}px)`,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <span
                style={{
                  padding: '5px 14px',
                  borderRadius: 999,
                  backgroundColor: accent,
                  color: '#FFFFFF',
                  fontFamily: headingFont,
                  fontSize: Math.max(15, fontSize * 0.55),
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                STEP {idx + 1}
              </span>
              <span style={{ fontFamily: bodyFont, fontSize, fontWeight: 600, color: textColor, lineHeight: 1.35 }}>
                {item}
              </span>
            </div>
          );
        }

        if (variant === 'step-cards' || variant === 'grid-numbers') {
          return (
            <div
              key={idx}
              style={{
                opacity: p,
                transform: `translateY(${ty.toFixed(1)}px)`,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '14px 18px',
                borderRadius: 16,
                backgroundColor: cardBg,
                border: `1px solid ${cardBorder}`,
              }}
            >
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: `${accent}20`,
                  border: `1.5px solid ${accent}`,
                  color: accent,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: headingFont,
                  fontSize: Math.max(16, fontSize * 0.62),
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {idx + 1}
              </span>
              <span style={{ fontFamily: bodyFont, fontSize: isGrid ? fontSize * 0.85 : fontSize, fontWeight: 600, color: textColor, lineHeight: 1.32 }}>
                {item}
              </span>
            </div>
          );
        }

        // Default: circle-badge & vertical-rail
        return (
          <div
            key={idx}
            style={{
              opacity: p,
              transform: `translateY(${ty.toFixed(1)}px)`,
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              position: 'relative',
            }}
          >
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 999,
                backgroundColor: accent,
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: headingFont,
                fontSize: Math.max(16, fontSize * 0.65),
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {idx + 1}
            </span>
            <span style={{ fontFamily: bodyFont, fontSize, fontWeight: 600, color: textColor, lineHeight: 1.35 }}>
              {item}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const NUMBERED_LIST_STYLE_CATALOG: Array<{
  id: string;
  variant: NumberedListStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'numbered:circle-badge', variant: 'circle-badge', label: 'Circle Badge List', description: 'Solid accent circle numbered steps', intents: ['process', 'concept'] },
  { id: 'numbered:oversized-editorial', variant: 'oversized-editorial', label: 'Oversized Editorial Numbers', description: '01, 02 tabular numbers with hairline dividers', intents: ['editorial', 'chapter'] },
  { id: 'numbered:vertical-rail', variant: 'vertical-rail', label: 'Connected Rail Steps', description: 'Vertical rail linking sequential steps', intents: ['process', 'story'] },
  { id: 'numbered:pill-counter', variant: 'pill-counter', label: 'Step Pill Counter', description: 'STEP 1 pill badges for tutorials', intents: ['process', 'tech'] },
  { id: 'numbered:step-cards', variant: 'step-cards', label: 'Numbered Step Cards', description: 'Frosted horizontal cards with numbered badges', intents: ['process', 'comparison'] },
  { id: 'numbered:grid-numbers', variant: 'grid-numbers', label: '2-Column Number Grid', description: 'Compact 2-column numbered card grid', intents: ['stat', 'process'] },
];

let registered = false;

export function registerUnifiedNumberedLists(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<NumberedListsProps>[] =>
    NUMBERED_LIST_STYLE_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'text',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'medium',
      adaptProps: (req) => ({
        items: req.bulletItems || [],
        variant: entry.variant,
        headingFont: req.runtime?.headingFont,
        bodyFont: req.runtime?.bodyFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: NumberedLists,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<NumberedListsProps>[]);
}

registerUnifiedNumberedLists();
