import type { SceneBlueprintItem, VisualLayoutType, MotionAnimationPreset } from './sceneBlueprintTypes';
import { generateCleanConceptHeading, generateCleanTakeaway } from './assetPlanner';
import { searchS3AssetCatalog, getCatalogAssetById } from './assetCatalogMatcher';
import { matchHandGestureForScene } from './handGestureCatalog';
import {
  normalizeVisualLayout,
  extractKeywordEmphasis,
  resolveVectorDrawingIdFromText,
  deriveCategoryPillForScene,
  deriveRhetoricalPurpose,
  extractComparisonItemsFromText,
  extractStructuredStepsFromText,
} from './scenePlanner';
import { deriveSceneComposition } from './compositionDeriver';
import { matchStructuredMotionReference } from './structuredMotionReferences';
import { planSceneCinematography } from '@/services/workforce/teams/faceless16x9/motionDirector';
import { planCustomComponentsForScenes } from './narrationComponentSync';
import { getBackgroundPalette } from '@/video-components/backgrounds/BackgroundCatalog';
import { toAbsoluteCloudAssetUrl } from '@/constants/itnavideoStockAssets';

export interface PreRenderAuditOptions {
  scenes: SceneBlueprintItem[];
  durationSeconds: number;
  backgroundTheme?: string;
  aspectRatio?: '16:9' | '9:16';
  videoType?: string;
  brollUrls?: Record<number, string>;
  sfxEvents?: any[];
  availableAssetsPool?: any[];
  assetMode?: 'library' | 'upload' | 'mix';
}

export interface PreRenderAuditResult {
  healedScenes: SceneBlueprintItem[];
  healedBrollUrls: Record<number, string>;
  healedSfxEvents: any[];
  auditReport: {
    totalScenesAudited: number;
    zeroBlackFramesGuaranteed: boolean;
    fixedMissingHeadings: number;
    fixedEchoTexts: number;
    fixedWeakBoilerplates: number;
    fixedRepetitiveLayouts: number;
    fixedMissingAssets: number;
    upgradedMetricScenes: number;
    upgradedContrastScenes: number;
    upgradedProcessScenes: number;
    durationSynchronized: boolean;
  };
}

/**
 * Pre-Render Video Quality Assurance & Autonomous Self-Healing Pipeline
 *
 * Mandate:
 * 1. Zero Black Screen Guarantee: Eliminates blank/black visual voids, broken asset URLs, and missing backgrounds.
 * 2. Auto-Fill Missing Elements: Generates missing headlines, supporting takeaways, SFX cues, and pill tags.
 * 3. Polish Weak AI Decisions: Overwrites boilerplate ("KEY INSIGHT"), prevents echo repeats of voiceover,
 *    and upgrades weak generic cards into rich visual mental models (StatCards, Comparison, Process).
 * 4. Pacing & Variety Enforcement: Breaks repetitive back-to-back layouts across the timeline.
 * 5. Full Timeline Synchronization: Assures 100% duration coverage with zero trailing black silence.
 */
