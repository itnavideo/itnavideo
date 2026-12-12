import React from 'react';
import { BracketFrameHeading } from '@/Visual Library/engine/16x9/headings/BracketFrameHeading';
import { EditorialMarkerHeading } from '@/Visual Library/engine/16x9/headings/EditorialMarkerHeading';
import { InvertedBoxHeading } from '@/Visual Library/engine/16x9/headings/InvertedBoxHeading';
import { KineticSkewHeading } from '@/Visual Library/engine/16x9/headings/KineticSkewHeading';
import { LeftAccentBarHeading } from '@/Visual Library/engine/16x9/headings/LeftAccentBarHeading';
import { MaskLineRevealHeading } from '@/Visual Library/engine/16x9/headings/MaskLineRevealHeading';
import { MinimalQuoteHeading } from '@/Visual Library/engine/16x9/headings/MinimalQuoteHeading';
import { NumberedChapterHeading } from '@/Visual Library/engine/16x9/headings/NumberedChapterHeading';
import { OutlineToFillHeading } from '@/Visual Library/engine/16x9/headings/OutlineToFillHeading';
import { SplitWeightHeading } from '@/Visual Library/engine/16x9/headings/SplitWeightHeading';
import { TerminalCursorHeading } from '@/Visual Library/engine/16x9/headings/TerminalCursorHeading';
import { UnderlineDrawHeading } from '@/Visual Library/engine/16x9/headings/UnderlineDrawHeading';
import type {
  HeadingIntent,
  HeadingRegistryEntry,
  HeadingStyleId,
  MainHeadingProps,
} from '@/Visual Library/engine/16x9/headings/types';

export const HEADING_REGISTRY: readonly HeadingRegistryEntry[] = [
  {
    id: 'editorial-marker',
    label: 'Editorial Marker Sweep',
    description: 'Highlighter tape sweep behind key phrase',
    intents: ['hook', 'concept', 'comparison'],
    component: EditorialMarkerHeading,
  },
  {
    id: 'mask-line-reveal',
    label: 'Mask Line Reveal',
    description: 'Cinematic line-by-line clip-path curtain rise',
    intents: ['hook', 'chapter', 'concept'],
    component: MaskLineRevealHeading,
  },
  {
    id: 'left-accent-bar',
    label: 'Left Accent Bar',
    description: 'Vox-style vertical bar grow with horizontal clip wipe',
    intents: ['concept', 'process', 'comparison'],
    component: LeftAccentBarHeading,
  },
  {
    id: 'split-weight',
    label: 'Split Weight Contrast',
    description: 'Light 300 copy paired with ultra-bold 900 punch keyword',
    intents: ['hook', 'comparison', 'concept'],
    component: SplitWeightHeading,
  },
  {
    id: 'outline-to-fill',
    label: 'Outline to Fill',
    description: 'Hollow stroke text that wipes into solid fill',
    intents: ['hook', 'stat', 'chapter'],
    component: OutlineToFillHeading,
  },
  {
    id: 'numbered-chapter',
    label: 'Numbered Chapter',
    description: 'Oversized tabular index + hairline rule + stacked title',
    intents: ['chapter', 'process'],
    component: NumberedChapterHeading,
  },
  {
    id: 'bracket-frame',
    label: 'Bracket Frame',
    description: 'Viewfinder corner brackets snapping around the headline',
    intents: ['tech', 'hook', 'stat'],
    component: BracketFrameHeading,
  },
  {
    id: 'underline-draw',
    label: 'SVG Underline Draw',
    description: 'Clean editorial title with animated SVG stroke underline',
    intents: ['concept', 'hook', 'comparison'],
    component: UnderlineDrawHeading,
  },
  {
    id: 'terminal-cursor',
    label: 'Terminal Cursor',
    description: 'Typewriter reveal with prompt prefix and blinking cursor',
    intents: ['tech', 'process'],
    component: TerminalCursorHeading,
  },
  {
    id: 'inverted-box',
    label: 'Inverted Box Punch',
    description: 'Solid contrast rectangle punch behind the focal phrase',
    intents: ['hook', 'comparison', 'stat'],
    component: InvertedBoxHeading,
  },
  {
    id: 'kinetic-skew',
    label: 'Kinetic Skew Slam',
    description: 'High-energy horizontal velocity slam with skew settle',
    intents: ['hook', 'stat'],
    component: KineticSkewHeading,
  },
  {
    id: 'minimal-quote',
    label: 'Minimal Quote',
    description: 'Oversized typographic quote mark with optional attribution',
    intents: ['quote', 'concept'],
    component: MinimalQuoteHeading,
  },
] as const;

