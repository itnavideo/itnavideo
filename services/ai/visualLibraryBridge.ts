import type {
  AspectRatio,
  AssetPaletteInput,
  CanvasRegionId,
  CreativeAssetCategory,
  CreativeAssetIntent,
  NarrativeBeat,
  SceneCarryOverInput,
  SceneCompositionPlan,
} from '@/video-components/core/types';
import { composeSceneAssets } from '@/video-components/core/composer';
import { videoThemeToCreativeTokens } from '@/video-components/core/themeBridge';
import { getBackgroundPalette } from '@/video-components/backgrounds/BackgroundCatalog';
import { resolveCreativeFontStack } from '@/video-components/fonts/fontCatalog';
import {
  type VideoVisualTheme,
  resolveVisualTheme,
} from '../design/visualDesignSystem';
import {
  pickS3BgmForMood,
  pickS3SfxForIntent,
} from '@/Media/audio/s3AudioCatalog';
import { pickS3Image16x9 } from '@/Media/images/s3Images16x9';
import { pickS3Image9x16 } from '@/Media/images/s3Images9x16';
import { toAbsoluteCloudAssetUrl } from '../../constants/itnavideoStockAssets';

export interface BridgeSceneInput {
  headingText?: string;
  subheadingText?: string;
  bodyText?: string;
  layoutType?: string;
  customComponent?: string;
  overlayComponent?: { componentId?: string };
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
  /** Stable scene number for lookup in Remotion templates */
  sceneNumber?: number;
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
    sceneNumber?: number;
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
    backgroundTheme?: string;
    visualTheme?: string | Partial<VideoVisualTheme>;
    bgmMood?: string;
    autoAttachS3Images?: boolean;
  }
): CreativeAssetsVideoPlan {
  const themeTokens = options.visualTheme
    ? videoThemeToCreativeTokens(resolveVisualTheme(options.visualTheme))
    : undefined;
  const bgPalette = options.backgroundTheme
    ? getBackgroundPalette(options.backgroundTheme)
    : undefined;
  const resolvedPalette: AssetPaletteInput | undefined =
    options.palette ??
    (bgPalette
      ? {
          isDark: bgPalette.isDark,
          primary: bgPalette.accent,
          accent: bgPalette.accent,
          bg: bgPalette.bg,
          text: bgPalette.textPrimary,
          muted: bgPalette.textSecondary,
        }
      : themeTokens?.palette);
  const resolvedHeadingFont = options.headingFont
    ? resolveCreativeFontStack(options.headingFont, 'display')
    : themeTokens?.headingFont;
  const resolvedBodyFont = options.bodyFont
    ? resolveCreativeFontStack(options.bodyFont, 'body')
    : themeTokens?.bodyFont;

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
        scene.overlayComponent?.componentId ||
        scene.customComponent ||
        scene.layoutType === 'library_overlay' ||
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

    const rawCandidateImage = scene.imageUrl && !/^\s*blob:/i.test(scene.imageUrl) ? scene.imageUrl.trim() : '';
    let resolvedImage = rawCandidateImage
      ? {
          url: toAbsoluteCloudAssetUrl(rawCandidateImage, options.aspectRatio),
          hasAlpha: scene.imageHasAlpha,
        }
      : undefined;

    if (!resolvedImage && !hasExplicitNewVisual && !shouldCarryOver && options.autoAttachS3Images && scene.headingText) {
      const s3Img =
        options.aspectRatio === '9:16'
          ? pickS3Image9x16(
              `${scene.headingText} ${scene.subheadingText || ''}`,
              undefined,
              sceneIndex,
              previousImageUrl
            )
          : pickS3Image16x9(
              `${scene.headingText} ${scene.subheadingText || ''}`,
              undefined,
              sceneIndex,
              previousImageUrl
            );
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
      sceneNumber: scene.sceneNumber,
      plan,
      sfxUrl: sfx?.url ? toAbsoluteCloudAssetUrl(sfx.url, options.aspectRatio) : undefined,
    };
  });

  const bgm = pickS3BgmForMood(options.bgmMood || 'cinematic');

  return {
    aspectRatio: options.aspectRatio,
    captionsEnabled: options.captionsEnabled !== false,
    bgmUrl: bgm?.url ? toAbsoluteCloudAssetUrl(bgm.url, options.aspectRatio) : undefined,
    scenes: plannedScenes,
  };
}

