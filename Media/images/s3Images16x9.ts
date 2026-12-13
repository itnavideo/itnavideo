import {
  RAW_ITNAVIDEO_STOCK_ASSETS,
  toAbsoluteCloudAssetUrl,
} from '@/constants/itnavideoStockAssets';

export interface S3CreativeImageItem {
  id: string;
  title: string;
  category: 'all' | 'business' | 'tech' | 'workspace' | 'lifestyle' | 'finance' | 'character';
  url: string;
  style: 'realistic' | '2d' | '3d' | 'modern';
  /** True for 2D/3D transparent cutouts; false for normal opaque photos */
  hasAlpha: boolean;
  tags: string[];
  aspectRatio: '16:9';
}

const IMAGE_EXT_REGEX = /\.(?:jpe?g|png|webp|avif)(?:[?#].*)?$/i;

/**
 * Curated 16:9 Google Cloud Storage image catalog sourced from RAW_ITNAVIDEO_STOCK_ASSETS.
 */
export function getS3Images16x9(): S3CreativeImageItem[] {
  return RAW_ITNAVIDEO_STOCK_ASSETS.filter((item) =>
    IMAGE_EXT_REGEX.test(item.url)
  ).map((item) => {
    const style = item.style || 'realistic';
    const hasAlpha = style === '2d' || style === '3d';
    return {
      id: item.id,
      title: item.title,
      category: item.category,
      url: toAbsoluteCloudAssetUrl(item.url, '16:9'),
      style,
      hasAlpha,
      tags: item.positiveTags || [],
      aspectRatio: '16:9',
    };
  });
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'you',
  'are', 'was', 'were', 'have', 'has', 'had', 'not', 'but', 'can', 'will',
  'about', 'how', 'why', 'what', 'when', 'where', 'who', 'which', 'more',
]);

function tokenizeWords(input: string): Set<string> {
  const tokens = input.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return new Set(tokens.filter((w) => w.length > 1 && !STOP_WORDS.has(w)));
}

/**
 * Picks the highest-matching 16:9 GCS image by word-level relevance & optional alpha preference,
 * avoiding repeats when `excludeUrl` (single URL or collection) is supplied.
 */
export function pickS3Image16x9(
  query: string,
  preferAlpha?: boolean,
  sceneIndex = 0,
  excludeUrl?: string | string[] | Set<string>
): S3CreativeImageItem | undefined {
  const pool = getS3Images16x9();
  if (pool.length === 0) return undefined;

  const excluded = new Set<string>(
    excludeUrl instanceof Set
      ? excludeUrl
      : Array.isArray(excludeUrl)
        ? excludeUrl
        : excludeUrl
          ? [excludeUrl]
          : []
  );

  const qWords = tokenizeWords(query);
  const scored = pool.map((item, idx) => {
    let score = 0;
    const titleWords = tokenizeWords(item.title);
    const tagWords = tokenizeWords(item.tags.join(' '));

    for (const w of qWords) {
      if (titleWords.has(w)) score += 14;
      else if (tagWords.has(w)) score += 10;
    }
    if (preferAlpha !== undefined && item.hasAlpha === preferAlpha) {
      score += 3;
    }
    if (item.style === 'realistic') {
      score += 2;
    }
    if (excluded.has(item.url)) {
      score -= 1000;
    }
    const rotationBoost = ((idx + sceneIndex * 7) % pool.length) * 0.001;
    return { item, score: score + rotationBoost };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.item;
}