export const HEADING_MAP: Record<HeadingStyleId, HeadingRegistryEntry> =
  HEADING_REGISTRY.reduce(
    (acc, entry) => {
      acc[entry.id] = entry;
      return acc;
    },
    {} as Record<HeadingStyleId, HeadingRegistryEntry>
  );

export interface HeadingSelectionContext {
  text: string;
  intent?: HeadingIntent;
  previousHeadingId?: HeadingStyleId;
  /** Recent heading IDs across the last 2-3 scenes to keep long videos fresh */
  recentHeadingIds?: HeadingStyleId[];
  /** Allow repeating previousHeadingId when editorially intentional (e.g. Step 1 -> Step 2) */
  allowEditorialRepeat?: boolean;
  hasSupportingSubheading?: boolean;
  /** Visual complexity of existing scene elements */
  sceneDensity?: 'minimal' | 'split' | 'dense';
  /** True when the scene already contains charts, mockups, or framed cards */
  hasHeavyVisual?: boolean;
  hasIndexNumber?: boolean;
  hasAttribution?: boolean;
  /** Deterministic tie-breaker seed (e.g. scene index) */
  sceneIndex?: number;
}

const FRAMED_STYLES = new Set<HeadingStyleId>([
  'bracket-frame',
  'inverted-box',
  'editorial-marker',
]);

const CLEAN_EDITORIAL_STYLES = new Set<HeadingStyleId>([
  'left-accent-bar',
  'mask-line-reveal',
  'split-weight',
  'underline-draw',
]);

/**
 * Stage 1 (Filter): Narrow the full registry (12 -> 100+ styles) down to
 * only the styles structurally suitable for this scene's text, intent, and density.
 */
function filterSuitableHeadings(ctx: HeadingSelectionContext): HeadingRegistryEntry[] {
  const words = ctx.text.trim().split(/\s+/).filter(Boolean).length;
  const intent = ctx.intent || 'concept';
  const density = ctx.sceneDensity || (ctx.hasHeavyVisual ? 'dense' : 'minimal');

  const suitable = HEADING_REGISTRY.filter((entry) => {
    // Exclude styles that break readability on long multi-word headings
    if (
      words > 8 &&
      (entry.id === 'terminal-cursor' ||
        entry.id === 'bracket-frame' ||
        entry.id === 'outline-to-fill')
    ) {
      return false;
    }

    // Quote style only when intent is quote or explicit attribution exists
    if (entry.id === 'minimal-quote' && intent !== 'quote' && !ctx.hasAttribution) {
      return false;
    }

    // Avoid heavy framed headings when the scene already has dense visual clutter
    if (density === 'dense' && entry.id === 'bracket-frame') {
      return false;
    }

    return true;
  });

  // Prefer entries matching the semantic intent when available
  const intentMatched = suitable.filter((entry) => entry.intents.includes(intent));
  return intentMatched.length > 0 ? intentMatched : suitable;
}

/**
 * Stage 2 (Rank & Variety): Select the best heading from the suitable shortlist
 * while maintaining variety across consecutive scenes (unless editorial repeat applies).
 */
