import { getAssetsByCategory, getCreativeAssetById } from './registry';
import type {
  AspectRatio,
  CanvasRegionId,
  CreativeAssetCategory,
  CreativeAssetManifest,
  LayoutSpaceMetrics,
  RegionRect,
  SceneCompositionPlan,
  SceneCompositionRequest,
  SceneDensity,
  SceneValidationResult,
  SelectedAssetSlot,
  VisualWeight,
} from './types';

const WEIGHT_SCORE: Record<VisualWeight, number> = {
  light: 1,
  medium: 2,
  heavy: 3,
};

/** Non-foreground categories excluded from content occupancy / whitespace math */
const NON_OCCUPYING_CATEGORIES = new Set<CreativeAssetCategory>([
  'layer',
  'transition',
  'animation',
  'caption',
]);

const TEXT_BLOCK_CATEGORIES = new Set<CreativeAssetCategory>([
  'heading',
  'subheading',
  'text',
]);

export const CATEGORY_Z_INDEX: Record<CreativeAssetCategory, number> = {
  layer: 1,
  animation: 2,
  image: 3,
  'video-clip': 3,
  'recorded-video': 3,
  card: 4,
  'ui-mockup': 4,
  diagram: 5,
  chart: 5,
  graphic: 5,
  svg: 5,
  callout: 6,
  number: 7,
  heading: 8,
  subheading: 8,
  text: 8,
  overlay: 9,
  transition: 9,
  caption: 10,
};

export interface CanvasConfig {
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  safeTopY: number;
  safeBottomY: number;
  maxHeroBottomY: number;
  usableAreaPx: number;
  maxOccupancyRatio: number;
  regions: Record<CanvasRegionId, RegionRect>;
}

export function getCanvasConfig(
  aspectRatio: AspectRatio,
  captionsEnabled = true
): CanvasConfig {
  if (aspectRatio === '9:16') {
    const safeTopY = 120;
    const safeBottomY = 1820;
    const maxHeroBottomY = captionsEnabled ? 1500 : safeBottomY;
    const heroH = maxHeroBottomY - safeTopY;
    const heroW = 968;
    const halfH = Math.floor((heroH - 24) / 2);

    return {
      aspectRatio: '9:16',
      width: 1080,
      height: 1920,
      safeTopY,
      safeBottomY,
      maxHeroBottomY,
      usableAreaPx: heroW * heroH,
      maxOccupancyRatio: 0.7,
      regions: {
        full: { x: 56, y: safeTopY, w: heroW, h: heroH },
        'top-half': { x: 56, y: safeTopY, w: heroW, h: halfH },
        'bottom-half': { x: 56, y: safeTopY + halfH + 24, w: heroW, h: halfH },
        'left-half': { x: 56, y: safeTopY, w: 472, h: heroH },
        'right-half': { x: 552, y: safeTopY, w: 472, h: heroH },
        'left-third': { x: 56, y: safeTopY, w: 306, h: heroH },
        'center-third': { x: 387, y: safeTopY, w: 306, h: heroH },
        'right-third': { x: 718, y: safeTopY, w: 306, h: heroH },
        'top-band': { x: 56, y: safeTopY, w: heroW, h: Math.round(heroH * 0.25) },
        'middle-band': {
          x: 56,
          y: safeTopY + Math.round(heroH * 0.28),
          w: heroW,
          h: Math.round(heroH * 0.44),
        },
        'bottom-band': {
          x: 56,
          y: safeTopY + Math.round(heroH * 0.75),
          w: heroW,
          h: Math.round(heroH * 0.25),
        },
      },
    };
  }

  const safeTopY = 80;
  const safeBottomY = 1000;
  const maxHeroBottomY = captionsEnabled ? 840 : safeBottomY;
  const heroH = maxHeroBottomY - safeTopY;
  const heroW = 1680;
  const halfH = Math.floor((heroH - 24) / 2);

  return {
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    safeTopY,
    safeBottomY,
    maxHeroBottomY,
    usableAreaPx: heroW * heroH,
    maxOccupancyRatio: 0.7,
    regions: {
      full: { x: 120, y: safeTopY, w: heroW, h: heroH },
      'left-half': { x: 120, y: safeTopY, w: 816, h: heroH },
      'right-half': { x: 984, y: safeTopY, w: 816, h: heroH },
      'top-half': { x: 120, y: safeTopY, w: heroW, h: halfH },
      'bottom-half': { x: 120, y: safeTopY + halfH + 24, w: heroW, h: halfH },
      'left-third': { x: 120, y: safeTopY, w: 528, h: heroH },
      'center-third': { x: 696, y: safeTopY, w: 528, h: heroH },
      'right-third': { x: 1272, y: safeTopY, w: 528, h: heroH },
      'top-band': { x: 120, y: safeTopY, w: heroW, h: 200 },
      'middle-band': { x: 120, y: 300, w: heroW, h: heroH - 380 },
      'bottom-band': { x: 120, y: maxHeroBottomY - 140, w: heroW, h: 140 },
    },
  };
}

