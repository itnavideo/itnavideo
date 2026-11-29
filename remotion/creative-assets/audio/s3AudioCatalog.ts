import { toAbsoluteS3AssetUrl } from '../../../constants/itnavideoStockAssets';
import { readUnifiedAssets } from '../../../services/ai/assetPicker';
import type { CreativeAssetIntent } from '../engine/types';

export interface S3AudioAsset {
  id: string;
  title: string;
  url: string;
  kind: 'sound-effect' | 'background-music';
  tags: string[];
  mood?: string;
}

let cachedS3Audio: S3AudioAsset[] | null = null;

function loadS3AudioCatalog(): S3AudioAsset[] {
  if (cachedS3Audio) return cachedS3Audio;
  try {
    const all = readUnifiedAssets();
    cachedS3Audio = all
      .filter(
        (a) =>
          a.safeToUse &&
          a.src &&
          (a.kind === 'sound-effect' || a.kind === 'background-music')
      )
      .map((a) => ({
        id: a.id,
        title: a.title || a.id,
        url: toAbsoluteS3AssetUrl(a.src),
        kind: a.kind as 'sound-effect' | 'background-music',
        tags: [...(a.tags || []), ...(a.keywords || [])],
        mood: a.style,
      }));
  } catch {
    cachedS3Audio = [];
  }
  return cachedS3Audio;
}

export function getS3SoundEffects(): S3AudioAsset[] {
  return loadS3AudioCatalog().filter((a) => a.kind === 'sound-effect');
}

export function getS3BackgroundMusic(): S3AudioAsset[] {
  return loadS3AudioCatalog().filter((a) => a.kind === 'background-music');
}

export function pickS3SfxForIntent(
  intent: CreativeAssetIntent
): S3AudioAsset | undefined {
  const sfx = getS3SoundEffects();
  if (sfx.length === 0) return undefined;

  const keywordsByIntent: Partial<Record<CreativeAssetIntent, string[]>> = {
    hook: ['boom', 'impact', 'hit', 'rise', 'cinematic'],
    chapter: ['whoosh', 'transition', 'swoosh', 'slide'],
    stat: ['pop', 'ding', 'chime', 'coin', 'bell'],
    tech: ['click', 'glitch', 'type', 'digital'],
    quote: ['page', 'paper', 'soft', 'chime'],
  };

  const targets = keywordsByIntent[intent] || ['pop', 'whoosh'];
  const match = sfx.find((item) => {
    const hay = `${item.title} ${item.tags.join(' ')}`.toLowerCase();
    return targets.some((k) => hay.includes(k));
  });

  return match || sfx[0];
}

export function pickS3BgmForMood(mood = 'cinematic'): S3AudioAsset | undefined {
  const bgm = getS3BackgroundMusic();
  if (bgm.length === 0) return undefined;
  const q = mood.toLowerCase();
  return (
    bgm.find((item) =>
      `${item.title} ${item.mood || ''} ${item.tags.join(' ')}`
        .toLowerCase()
        .includes(q)
    ) || bgm[0]
  );
}