export function pickHeadingForScene(ctx: HeadingSelectionContext): HeadingStyleId {
  const words = ctx.text.trim().split(/\s+/).filter(Boolean).length;
  const intent = ctx.intent || 'concept';
  const density = ctx.sceneDensity || (ctx.hasHeavyVisual ? 'dense' : 'minimal');
  const shortlist = filterSuitableHeadings(ctx);

  // Exclude previous scene style unless editorial repeat is intentional
  // (e.g., consecutive numbered chapter/process steps)
  const isEditorialSeries =
    Boolean(ctx.allowEditorialRepeat) ||
    (Boolean(ctx.hasIndexNumber) &&
      ctx.previousHeadingId === 'numbered-chapter' &&
      (intent === 'chapter' || intent === 'process'));

  const pool =
    !isEditorialSeries && ctx.previousHeadingId && shortlist.length > 1
      ? shortlist.filter((e) => e.id !== ctx.previousHeadingId)
      : shortlist;

  let bestId: HeadingStyleId = pool[0]?.id || 'mask-line-reveal';
  let bestScore = -Infinity;

  pool.forEach((entry, idx) => {
    let score = 0;

    // 1. Primary intent alignment
    if (entry.intents[0] === intent) score += 24;
    else if (entry.intents.includes(intent)) score += 14;

    // 2. Editorial series continuity bonus
    if (isEditorialSeries && entry.id === ctx.previousHeadingId) {
      score += 28;
    }

    // 3. Metadata affinity
    if (ctx.hasIndexNumber && entry.id === 'numbered-chapter') score += 30;
    if (ctx.hasAttribution && entry.id === 'minimal-quote') score += 35;

    // 4. Length-to-composition fit
    if (words <= 3) {
      if (
        entry.id === 'inverted-box' ||
        entry.id === 'bracket-frame' ||
        entry.id === 'kinetic-skew' ||
        entry.id === 'outline-to-fill'
      ) {
        score += 20;
      }
    } else if (words <= 7) {
      if (
        entry.id === 'editorial-marker' ||
        entry.id === 'mask-line-reveal' ||
        entry.id === 'underline-draw' ||
        entry.id === 'split-weight'
      ) {
        score += 18;
      }
    } else if (
      entry.id === 'left-accent-bar' ||
      entry.id === 'minimal-quote' ||
      entry.id === 'mask-line-reveal'
    ) {
      score += 22;
    }

    // 5. Visual balance with existing scene elements
    if (density === 'dense' || ctx.hasHeavyVisual) {
      if (CLEAN_EDITORIAL_STYLES.has(entry.id)) score += 18;
      if (FRAMED_STYLES.has(entry.id)) score -= 14;
    } else if (density === 'minimal') {
      if (FRAMED_STYLES.has(entry.id) || entry.id === 'outline-to-fill') {
        score += 16;
      }
    }

    // 6. Supporting subheading harmony
    if (ctx.hasSupportingSubheading && entry.id === 'bracket-frame') {
      score -= 10;
    }

    // 7. Recent-window freshness penalty (scales cleanly to 50-100+ styles)
    if (!isEditorialSeries && ctx.recentHeadingIds?.includes(entry.id)) {
      score -= 12;
    }

    // 8. Deterministic variety tie-breaker
    const seed = ctx.sceneIndex ?? words;
    score += ((idx + seed) % 5) * 0.5;

    if (score > bestScore) {
      bestScore = score;
      bestId = entry.id;
    }
  });

  return bestId;
}

export interface MainHeadingRendererProps extends MainHeadingProps {
  variant?: HeadingStyleId;
}

/**
 * Registry-backed Main Heading renderer.
 */
export function MainHeading({
  variant = 'mask-line-reveal',
  ...props
}: MainHeadingRendererProps) {
  const entry = HEADING_MAP[variant] || HEADING_MAP['mask-line-reveal'];
  const Component = entry.component;
  return React.createElement(Component, props);
}