function rectsOverlap(a: RegionRect, b: RegionRect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function computeSpaceMetrics(
  slots: SelectedAssetSlot[],
  canvas: CanvasConfig
): LayoutSpaceMetrics {
  // Only count foreground content slots; background layers & transitions do not consume whitespace
  const usedAreaPx = slots.reduce((sum, slot) => {
    if (NON_OCCUPYING_CATEGORIES.has(slot.category)) return sum;
    return sum + slot.rect.w * slot.rect.h;
  }, 0);
  const usable = canvas.usableAreaPx;
  const remainingAreaPx = Math.max(0, usable - usedAreaPx);
  const occupancyPct = Math.round((usedAreaPx / usable) * 100);
  const whitespacePct = Math.max(0, 100 - occupancyPct);

  return {
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    usableAreaPx: usable,
    usedAreaPx,
    remainingAreaPx,
    occupancyPct,
    whitespacePct,
  };
}

/**
 * Validates spatial bounds, caption safe-zone, overlap, max-1-Hero,
 * max-3-text-blocks, max-2 simultaneous motions (auto-stagger), and >= 30% whitespace.
 */
export function validateAndRepairScenePlan(
  slots: SelectedAssetSlot[],
  canvas: CanvasConfig
): {
  slots: SelectedAssetSlot[];
  space: LayoutSpaceMetrics;
  validation: SceneValidationResult;
} {
  const warnings: string[] = [];
  const repairedActions: string[] = [];
  let workingSlots = slots.map((s) => ({ ...s, rect: { ...s.rect } }));

  // 1. Caption safe-zone check
  for (const slot of workingSlots) {
    if (NON_OCCUPYING_CATEGORIES.has(slot.category)) continue;
    const bottom = slot.rect.y + slot.rect.h;
    if (bottom > canvas.maxHeroBottomY) {
      slot.rect = {
        ...slot.rect,
        h: Math.max(80, canvas.maxHeroBottomY - slot.rect.y),
      };
      repairedActions.push(
        `Clamped "${slot.slotId}" height to stay within hero safe-zone (y <= ${canvas.maxHeroBottomY}).`
      );
    }
  }

  // 2. Overlap check between foreground slots
  const fgSlots = workingSlots.filter(
    (s) => !NON_OCCUPYING_CATEGORIES.has(s.category)
  );
  for (let i = 0; i < fgSlots.length; i++) {
    for (let j = i + 1; j < fgSlots.length; j++) {
      if (rectsOverlap(fgSlots[i].rect, fgSlots[j].rect)) {
        warnings.push(
          `Overlap detected between "${fgSlots[i].slotId}" (${fgSlots[i].region}) and "${fgSlots[j].slotId}" (${fgSlots[j].region}).`
        );
      }
    }
  }

  // 3. Max 1 Hero rule
  let heroSeen = false;
  for (const slot of workingSlots) {
    if (slot.emphasisRole === 'hero') {
      if (!heroSeen) {
        heroSeen = true;
      } else {
        slot.emphasisRole = 'primary';
        repairedActions.push(
          `Demoted "${slot.slotId}" from "hero" to "primary" to enforce max 1 Hero per scene.`
        );
      }
    }
  }

  // 4. Max 3 text blocks rule (excluding captions)
  const textSlots = workingSlots.filter((s) =>
    TEXT_BLOCK_CATEGORIES.has(s.category)
  );
  if (textSlots.length > 3) {
    const toDrop = textSlots.slice(3).map((s) => s.slotId);
    workingSlots = workingSlots.filter((s) => !toDrop.includes(s.slotId));
    repairedActions.push(
      `Trimmed ${toDrop.join(', ')} to enforce max 3 text blocks per scene.`
    );
  }

  // 5. Max-2 simultaneous animations rule + auto-stagger
  const MAX_CONCURRENT_MOTIONS = 2;
  const STAGGER_STEP_MS = 140;
  const activeWindows: Array<{ start: number; end: number }> = [];
  const sortedByStart = [...workingSlots].sort(
    (a, b) => a.timing.startMs - b.timing.startMs
  );

  for (const slot of sortedByStart) {
    if (slot.category === 'layer') continue;
    let candidateStart = slot.timing.startMs;
    const dur = Math.max(120, slot.timing.enterDurationMs || 400);
    const latestSafeStart = Math.max(candidateStart, slot.timing.exitMs - dur - 100);

    let safetyCounter = 0;
    while (safetyCounter < 20) {
      const candidateEnd = candidateStart + dur;
      const overlapping = activeWindows.filter(
        (w) => candidateStart < w.end && candidateEnd > w.start
      );
      if (overlapping.length < MAX_CONCURRENT_MOTIONS) break;
      const earliestEnd = Math.min(...overlapping.map((w) => w.end));
      const nextStart = Math.max(candidateStart + STAGGER_STEP_MS, earliestEnd);
      if (nextStart > latestSafeStart) break;
      candidateStart = nextStart;
      safetyCounter++;
    }

    if (candidateStart !== slot.timing.startMs) {
      repairedActions.push(
        `Auto-staggered "${slot.slotId}" from ${slot.timing.startMs}ms to ${candidateStart}ms (max ${MAX_CONCURRENT_MOTIONS} concurrent animations).`
      );
      slot.timing = { ...slot.timing, startMs: candidateStart };
    }

    activeWindows.push({ start: slot.timing.startMs, end: slot.timing.startMs + dur });
  }

  // 6. Whitespace budget check (>= 30% breathing room required)
  let space = computeSpaceMetrics(workingSlots, canvas);
  if (space.occupancyPct > canvas.maxOccupancyRatio * 100) {
    const subIdx = workingSlots.findIndex((s) => s.category === 'subheading');
    if (subIdx !== -1) {
      workingSlots = workingSlots.filter((_, idx) => idx !== subIdx);
      repairedActions.push(
        `Dropped "subheading" to preserve >= 30% canvas whitespace (was ${space.occupancyPct}% occupied).`
      );
      space = computeSpaceMetrics(workingSlots, canvas);
    }
    if (space.occupancyPct > canvas.maxOccupancyRatio * 100) {
      warnings.push(
        `Scene occupancy (${space.occupancyPct}%) exceeds 70% threshold; consider splitting scene.`
      );
    }
  }

  return {
    slots: workingSlots,
    space,
    validation: {
      valid: warnings.length === 0,
      warnings,
      repairedActions,
    },
  };
}

export function filterSuitableAssets(
  category: CreativeAssetCategory,
  req: SceneCompositionRequest,
  textForWordCount = ''
): CreativeAssetManifest<any>[] {
  const all = getAssetsByCategory(category, req.aspectRatio);
  const words = textForWordCount.trim().split(/\s+/).filter(Boolean).length;
  const density: SceneDensity = req.sceneDensity || 'minimal';
  const hasImage = Boolean(req.hasImage || req.image?.url);
  const imageAlpha = Boolean(req.imageHasAlpha ?? req.image?.hasAlpha);
  const hasNumber = Boolean(req.hasNumber || req.numberStat);

  const suitable = all.filter((asset) => {
    const c = asset.constraints;
    if (!c) return true;

    if (c.maxWords !== undefined && words > c.maxWords) return false;
    if (c.minWords !== undefined && words < c.minWords) return false;
    if (c.requiresImage && !hasImage) return false;
    if (c.requiresVideoClip && !req.hasVideoClip) return false;
    if (c.requiresNumber && !hasNumber) return false;
    if (c.requiresAttribution && !req.hasAttribution) return false;
    if (c.allowedDensities && !c.allowedDensities.includes(density)) return false;

    if (c.imageMode && c.imageMode !== 'any') {
      if (c.imageMode === 'transparent' && !imageAlpha) return false;
      if (c.imageMode === 'opaque' && imageAlpha) return false;
    }

    if (
      c.requiresQuoteOrAttribution &&
      req.intent !== 'quote' &&
      !req.hasAttribution
    ) {
      return false;
    }

    return true;
  });

  const intentMatched = suitable.filter((a) => a.intents.includes(req.intent));
  return intentMatched.length > 0 ? intentMatched : suitable;
}

export function rankAssets(
  shortlist: CreativeAssetManifest<any>[],
  category: CreativeAssetCategory,
  req: SceneCompositionRequest,
  preferredWeights?: VisualWeight[]
): CreativeAssetManifest<any> | undefined {
  if (shortlist.length === 0) return undefined;

  const previousId = req.previousSceneAssets?.[category];
  const previousAsset = shortlist.find((a) => a.id === previousId);
  const isEditorialSeries =
    Boolean(req.allowEditorialRepeat) ||
    (Boolean(req.hasIndexNumber) &&
      Boolean(previousAsset?.constraints?.supportsEditorialSeries) &&
      (req.intent === 'chapter' || req.intent === 'process'));

  const pool =
    !isEditorialSeries && previousId && shortlist.length > 1
      ? shortlist.filter((a) => a.id !== previousId)
      : shortlist;

  let best = pool[0];
  let bestScore = -Infinity;

  pool.forEach((asset, idx) => {
    let score = 0;

    if (asset.intents[0] === req.intent) score += 24;
    else if (asset.intents.includes(req.intent)) score += 14;

    if (isEditorialSeries && asset.id === previousId) score += 28;
    if (req.hasIndexNumber && asset.constraints?.prefersIndexNumber) score += 30;
    if (req.hasAttribution && asset.constraints?.prefersAttribution) score += 35;
    if (preferredWeights?.includes(asset.visualWeight)) score += 18;
    if (!isEditorialSeries && req.recentAssetIds?.includes(asset.id)) score -= 12;

    const seed = req.sceneIndex ?? 0;
    score += ((idx + seed) % 5) * 0.5;

    if (score > bestScore) {
      bestScore = score;
      best = asset;
    }
  });

  return best;
}

/**
 * Stage 3 & 4 (Multi-Element Region Allocation + Adapt + Validate):
 * Composes background layer, heading, subheading, image/number, body/bullets, and callout.
 */
export function composeSceneAssets(
  req: SceneCompositionRequest
): SceneCompositionPlan {
  const captionsEnabled = req.captionsEnabled !== false;
  const canvas = getCanvasConfig(req.aspectRatio, captionsEnabled);
  const hasStructuredVisual = Boolean(
    req.steps?.length ||
      req.chartData?.length ||
      req.comparison ||
      req.pros?.length ||
      req.cons?.length
  );
  const hasVisualSide = Boolean(
    req.hasImage || req.image?.url || req.numberStat || hasStructuredVisual || req.carryOver
  );
  const density: SceneDensity =
    req.sceneDensity || (hasVisualSide ? 'split' : 'minimal');
  const rawSlots: SelectedAssetSlot[] = [];
  const durationMs = Math.round((req.runtime?.durationSec ?? 5) * 1000);
  const exitMs = Math.max(400, durationMs - 340);
  const secondaryExitMs = Math.max(350, exitMs - 120);

  // 1. Optional Background Layer (excluded from foreground whitespace; preserves chapter continuity)
  if (req.includeBackgroundLayer) {
    const bgShortlist = filterSuitableAssets('layer', req);
    const sameChapter =
      Boolean(req.chapterId && req.previousChapterId && req.chapterId === req.previousChapterId);
    const chapterBg =
      sameChapter && req.previousBackgroundAssetId
        ? bgShortlist.find((a) => a.id === req.previousBackgroundAssetId)
        : undefined;
    const chosenBg = chapterBg || rankAssets(bgShortlist, 'layer', req);
    if (chosenBg) {
      rawSlots.push({
        slotId: 'layer-1',
        assetId: chosenBg.id,
        category: 'layer',
        emphasisRole: 'ambient',
        zIndex: CATEGORY_Z_INDEX.layer,
        visualWeight: chosenBg.visualWeight,
        region: 'full',
        rect: { ...canvas.regions.full },
        timing: { startMs: 0, enterDurationMs: 150, exitMs },
        adaptedProps: {
          palette: req.runtime?.palette,
          sceneFrame: req.runtime?.sceneFrame,
          durationSec: req.runtime?.durationSec,
        },
      });
    }
  }

  const preferredHeadingWeights: VisualWeight[] =
    density === 'dense'
      ? ['light']
      : density === 'minimal'
        ? ['medium', 'heavy']
        : ['light', 'medium'];

  const isSplit16x9 = req.aspectRatio === '16:9' && (density === 'split' || hasVisualSide);
  const requestedImgRegion = req.image?.url ? req.image.region : undefined;
  const imageIsLeft = isSplit16x9 && requestedImgRegion === 'left-half';
  const imageIsFull = req.aspectRatio === '16:9' && requestedImgRegion === 'full';
  const imageIsTop = isSplit16x9 && requestedImgRegion === 'top-half';

  const headingRegion: CanvasRegionId = imageIsFull
    ? 'top-band'
    : imageIsLeft
      ? 'right-half'
      : imageIsTop
        ? 'bottom-half'
        : isSplit16x9
          ? 'left-half'
          : 'top-band';
  const textColX = imageIsLeft ? 984 : 120;
  const hasSecondaryText = Boolean(req.subheadingText?.trim() || req.bulletItems?.length || req.bodyText?.trim());
  const headingRect: RegionRect =
    imageIsFull
      ? { ...canvas.regions['top-band'] }
      : imageIsTop
        ? { x: 120, y: canvas.regions['bottom-half'].y, w: 1680, h: 160 }
        : isSplit16x9 && hasSecondaryText
          ? { x: textColX, y: canvas.safeTopY, w: 816, h: 220 }
          : { ...canvas.regions[headingRegion] };

  let headingWeight: VisualWeight | undefined;
  let hasHero = false;

  if (req.headingText && req.headingText.trim()) {
    const shortlist = filterSuitableAssets('heading', req, req.headingText);
    const chosen = rankAssets(shortlist, 'heading', req, preferredHeadingWeights);
    if (chosen) {
      headingWeight = chosen.visualWeight;
      hasHero = true;
      rawSlots.push({
        slotId: 'heading-1',
        assetId: chosen.id,
        category: 'heading',
        emphasisRole: 'hero',
        zIndex: CATEGORY_Z_INDEX.heading,
        visualWeight: chosen.visualWeight,
        region: headingRegion,
        rect: headingRect,
        timing: { startMs: 150, enterDurationMs: 420, exitMs },
        adaptedProps: chosen.adaptProps ? chosen.adaptProps(req) : {},
      });
    }
  }

  // 2. Supporting Subheading
  if (req.subheadingText && req.subheadingText.trim()) {
    const preferredSubWeights: VisualWeight[] =
      headingWeight === 'heavy' || density === 'dense'
        ? ['light']
        : ['light', 'medium'];

    const shortlist = filterSuitableAssets('subheading', req, req.subheadingText);
    const chosen = rankAssets(shortlist, 'subheading', req, preferredSubWeights);
    if (chosen) {
      const subRegion: CanvasRegionId = imageIsFull
        ? 'bottom-band'
        : imageIsLeft
          ? 'right-half'
          : imageIsTop
            ? 'bottom-half'
            : isSplit16x9
              ? 'left-half'
              : 'middle-band';
      const subRect: RegionRect = imageIsFull
        ? { ...canvas.regions['bottom-band'] }
        : imageIsTop
          ? { x: 120, y: canvas.regions['bottom-half'].y + 170, w: 1680, h: 110 }
          : isSplit16x9
            ? { x: textColX, y: canvas.safeTopY + 236, w: 816, h: 120 }
            : { ...canvas.regions[subRegion] };

      rawSlots.push({
        slotId: 'subheading-1',
        assetId: chosen.id,
        category: 'subheading',
        emphasisRole: 'secondary',
        zIndex: CATEGORY_Z_INDEX.subheading,
        visualWeight: chosen.visualWeight,
        region: subRegion,
        rect: subRect,
        timing: { startMs: 270, enterDurationMs: 360, exitMs: secondaryExitMs },
        adaptedProps: chosen.adaptProps ? chosen.adaptProps(req) : {},
      });
    }
  }

  // 3. Bullet List or Body Paragraph
  if (req.bulletItems?.length || req.bodyText?.trim()) {
    const shortlist = filterSuitableAssets('text', req, req.bodyText || '');
    const preferredId = req.bulletItems?.length ? 'text:bullet-list' : 'text:body-paragraph';
    const chosen =
      shortlist.find((a) => a.id === preferredId) || rankAssets(shortlist, 'text', req);

    if (chosen) {
      const textRegion: CanvasRegionId = imageIsFull
        ? 'bottom-band'
        : imageIsLeft
          ? 'right-half'
          : imageIsTop
            ? 'bottom-half'
            : isSplit16x9
              ? 'left-half'
              : 'middle-band';
      const textTopY = canvas.safeTopY + (req.subheadingText?.trim() ? 372 : 244);
      const textRect: RegionRect = imageIsFull
        ? { ...canvas.regions['bottom-band'] }
        : imageIsTop
          ? { x: 120, y: canvas.regions['bottom-half'].y + 180, w: 1680, h: 150 }
          : isSplit16x9
            ? {
                x: textColX,
                y: textTopY,
                w: 816,
                h: Math.max(120, canvas.maxHeroBottomY - textTopY),
              }
            : { ...canvas.regions['middle-band'] };

      rawSlots.push({
        slotId: 'text-1',
        assetId: chosen.id,
        category: 'text',
        emphasisRole: 'primary',
        zIndex: CATEGORY_Z_INDEX.text,
        visualWeight: chosen.visualWeight,
        region: textRegion,
        rect: textRect,
        timing: { startMs: 390, enterDurationMs: 400, exitMs: secondaryExitMs },
        adaptedProps: req.bulletItems?.length
          ? {
              items: req.bulletItems,
              bodyFont: req.runtime?.bodyFont,
              palette: req.runtime?.palette,
              sceneFrame: req.runtime?.sceneFrame,
            }
          : {
              text: req.bodyText || '',
              bodyFont: req.runtime?.bodyFont,
              palette: req.runtime?.palette,
              sceneFrame: req.runtime?.sceneFrame,
            },
      });
    }
  }

  // 4. Right-Side Image (Opaque vs Transparent Alpha aware) or Number Stat
  if (req.image?.url) {
    const shortlist = filterSuitableAssets('image', req);
    const chosen = rankAssets(shortlist, 'image', req);
    if (chosen) {
      const imgRegion: CanvasRegionId =
        req.aspectRatio === '9:16'
          ? 'middle-band'
          : (req.image.region || 'right-half');
      const contextualPhotoEffect =
        req.image.effect ||
        (req.intent === 'hook' || req.intent === 'stat'
          ? 'focus-zoom'
          : req.intent === 'story' || req.intent === 'chapter'
            ? 'pan'
            : req.intent === 'process' || req.intent === 'tech'
              ? 'wipe-left'
              : req.intent === 'comparison' || req.intent === 'cta'
                ? 'match-cut'
                : 'zoom');
      const contextualCutoutEffect =
        req.image.cutoutEffect ||
        (req.intent === 'hook' || req.intent === 'stat'
          ? 'pop-in'
          : req.intent === 'story' || req.intent === 'chapter'
            ? 'float'
            : req.intent === 'process' || req.intent === 'tech'
              ? 'layered'
              : req.intent === 'comparison' || req.intent === 'cta'
                ? 'independent-move'
                : 'idle');

      rawSlots.push({
        slotId: 'image-1',
        assetId: chosen.id,
        category: 'image',
        emphasisRole: hasHero ? 'primary' : 'hero',
        zIndex: CATEGORY_Z_INDEX.image,
        visualWeight: chosen.visualWeight,
        region: imgRegion,
        rect: { ...canvas.regions[imgRegion] },
        timing: { startMs: 240, enterDurationMs: 420, exitMs },
        adaptedProps: {
          src: req.image.url,
          previousSrc: req.image.previousSrc,
          effect: contextualPhotoEffect,
          focusPoint: req.image.focusPoint,
          cutoutEffect: contextualCutoutEffect,
          outline: req.image.outline,
          rimLight: req.image.rimLight,
          parts: req.image.parts,
          caption: req.image.caption,
          palette: req.runtime?.palette,
          sceneFrame: req.runtime?.sceneFrame,
          durationSec: req.runtime?.durationSec,
        },
        ...(req.anchorId
          ? {
              continuity: {
                anchorId: req.anchorId,
                state: req.carryOver?.anchorId === req.anchorId ? 'transformed' : 'introduced',
                fromRegion: req.carryOver?.previousRegion,
              },
            }
          : {}),
      });
      hasHero = true;
    }
  } else if (req.numberStat) {
    const shortlist = filterSuitableAssets('number', req);
    const chosen = rankAssets(shortlist, 'number', req);
    if (chosen) {
      const numRegion: CanvasRegionId =
        req.aspectRatio === '9:16' ? 'middle-band' : 'right-half';
      rawSlots.push({
        slotId: 'number-1',
        assetId: chosen.id,
        category: 'number',
        emphasisRole: hasHero ? 'primary' : 'hero',
        zIndex: CATEGORY_Z_INDEX.number,
        visualWeight: chosen.visualWeight,
        region: numRegion,
        rect: { ...canvas.regions[numRegion] },
        timing: { startMs: 260, enterDurationMs: 450, exitMs },
        adaptedProps: chosen.adaptProps
          ? chosen.adaptProps(req)
          : {
              toValue: req.numberStat.value,
              prefix: req.numberStat.prefix,
              suffix: req.numberStat.suffix,
              label: req.numberStat.label,
              theme: req.runtime?.palette?.isDark === false ? 'light' : 'dark',
              color: req.runtime?.palette?.accent,
            },
      });
      hasHero = true;
    }
  } else if (hasStructuredVisual) {
    const visualCategory: CreativeAssetCategory = req.chartData?.length
      ? 'chart'
      : req.comparison || req.pros?.length || req.cons?.length
        ? 'card'
        : 'diagram';
    const shortlist = filterSuitableAssets(
      visualCategory,
      req,
      req.headingText || req.subheadingText || ''
    );
    const chosen = rankAssets(shortlist, visualCategory, req);
    if (chosen) {
      const visualRegion: CanvasRegionId =
        req.aspectRatio === '9:16' ? 'middle-band' : 'right-half';
      rawSlots.push({
        slotId: `${visualCategory}-1`,
        assetId: chosen.id,
        category: visualCategory,
        emphasisRole: hasHero ? 'primary' : 'hero',
        zIndex: CATEGORY_Z_INDEX[visualCategory],
        visualWeight: chosen.visualWeight,
        region: visualRegion,
        rect: { ...canvas.regions[visualRegion] },
        timing: { startMs: 260, enterDurationMs: 440, exitMs },
        adaptedProps: chosen.adaptProps ? chosen.adaptProps(req) : {},
        ...(req.anchorId
          ? {
              continuity: {
                anchorId: req.anchorId,
                state: req.carryOver?.anchorId === req.anchorId ? 'transformed' : 'introduced',
                fromRegion: req.carryOver?.previousRegion,
              },
            }
          : {}),
      });
      hasHero = true;
    }
  } else if (req.carryOver) {
    // Carry over object/character from previous scene to explain the next concept
    const carriedAsset = getCreativeAssetById(req.carryOver.assetId, req.aspectRatio);
    if (carriedAsset) {
      const carryRegion: CanvasRegionId =
        req.aspectRatio === '9:16' ? 'middle-band' : 'right-half';
      rawSlots.push({
        slotId: 'continuity-1',
        assetId: carriedAsset.id,
        category: carriedAsset.category,
        emphasisRole: hasHero ? 'primary' : 'hero',
        zIndex: CATEGORY_Z_INDEX[carriedAsset.category],
        visualWeight: carriedAsset.visualWeight,
        region: carryRegion,
        rect: { ...canvas.regions[carryRegion] },
        timing: { startMs: 120, enterDurationMs: 360, exitMs },
        adaptedProps: {
          ...(req.carryOver.adaptedProps || {}),
          ...(carriedAsset.adaptProps ? carriedAsset.adaptProps(req) : {}),
        },
        continuity: {
          anchorId: req.carryOver.anchorId,
          state: req.carryOver.state || 'carried-over',
          fromRegion: req.carryOver.previousRegion,
        },
      });
      hasHero = true;
    }
  } else if (req.headingText) {
    // Plain concept/tech/hook scenes with no structured data, image, number, or carry-over:
    // attach an intent-matched thematic graphic / UI mockup so the scene is never text-only.
    const conceptualCategory: CreativeAssetCategory =
      req.intent === 'tech'
        ? 'ui-mockup'
        : req.intent === 'hook'
          ? 'graphic'
          : req.intent === 'quote'
            ? 'card'
            : 'graphic';
    const shortlist = filterSuitableAssets(
      conceptualCategory,
      req,
      req.subheadingText || req.headingText
    );
    const chosen = rankAssets(shortlist, conceptualCategory, req);
    if (chosen) {
      const conceptRegion: CanvasRegionId =
        req.aspectRatio === '9:16' ? 'middle-band' : 'right-half';
      rawSlots.push({
        slotId: `${conceptualCategory}-1`,
        assetId: chosen.id,
        category: conceptualCategory,
        emphasisRole: hasHero ? 'primary' : 'hero',
        zIndex: CATEGORY_Z_INDEX[conceptualCategory],
        visualWeight: chosen.visualWeight,
        region: conceptRegion,
        rect: { ...canvas.regions[conceptRegion] },
        timing: { startMs: 280, enterDurationMs: 440, exitMs },
        adaptedProps: chosen.adaptProps ? chosen.adaptProps(req) : {},
        ...(req.anchorId
          ? {
              continuity: {
                anchorId: req.anchorId,
                state: 'introduced',
              },
            }
          : {}),
      });
      hasHero = true;
    }
  }

  // 5. Optional Callout (supports handwriting, arrow, both, or neither with clutter/overlap/timing planning)
  const annotationMode = req.callout?.annotationMode;
  const foregroundCount = rawSlots.filter((s) => !NON_OCCUPYING_CATEGORIES.has(s.category)).length;
  if (req.callout && annotationMode !== 'neither' && !(density === 'dense' && !annotationMode) && foregroundCount < 5) {
    const targetVisualSlot = rawSlots.find(
      (s) =>
        s.category === 'image' ||
        s.category === 'diagram' ||
        s.category === 'chart' ||
        s.category === 'card' ||
        s.category === 'ui-mockup' ||
        s.category === 'graphic' ||
        s.category === 'number'
    );
    const shortlist = filterSuitableAssets('callout', req);
    const hasArrowTarget = Boolean(targetVisualSlot);
    const needsArrow = annotationMode === 'arrow' || annotationMode === 'both';
    const wantsHandwriting =
      annotationMode === 'handwriting' ||
      annotationMode === 'both' ||
      annotationMode === 'arrow' ||
      (hasArrowTarget &&
        (req.callout.style === 'handwriting' ||
          (!req.callout.definition &&
            req.callout.label.length <= 42 &&
            (req.intent === 'stat' ||
              req.intent === 'concept' ||
              req.intent === 'hook' ||
              req.intent === 'comparison') &&
            req.previousSceneAssets?.callout !== 'callout:handwritten-note')));

    const preferredHandwritten =
      wantsHandwriting && (!needsArrow || hasArrowTarget)
        ? shortlist.find((a) => a.id === 'callout:handwritten-note')
        : undefined;
    const filteredShortlist = hasArrowTarget
      ? shortlist
      : shortlist.filter(
          (a) => a.id !== 'callout:handwritten-note' && a.id !== 'callout:pointer-badge'
        );
    const chosen = preferredHandwritten || rankAssets(filteredShortlist, 'callout', req);

    if (chosen) {
      const isArrowCallout =
        chosen.id === 'callout:handwritten-note' || chosen.id === 'callout:pointer-badge';
      const arrowDirection =
        req.callout.direction ||
        (targetVisualSlot && targetVisualSlot.rect.x > canvas.width * 0.4 ? 'right' : 'left');

      // Compute clutter-free, non-overlapping placement based on occupied left-half slots
      const leftOccupiedBottomY = rawSlots
        .filter((s) => !NON_OCCUPYING_CATEGORIES.has(s.category) && s.region === 'left-half')
        .reduce((maxY, s) => Math.max(maxY, s.rect.y + s.rect.h), canvas.safeTopY);

      let calloutRegion: CanvasRegionId = 'bottom-band';
      let calloutRect: RegionRect = { ...canvas.regions['bottom-band'] };

      if (isArrowCallout && targetVisualSlot) {
        if (req.aspectRatio === '16:9') {
          const preferredY = Math.max(
            leftOccupiedBottomY + 20,
            targetVisualSlot.rect.y + Math.round(targetVisualSlot.rect.h * 0.25)
          );
          if (preferredY + 96 <= canvas.maxHeroBottomY) {
            calloutRegion = 'left-half';
            calloutRect = {
              x: Math.max(120, targetVisualSlot.rect.x - 420),
              y: preferredY,
              w: 400,
              h: 96,
            };
          } else {
            // Left-half is full: place cleanly inside bottom-band aligned under target visual
            calloutRegion = 'bottom-band';
            calloutRect = {
              x: targetVisualSlot.rect.x,
              y: canvas.maxHeroBottomY - 104,
              w: Math.min(460, targetVisualSlot.rect.w),
              h: 96,
            };
          }
        } else {
          calloutRegion = 'bottom-band';
          calloutRect = {
            x: 100,
            y: Math.min(
              canvas.maxHeroBottomY - 96,
              targetVisualSlot.rect.y + targetVisualSlot.rect.h + 16
            ),
            w: canvas.regions['bottom-band'].w,
            h: 96,
          };
        }
      }

      // Anchor timing right after target visual finishes entering
      const calloutStartMs = targetVisualSlot
        ? Math.min(
            Math.max(420, durationMs - 900),
            targetVisualSlot.timing.startMs + targetVisualSlot.timing.enterDurationMs + 80
          )
        : 420;

      const showArrow =
        annotationMode === 'arrow'
          ? true
          : annotationMode === 'handwriting'
            ? false
            : hasArrowTarget;
      const showHandwriting = annotationMode !== 'arrow';

      rawSlots.push({
        slotId: 'callout-1',
        assetId: chosen.id,
        category: 'callout',
        emphasisRole: 'secondary',
        zIndex: CATEGORY_Z_INDEX.callout,
        visualWeight: chosen.visualWeight,
        region: calloutRegion,
        rect: calloutRect,
        timing: { startMs: calloutStartMs, enterDurationMs: 360, exitMs: secondaryExitMs },
        adaptedProps: {
          term: req.callout.term || req.callout.label,
          definition: req.callout.definition || '',
          label: req.callout.label,
          direction: arrowDirection,
          showArrow,
          showHandwriting,
          headingFont: req.runtime?.headingFont,
          bodyFont: req.runtime?.bodyFont,
          palette: req.runtime?.palette,
          sceneFrame: req.runtime?.sceneFrame,
        },
      });
    }
  }

  const { slots, space, validation } = validateAndRepairScenePlan(rawSlots, canvas);
  const totalWeight = slots.reduce(
    (sum, s) => sum + WEIGHT_SCORE[s.visualWeight],
    0
  );

  return {
    aspectRatio: req.aspectRatio,
    captionsEnabled,
    intent: req.intent,
    sceneDensity: density,
    totalVisualWeightScore: totalWeight,
    space,
    validation,
    heading: slots.find((s) => s.category === 'heading'),
    subheading: slots.find((s) => s.category === 'subheading'),
    slots,
  };
}
