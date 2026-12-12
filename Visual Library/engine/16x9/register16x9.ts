import { registerCreativeAssets } from '@/Visual Library/engine/core/registry';
import type { CreativeAssetManifest } from '@/Visual Library/engine/core/types';

export type AssetManifest16x9<TProps = Record<string, unknown>> = Omit<
  CreativeAssetManifest<TProps>,
  'aspectRatio'
>;

/**
 * Registers 16:9 assets into CREATIVE ASSETS without repeating aspectRatio: '16:9'.
 */
export function register16x9Assets<TProps>(
  entries: AssetManifest16x9<TProps>[]
): void {
  registerCreativeAssets(
    entries.map((entry) => ({
      ...entry,
      aspectRatio: '16:9' as const,
    }))
  );
}
