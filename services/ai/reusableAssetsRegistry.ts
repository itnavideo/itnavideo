/**
 * Standardized Reusable Templates & Pre-Organized Assets Registry
 *
 * Single entry point connecting organized SFX folders/favorites, BGM catalog,
 * structured motion rigs, built-in brand/motion presets, and 3-direction style templates
 * for repeatable, zero-rebuild 16:9 rendering.
 */

import {
  CLOUDINARY_SFX_CATALOG,
  FAVORITE_SFX_CATALOG,
  SFX_BY_FOLDER,
  SFX_FOLDER_LABELS,
} from './cloudinarySfxCatalog';
import { STRUCTURED_MOTION_REFERENCES } from './structuredMotionReferences';
import { THREE_STYLE_DIRECTIONS } from './video-planner/frameByFramePlanner';
import { BUILT_IN_BRAND_PRESETS } from '../../lib/brandMotionPresets';

export const REUSABLE_ASSETS_REGISTRY = {
  sfx: {
    totalCount: CLOUDINARY_SFX_CATALOG.length,
    favoritesCount: FAVORITE_SFX_CATALOG.length,
    folders: Object.keys(SFX_BY_FOLDER) as Array<keyof typeof SFX_BY_FOLDER>,
    folderLabels: SFX_FOLDER_LABELS,
  },
  motionRigs: Object.values(STRUCTURED_MOTION_REFERENCES),
  brandPresets: BUILT_IN_BRAND_PRESETS,
  styleDirections: THREE_STYLE_DIRECTIONS,
} as const;

export function getReusableAssetsSummary() {
  return {
    sfxTotal: REUSABLE_ASSETS_REGISTRY.sfx.totalCount,
    sfxFavorites: REUSABLE_ASSETS_REGISTRY.sfx.favoritesCount,
    sfxFolders: REUSABLE_ASSETS_REGISTRY.sfx.folders.length,
    motionRigs: REUSABLE_ASSETS_REGISTRY.motionRigs.length,
    brandPresets: REUSABLE_ASSETS_REGISTRY.brandPresets.length,
    styleDirections: REUSABLE_ASSETS_REGISTRY.styleDirections.length,
  };
}
