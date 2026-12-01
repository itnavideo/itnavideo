/**
 * CREATIVE ASSETS — Reusable Main Headings (16:9 & 9:16)
 * Unified entry point for all 12 kinetic & editorial heading styles across every video type.
 */

import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { VisualWeight } from '../engine/types';

export * from '../../templates/FACELESS_LONG_VIDEO/components/headings/types';
export * from '../../templates/FACELESS_LONG_VIDEO/components/headings/headingRegistry';
export { BracketFrameHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/BracketFrameHeading';
export { EditorialMarkerHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/EditorialMarkerHeading';
export { InvertedBoxHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/InvertedBoxHeading';
export { KineticSkewHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/KineticSkewHeading';
export { LeftAccentBarHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/LeftAccentBarHeading';
export { MaskLineRevealHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/MaskLineRevealHeading';
export { MinimalQuoteHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/MinimalQuoteHeading';
export { NumberedChapterHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/NumberedChapterHeading';
export { OutlineToFillHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/OutlineToFillHeading';
export { SplitWeightHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/SplitWeightHeading';
export { TerminalCursorHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/TerminalCursorHeading';
export { UnderlineDrawHeading } from '../../templates/FACELESS_LONG_VIDEO/components/headings/UnderlineDrawHeading';

import { HEADING_REGISTRY } from '../../templates/FACELESS_LONG_VIDEO/components/headings/headingRegistry';
import type { HeadingStyleId, MainHeadingProps } from '../../templates/FACELESS_LONG_VIDEO/components/headings/types';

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
