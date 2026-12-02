import type {
  AspectRatio,
  AssetPaletteInput,
  CanvasRegionId,
  CreativeAssetCategory,
  CreativeAssetIntent,
  NarrativeBeat,
  SceneCarryOverInput,
  SceneCompositionPlan,
} from '../../remotion/creative-assets/engine/types';
import { composeSceneAssets } from '../../remotion/creative-assets/engine/composer';
import { videoThemeToCreativeTokens } from '../../remotion/creative-assets/engine/themeBridge';
import {
  type VideoVisualTheme,
  resolveVisualTheme,
} from '../design/visualDesignSystem';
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
  steps?: Array<{ title: string; description?: string; label?: string; badge?: string }>;
  chartData?: Array<{ label: string; value: number; formattedValue?: string; color?: string }>;
  comparison?: {
    leftLabel?: string;
    rightLabel?: string;
    leftPoints?: string[];
    rightPoints?: string[];
    rows?: Array<{ featureName: string; optionA: string | boolean; optionB: string | boolean }>;
  };
  pros?: string[];
  cons?: string[];
  intent?: CreativeAssetIntent;
  durationSec?: number;
  highlightWords?: string[];
  indexNumber?: number | string;
  attribution?: string;
  imageUrl?: string;
  imageHasAlpha?: boolean;
  imageRegion?: CanvasRegionId;
  imageEffect?:
    | 'zoom'
    | 'pan'
    | 'parallax'
    | 'focus-zoom'
    | 'mask-iris'
    | 'mask-diagonal'
    | 'wipe-left'
    | 'wipe-up'
    | 'match-cut'
    | 'crossfade';
  numberStat?: { value: number; prefix?: string; suffix?: string; label: string };
  allowEditorialRepeat?: boolean;
  /** Scene continuity: introduce or carry over an object/character across scenes */
  anchorId?: string;
  carryOverFromPrev?: boolean;
  chapterId?: string;
  narrativeBeat?: NarrativeBeat;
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
    visualTheme?: string | Partial<VideoVisualTheme>;
    bgmMood?: string;
    autoAttachS3Images?: boolean;
  }
): CreativeAssetsVideoPlan {
  const themeTokens = options.visualTheme
    ? videoThemeToCreativeTokens(resolveVisualTheme(options.visualTheme))
    : undefined;
  const resolvedPalette = options.palette ?? themeTokens?.palette;
  const resolvedHeadingFont = options.headingFont ?? themeTokens?.headingFont;
  const resolvedBodyFont = options.bodyFont ?? themeTokens?.bodyFont;

  const recentAssetIds: string[] = [];
  let previousSceneAssets: Partial<Record<CreativeAssetCategory, string>> = {};
  let activeCarryOver: SceneCarryOverInput | undefined;
  let carryOverStreak = 0;
  let previousChapterId: string | undefined;
  let previousBackgroundAssetId: string | undefined;
  let previousImageUrl: string | undefined;

  const plannedScenes = scenes.map((scene, sceneIndex) => {
    const intent: CreativeAssetIntent = scene.intent || (sceneIndex === 0 ? 'hook' : 'concept');
    const chapterId =
      scene.chapterId || `auto-chapter-${Math.floor(sceneIndex / 3)}`;
    const narrativeBeat: NarrativeBeat =
      scene.narrativeBeat ||
      (sceneIndex === 0
        ? 'setup'
        : sceneIndex === scenes.length - 1 || intent === 'cta'
          ? 'resolution'
          : intent === 'stat' || intent === 'comparison'
            ? 'climax'
            : 'escalation');

    const hasExplicitNewVisual = Boolean(
      scene.imageUrl ||
        scene.steps?.length ||
        scene.chartData?.length ||
        scene.comparison ||
        scene.pros?.length ||
        scene.cons?.length ||
        scene.numberStat
    );

    const sameExplicitAnchor =
      Boolean(scene.anchorId) && scene.anchorId === activeCarryOver?.anchorId;
    const differentExplicitAnchor =
      Boolean(scene.anchorId) &&
      Boolean(activeCarryOver?.anchorId) &&
      scene.anchorId !== activeCarryOver?.anchorId;

    // Automatic start-to-end continuity: carry over active object/character across beats
    // unless the scene explicitly opts out, sets a new anchorId, or finishes a 2-scene carry beat.
    const shouldCarryOver =
      Boolean(activeCarryOver) &&
      scene.carryOverFromPrev !== false &&
      !differentExplicitAnchor &&
      (scene.carryOverFromPrev === true ||
        sameExplicitAnchor ||
        (!hasExplicitNewVisual && carryOverStreak < 2));

    let resolvedImage = scene.imageUrl
      ? { url: scene.imageUrl, hasAlpha: scene.imageHasAlpha }
      : undefined;

    if (!resolvedImage && !hasExplicitNewVisual && !shouldCarryOver && options.autoAttachS3Images && scene.headingText) {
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
      steps: scene.steps,
      chartData: scene.chartData,
      comparison: scene.comparison,
      pros: scene.pros,
      cons: scene.cons,
      intent,
      hasImage: Boolean(resolvedImage),
      imageHasAlpha: resolvedImage?.hasAlpha,
      image: resolvedImage
        ? {
            ...resolvedImage,
            region: scene.imageRegion,
            effect: scene.imageEffect,
            previousSrc:
              !resolvedImage.hasAlpha && previousImageUrl && previousImageUrl !== resolvedImage.url
                ? previousImageUrl
                : undefined,
          }
        : undefined,
      numberStat: scene.numberStat,
      hasNumber: Boolean(scene.numberStat),
      hasIndexNumber: scene.indexNumber !== undefined,
      hasAttribution: Boolean(scene.attribution),
      includeBackgroundLayer: true,
      previousSceneAssets,
      recentAssetIds: recentAssetIds.slice(-6),
      allowEditorialRepeat: scene.allowEditorialRepeat || shouldCarryOver,
      sceneIndex,
      anchorId: scene.anchorId || (shouldCarryOver ? activeCarryOver?.anchorId : `anchor-${sceneIndex}`),
      carryOver: shouldCarryOver ? activeCarryOver : undefined,
      chapterId,
      previousChapterId,
      previousBackgroundAssetId,
      narrativeBeat,
      runtime: {
        highlightWords: scene.highlightWords,
        indexNumber: scene.indexNumber,
        attribution: scene.attribution,
        headingFont: resolvedHeadingFont,
        bodyFont: resolvedBodyFont,
        palette: resolvedPalette,
        durationSec: scene.durationSec ?? 5,
      },
    });

    const nextPrev: Partial<Record<CreativeAssetCategory, string>> = {};
    for (const slot of plan.slots) {
      nextPrev[slot.category] = slot.assetId;
      recentAssetIds.push(slot.assetId);
    }
    previousSceneAssets = nextPrev;

    const visualSlot = plan.slots.find(
      (s) =>
        s.category === 'image' ||
        s.category === 'diagram' ||
        s.category === 'chart' ||
        s.category === 'card' ||
        s.category === 'ui-mockup' ||
        s.category === 'graphic' ||
        s.category === 'number'
    );
    if (visualSlot) {
      const carriedSameAsset =
        shouldCarryOver && visualSlot.assetId === activeCarryOver?.assetId;
      carryOverStreak = carriedSameAsset ? carryOverStreak + 1 : 0;
      activeCarryOver = {
        anchorId: scene.anchorId || visualSlot.continuity?.anchorId || `anchor-${sceneIndex}`,
        assetId: visualSlot.assetId,
        category: visualSlot.category,
        previousRegion: visualSlot.region,
        adaptedProps: visualSlot.adaptedProps,
      };
    } else {
      carryOverStreak = 0;
    }

    const bgSlot = plan.slots.find((s) => s.category === 'layer');
    previousChapterId = chapterId;
    previousBackgroundAssetId = bgSlot?.assetId;
    if (resolvedImage && !resolvedImage.hasAlpha) {
      previousImageUrl = resolvedImage.url;
    }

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
