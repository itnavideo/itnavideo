import { readUnifiedAssets } from './assetPicker';
import { toAbsoluteS3AssetUrl } from '@/constants/itnavideoStockAssets';
import { getAllCreativeAssets } from '@/video-components/core/registry';
import type { AspectRatio } from '@/video-components/core/types';

export interface AiLibraryImage {
  id: string;
  public_id: string;
  url: string;
  title: string;
  category: string;
  subCategory?: string;
  kind?: string;
  mediaType: 'image' | 'video';
  tags: string[];
  visualDescription?: string;
  mood?: string;
  aspectRatio: '16:9' | '9:16' | 'both';
  dominantColor?: string;
  qualityScore?: number;
  recommendedVideoTypes?: string[];
}

const CACHE_TTL_MS = 60_000;
let cachedCatalog: { items: AiLibraryImage[]; cachedAt: number } | null = null;

const NON_VISUAL_EXT_REGEX = /\.(?:wav|mp3|ogg|aac|flac|ttf|otf|woff2?|eot|html?)(\?.*)?$/i;
const VIDEO_EXT_REGEX = /\.(?:mp4|webm|mov|m4v)(\?.*)?$/i;

/**
 * Clears the in-memory Creative Assets media cache so fresh manifest updates take effect immediately.
 */
export function invalidateAiImageLibraryCache(): void {
  cachedCatalog = null;
}

function resolveAssetAspectRatio(asset: ReturnType<typeof readUnifiedAssets>[number]): '16:9' | '9:16' | 'both' {
  const rawRatio = String((asset as any).aspectRatio || '').trim();
  if (rawRatio === '16:9' || rawRatio === '9:16' || rawRatio === 'both') {
    return rawRatio;
  }

  const orientation = String((asset as any).orientation || '').toLowerCase();
  const srcLower = String(asset.src || '').toLowerCase();
  const kindLower = String(asset.kind || '').toLowerCase();

  if (Boolean((asset as any).isTransparent) || srcLower.includes('/transparent/')) {
    return 'both';
  }

  if (
    orientation === 'portrait' ||
    orientation === 'vertical' ||
    kindLower === 'whiteboard' ||
    srcLower.includes('/9x16/') ||
    srcLower.includes('/shorts/') ||
    srcLower.includes('/vertical/')
  ) {
    return '9:16';
  }

  if (
    orientation === 'landscape' ||
    orientation === 'horizontal' ||
    srcLower.includes('/16x9/') ||
    srcLower.includes('/widescreen/')
  ) {
    return '16:9';
  }

  return 'both';
}

function normalizeCategory(raw?: string): string {
  const clean = String(raw || '').trim().toLowerCase();
  if (!clean || clean === 'all') return 'general';
  return clean;
}

function getVerifiedCatalog(): AiLibraryImage[] {
  const now = Date.now();
  if (cachedCatalog && now - cachedCatalog.cachedAt < CACHE_TTL_MS) {
    return cachedCatalog.items;
  }

  try {
    // Ensure Creative Assets registry is initialized as the single source of truth
    const creativeAssets = getAllCreativeAssets();
    const creativeVideoTypes = Array.from(
      new Set(
        creativeAssets.flatMap((entry) => (entry as { videoTypes?: string[] }).videoTypes || [])
      )
    );

    const unified = readUnifiedAssets();
    const seenUrls = new Set<string>();
    const mapped: AiLibraryImage[] = [];

    for (const asset of unified) {
      if (!asset.safeToUse || !asset.src) continue;
      if ((asset as any).needsLabel) continue;
      if (asset.type !== 'image' && asset.type !== 'video') continue;
      if (asset.kind === 'sound-effect' || asset.kind === 'background-music') continue;
      if (NON_VISUAL_EXT_REGEX.test(asset.src)) continue;

      const absoluteUrl = toAbsoluteS3AssetUrl(asset.src);
      if (!absoluteUrl || seenUrls.has(absoluteUrl)) continue;
      seenUrls.add(absoluteUrl);

      const mediaType: 'image' | 'video' =
        asset.type === 'video' || VIDEO_EXT_REGEX.test(absoluteUrl) ? 'video' : 'image';

      const explicitTypes = [
        ...(asset.recommendedVideoTypes || []),
        ...(asset.useFor || []),
      ].filter(Boolean);

      mapped.push({
        id: asset.id,
        public_id: asset.id,
        url: absoluteUrl,
        title: asset.title || 'Curated Scene Visual',
        category: normalizeCategory(asset.category),
        subCategory: asset.subCategory,
        kind: asset.kind,
        mediaType,
        tags: Array.from(new Set([...(asset.tags || []), ...(asset.keywords || [])].filter(Boolean))),
        visualDescription: asset.detailedDescription || asset.title || '',
        mood: asset.style || 'cinematic',
        aspectRatio: resolveAssetAspectRatio(asset),
        dominantColor: (asset as any).dominantColor || '#0E1526',
        qualityScore: asset.qualityScore,
        recommendedVideoTypes: explicitTypes.length > 0 ? explicitTypes : creativeVideoTypes,
      });
    }

    if (mapped.length > 0) {
      cachedCatalog = { items: mapped, cachedAt: now };
      return mapped;
    }
  } catch (err) {
    console.warn('[aiImageLibrary] Failed to load Creative Assets media catalog:', err);
  }

  // Never cache an empty/failed result or return hardcoded fallback assets
  return [];
}

