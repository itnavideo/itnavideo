import type React from 'react';
import type { AccentTone } from '@/Visual Library/engine/16x9/designSystem';

export type HeadingIntent =
  | 'hook'
  | 'chapter'
  | 'tech'
  | 'comparison'
  | 'quote'
  | 'stat'
  | 'process'
  | 'concept';

export type HeadingStyleId =
  | 'editorial-marker'
  | 'mask-line-reveal'
  | 'left-accent-bar'
  | 'split-weight'
  | 'outline-to-fill'
  | 'numbered-chapter'
  | 'bracket-frame'
  | 'underline-draw'
  | 'terminal-cursor'
  | 'inverted-box'
  | 'kinetic-skew'
  | 'minimal-quote';

export interface HeadingPaletteInput {
  isDark?: boolean;
  accent?: string;
}

export interface MainHeadingProps {
  /** Primary heading text (2-7 words recommended) */
  text: string;
  /** Optional keyword(s) to emphasize structurally (marker, inverted box, underline, bold split) */
  highlightWords?: string[];
  /** Optional chapter/step index (used by numbered-chapter, bracket-frame, etc.) */
  indexNumber?: number | string;
  /** Optional short attribution or tag (used by minimal-quote, terminal-cursor) */
  attribution?: string;
  /** Dashboard-selected display font family */
  headingFont?: string;
  /** Dashboard-selected palette (light/dark + accent) */
  palette?: HeadingPaletteInput | null;
  /** Accent tone token from designSystem */
  accentTone?: AccentTone;
  /** Scene-local frame for deterministic animation timing */
  sceneFrame?: number;
  /** Scene duration in seconds */
  durationSec?: number;
  /** Alignment within parent container */
  align?: 'left' | 'center' | 'right';
  /** Base font size override in px (defaults to designSystem scale) */
  fontSize?: number;
  /** Maximum container width */
  maxWidth?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

export interface HeadingRegistryEntry {
  id: HeadingStyleId;
  label: string;
  description: string;
  intents: HeadingIntent[];
  component: React.ComponentType<MainHeadingProps>;
}