export function auditAndSelfHealVideoBlueprint(options: PreRenderAuditOptions): PreRenderAuditResult {
  const {
    scenes = [],
    durationSeconds,
    backgroundTheme = 'solid-white',
    aspectRatio = '16:9',
    videoType = 'facelessVideo',
    brollUrls = {},
    sfxEvents = [],
    availableAssetsPool = [],
    assetMode = 'mix',
  } = options;
  const allowPlatformAssets = assetMode !== 'upload';

  const isShorts = aspectRatio === '9:16' || videoType === 'facelessShorts';
  const effectiveBgTheme = backgroundTheme && backgroundTheme !== 'transparent' ? backgroundTheme : 'solid-white';

  const healedBrollUrls: Record<number, string> = { ...brollUrls };
  const healedSfxEvents: any[] = Array.isArray(sfxEvents) ? [...sfxEvents] : [];

  const auditReport = {
    totalScenesAudited: scenes.length,
    zeroBlackFramesGuaranteed: true,
    fixedMissingHeadings: 0,
    fixedEchoTexts: 0,
    fixedWeakBoilerplates: 0,
    fixedRepetitiveLayouts: 0,
    fixedMissingAssets: 0,
    upgradedMetricScenes: 0,
    upgradedContrastScenes: 0,
    upgradedProcessScenes: 0,
    durationSynchronized: true,
  };

  if (!scenes || scenes.length === 0) {
    return {
      healedScenes: [],
      healedBrollUrls,
      healedSfxEvents,
      auditReport,
    };
  }

  // Pre-fetch fallback cloud assets pool if not provided (GCS for 16:9, S3 for 9:16)
  const fullTranscript = scenes.map((s) => s.narrationSegment?.text || s.heading || '').join(' ');
  const fallbackAssets = !allowPlatformAssets
    ? []
    : (availableAssetsPool && availableAssetsPool.length > 0)
      ? availableAssetsPool
      : searchS3AssetCatalog(fullTranscript, {
        maxResults: isShorts ? 20 : 36,
        aspectRatio,
        preferRaster: !isShorts,
        allowFallback: !isShorts,
      });
  const usedAssetIds = new Set<string>();

  // Track layout & visual history to break repetition
  let prevLayout: VisualLayoutType | null = null;
  const recentLayoutsWindow: VisualLayoutType[] = [];
  const usedBrollSet = new Set<string>();
  let prevDrawingId: string | undefined;
  const usedStatValues = new Set<string>();
  let lastIconSceneIdx = -3;
  let lastAssignedIcon = '';

  const pickSemanticIcon = (rawText: string): string | undefined => {
    const t = rawText.toLowerCase();
    if (/\b(warning|danger|risk|mistake|loss|debt|problem|wrong|avoid|alert|नुकसान|सावधान|खतरा)\b/u.test(t)) return 'warning';
    if (/\b(money|cash|rupee|dollar|profit|income|wealth|bank|invest|salary|crore|lakh|पैसा|बैंक|निवेश|कमाई)\b/u.test(t)) return 'money';
    if (/\b(grow|growth|scale|rocket|fast|surge|compound|boost|trending|बढ़|विकास|तेजी)\b/u.test(t)) return 'trending';
    if (/\b(success|win|verify|verified|check|approve|done|safe|secure|सही|सफल|सुरक्षित)\b/u.test(t)) return 'check';
    if (/\b(time|clock|minute|hour|year|daily|wait|schedule|समय|साल|दिन)\b/u.test(t)) return 'time';
    if (/\b(people|team|user|customer|audience|public|india|society|लोग|टीम|ग्राहक|भारत)\b/u.test(t)) return 'people';
    if (/\b(idea|insight|think|learn|tip|secret|smart|ai|tech|विचार|सीख|टेक)\b/u.test(t)) return 'lightbulb';
    return undefined;
  };

  const variedCadence: VisualLayoutType[] = isShorts
    ? ['card_concept', 'supporting_note', 'numbered_steps', 'stat_card', 'workflow']
    : ['card_concept', 'stat_card', 'horizontal_process', 'comparison', 'workflow', 'checklist', 'roadmap', 'quote'];

  const healedScenes: SceneBlueprintItem[] = scenes.map((scene, idx) => {
    const sceneNum = scene.sceneNumber || idx + 1;
    const text = (scene.narrationSegment?.text || '').trim();
    let currentLayout: VisualLayoutType = normalizeVisualLayout(scene.layoutType);

    // ── CHECK 1: ZERO BLACK SCREEN & BACKGROUND PROTECTION ──
    let sceneBg = scene.background;
    if (!sceneBg || sceneBg === 'transparent' || sceneBg.trim() === '') {
      sceneBg = effectiveBgTheme;
    }

    // ── CHECK 2: RHETORICAL PURPOSE EXTRACTION & UPGRADES ──
    const hasRealMetric = /(\$|€|£|₹)\s*\d+|\b\d+(?:\.\d+)?\s*(%|percent|x|times|crore|lakh|million|billion)\b/i.test(text);
    const hasComparison = /\b(?:versus|vs\.?|compared to|instead of|rather than|better than|traditionally)\b/i.test(text);
    const hasSequentialSteps = /\b(?:step\s*\d+|first|second|third|finally|workflow|process steps|pipeline)\b/i.test(text);

    let rhetoricalPurpose = scene.rhetoricalPurpose?.trim();
    if (!rhetoricalPurpose) {
      rhetoricalPurpose = deriveRhetoricalPurpose(text, currentLayout, sceneNum);
    }

    // Weak Decision Intercept: If text has real numbers but AI gave generic card -> Upgrade to StatCard
    if (hasRealMetric && (currentLayout === 'card_concept' || currentLayout === 'vector_concept' || currentLayout === 'drawing_story')) {
      currentLayout = 'stat_card';
      auditReport.upgradedMetricScenes++;
    }
    // Weak Decision Intercept: If text has contrast but AI gave generic card -> Upgrade to Comparison
    else if (hasComparison && (currentLayout === 'card_concept' || currentLayout === 'vector_concept')) {
      currentLayout = isShorts ? 'comparison' : 'before_after_transformation';
      auditReport.upgradedContrastScenes++;
    }
    // Weak Decision Intercept: If text has steps/pipeline but AI gave generic card -> Upgrade to Process
    else if (hasSequentialSteps && (currentLayout === 'card_concept' || currentLayout === 'vector_concept')) {
      currentLayout = isShorts ? 'workflow' : 'horizontal_process';
      auditReport.upgradedProcessScenes++;
    }

    // ── CHECK 3: REPETITION BREAKER (Break A-A and A-B-A ping-pong repetition) ──
    if (
      currentLayout !== 'hook' &&
      currentLayout !== 'chapter_title' &&
      (currentLayout === prevLayout || recentLayoutsWindow.slice(-2).includes(currentLayout))
    ) {
      const freshLayout = variedCadence.find(
        (candidate) => candidate !== prevLayout && !recentLayoutsWindow.slice(-2).includes(candidate)
      );
      currentLayout = freshLayout || variedCadence[(idx + 1) % variedCadence.length];
      auditReport.fixedRepetitiveLayouts++;
    }
    prevLayout = currentLayout;
    recentLayoutsWindow.push(currentLayout);

    // ── CHECK 4: ANTI-BOILERPLATE HEADLINE POLISHER (Unicode/Devanagari-safe) ──
    const normForCompare = (s = '') =>
      s
        .normalize('NFC')
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}%$₹]+/gu, ' ')
        .trim();
    const GENERIC_HEADING_RE =
      /^(?:key insight|key scene point|important point|summary|overview|note|point|concept|strategy|tip|conclusion|takeaway|step)$/u;

    let heading = (scene.heading || '').trim();
    const normHeading = normForCompare(heading);
    const isWeakHeading = !normHeading || GENERIC_HEADING_RE.test(normHeading);

    if (isWeakHeading) {
      const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'their', 'into', 'about']);
      const keywords = text
        .normalize('NFC')
        .replace(/[^\p{L}\p{M}\p{N}\s'%$₹-]/gu, ' ')
        .split(/\s+/)
        .map((w) => w.trim())
        .filter((w) => w.length > 1 && !stopWords.has(w.toLowerCase()))
        .slice(0, 4);
      heading = keywords.length >= 2 ? keywords.join(' ') : '';
      if (scene.heading) auditReport.fixedWeakBoilerplates++;
      else auditReport.fixedMissingHeadings++;
    }

    // ── CHECK 5: ANTI-ECHO SUPPORTING TEXT POLISHER ──
    let supportingText = (scene.supportingText || '').trim();
    const normSupport = normForCompare(supportingText);
    const isEchoText =
      !normSupport ||
      normSupport === normForCompare(text) ||
      (normForCompare(heading) !== '' && normSupport === normForCompare(heading));

    if (isEchoText) {
      const candidate = generateCleanTakeaway(text, heading).trim();
      const normCand = normForCompare(candidate);
      supportingText =
        normCand && normCand !== normForCompare(text) && normCand !== normForCompare(heading)
          ? candidate
          : '';
      auditReport.fixedEchoTexts++;
    }

    // ── CHECK 6: VISUAL ASSET ZERO-BLACK-BOX GUARANTEE ──
    const rawExistingAsset = healedBrollUrls[sceneNum] || scene.assetUrl || scene.brollUrl;
    let assetUrl = rawExistingAsset ? toAbsoluteCloudAssetUrl(rawExistingAsset, aspectRatio) : undefined;
    if (assetUrl && healedBrollUrls[sceneNum]) {
      healedBrollUrls[sceneNum] = assetUrl;
    }
    let assignedAssetId = scene.assignedAssetId;

    // If layout supports photographic/illustrative media and none is present:
    if (
      !assetUrl &&
      (currentLayout === 'hook' ||
        currentLayout === 'card_concept' ||
        currentLayout === 'image_text' ||
        currentLayout === 'full_bleed_visual' ||
        currentLayout === 'split_screen')
    ) {
      const sceneQuery = `${heading} ${supportingText} ${scene.visualAssetRequirement || ''} ${text}`.trim();
      const sceneSpecificMatches = allowPlatformAssets
        ? searchS3AssetCatalog(sceneQuery, {
          maxResults: 10,
          aspectRatio,
          preferRaster: !isShorts,
          allowFallback: false,
        })
        : [];
      const candidatePool = [...sceneSpecificMatches, ...fallbackAssets];
      const match = candidatePool.find((a) => !usedAssetIds.has(a.id));
      const handMatch = allowPlatformAssets && !match
        ? matchHandGestureForScene(sceneQuery, videoType as any, usedAssetIds)
        : null;
      if (match) {
        assetUrl = toAbsoluteCloudAssetUrl(match.url || match.absoluteUrl, aspectRatio);
        assignedAssetId = match.id;
        usedAssetIds.add(match.id);
        healedBrollUrls[sceneNum] = assetUrl;
        auditReport.fixedMissingAssets++;
      } else if (handMatch) {
        assetUrl = handMatch.url;
        assignedAssetId = handMatch.id;
        usedAssetIds.add(handMatch.id);
        healedBrollUrls[sceneNum] = assetUrl;
        auditReport.fixedMissingAssets++;
      } else if (
        currentLayout === 'image_text' ||
        currentLayout === 'full_bleed_visual' ||
        currentLayout === 'split_screen' ||
        currentLayout === 'card_concept'
      ) {
        // Only fall back to text-driven typography when no platform or fallback assets exist at all
        currentLayout = 'big_typography';
      }
    }

    // Break visual asset repetition if the same image URL appeared in an earlier scene
    if (assetUrl && usedBrollSet.has(assetUrl)) {
      const sceneQuery = `${heading} ${supportingText} ${scene.visualAssetRequirement || ''} ${text}`.trim();
      const sceneSpecificMatches = allowPlatformAssets
        ? searchS3AssetCatalog(sceneQuery, {
          maxResults: 10,
          aspectRatio,
          preferRaster: !isShorts,
          allowFallback: false,
        })
        : [];
      const candidatePool = [...sceneSpecificMatches, ...fallbackAssets];
      const freshMatch = candidatePool.find((a) => {
        if (usedAssetIds.has(a.id)) return false;
        const candidateUrl = toAbsoluteCloudAssetUrl(a.url || a.absoluteUrl, aspectRatio);
        return Boolean(candidateUrl && !usedBrollSet.has(candidateUrl));
      });
      if (freshMatch) {
        assetUrl = toAbsoluteCloudAssetUrl(freshMatch.url || freshMatch.absoluteUrl, aspectRatio);
        assignedAssetId = freshMatch.id;
        usedAssetIds.add(freshMatch.id);
        healedBrollUrls[sceneNum] = assetUrl;
        auditReport.fixedRepetitiveLayouts++;
      }
    }
    if (assetUrl) {
      usedBrollSet.add(assetUrl);
    }

    // Vector drawing guarantee so no visual layer renders empty
    const resolvedDrawingId = resolveVectorDrawingIdFromText(
      `${heading} ${supportingText} ${text}`,
      idx,
      scene.vectorDrawingId,
      prevDrawingId
    );
    prevDrawingId = resolvedDrawingId;

    // ── CHECK 7: METRICS, COMPARISON & PROCESS COMPATIBILITY ──
    let statValue = scene.statValue;
    let statLabel = scene.statLabel;
    if (currentLayout === 'stat_card') {
      if (!statValue || !statLabel) {
        const metricMatch = text.match(/((?:\$|€|£|₹)\s*\d+(?:,\d+)*(?:\.\d+)?|\b\d+(?:\.\d+)?\s*(?:%|x|times|crore|lakh|million|billion)\b)/i);
        if (metricMatch) {
          statValue = metricMatch[1].toUpperCase();
          statLabel = heading.length <= 25 ? heading : 'Metric Impact';
        } else if (!statValue) {
          // Never invent fake "85% Efficiency Lift" stats — downgrade to card_concept when no real metric exists
          currentLayout = 'card_concept';
          statValue = undefined;
          statLabel = undefined;
        }
      }

      if (statValue) {
        // Verify numeric grounding: statValue digits must appear in the scene narration text
        const statDigits = String(statValue).match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(/,/g, '');
        const textDigits = text.replace(/,/g, '');
        const isGroundedInScript = Boolean(statDigits && textDigits.includes(statDigits));
        const normStat = String(statValue).trim().toLowerCase();

        if (!isGroundedInScript || usedStatValues.has(normStat)) {
          // Block hallucinated or duplicate stats — downgrade to conceptual card layout
          currentLayout = 'card_concept';
          statValue = undefined;
          statLabel = undefined;
        } else {
          usedStatValues.add(normStat);
        }
      }
    }

    let comparisonItems = scene.comparisonItems;
    if ((currentLayout === 'comparison' || currentLayout === 'vs_battle' || currentLayout === 'before_after_transformation') && !comparisonItems) {
      comparisonItems = extractComparisonItemsFromText(text, heading, supportingText);
    }

    let listItems = (Array.isArray(scene.listItems) && scene.listItems.length >= 2)
      ? scene.listItems
      : undefined;
    if ((currentLayout === 'horizontal_process' || currentLayout === 'workflow' || currentLayout === 'checklist') && !listItems) {
      listItems = extractStructuredStepsFromText(text, heading);
    }

    // ── CHECK 7A: SEMANTIC QUALITY GUARD (Reject chopped sentence fragments & 1-word empty comparisons) ──
    if (
      (currentLayout === 'horizontal_process' || currentLayout === 'workflow' || currentLayout === 'checklist') &&
      Array.isArray(listItems) &&
      listItems.length >= 2
    ) {
      const normNarration = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      const normJoined = listItems.join(' ').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      const isChoppedSentence =
        normJoined.length >= 12 &&
        (normNarration.includes(normJoined) || normJoined.includes(normNarration));
      if (isChoppedSentence) {
        currentLayout = 'card_concept';
        listItems = undefined;
      }
    }

    if (
      (currentLayout === 'comparison' || currentLayout === 'vs_battle' || currentLayout === 'before_after_transformation') &&
      comparisonItems
    ) {
      const leftWords = String(comparisonItems.left || '').trim().split(/\s+/).filter(Boolean).length;
      const rightWords = String(comparisonItems.right || '').trim().split(/\s+/).filter(Boolean).length;
      const hasLeftPts = Array.isArray((comparisonItems as any).leftPoints) && (comparisonItems as any).leftPoints.length >= 2;
      const hasRightPts = Array.isArray((comparisonItems as any).rightPoints) && (comparisonItems as any).rightPoints.length >= 2;
      if (leftWords < 2 && rightWords < 2 && !hasLeftPts && !hasRightPts) {
        currentLayout = 'card_concept';
        comparisonItems = undefined;
      }
    }

    // ── CHECK 7B: SMART REMOCN & SNAPCN LAYOUT UPGRADES (When no custom B-roll image is attached) ──
    if (
      !assetUrl &&
      (currentLayout === 'card_concept' ||
        currentLayout === 'big_typography' ||
        currentLayout === 'supporting_note')
    ) {
      const lowerIntent = `${heading} ${text}`.toLowerCase();
      if (/\b(global|world|earth|planet|international|countries|continent)\b/.test(lowerIntent)) {
        currentLayout = 'rotating_globe' as VisualLayoutType;
      } else if (/\b(flight|route|travel|journey|london|tokyo|new york|zurich)\b/.test(lowerIntent)) {
        currentLayout = 'watercolor_map' as VisualLayoutType;
      } else if (/\b(breaking news|headline|policy|government|press|announcement)\b/.test(lowerIntent)) {
        currentLayout = 'news_article_highlight' as VisualLayoutType;
      } else if (/\b(terminal|cli|command|npm|git|deploy|bash|script|api)\b/.test(lowerIntent)) {
        currentLayout = 'terminal_simulator' as VisualLayoutType;
      } else if (/\b(growth curve|trajectory|revenue trend|projection)\b/.test(lowerIntent)) {
        currentLayout = 'line_chart_animated' as VisualLayoutType;
      } else if (idx > 0 && idx % 4 === 0) {
        const snapCycle: VisualLayoutType[] = [
          'snap_text_highlight' as VisualLayoutType,
          'snap_spec_sweep' as VisualLayoutType,
          'soft_blur_reveal' as VisualLayoutType,
          'snap_answer_highlight' as VisualLayoutType,
        ];
        currentLayout = snapCycle[Math.floor(idx / 4) % snapCycle.length];
      }
    }

    // ── CHECK 8: SFX AUDIO-VISUAL SYNCHRONIZATION ──
    let sfx = scene.SFX || 'none';
    if (sfx === 'none') {
      if (sceneNum === 1 || scene.sceneType === 'hook') sfx = 'rise';
      else if (currentLayout === 'stat_card' || currentLayout === 'comparison' || currentLayout === 'vs_battle') sfx = 'hit';
      else if (currentLayout === 'quote') sfx = 'chime';
      else if (idx % 3 === 0) sfx = 'woosh';
    }

    // ── CHECK 9: RESPONSIVE COMPOSITION DERIVATION ──
    const composition = deriveSceneComposition(currentLayout, Boolean(assetUrl), scene.composition);

    // ── CHECK 10: UNIFIED SCENE ICON ASSIGNMENT (25-33% density, 3-scene cooldown, respects 'none') ──
    const manualSticker = (scene as any).conceptSticker as string | undefined;
    const isBusyVisualScene =
      currentLayout === 'comparison' ||
      currentLayout === 'before_after_transformation' ||
      currentLayout === 'data_visualization' ||
      String(currentLayout) === 'data_dashboard' ||
      currentLayout === 'horizontal_process' ||
      scene.imagePlacement === 'full';
    let resolvedConceptSticker = manualSticker;
    if (manualSticker !== 'none' && !manualSticker && !isBusyVisualScene && idx - lastIconSceneIdx >= 3) {
      const autoIcon = pickSemanticIcon(`${heading} ${text}`);
      if (autoIcon && autoIcon !== lastAssignedIcon) {
        resolvedConceptSticker = autoIcon;
        lastIconSceneIdx = idx;
        lastAssignedIcon = autoIcon;
      }
    } else if (manualSticker && manualSticker !== 'none') {
      lastIconSceneIdx = idx;
      lastAssignedIcon = manualSticker;
    }

    // ── CHECK 10B: 60-30-10 COLOR RULE CONSISTENCY ──
    // Strip random per-scene color overrides so all scenes share the video's 60% bg / 30% secondary / 10% accent tokens.
    const normalizedAccent = undefined;
    const normalizedSecondary = undefined;

    // ── CHECK 10C: KEY-WORD-ONLY HIGHLIGHTING (Max 2 key words, never entire lines) ──
    const rawHighlights = Array.isArray((scene as any).highlightedWords) ? (scene as any).highlightedWords : [];
    const safeHighlightedWords = rawHighlights
      .map((w: unknown) => String(w || '').trim())
      .filter((w: string) => w.length >= 2 && w.split(/\s+/).length <= 2)
      .slice(0, 2);
    const resolvedHighlights =
      safeHighlightedWords.length > 0
        ? safeHighlightedWords
        : extractKeywordEmphasis(text || heading, 2).slice(0, 2);

    // ── CHECK 10D: GRAPHIC ZONE RESERVATION (Prevent overlay collisions before rendering) ──
    const reservedSlot =
      composition?.canvasLayout === 'split_screen_left_media'
        ? 'left-media-right-text'
        : composition?.canvasLayout === 'split_screen_right_media'
          ? 'left-text-right-media'
          : currentLayout === 'data_visualization' ||
            String(currentLayout) === 'data_dashboard' ||
            currentLayout === 'horizontal_process' ||
            currentLayout === 'workflow'
            ? 'top-header-bottom-visual'
            : 'center-hero-clean';
    const graphicZonePlan = {
      reservedSlot,
      captionZone: { topPct: 82, heightPct: 14 },
      overlaySafeZone: { topPct: 8, bottomPct: 22, leftPct: 6, rightPct: 6 },
      allowFloatingStickers: !isBusyVisualScene,
    };

    // ── CHECK 10E: STRUCTURED MOTION REFERENCE RIG (Mechanical / Conceptual Scene Control) ──
    const structuredMotionRig = matchStructuredMotionReference(`${heading} ${text}`, currentLayout);

    // ── CHECK 10F: CINEMATOGRAPHY, RULE OF THIRDS & STORYTELLING SHOT PACING ──
    const cinematography = planSceneCinematography(
      {
        sceneType: scene.sceneType,
        layoutType: currentLayout,
        composition,
      },
      idx,
      scenes.length
    );

    // ── CHECK 10G: CLEAN PACING & READABILITY RESTRAINT ──
    const conciseSupportingText =
      supportingText.length > 140
        ? `${supportingText.slice(0, 137).replace(/\s+\S*$/, '').trim()}…`
        : supportingText;
    const cappedListItems = Array.isArray(listItems) ? listItems.slice(0, 4) : listItems;

    return {
      ...scene,
      accentColor: normalizedAccent,
      secondaryColor: normalizedSecondary,
      conceptSticker: resolvedConceptSticker,
      graphicZonePlan,
      cinematography,
      ...(structuredMotionRig
        ? {
          motionReferenceId: structuredMotionRig.id,
          structuredMotionRig,
        }
        : {}),
      sceneNumber: sceneNum,
      sceneType: scene.sceneType || (sceneNum === 1 ? 'hook' : 'main_point'),
      layoutType: currentLayout,
      rhetoricalPurpose,
      duration: Math.max(2.5, scene.duration || 5),
      narrationSegment: {
        text: text || heading,
        startSeconds: scene.narrationSegment?.startSeconds ?? (idx * 5),
        endSeconds: scene.narrationSegment?.endSeconds ?? ((idx + 1) * 5),
      },
      heading,
      supportingText: conciseSupportingText,
      listItems: cappedListItems,
      categoryPill: scene.categoryPill || deriveCategoryPillForScene(currentLayout, scene.sceneType || 'main_point'),
      highlightedWords: resolvedHighlights,
      background: sceneBg,
      fontHierarchy: scene.fontHierarchy || { headingFont: 'Lora', bodyFont: 'Plus Jakarta Sans' },
      animation: (scene.animation as MotionAnimationPreset) || 'slow_zoom_in',
      SFX: sfx,
      transition: scene.transition || (idx % 3 === 0 ? 'dissolve' : 'cut'),
      statValue,
      statLabel,
      comparisonItems,
      timelineSteps: listItems,
      checklistItems: listItems,
      vectorDrawingId: resolvedDrawingId,
      assignedAssetId,
      assetUrl,
      brollUrl: assetUrl,
      composition,
    };
  });

  // ── CHECK 10: FRAME-ACCURATE CONTIGUOUS TIMELINE STITCHING (30 FPS, Zero Gaps/Overlaps) ──
  if (healedScenes.length > 0) {
    const FPS = 30;
    const MIN_SCENE_FRAMES = 24;
    const rawTotalSec =
      durationSeconds > 0
        ? durationSeconds
        : healedScenes.reduce((acc, sc) => acc + Math.max(0.8, Number(sc.duration) || 0), 0);
    const totalFrames = Math.max(healedScenes.length * MIN_SCENE_FRAMES, Math.ceil(rawTotalSec * FPS));

    let cursorFrame = 0;
    for (let i = 0; i < healedScenes.length; i++) {
      const sc = healedScenes[i];
      const nextSc = healedScenes[i + 1];
      const isLast = i === healedScenes.length - 1;

      const minFramesForRemaining = (healedScenes.length - 1 - i) * MIN_SCENE_FRAMES;
      let endFrame: number;

      if (isLast) {
        endFrame = Math.max(cursorFrame + MIN_SCENE_FRAMES, totalFrames);
      } else {
        // Close any silent gap without delaying cuts past next scene's natural speech start
        const nextNaturalStart = Number(nextSc?.narrationSegment?.startSeconds);
        const rawOwnEnd = Number(sc.narrationSegment?.endSeconds);
        const safeDuration = Number.isFinite(Number(sc.duration)) && Number(sc.duration) > 0 ? Number(sc.duration) : 4;
        const ownNaturalEnd = Number.isFinite(rawOwnEnd) && rawOwnEnd > cursorFrame / FPS
          ? rawOwnEnd
          : cursorFrame / FPS + safeDuration;
        const targetEndSec = Number.isFinite(nextNaturalStart) && nextNaturalStart > cursorFrame / FPS
          ? nextNaturalStart
          : ownNaturalEnd;

        const baseSnappedEnd = Math.round(targetEndSec * FPS);
        // Invisible Cuts (J-Cut / L-Cut): offset visual cut by ±8–9 frames (~0.3s) from audio cut
        // so audio and video never cut on the exact same mechanical frame.
        const availableFrames = baseSnappedEnd - cursorFrame;
        const invisibleCutOffsetFrames =
          availableFrames >= 60
            ? (i % 2 === 0 ? 9 : -8) // J-cut (+9f) vs L-cut (-8f)
            : 0;
        const snappedEnd = baseSnappedEnd + invisibleCutOffsetFrames;
        const maxAllowedEnd = totalFrames - minFramesForRemaining;
        const safeSnapped = Number.isFinite(snappedEnd) ? snappedEnd : cursorFrame + Math.round(safeDuration * FPS);
        endFrame = Math.max(cursorFrame + MIN_SCENE_FRAMES, Math.min(maxAllowedEnd, safeSnapped));

        (sc as any).cutStyle =
          invisibleCutOffsetFrames > 0
            ? 'j-cut'
            : invisibleCutOffsetFrames < 0
              ? 'l-cut'
              : (sc.assetUrl ? 'punch-zoom' : 'mid-motion');
        (sc as any).cutZoomScale = sc.assetUrl && i % 2 === 1 ? 1.12 : 1.0;
        (sc as any).midMotionEntry = true;
      }

      const startSec = Number((cursorFrame / FPS).toFixed(6));
      const endSec = Number((endFrame / FPS).toFixed(6));
      const durSec = Number(((endFrame - cursorFrame) / FPS).toFixed(6));

      if ((sc as any).originalNarrationStartSeconds === undefined && Number.isFinite(Number(sc.narrationSegment?.startSeconds))) {
        (sc as any).originalNarrationStartSeconds = Number(sc.narrationSegment?.startSeconds);
      }
      if ((sc as any).originalNarrationEndSeconds === undefined && Number.isFinite(Number(sc.narrationSegment?.endSeconds))) {
        (sc as any).originalNarrationEndSeconds = Number(sc.narrationSegment?.endSeconds);
      }
      (sc as any).visualStartFrame = cursorFrame;
      (sc as any).visualEndFrame = endFrame;
      sc.duration = durSec;
      const existingWords = (sc.narrationSegment as { words?: unknown[] } | undefined)?.words;
      sc.narrationSegment = {
        text: sc.narrationSegment?.text || sc.heading || '',
        startSeconds: startSec,
        endSeconds: endSec,
        ...(Array.isArray(existingWords) ? { words: existingWords } : {}),
      } as typeof sc.narrationSegment;

      cursorFrame = endFrame;
    }
  }

  // ── PASS 4: Auto-deduplicate consecutive headings & duplicate statValues ──
  const dedupedStatValues = new Set<string>();
  for (let i = 0; i < healedScenes.length; i++) {
    const curr = healedScenes[i];
    const prev = healedScenes[i - 1];
    if (
      prev &&
      curr.heading &&
      prev.heading &&
      curr.heading.trim().toLowerCase() === prev.heading.trim().toLowerCase()
    ) {
      const candidateFromSupport = String(curr.supportingText || '')
        .replace(/[^\w\s-]/g, ' ')
        .trim()
        .split(/\s+/)
        .slice(0, 4)
        .join(' ')
        .toUpperCase();
      const candidateFromNarration = String(curr.narrationSegment?.text || '')
        .replace(/[^\w\s-]/g, ' ')
        .trim()
        .split(/\s+/)
        .slice(0, 4)
        .join(' ')
        .toUpperCase();
      if (candidateFromSupport && candidateFromSupport.toLowerCase() !== prev.heading.trim().toLowerCase()) {
        curr.heading = candidateFromSupport;
      } else if (candidateFromNarration && candidateFromNarration.toLowerCase() !== prev.heading.trim().toLowerCase()) {
        curr.heading = candidateFromNarration;
      } else {
        curr.heading = `${curr.heading.trim()} (${i + 1})`;
      }
      auditReport.fixedRepetitiveLayouts += 1;
    }

    if (curr.statValue) {
      const statKey = String(curr.statValue).trim().toLowerCase();
      if (dedupedStatValues.has(statKey)) {
        curr.statValue = undefined;
        if (curr.layoutType === 'stat_card') {
          curr.layoutType = 'card_concept';
        }
        auditReport.fixedRepetitiveLayouts += 1;
      } else {
        dedupedStatValues.add(statKey);
      }
    }
  }

  const bgPalette = getBackgroundPalette(effectiveBgTheme);
  // For 16:9 facelessVideo, do NOT force-inject customComponents over narration/timeline-matched assets
  const syncedScenes = planCustomComponentsForScenes(healedScenes as any[], {
    backgroundTheme: effectiveBgTheme,
    isLightCanvas: !bgPalette.isDark,
  }) as unknown as SceneBlueprintItem[];

  console.log('[PRE_RENDER_QUALITY_AUDIT] Autonomous inspection completed:', {
    scenesCount: syncedScenes.length,
    ...auditReport,
  });

  return {
    healedScenes: syncedScenes,
    healedBrollUrls,
    healedSfxEvents,
    auditReport,
  };
}

