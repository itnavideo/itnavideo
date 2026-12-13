import {
  RAW_ITNAVIDEO_STOCK_ASSETS,
  toAbsoluteCloudAssetUrl,
} from '@/constants/itnavideoStockAssets';
import fs from 'node:fs';
import path from 'node:path';

export interface S3CatalogAsset {
  id: string;
  title: string;
  description?: string;
  category: string;
  categoryLabel?: string;
  url: string;
  absoluteUrl: string;
  style: 'realistic' | '2d' | '3d' | 'svg';
  tags: string[];
  needsLabel?: boolean;
  score?: number;
}

let cachedCombinedAssets: S3CatalogAsset[] | null = null;

function normalizeAssetPathKey(src: string): string {
  return decodeURIComponent(src || '').replace(/^\/+/, '').toLowerCase();
}

function isRasterImagePath(src: string): boolean {
  return /\.(png|jpe?g|webp|avif)(\?.*)?$/i.test(src || '');
}

const NON_VIDEO_ASSET_PATH_RE = /\/(direct|visuals|brand|logos|founder|auth|workflows)\//i;

function isAllowedVideoAssetPath(src: string): boolean {
  const value = (src || '').trim();
  if (!value) return false;
  if (/\.html?(\?.*)?$/i.test(value) || /\/images\/2d\//i.test(value)) {
    return false;
  }
  return !NON_VIDEO_ASSET_PATH_RE.test(value);
}

/**
 * Loads and caches all verified assets from constants and public assets.json
 */
export function getAllS3CatalogAssets(): S3CatalogAsset[] {
  if (cachedCombinedAssets) {
    return cachedCombinedAssets;
  }

  const list: S3CatalogAsset[] = [];
  const seenIds = new Set<string>();
  const seenPaths = new Set<string>();

  // 1. Ingest verified raster assets from RAW_ITNAVIDEO_STOCK_ASSETS
  // (skip legacy /images/2d/ and /widgets/*.html paths that are 403/404).
  for (const item of RAW_ITNAVIDEO_STOCK_ASSETS) {
    const src = (item.url || '').trim();
    if (!isAllowedVideoAssetPath(src)) {
      continue;
    }
    const normPath = normalizeAssetPathKey(src);
    if (seenIds.has(item.id) || seenPaths.has(normPath)) continue;
    seenIds.add(item.id);
    seenPaths.add(normPath);

    const style: 'realistic' | '2d' | '3d' | 'svg' =
      src.endsWith('.svg')
        ? 'svg'
        : item.style === 'modern'
          ? '2d'
          : item.style || 'realistic';

    list.push({
      id: item.id,
      title: item.title,
      description: '',
      category: item.category || 'general',
      categoryLabel: item.categoryLabel || 'GENERAL',
      url: src,
      absoluteUrl: toAbsoluteCloudAssetUrl(src, '9:16'),
      style,
      tags: item.positiveTags || [],
      needsLabel: false,
    });
  }

  // 2. Ingest additional verified assets from public/assets/assets.json if available
  try {
    const assetsJsonPath = path.join(process.cwd(), 'public', 'assets', 'assets.json');
    if (fs.existsSync(assetsJsonPath)) {
      const raw = fs.readFileSync(assetsJsonPath, 'utf8');
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed) ? parsed : (parsed.assets || []);

      for (const item of items) {
        if (!item.id || seenIds.has(item.id)) continue;
        if (!item.safeToUse || item.type === 'audio' || item.type === 'font') continue;
        // Strictly allow only reusable video-generation assets (exclude website/UI `direct` assets)
        if (item.scope && item.scope !== 'reusable') continue;
        const src = item.src || item.file;
        if (!src || /\.(ttf|otf|woff2?|eot|wav|mp3|ogg|html?)(\?.*)?$/i.test(src)) continue;
        if (!isAllowedVideoAssetPath(src)) continue;
        const normPath = normalizeAssetPathKey(src);
        if (seenPaths.has(normPath)) continue;

        seenIds.add(item.id);
        seenPaths.add(normPath);
        const style: 'realistic' | '2d' | '3d' | 'svg' =
          item.kind === 'svg' || src.endsWith('.svg') ? 'svg' :
          src.includes('/realistic/') ? 'realistic' :
          src.includes('/3d/') ? '3d' : '2d';

        list.push({
          id: item.id,
          title: item.title || item.id,
          description: item.detailedDescription || item.description || '',
          category: item.category || 'general',
          categoryLabel: item.category ? item.category.toUpperCase() : 'GENERAL',
          url: src,
          absoluteUrl: toAbsoluteCloudAssetUrl(src, '9:16'),
          style,
          tags: [...(item.tags || []), ...(item.keywords || [])],
          needsLabel: Boolean(item.needsLabel),
        });
      }
    }
  } catch (err) {
    console.warn('[ASSET_CATALOG] Could not read public/assets/assets.json:', err);
  }

  cachedCombinedAssets = list;
  return list;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'about',
  'video', 'scene', 'clip', 'shot', 'image', 'visual', 'showing', 'displaying',
  'high', 'quality', 'look', 'best', 'more', 'some', 'than', 'them', 'they',
  'have', 'been', 'what', 'when', 'where', 'which', 'will', 'would', 'could',
  'there', 'their', 'here', 'over', 'under', 'again', 'after', 'before', 'very',
  'hai', 'hain', 'hota', 'hoti', 'hote', 'kare', 'kaise', 'kuch', 'bhi', 'kya',
  'aap', 'apna', 'apne', 'apni', 'kar', 'karo', 'karte', 'karta', 'karti',
  'rahe', 'raha', 'rahi', 'aur', 'lekin', 'toh', 'yeh', 'woh', 'jab', 'tab',
  'abhi', 'zyada', 'bahut', 'sab', 'koi', 'sirf', 'liya', 'liye', 'wala', 'wali',
]);

