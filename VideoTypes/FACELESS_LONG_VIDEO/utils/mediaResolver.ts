import { isValidMediaUrl } from '../../utils/safeMedia';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';
import { FACELESS_IMAGE_VISUALS_ENABLED } from '../config/videoConfig';

export const isAudioFile = (src?: string): boolean => {
  if (!src) return false;
  return /\.(mp3|wav|m4a|aac|ogg|flac)(\?.*)?$/i.test(src) || src.includes('/audio/');
};

export function resolveSceneBrollUrl(
  brollUrls: Record<number, string> | string[] | undefined,
  scene: SceneBlueprintItem | undefined,
  sceneIdx: number
): string {
  if (!FACELESS_IMAGE_VISUALS_ENABLED) return '';
  const fromMap =
    brollUrls && typeof brollUrls === 'object' && !Array.isArray(brollUrls)
      ? scene?.sceneNumber
        ? (brollUrls as Record<number, string>)[scene.sceneNumber] ||
          (brollUrls as Record<string, string>)[String(scene.sceneNumber)] ||
          ''
        : ''
      : Array.isArray(brollUrls) && sceneIdx >= 0 && sceneIdx < brollUrls.length
        ? brollUrls[sceneIdx] || ''
        : '';
  const candidates = [fromMap, scene?.assetUrl, scene?.brollUrl];
  for (const candidate of candidates) {
    if (candidate && isValidMediaUrl(candidate)) {
      return candidate;
    }
  }
  return '';
}

