import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import type { AssetPaletteInput } from '@/video-components/core/types';
import { type AssetManifest16x9, register16x9Assets } from '../register16x9';

export interface BulletListTextProps {
  items: string[];
  bulletStyle?: 'dot' | 'check' | 'number';
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  fontSize?: number;
  maxWidth?: number;
}

export interface BodyParagraphTextProps {
  text: string;
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  fontSize?: number;
  maxWidth?: number;
  align?: 'left' | 'center';
}

/**
 * Staggered animated bullet points (dot / check / numbered) for 16:9 scenes.
 */
export function BulletListText({
  items,
  bulletStyle = 'check',
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  fontSize = 34,
  maxWidth = 1100,
}: BulletListTextProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const isDark = palette?.isDark !== false;
  const textColor = isDark ? '#F1F5F9' : '#1E293B';
  const accent = palette?.accent || '#EA580C';

  return (
    <div
      style={{
        maxWidth,
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
        fontFamily: bodyFont,
      }}
    >
      {items.map((item, idx) => {
        const p = spring({
          frame: Math.max(0, frame - (4 + idx * 6)),
          fps,
          config: { damping: 16, mass: 0.8, stiffness: 145 },
        });
        return (
          <div
            key={idx}
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: '16px',
              opacity: p,
              transform: `translateX(${interpolate(p, [0, 1], [-22, 0])}px)`,
            }}
          >
            <span
              style={{
                minWidth: '32px',
                height: '32px',
                marginTop: '4px',
                borderRadius: bulletStyle === 'dot' ? '999px' : '8px',
                backgroundColor: bulletStyle === 'dot' ? accent : `${accent}22`,
                border: bulletStyle === 'dot' ? 'none' : `1.5px solid ${accent}`,
                color: bulletStyle === 'dot' ? '#FFFFFF' : accent,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: bulletStyle === 'dot' ? '0px' : '18px',
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {bulletStyle === 'check' ? '✓' : bulletStyle === 'number' ? idx + 1 : ''}
            </span>
            <span
              style={{
                fontSize: `${fontSize}px`,
                fontWeight: 500,
                lineHeight: 1.38,
                color: textColor,
              }}
            >
              {item}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Clean multi-line body copy block for explanatory narration support.
 */
export function BodyParagraphText({
  text,
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  fontSize = 32,
  maxWidth = 1080,
  align = 'left',
}: BodyParagraphTextProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({
    frame: Math.max(0, frame - 5),
    fps,
    config: { damping: 18, mass: 0.85, stiffness: 130 },
  });
  const isDark = palette?.isDark !== false;
  const color = isDark ? 'rgba(241,245,249,0.88)' : '#334155';

  return (
    <div
      style={{
        maxWidth,
        fontFamily: bodyFont,
        fontSize: `${fontSize}px`,
        fontWeight: 500,
        lineHeight: 1.48,
        textAlign: align,
        color,
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [14, 0])}px)`,
      }}
    >
      {text}
    </div>
  );
}

let registered = false;

export function register16x9TextBlocks(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<any>[] = [
    {
      id: 'text:bullet-list',
      category: 'text',
      label: 'Animated Bullet List',
      description: 'Staggered check/number/dot bullet points for 16:9 explainers',
      intents: ['process', 'concept', 'comparison'],
      visualWeight: 'medium',
      constraints: { allowedDensities: ['minimal', 'split', 'dense'] },
      component: BulletListText,
    },
    {
      id: 'text:body-paragraph',
      category: 'text',
      label: 'Body Paragraph Block',
      description: 'Clean multi-line supporting copy with upward settle',
      intents: ['context', 'editorial', 'story'],
      visualWeight: 'light',
      constraints: { allowedDensities: ['minimal', 'split', 'dense'] },
      component: BodyParagraphText,
    },
  ];

  register16x9Assets(manifests);
}

register16x9TextBlocks();