function withAspectUrl(asset: S3CatalogAsset, aspectRatio: '16:9' | '9:16'): S3CatalogAsset {
  return {
    ...asset,
    absoluteUrl: toAbsoluteCloudAssetUrl(asset.url, aspectRatio),
  };
}

/**
 * Searches the cloud asset catalog using transcript context and returns the highest matching assets.
 * Uses Google Cloud Storage URLs for 16:9 and AWS S3 URLs for 9:16.
 */
export function searchS3AssetCatalog(
  transcriptText: string,
  options: {
    maxResults?: number;
    category?: string;
    style?: string;
    aspectRatio?: '16:9' | '9:16';
    preferRaster?: boolean;
    allowFallback?: boolean;
  } = {}
): S3CatalogAsset[] {
  const {
    maxResults = 30,
    category,
    style,
    aspectRatio = '9:16',
    preferRaster = false,
    allowFallback = false,
  } = options;
  const catalog = getAllS3CatalogAssets();

  const isEligiblePhoto = (asset: S3CatalogAsset) => {
    const p = normalizeAssetPathKey(asset.url);
    if (p.includes('/database-svgs/') || p.includes('/book-summary/') || p.includes('/whiteboard/') || p.includes('/stickman/')) {
      return false;
    }
    return isRasterImagePath(asset.url) && p.includes('assets/reusable/images/');
  };

  const fallbackPhotoPool = () =>
    catalog
      .filter((asset) => !asset.needsLabel && isEligiblePhoto(asset))
      .slice(0, maxResults)
      .map((a) => withAspectUrl(a, aspectRatio));

  if (!transcriptText || !transcriptText.trim()) {
    const base = preferRaster
      ? catalog.filter((a) => !a.needsLabel && isEligiblePhoto(a))
      : catalog.filter((a) => !a.needsLabel);
    return base.slice(0, maxResults).map((a) => withAspectUrl(a, aspectRatio));
  }

  // Tokenize transcript and expand with domain synonyms
  const rawTokens = transcriptText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  const SYNONYM_MAP: Record<string, string[]> = {
    phone: ['smartphone', 'mobile', 'device'],
    smartphone: ['phone', 'mobile'],
    film: ['video', 'camera', 'recording', 'filming'],
    filming: ['video', 'camera', 'recording'],
    office: ['workspace', 'desk', 'business', 'meeting'],
    gst: ['tax', 'finance', 'business', 'office', 'legal'],
    tax: ['finance', 'money', 'accounting', 'business'],
    money: ['finance', 'cash', 'dollar', 'wealth', 'income', 'rupee'],
    earnings: ['income', 'salary', 'money', 'finance', 'delivery'],
    driver: ['delivery', 'car', 'doordash', 'gig'],
    agent: ['automation', 'robot', 'tech', 'workflow'],
    laptop: ['computer', 'desk', 'work', 'office'],
    growth: ['chart', 'profit', 'investment', 'business'],
    ai: ['robot', 'automation', 'tech', 'neural', 'prompt', 'cloud'],
    business: ['office', 'startup', 'finance', 'meeting', 'executive'],
    study: ['book', 'learning', 'education', 'desk'],
    health: ['fitness', 'wellness', 'mindfulness', 'diet'],
    // Roman Hindi / Hinglish -> English semantic bridges
    paisa: ['money', 'cash', 'rupee', 'finance', 'coins', 'banknote'],
    paise: ['money', 'cash', 'rupee', 'finance', 'coins', 'banknote'],
    rupee: ['money', 'cash', 'rupee', 'finance', 'coins'],
    kharcha: ['money', 'expense', 'cost', 'finance', 'budget'],
    kamai: ['income', 'money', 'profit', 'finance', 'growth'],
    munafa: ['profit', 'growth', 'chart', 'money'],
    padhai: ['study', 'book', 'learning', 'education'],
    seekhna: ['study', 'book', 'learning', 'education'],
    kitab: ['book', 'study', 'education', 'reading'],
    kaam: ['work', 'office', 'business', 'laptop', 'workspace'],
    vyapar: ['business', 'office', 'store', 'startup'],
    naukri: ['career', 'office', 'work', 'businessman'],
    khana: ['food', 'restaurant', 'meal', 'takeout', 'delivery'],
    dukaan: ['store', 'shop', 'shopping', 'boutique', 'retail'],
    kharidari: ['shopping', 'store', 'supermarket', 'grocery'],
    ghar: ['home', 'house', 'living', 'room'],
    samay: ['time', 'stopwatch', 'timer', 'clock'],
    waqt: ['time', 'stopwatch', 'timer', 'clock'],
    soch: ['idea', 'lightbulb', 'mindset', 'strategy'],
    sapna: ['goal', 'target', 'dream', 'vision'],
    lakshya: ['target', 'bullseye', 'goal', 'arrow'],
    manzil: ['target', 'bullseye', 'goal', 'success'],
    taraqqi: ['growth', 'chart', 'success', 'emerald'],
    safalta: ['success', 'growth', 'chart', 'target'],
    gadi: ['car', 'taxi', 'delivery', 'scooter'],
    rasta: ['route', 'road', 'delivery', 'travel'],
    grahak: ['customer', 'shopping', 'checkout', 'order'],
    editing: ['editing', 'video', 'studio', 'color', 'grading'],
  };

  const tokenSet = new Set<string>(rawTokens);
  for (const t of rawTokens) {
    if (t.endsWith('s') && t.length > 4) tokenSet.add(t.slice(0, -1));
    if (t.endsWith('ing') && t.length > 5) tokenSet.add(t.slice(0, -3));
    const syns = SYNONYM_MAP[t];
    if (syns) {
      for (const s of syns) tokenSet.add(s);
    }
  }
  const tokens = Array.from(tokenSet);

  const scored: Array<{ asset: S3CatalogAsset; score: number }> = [];

  for (const asset of catalog) {
    // Skip interactive HTML widgets — Remotion <Img>/<OffthreadVideo> cannot render .html URLs
    if (/\.html?(\?.*)?$/i.test(asset.url || asset.absoluteUrl || '')) continue;
    // Skip unlabeled cryptic assets so they don't pollute semantic matches
    if (asset.needsLabel) continue;
    // Skip technical database-svgs unless transcript actually discusses databases/SQL
    const isDbSvg = (asset.url || asset.absoluteUrl || '').includes('/database-svgs/');
    if (isDbSvg && !/\b(database|sql|postgres|postgresql|mysql|query|indexing|table\s+scan)\b/i.test(transcriptText)) {
      continue;
    }
    if (preferRaster && !isEligiblePhoto(asset)) {
      continue;
    }
    if (category && category !== 'all' && asset.category !== category) continue;
    if (style && style !== 'all' && asset.style !== style) continue;

    let score = 0;
    const lowerTitle = asset.title.toLowerCase();
    const lowerDesc = (asset.description || '').toLowerCase();
    const lowerCat = (asset.category || '').toLowerCase();

    // Check title matches
    for (const token of tokens) {
      if (lowerTitle.includes(token)) {
        score += 8;
      }
      if (lowerDesc && lowerDesc.includes(token)) {
        score += 4;
      }
      if (lowerCat && lowerCat.includes(token)) {
        score += 4;
      }
    }

    // Check tag matches
    for (const tag of asset.tags) {
      const lowerTag = tag.toLowerCase();
      if (tokenSet.has(lowerTag)) {
        score += 10;
      } else if (lowerTag.split(/[\s_-]+/).some((part) => tokenSet.has(part))) {
        score += 5;
      }
    }

    // Slight boost for realistic photos and richly described assets
    if (score > 0 && asset.style === 'realistic') score += 4;
    if (score > 0 && lowerDesc.length > 30) score += 2;

    if (score > 0) {
      scored.push({ asset: withAspectUrl({ ...asset, score }, aspectRatio), score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const highConfidence = scored.filter((s) => s.score >= 10).slice(0, maxResults).map((s) => s.asset);
  if (highConfidence.length > 0) {
    if (allowFallback && highConfidence.length < Math.min(8, maxResults)) {
      const seen = new Set(highConfidence.map((a) => a.id));
      const mediumMatches = scored
        .filter((s) => !seen.has(s.asset.id))
        .slice(0, maxResults - highConfidence.length)
        .map((s) => s.asset);
      const combined = [...highConfidence, ...mediumMatches];
      if (combined.length < Math.min(8, maxResults)) {
        const combinedSeen = new Set(combined.map((a) => a.id));
        return [
          ...combined,
          ...fallbackPhotoPool().filter((a) => !combinedSeen.has(a.id)),
        ].slice(0, maxResults);
      }
      return combined;
    }
    return highConfidence;
  }

  if (allowFallback) {
    const mediumMatches = scored.slice(0, maxResults).map((s) => s.asset);
    if (mediumMatches.length >= Math.min(6, maxResults)) {
      return mediumMatches;
    }
    const seen = new Set(mediumMatches.map((a) => a.id));
    return [
      ...mediumMatches,
      ...fallbackPhotoPool().filter((a) => !seen.has(a.id)),
    ].slice(0, maxResults);
  }

  return [];
}

/**
 * Formats a compact JSON string of available cloud assets to inject directly into AI planning prompt
 */
export function formatAssetCatalogForPrompt(assets: S3CatalogAsset[]): string {
  const compact = assets.map((a) => ({
    id: a.id,
    title: a.title,
    category: a.category,
    style: a.style,
    description: a.description ? a.description.slice(0, 140) : undefined,
    keywords: a.tags.slice(0, 6),
  }));

  return JSON.stringify(compact);
}

/**
 * Lookup an asset by its ID
 */
export function getCatalogAssetById(
  id: string,
  aspectRatio: '16:9' | '9:16' = '9:16'
): S3CatalogAsset | null {
  const catalog = getAllS3CatalogAssets();
  const found = catalog.find((a) => a.id === id);
  return found ? withAspectUrl(found, aspectRatio) : null;
}

