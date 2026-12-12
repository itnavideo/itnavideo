/**
 * CREATIVE ASSETS — Reusable Main Headings (16:9 & 9:16)
 * Unified entry point for all 12 kinetic & editorial heading styles across every video type.
 */

import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { VisualWeight } from '@/Visual Library/engine/core/types';

export * from '@/Visual Library/engine/16x9/headings/types';
export * from '@/Visual Library/engine/16x9/headings/headingRegistry';
export { BracketFrameHeading } from '@/Visual Library/engine/16x9/headings/BracketFrameHeading';
export { EditorialMarkerHeading } from '@/Visual Library/engine/16x9/headings/EditorialMarkerHeading';
export { InvertedBoxHeading } from '@/Visual Library/engine/16x9/headings/InvertedBoxHeading';
export { KineticSkewHeading } from '@/Visual Library/engine/16x9/headings/KineticSkewHeading';
export { LeftAccentBarHeading } from '@/Visual Library/engine/16x9/headings/LeftAccentBarHeading';
export { MaskLineRevealHeading } from '@/Visual Library/engine/16x9/headings/MaskLineRevealHeading';
export { MinimalQuoteHeading } from '@/Visual Library/engine/16x9/headings/MinimalQuoteHeading';
export { NumberedChapterHeading } from '@/Visual Library/engine/16x9/headings/NumberedChapterHeading';
export { OutlineToFillHeading } from '@/Visual Library/engine/16x9/headings/OutlineToFillHeading';
export { SplitWeightHeading } from '@/Visual Library/engine/16x9/headings/SplitWeightHeading';
export { TerminalCursorHeading } from '@/Visual Library/engine/16x9/headings/TerminalCursorHeading';
export { UnderlineDrawHeading } from '@/Visual Library/engine/16x9/headings/UnderlineDrawHeading';

import { HEADING_REGISTRY } from '@/Visual Library/engine/16x9/headings/headingRegistry';
import type { HeadingStyleId, MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

const HEADING_VISUAL_WEIGHT: Record<HeadingStyleId, VisualWeight> = {
  'editorial-marker': 'medium',
  'mask-line-reveal': 'light',
  'left-accent-bar': 'light',
  'split-weight': 'light',
  'outline-to-fill': 'heavy',
  'numbered-chapter': 'medium',
  'bracket-frame': 'heavy',
  'underline-draw': 'light',
  'terminal-cursor': 'medium',
  'inverted-box': 'heavy',
  'kinetic-skew': 'medium',
  'minimal-quote': 'medium',
};

const HEADING_MAX_WORDS: Partial<Record<HeadingStyleId, number>> = {
  'terminal-cursor': 8,
  'bracket-frame': 8,
  'outline-to-fill': 8,
};

let registered = false;

/**
 * Registers all 12 Main Headings into CREATIVE ASSETS for both 16:9 and 9:16 video types.
 */
export function registerUnifiedHeadings(): void {
  if (registered) return;
  registered = true;

  const buildManifests = (): AssetManifest16x9<MainHeadingProps>[] =>
    HEADING_REGISTRY.map((entry) => ({
      id: `heading:${entry.id}`,
      category: 'heading',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: HEADING_VISUAL_WEIGHT[entry.id] ?? 'medium',
      constraints: {
        maxWords: HEADING_MAX_WORDS[entry.id],
        requiresQuoteOrAttribution: entry.id === 'minimal-quote',
        prefersAttribution: entry.id === 'minimal-quote',
        prefersIndexNumber: entry.id === 'numbered-chapter',
        supportsEditorialSeries: entry.id === 'numbered-chapter',
        allowedDensities:
          entry.id === 'bracket-frame'
            ? ['minimal', 'split']
            : ['minimal', 'split', 'dense'],
      },
      adaptProps: (req) => ({
        text: req.headingText || '',
        highlightWords: req.runtime?.highlightWords,
        indexNumber: req.runtime?.indexNumber,
        attribution: req.runtime?.attribution,
        headingFont: req.runtime?.headingFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
        durationSec: req.runtime?.durationSec,
      }),
      component: entry.component,
    }));

  register16x9Assets<MainHeadingProps>(buildManifests());
  register9x16Assets<MainHeadingProps>(buildManifests() as AssetManifest9x16<MainHeadingProps>[]);
}

registerUnifiedHeadings();