export interface FacelessBridgeSceneSource {
  sceneNumber?: number;
  sceneType?: string;
  layoutType?: string;
  duration?: number;
  heading?: string;
  supportingText?: string;
  bodyText?: string;
  listItems?: string[];
  checklistItems?: string[];
  timelineSteps?: string[];
  chartItems?: Array<{ label: string; value: number; formattedValue?: string; color?: string }>;
  comparisonItems?: {
    left?: string;
    right?: string;
    leftPoints?: string[];
    rightPoints?: string[];
  };
  highlightedWords?: string[];
  assetUrl?: string;
  brollUrl?: string;
  imagePlacement?: string;
  imageEffect?: BridgeSceneInput['imageEffect'];
  statValue?: string | number;
  statLabel?: string;
}

/**
 * Shared mapper from Faceless Video `SceneBlueprintItem[]` + `brollUrls` into a
 * validated `CreativeAssetsVideoPlan` used identically by preview and Cloud Run render.
 */
export function buildFacelessCreativeAssetsPlan(
  scenes: FacelessBridgeSceneSource[],
  brollUrls: Record<number, string> = {},
  options: {
    aspectRatio?: AspectRatio;
    videoTitle?: string;
    captionsEnabled?: boolean;
    headingFont?: string;
    bodyFont?: string;
    backgroundTheme?: string;
    visualTheme?: string | Partial<VideoVisualTheme>;
    bgmMood?: string;
    autoAttachS3Images?: boolean;
  } = {}
): CreativeAssetsVideoPlan | undefined {
  if (!Array.isArray(scenes) || scenes.length === 0) return undefined;

  const targetAspectRatio: AspectRatio = options.aspectRatio || '16:9';
  const fallbackTitle = options.videoTitle || 'Faceless Video';

  const mapped: BridgeSceneInput[] = scenes.map((sc, idx) => {
    const sceneNum = Number(sc.sceneNumber) || idx + 1;
    const rawCandidate =
      brollUrls[sceneNum] ||
      (brollUrls as Record<string, string>)[String(sceneNum)] ||
      sc.assetUrl ||
      sc.brollUrl;
    const rawImg = rawCandidate && !/^\s*blob:/i.test(String(rawCandidate)) ? String(rawCandidate).trim() : '';
    const resolvedImg = rawImg ? toAbsoluteCloudAssetUrl(rawImg, targetAspectRatio) : undefined;

    const coerceTextItem = (item: unknown): string => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        return String(obj.title ?? obj.text ?? obj.label ?? '').trim();
      }
      return String(item ?? '').trim();
    };
    const isProcessLayout = sc.layoutType === 'horizontal_process' || sc.layoutType === 'workflow';
    const rawBullets = Array.isArray(sc.listItems) && sc.listItems.length > 0
      ? sc.listItems.map(coerceTextItem).filter(Boolean)
      : Array.isArray(sc.checklistItems) && sc.checklistItems.length > 0
        ? sc.checklistItems.map(coerceTextItem).filter(Boolean)
        : undefined;
    const rawTimelineSteps = Array.isArray(sc.timelineSteps) && sc.timelineSteps.length > 0
      ? sc.timelineSteps.map(coerceTextItem).filter(Boolean)
      : undefined;
    const resolvedSteps = rawTimelineSteps
      ? rawTimelineSteps.map((title, i) => ({ title, label: `Step ${i + 1}` }))
      : isProcessLayout && rawBullets && rawBullets.length > 0
        ? rawBullets.map((title, i) => ({ title, label: `Step ${i + 1}` }))
        : undefined;

    return {
      sceneNumber: sceneNum,
      headingText: sc.heading !== undefined ? sc.heading : fallbackTitle,
      subheadingText: sc.supportingText || undefined,
      bodyText:
        typeof sc.bodyText === 'string' && sc.bodyText.trim() ? sc.bodyText : undefined,
      bulletItems: resolvedSteps ? undefined : rawBullets,
      steps: resolvedSteps,
      chartData:
        Array.isArray(sc.chartItems) && sc.chartItems.length > 0 ? sc.chartItems : undefined,
      comparison:
        sc.comparisonItems?.left && sc.comparisonItems?.right
          ? {
              leftLabel: sc.comparisonItems.left,
              rightLabel: sc.comparisonItems.right,
              leftPoints: Array.isArray(sc.comparisonItems.leftPoints)
                ? sc.comparisonItems.leftPoints
                : undefined,
              rightPoints: Array.isArray(sc.comparisonItems.rightPoints)
                ? sc.comparisonItems.rightPoints
                : undefined,
            }
          : sc.layoutType === 'comparison' || sc.layoutType === 'before_after_transformation'
            ? {
                leftLabel: sc.heading || 'Before',
                rightLabel: 'After',
                leftPoints: sc.supportingText ? [sc.supportingText] : undefined,
                rightPoints: sc.listItems?.slice(0, 3),
              }
            : undefined,
      pros: undefined,
      cons: undefined,
      intent:
        sc.layoutType === 'chapter_title' || sc.sceneType === 'transition'
          ? 'chapter'
          : sc.layoutType === 'stat_card' || sc.sceneType === 'example_stat' || sc.statValue !== undefined
            ? 'stat'
            : sc.comparisonItems?.left ||
                sc.layoutType === 'comparison' ||
                sc.layoutType === 'vs_battle' ||
                sc.layoutType === 'before_after_transformation'
              ? 'comparison'
              : sc.layoutType === 'horizontal_process' ||
                  sc.layoutType === 'workflow' ||
                  sc.layoutType === 'checklist' ||
                  sc.layoutType === 'roadmap'
                ? 'process'
                : sc.layoutType === 'quote'
                  ? 'quote'
                  : idx === 0 || sc.sceneType === 'hook'
                    ? 'hook'
                    : sc.sceneType === 'cta' ||
                        sc.layoutType === 'creator_celebration' ||
                        sc.layoutType === 'fullscreen_statement'
                      ? 'cta'
                      : sc.layoutType === 'image_text' || sc.layoutType === 'full_bleed_visual'
                        ? 'story'
                        : 'concept',
      durationSec: Number(sc.duration) || 5,
      highlightWords: Array.isArray(sc.highlightedWords) ? sc.highlightedWords : undefined,
      imageUrl: resolvedImg,
      imageRegion:
        sc.imagePlacement === 'left-half' ||
        sc.imagePlacement === 'right-half' ||
        sc.imagePlacement === 'full' ||
        sc.imagePlacement === 'top-half'
          ? sc.imagePlacement
          : undefined,
      imageEffect: sc.imageEffect || undefined,
      numberStat:
        sc.statValue !== undefined && sc.statValue !== null && sc.statValue !== ''
          ? {
              value: Number(String(sc.statValue).replace(/[^0-9.-]/g, '')) || 0,
              prefix: /^[$€£₹]/.test(String(sc.statValue)) ? String(sc.statValue)[0] : undefined,
              suffix: /%$/.test(String(sc.statValue))
                ? '%'
                : /x$/i.test(String(sc.statValue))
                  ? 'x'
                  : undefined,
              label: sc.statLabel || sc.heading || '',
            }
          : undefined,
    };
  });

  return planCreativeAssetsForScenes(mapped, {
    aspectRatio: targetAspectRatio,
    captionsEnabled: options.captionsEnabled,
    headingFont: options.headingFont,
    bodyFont: options.bodyFont,
    backgroundTheme: options.backgroundTheme,
    visualTheme: options.visualTheme,
    bgmMood: options.bgmMood,
    autoAttachS3Images: options.autoAttachS3Images ?? true,
  });
}
