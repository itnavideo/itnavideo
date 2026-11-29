import {
  type AssetManifest16x9,
  register16x9Assets,
} from '../../../../creative-assets/16x9/register16x9';
import type { VisualWeight } from '../../../../creative-assets/engine/types';
import { SUBHEADING_REGISTRY } from './subheadingRegistry';
import type { SubheadingProps, SubheadingStyleId } from './types';

const SUBHEADING_VISUAL_WEIGHT: Record<SubheadingStyleId, VisualWeight> = {
  'clean-muted': 'light',
  'eyebrow-pill': 'medium',
  'hairline-rule': 'light',
  'lead-dash': 'light',
  'monospace-tag': 'light',
  'accent-dot': 'light',
};

const SUBHEADING_MAX_WORDS: Partial<Record<SubheadingStyleId, number>> = {
  'eyebrow-pill': 4,
  'monospace-tag': 4,
};

let registered = false;

/**
 * Self-registers 16:9 Supporting Subheadings into CREATIVE ASSETS.
 */
export function register16x9Subheadings(): void {
  if (registered) return;
  registered = true;

  const manifests: AssetManifest16x9<SubheadingProps>[] =
    SUBHEADING_REGISTRY.map((entry) => ({
      id: `subheading:${entry.id}`,
      category: 'subheading',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: SUBHEADING_VISUAL_WEIGHT[entry.id] ?? 'light',
      constraints: {
        maxWords: SUBHEADING_MAX_WORDS[entry.id],
        allowedDensities:
          entry.id === 'eyebrow-pill'
            ? ['minimal', 'split']
            : ['minimal', 'split', 'dense'],
      },
      adaptProps: (req) => ({
        text: req.subheadingText || '',
        bodyFont: req.runtime?.bodyFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
        durationSec: req.runtime?.durationSec,
      }),
      component: entry.component,
    }));

  register16x9Assets<SubheadingProps>(manifests);
}

register16x9Subheadings();
