import type React from 'react';
import type { AccentTone } from '@/Visual Library/engine/16x9/designSystem';
import type { HeadingPaletteInput } from '@/Visual Library/engine/16x9/headings/types';

export type SubheadingIntent =
  | 'context'
  | 'kicker'
  | 'tech'
  | 'editorial'
  | 'metric'
  | 'quote';

export type SubheadingStyleId =
  | 'clean-muted'
  | 'eyebrow-pill'
  | 'hairline-rule'
  | 'lead-dash'
  | 'monospace-tag'
  | 'accent-dot';

export interface SubheadingProps {
  /** Supporting text (kept concise so it never competes with the Main Heading) */
  text: string;
  /** Dashboard-selected body font family */
  bodyFont?: string;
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
  /** Base font size override in px */
  fontSize?: number;
  className?: string;
  style?: React.CSSProperties;
}

export interface SubheadingRegistryEntry {
  id: SubheadingStyleId;
  label: string;
  description: string;
  intents: SubheadingIntent[];
  component: React.ComponentType<SubheadingProps>;
}
