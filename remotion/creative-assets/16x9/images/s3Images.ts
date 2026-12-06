import {
  RAW_ITNAVIDEO_STOCK_ASSETS,
  toAbsoluteCloudAssetUrl,
} from '../../../../constants/itnavideoStockAssets';

export interface S3CreativeImageItem {
  id: string;
  title: string;
  category: 'all' | 'business' | 'tech' | 'workspace' | 'lifestyle';
  url: string;
  style: 'realistic' | '2d' | '3d';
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

/**
 * Picks the highest-matching 16:9 GCS image by script keywords & optional alpha preference,
 * avoiding repeats when `excludeUrl` is supplied and rotating deterministically by `sceneIndex`.
 */
export function pickS3Image16x9(
  query: string,
  preferAlpha?: boolean,
  sceneIndex = 0,
  excludeUrl?: string
): S3CreativeImageItem | undefined {
  const pool = getS3Images16x9();
  if (pool.length === 0) return undefined;
  const qWords = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
  const scored = pool.map((item, idx) => {
    let score = 0;
    const hay = `${item.title} ${item.tags.join(' ')}`.toLowerCase();
    for (const w of qWords) {
      if (hay.includes(w)) score += 10;
    }
    if (preferAlpha !== undefined && item.hasAlpha === preferAlpha) {
      score += 15;
    }
    if (item.style === 'realistic') {
      score += 4;
    }
    if (excludeUrl && item.url === excludeUrl) {
      score -= 100;
    }
    // Small deterministic rotation tie-breaker so unmatched queries don't always return pool[0]
    const rotationBoost = ((idx + sceneIndex * 7) % pool.length) * 0.01;
    return { item, score: score + rotationBoost };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.item;
}