/**
 * Return all verified image and video assets from the centralized Creative Assets / S3 catalog.
 */
export function getAllLibraryImages(): AiLibraryImage[] {
  return getVerifiedCatalog();
}

/**
 * Return all verified video clips from the catalog, optionally filtered by aspect ratio.
 */
export function getLibraryVideos(aspectRatio?: AspectRatio): AiLibraryImage[] {
  const pool = getVerifiedCatalog().filter((item) => item.mediaType === 'video');
  if (!aspectRatio) return pool;
  return pool.filter((item) => item.aspectRatio === aspectRatio || item.aspectRatio === 'both');
}

/**
 * Filter library assets by target aspect ratio (includes universal 'both' assets).
 */
export function getLibraryImagesByAspectRatio(aspectRatio: AspectRatio): AiLibraryImage[] {
  const catalog = getVerifiedCatalog();
  const matched = catalog.filter(
    (img) => img.aspectRatio === aspectRatio || img.aspectRatio === 'both'
  );
  return matched.length > 0 ? matched : catalog;
}

/**
 * Return assets accessible to a specific video type (with optional aspect ratio filter).
 */
export function getLibraryAssetsForVideoType(
  videoType: string,
  aspectRatio?: AspectRatio
): AiLibraryImage[] {
  const normType = videoType.trim().toLowerCase();
  let pool = aspectRatio ? getLibraryImagesByAspectRatio(aspectRatio) : getVerifiedCatalog();
  if (!normType) return pool;

  const typed = pool.filter(
    (img) =>
      !img.recommendedVideoTypes ||
      img.recommendedVideoTypes.length === 0 ||
      img.recommendedVideoTypes.some((t) => t.toLowerCase() === normType)
  );
  return typed.length > 0 ? typed : pool;
}

/**
 * Return unique categories in the library.
 */
export function getLibraryCategories(): string[] {
  return Array.from(new Set(getVerifiedCatalog().map((img) => img.category).filter(Boolean)));
}

/**
 * Search the library by keyword query with optional category, aspect ratio, mediaType, and videoType filters,
 * ranked by relevance score across title, tags, category, and visual description.
 */
export function searchLibraryImages(
  query: string,
  options?: {
    category?: string;
    aspectRatio?: AspectRatio;
    mediaType?: 'image' | 'video';
    videoType?: string;
  }
): AiLibraryImage[] {
  const cleanTokens = Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2)
    )
  );

  let pool = options?.videoType
    ? getLibraryAssetsForVideoType(options.videoType, options?.aspectRatio)
    : options?.aspectRatio
      ? getLibraryImagesByAspectRatio(options.aspectRatio)
      : getVerifiedCatalog();

  if (options?.mediaType) {
    pool = pool.filter((img) => img.mediaType === options.mediaType);
  }

  if (options?.category && options.category.toLowerCase() !== 'all') {
    const targetCat = options.category.toLowerCase();
    const catPool = pool.filter((img) => img.category.toLowerCase() === targetCat);
    if (catPool.length > 0) pool = catPool;
  }

  if (cleanTokens.length === 0) return pool;

  const scored: Array<{ item: AiLibraryImage; score: number }> = [];
  for (const img of pool) {
    const titleLower = img.title.toLowerCase();
    const descLower = (img.visualDescription || '').toLowerCase();
    const catLower = img.category.toLowerCase();
    const tagsLower = img.tags.map((t) => t.toLowerCase());

    let score = 0;
    for (const token of cleanTokens) {
      if (titleLower.includes(token)) score += 8;
      if (tagsLower.some((t) => t === token)) score += 10;
      else if (tagsLower.some((t) => t.includes(token))) score += 5;
      if (catLower.includes(token)) score += 4;
      if (descLower.includes(token)) score += 3;
    }

    if (score > 0) {
      scored.push({ item: img, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.item);
}
