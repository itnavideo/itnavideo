import {
  RAW_ITNAVIDEO_STOCK_ASSETS,
  toAbsoluteS3AssetUrl,
} from '@/constants/itnavideoStockAssets';

export interface S3CreativeImage9x16Item {
  id: string;
  title: string;
  category: 'all' | 'business' | 'tech' | 'workspace' | 'lifestyle' | 'finance' | 'character';
  url: string;
  style: 'realistic' | '2d' | '3d' | 'modern';
  /** True for 2D/3D transparent cutouts; false for normal opaque photos */
  hasAlpha: boolean;
  tags: string[];
  aspectRatio: '9:16';
}

const IMAGE_EXT_REGEX = /\.(?:jpe?g|png|webp|avif)(?:[?#].*)?$/i;

/**
 * Curated 9:16 AWS S3 image catalog sourced from RAW_ITNAVIDEO_STOCK_ASSETS.
 */
export function getS3Images9x16(): S3CreativeImage9x16Item[] {
  return RAW_ITNAVIDEO_STOCK_ASSETS.filter((item) =>
    IMAGE_EXT_REGEX.test(item.url)
  ).map((item) => {
    const style = item.style || 'realistic';
    const hasAlpha = style === '2d' || style === '3d';
    return {
      id: item.id,
      title: item.title,
      category: item.category,
      url: toAbsoluteS3AssetUrl(item.url),
      style,
      hasAlpha,
      tags: item.positiveTags || [],
      aspectRatio: '9:16',
    };
  });
}

/**
 * Picks the highest-matching 9:16 AWS S3 image by script keywords & optional alpha preference,
 * avoiding repeats when `excludeUrl` is supplied and rotating deterministically by `sceneIndex`.
 */
export function pickS3Image9x16(
  query: string,
  preferAlpha?: boolean,
  sceneIndex = 0,
  excludeUrl?: string
): S3CreativeImage9x16Item | undefined {
  const pool = getS3Images9x16();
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
    const rotationBoost = ((idx + sceneIndex * 7) % pool.length) * 0.01;
    return { item, score: score + rotationBoost };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.item;
}
