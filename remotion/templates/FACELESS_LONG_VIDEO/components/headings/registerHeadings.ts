import {
  type AssetManifest16x9,
  register16x9Assets,
} from '../../../../creative-assets/16x9/register16x9';
import type { VisualWeight } from '../../../../creative-assets/engine/types';
import { HEADING_REGISTRY } from './headingRegistry';
import type { HeadingStyleId, MainHeadingProps } from './types';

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
 * Self-registers 16:9 Main Headings into CREATIVE ASSETS.
 */
export function register16x9Headings(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<MainHeadingProps>[] =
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

  register16x9Assets<MainHeadingProps>(manifests);
}

register16x9Headings();
