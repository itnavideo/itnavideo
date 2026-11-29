import {
  type AspectRatio,
  type AssetPaletteInput,
  type CreativeAssetCategory,
  type CreativeAssetIntent,
  type SceneCompositionPlan,
  composeSceneAssets,
} from '../../remotion/creative-assets';
import {
  pickS3BgmForMood,
  pickS3SfxForIntent,
} from '../../remotion/creative-assets/audio/s3AudioCatalog';
import { pickS3Image16x9 } from '../../remotion/creative-assets/16x9/images/s3Images';
import { pickS3Image9x16 } from '../../remotion/creative-assets/9x16/images/s3Images';

export interface BridgeSceneInput {
  headingText?: string;
  subheadingText?: string;
  bodyText?: string;
  bulletItems?: string[];
  intent?: CreativeAssetIntent;
  durationSec?: number;
  highlightWords?: string[];
  indexNumber?: number | string;
  attribution?: string;
  imageUrl?: string;
  imageHasAlpha?: boolean;
  numberStat?: { value: number; prefix?: string; suffix?: string; label: string };
  allowEditorialRepeat?: boolean;
}

export interface CreativeAssetsVideoPlan {
  aspectRatio: AspectRatio;
  captionsEnabled: boolean;
  bgmUrl?: string;
  scenes: Array<{
    sceneIndex: number;
    plan: SceneCompositionPlan;
    sfxUrl?: string;
  }>;
}

/**
 * Universal AI Pipeline Bridge for ALL 15 Itnavideo video types (16:9 & 9:16).
 * Enriches any planner's scene list with validated CREATIVE ASSETS plans + S3 SFX/BGM.
 */
export function planCreativeAssetsForScenes(
  scenes: BridgeSceneInput[],
  options: {
    aspectRatio: AspectRatio;
    captionsEnabled?: boolean;
    headingFont?: string;
    bodyFont?: string;
    palette?: AssetPaletteInput | null;
    bgmMood?: string;
    autoAttachS3Images?: boolean;
  }
): CreativeAssetsVideoPlan {
  const recentAssetIds: string[] = [];
  let previousSceneAssets: Partial<Record<CreativeAssetCategory, string>> = {};

  const plannedScenes = scenes.map((scene, sceneIndex) => {
    const intent: CreativeAssetIntent = scene.intent || (sceneIndex === 0 ? 'hook' : 'concept');

    let resolvedImage = scene.imageUrl
      ? { url: scene.imageUrl, hasAlpha: scene.imageHasAlpha }
      : undefined;

    if (!resolvedImage && options.autoAttachS3Images && scene.headingText) {
      const s3Img =
        options.aspectRatio === '9:16'
          ? pickS3Image9x16(scene.headingText)
          : pickS3Image16x9(scene.headingText);
      if (s3Img) {
        resolvedImage = { url: s3Img.url, hasAlpha: s3Img.hasAlpha };
      }
    }

    const plan = composeSceneAssets({
      aspectRatio: options.aspectRatio,
      captionsEnabled: options.captionsEnabled,
      headingText: scene.headingText,
      subheadingText: scene.subheadingText,
      bodyText: scene.bodyText,
      bulletItems: scene.bulletItems,
      intent,
      hasImage: Boolean(resolvedImage),
      imageHasAlpha: resolvedImage?.hasAlpha,
      image: resolvedImage,
      numberStat: scene.numberStat,
      hasNumber: Boolean(scene.numberStat),
      hasIndexNumber: scene.indexNumber !== undefined,
      hasAttribution: Boolean(scene.attribution),
      includeBackgroundLayer: true,
      previousSceneAssets,
      recentAssetIds: recentAssetIds.slice(-6),
      allowEditorialRepeat: scene.allowEditorialRepeat,
      sceneIndex,
      runtime: {
        highlightWords: scene.highlightWords,
        indexNumber: scene.indexNumber,
        attribution: scene.attribution,
        headingFont: options.headingFont,
        bodyFont: options.bodyFont,
        palette: options.palette,
        durationSec: scene.durationSec ?? 5,
      },
    });

    const nextPrev: Partial<Record<CreativeAssetCategory, string>> = {};
    for (const slot of plan.slots) {
      nextPrev[slot.category] = slot.assetId;
      recentAssetIds.push(slot.assetId);
    }
    previousSceneAssets = nextPrev;

    const sfx = pickS3SfxForIntent(intent);
    return {
      sceneIndex,
      plan,
      sfxUrl: sfx?.url,
    };
  });

  const bgm = pickS3BgmForMood(options.bgmMood || 'cinematic');

  return {
    aspectRatio: options.aspectRatio,
    captionsEnabled: options.captionsEnabled !== false,
    bgmUrl: bgm?.url,
    scenes: plannedScenes,
  };
}
