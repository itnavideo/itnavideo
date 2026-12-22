import { registerCreativeAssets } from '@/video-components/core/registry';
import type { CreativeAssetManifest } from '@/video-components/core/types';

export type AssetManifest9x16<TProps = Record<string, unknown>> = Omit<
  CreativeAssetManifest<TProps>,
  'aspectRatio'
>;

/**
 * Registers 9:16 assets into CREATIVE ASSETS without repeating aspectRatio: '9:16'.
 */
export function register9x16Assets<TProps>(
  entries: AssetManifest9x16<TProps>[]
): void {
  registerCreativeAssets(
    entries.map((entry) => ({
      ...entry,
      aspectRatio: '9:16' as const,
    }))
  );
}
