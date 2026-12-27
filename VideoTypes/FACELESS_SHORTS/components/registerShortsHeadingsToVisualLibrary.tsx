import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import {
  type AssetManifest9x16,
  register9x16Assets,
} from '@/video-components/9x16/register9x16';
import type { AssetPaletteInput } from '@/video-components/core/types';

export interface ShortsHeadingProps {
  text: string;
  headingFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  maxWidth?: number;
}

export interface ShortsSubheadingProps {
  text: string;
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  maxWidth?: number;
}

/**
 * 9:16 Vertical-First Punch Heading (1080x1920 safe width <= 968px, centered).
 */
function ShortsPunchHeading({
  text,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  maxWidth = 920,
}: ShortsHeadingProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const pop = spring({
    frame: Math.max(0, frame),
    fps,
    config: { damping: 14, mass: 0.75, stiffness: 175 },
  });
  const isDark = palette?.isDark !== false;
  const color = isDark ? '#FFFFFF' : '#0F172A';

  return (
    <div
      style={{
        maxWidth,
        margin: '0 auto',
        textAlign: 'center',
        fontFamily: headingFont,
        fontSize: text.length > 22 ? '64px' : '82px',
        fontWeight: 900,
        lineHeight: 1.06,
        letterSpacing: '-0.03em',
        color,
        opacity: pop,
        transform: `scale(${interpolate(pop, [0, 1], [0.88, 1])})`,
      }}
    >
      {text}
    </div>
  );
}

/**
 * 9:16 Vertical-First Highlight Box Heading (accent block behind vertical hook).
 */
function ShortsBoxHookHeading({
  text,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  maxWidth = 920,
}: ShortsHeadingProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const slam = spring({
    frame: Math.max(0, frame),
    fps,
    config: { damping: 15, mass: 0.8, stiffness: 165 },
  });
  const accent = palette?.accent || '#EA580C';

  return (
    <div
      style={{
        maxWidth,
        margin: '0 auto',
        display: 'inline-block',
        padding: '16px 28px',
        borderRadius: '14px',
        backgroundColor: accent,
        color: '#FFFFFF',
        textAlign: 'center',
        fontFamily: headingFont,
        fontSize: text.length > 22 ? '58px' : '74px',
        fontWeight: 900,
        lineHeight: 1.08,
        letterSpacing: '-0.025em',
        opacity: slam,
        transform: `translateY(${interpolate(slam, [0, 1], [28, 0])}px)`,
      }}
    >
      {text}
    </div>
  );
}

/**
 * 9:16 Vertical-First Supporting Subheading (compact centered kicker/context).
 */
function ShortsCenteredSubheading({
  text,
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  maxWidth = 860,
}: ShortsSubheadingProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const fade = spring({
    frame: Math.max(0, frame - 5),
    fps,
    config: { damping: 18, mass: 0.85, stiffness: 130 },
  });
  const isDark = palette?.isDark !== false;
  const color = isDark ? 'rgba(255,255,255,0.78)' : '#334155';

  return (
    <div
      style={{
        maxWidth,
        margin: '0 auto',
        textAlign: 'center',
        fontFamily: bodyFont,
        fontSize: '34px',
        fontWeight: 600,
        lineHeight: 1.32,
        color,
        opacity: fade,
        transform: `translateY(${interpolate(fade, [0, 1], [12, 0])}px)`,
      }}
    >
      {text}
    </div>
  );
}

let registered = false;

/**
 * Self-registers 9:16 Vertical Shorts headings & subheadings into CREATIVE ASSETS.
 * Strictly isolated from 16:9 packs via aspectRatio: '9:16'.
 */
export function registerFacelessShortsHeadings(): void {
  if (registered) return;
  registered = true;

  const headingManifests: AssetManifest9x16<ShortsHeadingProps>[] = [
    {
      id: 'heading:shorts-punch',
      category: 'heading',
      label: 'Shorts Punch Scale',
      description: 'Vertical centered bold display hook for 9:16 Shorts',
      intents: ['hook', 'stat', 'concept', 'chapter'],
      visualWeight: 'medium',
      constraints: {
        maxWords: 5,
        allowedDensities: ['minimal', 'split', 'dense'],
      },
      adaptProps: (req) => ({
        text: req.headingText || '',
        headingFont: req.runtime?.headingFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: ShortsPunchHeading,
    },
    {
      id: 'heading:shorts-box-hook',
      category: 'heading',
      label: 'Shorts Box Hook',
      description: 'Solid accent block hook optimized for 9:16 mobile screens',
      intents: ['hook', 'comparison', 'cta'],
      visualWeight: 'heavy',
      constraints: {
        maxWords: 4,
        allowedDensities: ['minimal', 'split'],
      },
      adaptProps: (req) => ({
        text: req.headingText || '',
        headingFont: req.runtime?.headingFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: ShortsBoxHookHeading,
    },
  ];

  const subheadingManifests: AssetManifest9x16<ShortsSubheadingProps>[] = [
    {
      id: 'subheading:shorts-centered',
      category: 'subheading',
      label: 'Shorts Centered Context',
      description: 'Compact vertical supporting line for 9:16 Shorts',
      intents: ['context', 'kicker', 'editorial'],
      visualWeight: 'light',
      constraints: {
        maxWords: 6,
        allowedDensities: ['minimal', 'split', 'dense'],
      },
      adaptProps: (req) => ({
        text: req.subheadingText || '',
        bodyFont: req.runtime?.bodyFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: ShortsCenteredSubheading,
    },
  ];

  register9x16Assets<ShortsHeadingProps>(headingManifests);
  register9x16Assets<ShortsSubheadingProps>(subheadingManifests);
}

registerFacelessShortsHeadings();