export interface QualityGateResult {
  passed: boolean;
  violations: string[];
}

const BANNED_LEAK_RE = /(\[object\s+object\]|\bTHE\s+ITNAVIDEO\s+WAY\b|\b60s\s+CLOUD\s+RENDER\b|\b12\+\s+hours\s+manual\b|\bSCENE\s+\d+\s*\/\s*\d+\b)/i;
const INCOME_CLAIM_RE = /(\$\s*\d[\d,]*|\b7-figure\b|\b6-figure\b|\bper\s+month\b|\b\/month\b|\b1M\+)/i;

function coercePlainSceneString(val: unknown): string {
  if (typeof val === 'string') {
    const t = val.trim();
    if (t === 'undefined' || t === 'null' || t === '[object Object]') return '';
    return t;
  }
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    const candidate = rec.label ?? rec.title ?? rec.text ?? rec.heading ?? rec.name;
    if (typeof candidate === 'string') return candidate.trim();
  }
  return '';
}

/**
 * Hard Pre-Render Quality Gate:
 * Validates invariants before any Remotion render or credit deduction occurs.
 */
export function assertPreRenderQualityGate(params: {
  healedScenes: SceneBlueprintItem[];
  healedBrollUrls: Record<number, string>;
  durationSeconds: number;
  fps?: number;
}): QualityGateResult {
  const { healedScenes, healedBrollUrls, durationSeconds, fps = 30 } = params;
  const violations: string[] = [];

  if (!Array.isArray(healedScenes) || healedScenes.length === 0) {
    violations.push('No scenes present in blueprint.');
    return { passed: false, violations };
  }

  // 0. Sanitize string fields & auto-strip [object Object] or template/brand leakage instead of blocking render
  const stripLeakedTokens = (value: string) =>
    value
      .replace(new RegExp(BANNED_LEAK_RE.source, 'gi'), ' ')
      .replace(/\s+/g, ' ')
      .trim();

  for (const sc of healedScenes) {
    sc.heading = stripLeakedTokens(coercePlainSceneString(sc.heading));
    if (!sc.heading) {
      const fallbackHeading = generateCleanConceptHeading(sc.narrationSegment?.text || '');
      sc.heading = stripLeakedTokens(fallbackHeading) || `Key Point ${sc.sceneNumber || 1}`;
    }
    sc.supportingText = stripLeakedTokens(coercePlainSceneString(sc.supportingText));
    sc.categoryPill = stripLeakedTokens(coercePlainSceneString(sc.categoryPill));
    if (sc.statValue !== undefined) sc.statValue = stripLeakedTokens(coercePlainSceneString(sc.statValue));
    if (sc.statLabel !== undefined) sc.statLabel = stripLeakedTokens(coercePlainSceneString(sc.statLabel));
    if (Array.isArray(sc.listItems)) {
      sc.listItems = sc.listItems.map((item) => stripLeakedTokens(coercePlainSceneString(item))).filter(Boolean);
    }
    if (Array.isArray(sc.timelineSteps)) {
      sc.timelineSteps = sc.timelineSteps.map((st: unknown) => stripLeakedTokens(coercePlainSceneString(st))).filter(Boolean);
    }
    if (sc.comparisonItems) {
      sc.comparisonItems = {
        left: stripLeakedTokens(coercePlainSceneString(sc.comparisonItems.left)),
        right: stripLeakedTokens(coercePlainSceneString(sc.comparisonItems.right)),
      };
    }

    const combinedText = [
      sc.heading,
      sc.supportingText,
      sc.categoryPill,
      sc.statValue,
      sc.statLabel,
      ...(sc.listItems || []),
      sc.comparisonItems?.left,
      sc.comparisonItems?.right,
    ]
      .filter(Boolean)
      .join(' ');

    // Persistent compliance disclaimer on income/earnings claim scenes
    if (
      INCOME_CLAIM_RE.test(combinedText) &&
      !/results\s+not\s+typical/i.test(combinedText)
    ) {
      sc.supportingText = sc.supportingText
        ? `${sc.supportingText} (Results not typical)`
        : 'Results not typical';
    }
  }

  // 1. Block .html/.js/.json URLs in image/video slots
  for (const [sceneNum, url] of Object.entries(healedBrollUrls || {})) {
    if (/\.(html?|js|json)(\?.*)?$/i.test(String(url || ''))) {
      violations.push(`Scene ${sceneNum} has non-renderable asset URL: ${url}`);
    }
  }
  for (const sc of healedScenes) {
    const assetUrl = String(sc.assetUrl || sc.brollUrl || '');
    if (assetUrl && /\.(html?|js|json)(\?.*)?$/i.test(assetUrl)) {
      violations.push(`Scene ${sc.sceneNumber} assetUrl is non-renderable: ${assetUrl}`);
    }
  }

  // 2. Auto-heal video-wide duplicate headings and identical-context duplicate statValues
  const seenHeadings = new Set<string>();
  const seenStats = new Set<string>();
  const normHeadingKey = (s = '') =>
    s
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s%$₹]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  for (let i = 0; i < healedScenes.length; i++) {
    const curr = healedScenes[i];
    const currKey = normHeadingKey(curr.heading || '');
    if (currKey && seenHeadings.has(currKey) && curr.layoutType !== 'chapter_title' && String(curr.sceneType) !== 'cta') {
      const nextWords = String(curr.narrationSegment?.text || curr.supportingText || '')
        .normalize('NFC')
        .replace(/[^\p{L}\p{M}\p{N}\s%$₹]/gu, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 4)
        .join(' ');
      const candidateKey = normHeadingKey(nextWords);
      curr.heading =
        nextWords && candidateKey && !seenHeadings.has(candidateKey)
          ? nextWords
          : `${curr.heading} (${curr.sceneNumber})`;
    }
    const finalHeadingKey = normHeadingKey(curr.heading || '');
    if (finalHeadingKey) seenHeadings.add(finalHeadingKey);

    if (curr.statValue) {
      const statVal = String(curr.statValue).trim().toLowerCase();
      const statContext = normHeadingKey(curr.statLabel || curr.heading || '');
      const statKey = `${statVal}::${statContext}`;
      if (seenStats.has(statKey)) {
        delete curr.statValue;
      } else {
        seenStats.add(statKey);
      }
    }
  }

  // 3. Auto-snap minor inter-scene gaps/overlaps (<= 0.15s) and block only genuine large breaks
  for (let i = 0; i < healedScenes.length - 1; i++) {
    const currSeg = healedScenes[i].narrationSegment;
    const nextSeg = healedScenes[i + 1].narrationSegment;
    const currEnd = Number(currSeg?.endSeconds ?? 0);
    const nextStart = Number(nextSeg?.startSeconds ?? 0);
    const diff = nextStart - currEnd;
    if (Math.abs(diff) > 0 && Math.abs(diff) <= 0.15 && nextSeg) {
      nextSeg.startSeconds = Number(currEnd.toFixed(3));
      if (typeof nextSeg.endSeconds === 'number' && nextSeg.endSeconds > currEnd) {
        healedScenes[i + 1].duration = Number(
          Math.max(0.5, nextSeg.endSeconds - currEnd).toFixed(3)
        );
      }
    } else if (Math.abs(diff) > 0.15) {
      violations.push(`Timing gap/overlap (${diff.toFixed(3)}s) between scene ${i + 1} and ${i + 2}`);
    }
  }

  if (durationSeconds > 0) {
    const audioFrames = Math.ceil(durationSeconds * fps);
    let sceneTotalSec = healedScenes.reduce((acc, s) => acc + Number(s.duration || 0), 0);
    let sceneFrames = Math.ceil(sceneTotalSec * fps);
    // Auto-pad up to 0.25s on final scene if rounding leaves scenes 1–8 frames shy of audioFrames
    if (sceneFrames < audioFrames && audioFrames - sceneFrames <= 8) {
      const last = healedScenes[healedScenes.length - 1];
      const padSec = (audioFrames - sceneFrames + 1) / fps;
      last.duration = Number((Number(last.duration || 0) + padSec).toFixed(3));
      if (last.narrationSegment) {
        last.narrationSegment.endSeconds = Number(
          (Number(last.narrationSegment.endSeconds || 0) + padSec).toFixed(3)
        );
      }
      sceneTotalSec += padSec;
      sceneFrames = Math.ceil(sceneTotalSec * fps);
    }
    if (sceneFrames + 1 < audioFrames) {
      violations.push(`Scene total frames (${sceneFrames}) is shorter than audio frames (${audioFrames})`);
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}
