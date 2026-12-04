import crypto from 'node:crypto';
import type { SceneVisualPlan, VideoMode } from './types';

const PLANNER_CACHE_VERSION = 'v2.0';

// Request-scoped / warm-instance in-memory LRU cache (stateless Cloud Run safe)
const memorySceneCache = new Map<string, { plan: SceneVisualPlan; cachedAt: number }>();
const MAX_CACHE_ENTRIES = 500;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export function computeSceneCacheKey(params: {
  mode: VideoMode;
  aspectRatio: string;
  backgroundTheme: string;
  fontFamily: string;
  text: string;
  startSeconds: number;
  endSeconds: number;
  visualIntent: string;
}): string {
  const payload = JSON.stringify({
    v: PLANNER_CACHE_VERSION,
    mode: params.mode,
    ar: params.aspectRatio,
    bg: params.backgroundTheme,
    font: params.fontFamily,
    text: params.text.trim(),
    s: Number(params.startSeconds.toFixed(2)),
    e: Number(params.endSeconds.toFixed(2)),
    intent: params.visualIntent,
  });
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 24);
}

export function getCachedScenePlan(cacheKey: string): SceneVisualPlan | null {
  const entry = memorySceneCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    memorySceneCache.delete(cacheKey);
    return null;
  }
  return { ...entry.plan, fromCache: true };
}

export function setCachedScenePlan(cacheKey: string, plan: SceneVisualPlan): void {
  if (memorySceneCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = memorySceneCache.keys().next().value;
    if (oldestKey) memorySceneCache.delete(oldestKey);
  }
  memorySceneCache.set(cacheKey, {
    plan: { ...plan, fromCache: false },
    cachedAt: Date.now(),
  });
}
