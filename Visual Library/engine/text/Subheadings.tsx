/**
 * CREATIVE ASSETS — Reusable Supporting Subheadings (16:9 & 9:16)
 * Unified entry point for all 6 subheading styles across every video type.
 */

import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { VisualWeight } from '@/Visual Library/engine/core/types';

export * from '@/Visual Library/engine/16x9/subheadings/types';
export * from '@/Visual Library/engine/16x9/subheadings/subheadingRegistry';
export { AccentDotSubheading } from '@/Visual Library/engine/16x9/subheadings/AccentDotSubheading';
export { CleanMutedSubheading } from '@/Visual Library/engine/16x9/subheadings/CleanMutedSubheading';
export { EyebrowPillSubheading } from '@/Visual Library/engine/16x9/subheadings/EyebrowPillSubheading';
export { HairlineRuleSubheading } from '@/Visual Library/engine/16x9/subheadings/HairlineRuleSubheading';
export { LeadDashSubheading } from '@/Visual Library/engine/16x9/subheadings/LeadDashSubheading';
export { MonospaceTagSubheading } from '@/Visual Library/engine/16x9/subheadings/MonospaceTagSubheading';

import { SUBHEADING_REGISTRY } from '@/Visual Library/engine/16x9/subheadings/subheadingRegistry';
import type { SubheadingProps, SubheadingStyleId } from '@/Visual Library/engine/16x9/subheadings/types';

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
 * Registers all 6 Supporting Subheadings into CREATIVE ASSETS for both 16:9 and 9:16 video types.
 */
export function registerUnifiedSubheadings(): void {
  if (registered) return;
  registered = true;

  const buildManifests = (): AssetManifest16x9<SubheadingProps>[] =>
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

  register16x9Assets<SubheadingProps>(buildManifests());
  register9x16Assets<SubheadingProps>(buildManifests() as AssetManifest9x16<SubheadingProps>[]);
}

registerUnifiedSubheadings();
