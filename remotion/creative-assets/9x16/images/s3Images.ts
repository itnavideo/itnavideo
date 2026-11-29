import {
  RAW_ITNAVIDEO_STOCK_ASSETS,
  toAbsoluteS3AssetUrl,
} from '../../../../constants/itnavideoStockAssets';

export interface S3CreativeImage9x16Item {
  id: string;
  title: string;
  category: 'all' | 'business' | 'tech' | 'workspace' | 'lifestyle';
  url: string;
  style: 'realistic' | '2d' | '3d';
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
 * Picks the highest-matching 9:16 AWS S3 image by script keywords & optional alpha preference.
 */
export function pickS3Image9x16(
  query: string,
  preferAlpha?: boolean
): S3CreativeImage9x16Item | undefined {
  const pool = getS3Images9x16();
  const qWords = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
  let best = pool[0];
  let bestScore = -Infinity;

  for (const item of pool) {
    let score = 0;
    const hay = `${item.title} ${item.tags.join(' ')}`.toLowerCase();
    for (const w of qWords) {
      if (hay.includes(w)) score += 10;
    }
    if (preferAlpha !== undefined && item.hasAlpha === preferAlpha) {
      score += 15;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}
