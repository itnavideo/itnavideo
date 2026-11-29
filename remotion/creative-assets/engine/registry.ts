import type {
  AspectRatio,
  CreativeAssetCategory,
  CreativeAssetManifest,
} from './types';

function makeRegistryKey(aspectRatio: AspectRatio, id: string): string {
  return `${aspectRatio}::${id}`;
}

/**
 * CREATIVE ASSETS — Central Registry
 * Pure, studio-agnostic, Map-indexed catalog designed for 500+ components
 * with strict 16:9 vs 9:16 isolation (zero ID collisions, O(1) lookups).
 */
const byKey = new Map<string, CreativeAssetManifest<any>>();
const byAspectAndCategory = new Map<string, CreativeAssetManifest<any>[]>();

function makeBucketKey(
  aspectRatio: AspectRatio,
  category: CreativeAssetCategory
): string {
  return `${aspectRatio}::${category}`;
}

function rebuildBuckets(): void {
  byAspectAndCategory.clear();
  for (const entry of byKey.values()) {
    const bucketKey = makeBucketKey(entry.aspectRatio, entry.category);
    const list = byAspectAndCategory.get(bucketKey);
    if (list) {
      list.push(entry);
    } else {
      byAspectAndCategory.set(bucketKey, [entry]);
    }
  }
}

/**
 * Register asset manifests from any category or aspect-ratio pack.
 * Uses (aspectRatio + id) so 16:9 and 9:16 assets never overwrite each other.
 */
export function registerCreativeAssets<TProps>(
  entries: CreativeAssetManifest<TProps>[]
): void {
  for (const entry of entries) {
    const key = makeRegistryKey(entry.aspectRatio, entry.id);
    byKey.set(key, entry);
  }
  rebuildBuckets();
}

export function getAllCreativeAssets(): CreativeAssetManifest<any>[] {
  return Array.from(byKey.values());
}

export function getAssetsByCategory(
  category: CreativeAssetCategory,
  aspectRatio?: AspectRatio
): CreativeAssetManifest<any>[] {
  if (aspectRatio) {
    return byAspectAndCategory.get(makeBucketKey(aspectRatio, category)) ?? [];
  }
  const results: CreativeAssetManifest<any>[] = [];
  for (const entry of byKey.values()) {
    if (entry.category === category) {
      results.push(entry);
    }
  }
  return results;
}

export function getCreativeAssetById(
  id: string,
  aspectRatio?: AspectRatio
): CreativeAssetManifest<any> | undefined {
  if (aspectRatio) {
    return byKey.get(makeRegistryKey(aspectRatio, id));
  }
  return (
    byKey.get(makeRegistryKey('16:9', id)) ??
    byKey.get(makeRegistryKey('9:16', id))
  );
}

export function getRegistryStats(): {
  total: number;
  byAspectRatio: Record<AspectRatio, number>;
} {
  let count16x9 = 0;
  let count9x16 = 0;
  for (const entry of byKey.values()) {
    if (entry.aspectRatio === '16:9') count16x9++;
    else count9x16++;
  }
  return {
    total: byKey.size,
    byAspectRatio: {
      '16:9': count16x9,
      '9:16': count9x16,
    },
  };
}
