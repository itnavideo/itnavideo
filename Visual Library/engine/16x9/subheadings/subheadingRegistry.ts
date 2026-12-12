import React from 'react';
import type { HeadingStyleId } from '@/Visual Library/engine/16x9/headings/types';
import { AccentDotSubheading } from '@/Visual Library/engine/16x9/subheadings/AccentDotSubheading';
import { CleanMutedSubheading } from '@/Visual Library/engine/16x9/subheadings/CleanMutedSubheading';
import { EyebrowPillSubheading } from '@/Visual Library/engine/16x9/subheadings/EyebrowPillSubheading';
import { HairlineRuleSubheading } from '@/Visual Library/engine/16x9/subheadings/HairlineRuleSubheading';
import { LeadDashSubheading } from '@/Visual Library/engine/16x9/subheadings/LeadDashSubheading';
import { MonospaceTagSubheading } from '@/Visual Library/engine/16x9/subheadings/MonospaceTagSubheading';
import type {
  SubheadingIntent,
  SubheadingProps,
  SubheadingRegistryEntry,
  SubheadingStyleId,
} from '@/Visual Library/engine/16x9/subheadings/types';

export const SUBHEADING_REGISTRY: readonly SubheadingRegistryEntry[] = [
  {
    id: 'clean-muted',
    label: 'Clean Muted',
    description: 'Subtle secondary text with gentle upward settle',
    intents: ['context', 'editorial'],
    component: CleanMutedSubheading,
  },
  {
    id: 'eyebrow-pill',
    label: 'Eyebrow Pill',
    description: 'Compact bordered kicker pill for section/category labels',
    intents: ['kicker', 'editorial'],
    component: EyebrowPillSubheading,
  },
  {
    id: 'hairline-rule',
    label: 'Hairline Rule',
    description: 'Expanding 1px horizontal line paired with supporting copy',
    intents: ['editorial', 'context'],
    component: HairlineRuleSubheading,
  },
  {
    id: 'lead-dash',
    label: 'Lead Dash',
    description: 'Em-dash prefix lead-in for explanatory subtitles',
    intents: ['context', 'quote', 'editorial'],
    component: LeadDashSubheading,
  },
  {
    id: 'monospace-tag',
    label: 'Monospace Tag',
    description: 'Technical [ LABEL ] micro-header',
    intents: ['tech', 'kicker', 'metric'],
    component: MonospaceTagSubheading,
  },
  {
    id: 'accent-dot',
    label: 'Accent Dot',
    description: 'Small indicator dot paired with concise supporting text',
    intents: ['metric', 'tech', 'context'],
    component: AccentDotSubheading,
  },
] as const;

export const SUBHEADING_MAP: Record<SubheadingStyleId, SubheadingRegistryEntry> =
  SUBHEADING_REGISTRY.reduce(
    (acc, entry) => {
      acc[entry.id] = entry;
      return acc;
    },
    {} as Record<SubheadingStyleId, SubheadingRegistryEntry>
  );

export interface SubheadingSelectionContext {
  text: string;
  intent?: SubheadingIntent;
  /** Main heading style in the same scene so both pair harmoniously */
  mainHeadingId?: HeadingStyleId;
  previousSubheadingId?: SubheadingStyleId;
  allowEditorialRepeat?: boolean;
  sceneDensity?: 'minimal' | 'split' | 'dense';
  sceneIndex?: number;
}

/**
 * Stage 1 (Filter) -> Stage 2 (Rank & Variety) Subheading selector.
 * Ensures supporting text stays restrained and pairs cleanly with the Main Heading.
 */
export function pickSubheadingForScene(
  ctx: SubheadingSelectionContext
): SubheadingStyleId {
  const words = ctx.text.trim().split(/\s+/).filter(Boolean).length;
  const intent = ctx.intent || 'context';

  // Stage 1: Filter out styles unsuitable for the text length or intent
  const suitable = SUBHEADING_REGISTRY.filter((entry) => {
    if (words > 4 && (entry.id === 'eyebrow-pill' || entry.id === 'monospace-tag')) {
      return false;
    }
    return true;
  });

  const intentMatched = suitable.filter((e) => e.intents.includes(intent));
  const shortlist = intentMatched.length > 0 ? intentMatched : suitable;

  const pool =
    !ctx.allowEditorialRepeat && ctx.previousSubheadingId && shortlist.length > 1
      ? shortlist.filter((e) => e.id !== ctx.previousSubheadingId)
      : shortlist;

  // Stage 2: Rank shortlist by pairing harmony & visual balance
  let bestId: SubheadingStyleId = pool[0]?.id || 'clean-muted';
  let bestScore = -Infinity;

  pool.forEach((entry, idx) => {
    let score = 0;

    if (entry.intents[0] === intent) score += 22;
    else if (entry.intents.includes(intent)) score += 14;

    if (words <= 3 && (entry.id === 'eyebrow-pill' || entry.id === 'monospace-tag')) {
      score += 20;
    } else if (
      words > 3 &&
      (entry.id === 'clean-muted' ||
        entry.id === 'lead-dash' ||
        entry.id === 'hairline-rule')
    ) {
      score += 20;
    }

    if (ctx.mainHeadingId === 'terminal-cursor' && entry.id === 'monospace-tag') {
      score += 14;
    }
    if (ctx.mainHeadingId === 'bracket-frame' && entry.id === 'eyebrow-pill') {
      score -= 16;
    }
    if (ctx.mainHeadingId === 'numbered-chapter' && entry.id === 'hairline-rule') {
      score -= 12;
    }
    if (ctx.sceneDensity === 'dense' && entry.id === 'eyebrow-pill') {
      score -= 10;
    }

    const seed = ctx.sceneIndex ?? words;
    score += ((idx + seed) % 4) * 0.5;

    if (score > bestScore) {
      bestScore = score;
      bestId = entry.id;
    }
  });

  return bestId;
}

export interface SupportingSubheadingRendererProps extends SubheadingProps {
  variant?: SubheadingStyleId;
}

/**
 * Registry-backed Supporting Subheading renderer.
 */
export function SupportingSubheading({
  variant = 'clean-muted',
  ...props
}: SupportingSubheadingRendererProps) {
  const entry = SUBHEADING_MAP[variant] || SUBHEADING_MAP['clean-muted'];
  const Component = entry.component;
  return React.createElement(Component, props);
}
