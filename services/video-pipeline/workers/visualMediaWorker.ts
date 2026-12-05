import { pickS3Image16x9 } from '../../../remotion/creative-assets/16x9/images/s3Images';
import { pickS3Image9x16 } from '../../../remotion/creative-assets/9x16/images/s3Images';
import type { AspectRatio } from '../../../remotion/creative-assets/engine/types';
import type { DirectorSceneIntent, PlacedVisualLayer } from '../types';

/**
 * Visual Media Employee — Resolves images/clips ONLY through Creative Assets
 * (or user-uploaded media) and prevents duplicate URLs across scenes.
 */
export function runVisualMediaEmployee(params: {
  intent: DirectorSceneIntent;
  aspectRatio: AspectRatio;
  usedUrls: Set<string>;
  userMediaUrls?: string[];
}): PlacedVisualLayer {
  const { intent, aspectRatio, usedUrls, userMediaUrls = [] } = params;

  if (!intent.needsPhoto && !intent.needsVideoClip && intent.visualIntent !== 'hook') {
    return { kind: 'none', region: 'none', effect: 'crossfade', source: 'none' };
  }

  // 1. Prefer unused user-uploaded media first if provided
  const unusedUserUrl = userMediaUrls.find((u) => u && !usedUrls.has(u));
  if (unusedUserUrl) {
    usedUrls.add(unusedUserUrl);
    return {
      kind: 'image',
      url: unusedUserUrl,
      source: 'user-upload',
      region: aspectRatio === '9:16' ? 'top-half' : intent.sceneIndex % 2 === 0 ? 'right-half' : 'left-half',
      effect: 'focus-zoom',
    };
  }

  // 2. Resolve from Creative Assets S3 catalog (Single Source of Truth)
  const query = intent.visualSearchQuery || intent.headingHint || 'concept';
  const picked =
    aspectRatio === '9:16'
      ? pickS3Image9x16(query, intent.visualIntent, usedUrls)
      : pickS3Image16x9(query, intent.visualIntent, usedUrls);

  if (picked?.url) {
    usedUrls.add(picked.url);
    return {
      kind: 'image',
      url: picked.url,
      source: 'creative-assets',
      region:
        intent.visualIntent === 'hook'
          ? 'full'
          : aspectRatio === '9:16'
            ? 'top-half'
            : intent.sceneIndex % 2 === 0
              ? 'right-half'
              : 'left-half',
      effect: intent.sceneIndex % 3 === 0 ? 'zoom' : intent.sceneIndex % 3 === 1 ? 'pan' : 'focus-zoom',
    };
  }

  return { kind: 'none', region: 'none', effect: 'crossfade', source: 'none' };
}
