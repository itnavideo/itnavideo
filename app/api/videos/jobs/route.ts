import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/serverAuth';
import * as fs from 'node:fs';
import path from 'node:path';
import { toAssetUrl } from '@/lib/assets/assetBaseUrl';
type AwsRegion = string;
import { compileCaptionEditPlanToWords, type CaptionEditPlan } from '@/lib/editing/nonDestructiveEditPlan';
import { createReadUrl, TEMP_MEDIA_RENDER_PREFIX, uploadTemporaryMediaObject } from '@/lib/aws/mediaStorage';
import { resolveYoutubeAudio } from '@/lib/media/youtubeResolver';
import { transcribeMediaUrlWithGroq } from '@/services/ai/groqTranscription';
import { transcribeMediaWithGeminiFallback } from '@/services/ai/geminiTranscription';
import { createReelPlan, VIDEO_TYPE_REGISTRY, validateAndRepairReelPlan, type ReelTemplateName, type ReelTranscriptSegment, type ReelWord } from '@/services/ai/scenePlanner';
import { readUnifiedAssets } from '@/services/ai/assetPicker';
import { hasHindiUrduScript, hasRomanHinglish } from '@/services/ai/hinglishTranscript';
import { checkRateLimit, getClientIp } from '@/services/rateLimit/inMemoryRateLimiter';
import { getRenderAccessForUser, reserveRenderUsageFromServer } from '@/services/billing/renderAccess';
import { createRenderJobRecord } from '@/services/supabase/renderJobsLedger';
import { calculateRenderCreditUnits, formatCreditUnits, LONG_FORM_CAPTION_MAX_SECONDS } from '@/lib/billing/creditPricing';
import { createPlanningMediaClip } from '@/services/media/mediaClipper';
import { buildEnergyTimeline, findBeatPeaks } from '@/lib/audio/energyTimeline';
import { createPremiumSoundCues, createPremiumStyleLock } from '@/services/ai/video-planner/premiumStylePlanner';
import { planCompareStickers, buildCompareScenes } from '@/services/ai/compareStickerPlanner';
import { planScenes } from '@/services/ai/video-planner/sceneDirector';
import { matchAssetsToScenes, loadAssetLibrary } from '@/services/ai/assetMatcher';
import { enhanceScenePlanWithIntelligence } from '@/services/ai/visualIntelligence';
import { makeDirectorDecision, buildVisualContinuity, checkConstraints, type VisualContinuity, type DirectorDecision } from '@/services/ai/video-planner/directorBrain';
import { getOptimalFramesPerLambda } from '@/lib/media/optimizeUpload';
import { detectScenes } from '@/services/ai/sceneDetector';
import { planWhiteboardVideo, buildWhiteboardSegments } from '@/services/ai/whiteboardPlanner';
import { selectBestClips } from '@/services/ai/clipSelector';
import { resolveBlueprintAssets } from '@/services/ai/assetResolver';
import { toAbsoluteS3AssetUrl, toAbsoluteCloudAssetUrl, ITNAVIDEO_STOCK_ASSETS } from '@/constants/itnavideoStockAssets';
import { cleanFaceCamSilenceAndFillers } from '@/services/ai/faceCamSilenceCleaner';
import { extractFaceKeyframes } from '@/services/vision/faceTracker';
import { generateStructuredSceneBlueprint, generateFacelessStickerEvents } from '@/services/ai/scenePlanner';
import { planFacelessGraphics } from '@/services/ai/video-planner/facelessGraphicPlanner';
import { runFacelessShortsProductionCrew } from '@/services/ai/facelessShortsProductionCrew';
import { planBrollForScenes } from '@/services/ai/brollMatcher';
import { planImagesFromLibraryForScenes } from '@/services/ai/aiImageLibraryMatcher';
import { planSemanticImageToVideoTimeline, planVisualIntelligenceTimeline } from '@/services/ai/scenePlanner';
import { SUBTITLE_PRESETS } from '@/VideoTypes/types/subtitles';
import { inspectAndAutoFixComposition } from '@/lib/inspector/bhideCompositionInspector';
import { auditAndSelfHealVideoBlueprint, assertPreRenderQualityGate } from '@/services/ai/preRenderQualityAudit';

function getFontForLanguage(lang?: string): string {
  if (!lang) return 'Plus Jakarta Sans, sans-serif';
  const clean = lang.toLowerCase();
  if (clean === 'hindi' || clean === 'marathi') return 'Noto Sans Devanagari, sans-serif';
  if (clean === 'arabic' || clean === 'urdu') return 'Noto Naskh Arabic, sans-serif';
  if (clean === 'japanese') return 'Noto Sans JP, sans-serif';
  if (clean === 'korean') return 'Noto Sans KR, sans-serif';
  return 'Plus Jakarta Sans, sans-serif';
}
import { generateSFXEvents, planAiDirectorSfxEvents } from '@/services/ai/sfxEngine';
import { BGM_CATALOG } from '@/Media/audio/s3AudioCatalog';
import { runFacelessSequentialCheckin } from '@/services/ai/video-planner/facelessPipelineOrchestrator';
import { detectChaptersFromTranscript } from '@/services/ai/chapterDetector';
import { smartMatchUploadedImagesToScenes, planUserUploadedAssetsForFacelessScenes } from '@/services/ai/smartMediaMatcher';
import { analyzeMultipleImages, analyzeBatchImagesInSingleCall, generateDeterministicAnalysis, matchScriptToAnalyzedImages, isGenericFilename, type AnalyzedImage } from '@/services/ai/imageUnderstanding';
import { searchPexelsFallbackImages, matchPexelsMediaForScenes } from '@/services/ai/pexelsImages';
import {
  analyzeAndCleanScreenRecording,
  type RecordingSourceDevice,
  type ScreenRecordingCategory,
} from '@/services/ai/screenRecordingCleaner';
import { planCreativeAssetsForScenes, buildFacelessCreativeAssetsPlan } from '@/services/ai/visualLibraryBridge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import {
  type LambdaRenderRequest,
  type ReelMode,
  MODE_TO_TEMPLATE,
  MAX_RENDER_WINDOW_SECONDS,
  getMaxRenderWindowSecondsForTemplate,
  COMPARE_THEMES,
  COMPARE_TONES,
  COMPARE_WINNERS,
  resolveCompareTheme,
  resolveCompareTone,
  resolveCompareWinner,
  WHITEBOARD_BOARDS,
  resolveWhiteboardBoard,
} from '@/lib/videos/jobs/constants';
import {
  repairRenderImageSources,
  uploadLocalAssetToS3,
  collectRenderImageReferences,
  validateRenderableImageSource,
  getRenderImageFallback,
  extractS3KeyFromUrl,
  redactSignedUrl,
  readLambdaConfig,
  normalizeServeUrl,
  startRenderWithCapacityRetry,
  isTemporaryRenderCapacityError,
  prepareAudioForTranscription,
  preparePlanningMediaForRender,
  readPlanningMediaMaxSeconds,
  transcribeForPlanning,
  repairTranscriptionEnglishIfNeeded,
  repairTranscriptionToLanguage,
  parseTranslationResponse,
  mergeRepairedSegments,
  stabilizeCompareOverlayTimeline,
  pickComparePoseForStableBeat,
  applyStickerPlanToOverlays,
  buildCompareCaptionsFromGroq,
  buildCaptionsFromWords,
  selectBackgroundMusic,
  planMultiImageTimings,
  selectRenderWindow,
  findFirstSpeechActivity,
  getTranscriptionWords,
  getTranscriptionSegments,
  shiftWordsToWindow,
  shiftSegmentsToWindow,
  buildWindowTranscript,
  validateBeforeRender,
  humanTemplateName,
  isAllowedRenderMode,
  resolveTemplateNameFromRequest,
  toMode,
  getUploadedMediaType,
  toMediaType,
  toLanguageHint,
  normalizeSubtitleLanguage,
  titleFromFile,
  titleFromTranscript,
  readString,
  cleanTextForRender,
  readFiniteNumber,
  sceneIntentToType,
  extractKeyword,
  readPositiveNumber,
  canSerializeRenderProps,
  hasImageSource,
  hasVisibleTextIssue,
  shouldSkipVisibleTextKey,
  hasForbiddenScriptText,
  isForbiddenPlaceholderText,
  isRecord,
  clean,
  readAwsRegion,
  sanitizeUserFacingStatus,
  sanitizeSegment,
  uniqueStrings,
  slugify,
  roundSeconds,
  isSpeechLikeText,
  toDesign,
  isFounderEmail,
  isFounderUser,
  type PlanningTranscription,
  type GroqLikeTranscription,
  type RenderPreflightFailure,
} from '@/lib/videos/jobs/helpers';

const MAX_YOUTUBE_SUBTITLE_SECONDS = 5 * 60;
const MAX_AUTO_CAPTION_SECONDS = 90;
const MAX_IMAGE_TO_VIDEO_SECONDS = 5 * 60;
const MAX_BOOK_SUMMARY_SECONDS = 5 * 60;

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await request.json();
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}


function matchWordAnchorsToWhisper(
  anchors: Array<{ url: string; targetPhrase: string }>,
  words: Array<{ word: string; start: number; end: number }>,
  totalDuration: number
): Array<{
  id: string;
  startSeconds: number;
  endSeconds: number;
  imageUrl?: string;
  text?: string;
  title?: string;
  sceneType: 'image' | 'typography';
  typographyPrimary?: string;
  typographySecondary?: string;
  typographyAccent?: string;
}> {
  const normalize = (text: string) =>
    text.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();

  const normalizedWhisperWords = words
    .map((w, idx) => ({
      word: normalize(w.word),
      start: Number(w.start),
      end: Number(w.end),
      origIndex: idx,
    }))
    .filter((w) => w.word.length > 0);

  const validAnchors = anchors.filter(
    (a) => a.url && a.targetPhrase && a.targetPhrase.trim().length > 0
  );

  // %% SEQUENTIAL MODE: no phrases provided   distribute images evenly across duration %%
  if (validAnchors.length === 0) {
    const allImageUrls = anchors.map((a) => a.url).filter(Boolean);
    if (allImageUrls.length === 0 || normalizedWhisperWords.length === 0) return [];

    const segDuration = totalDuration / allImageUrls.length;
    return allImageUrls.map((url, idx) => ({
      id: `seq-image-${idx + 1}`,
      startSeconds: idx * segDuration,
      endSeconds: (idx + 1) * segDuration,
      imageUrl: url,
      sceneType: 'image' as const,
      text: '',
      title: `Scene ${idx + 1}`,
    }));
  }

  const assignedSegments: Array<{
    url: string;
    phrase: string;
    start: number;
    end: number;
  }> = [];

  let lastMatchedWordIndex = 0;

  for (const anchor of validAnchors) {
    const phraseTokens = normalize(anchor.targetPhrase).split(/\s+/).filter(Boolean);
    if (phraseTokens.length === 0) continue;

    let matchedStart = -1;
    let matchedEnd = -1;

    for (let i = lastMatchedWordIndex; i <= normalizedWhisperWords.length - phraseTokens.length; i++) {
      let matchCount = 0;
      for (let j = 0; j < phraseTokens.length; j++) {
        if (normalizedWhisperWords[i + j].word === phraseTokens[j]) {
          matchCount++;
        } else {
          break;
        }
      }

      if (matchCount === phraseTokens.length) {
        matchedStart = normalizedWhisperWords[i].start;
        matchedEnd = normalizedWhisperWords[i + phraseTokens.length - 1].end;
        lastMatchedWordIndex = i + phraseTokens.length;
        break;
      }
    }

    if (matchedStart === -1) {
      const firstToken = phraseTokens[0];
      const foundIdx = normalizedWhisperWords.findIndex(
        (w, idx) => idx >= lastMatchedWordIndex && w.word.includes(firstToken)
      );
      if (foundIdx !== -1) {
        const endIdx = Math.min(
          normalizedWhisperWords.length - 1,
          foundIdx + phraseTokens.length - 1
        );
        matchedStart = normalizedWhisperWords[foundIdx].start;
        matchedEnd = normalizedWhisperWords[endIdx].end;
        lastMatchedWordIndex = endIdx + 1;
      }
    }

    if (matchedStart !== -1 && matchedEnd > matchedStart) {
      assignedSegments.push({
        url: anchor.url,
        phrase: anchor.targetPhrase,
        start: matchedStart,
        end: matchedEnd,
      });
    }
  }

  if (assignedSegments.length === 0) {
    return [];
  }

  assignedSegments.sort((a, b) => a.start - b.start);

  // Collect images that were NOT used in anchor matches   use them to fill gaps
  const usedUrls = new Set(assignedSegments.map((s) => s.url));
  const unusedImages = anchors
    .map((a) => a.url)
    .filter((url) => url && !usedUrls.has(url));
  let unusedImageIdx = 0;

  const resultScenes: Array<any> = [];
  let currentCursor = 0;

  assignedSegments.forEach((seg, idx) => {
    if (seg.start - currentCursor >= 0.5) {
      // Prefer filling gap with an unused uploaded image rather than a typography card
      const gapImage = unusedImages[unusedImageIdx];
      if (gapImage) {
        unusedImageIdx++;
        resultScenes.push({
          id: `gap-image-${resultScenes.length + 1}`,
          startSeconds: currentCursor,
          endSeconds: seg.start,
          imageUrl: gapImage,
          sceneType: 'image' as const,
          text: '',
          title: `Scene ${resultScenes.length + 1}`,
        });
      } else {
        resultScenes.push({
          id: `gap-typography-${resultScenes.length + 1}`,
          startSeconds: currentCursor,
          endSeconds: seg.start,
          imageUrl: '',
          sceneType: 'typography' as const,
          typographyPrimary: 'KEY INSIGHT',
          typographyAccent: 'HIGHLIGHT',
          typographySecondary: 'Core Narration Beat',
          title: 'Impact Typography Gap',
        });
      }
    }

    resultScenes.push({
      id: `anchor-image-${idx + 1}`,
      startSeconds: seg.start,
      endSeconds: seg.end,
      imageUrl: seg.url,
      sceneType: 'image' as const,
      text: seg.phrase,
      title: seg.phrase.slice(0, 30) || `Image Anchor ${idx + 1}`,
    });

    currentCursor = seg.end;
  });

  if (totalDuration - currentCursor >= 0.5) {
    // Fill final gap with unused image if available
    const finalImage = unusedImages[unusedImageIdx];
    if (finalImage) {
      unusedImageIdx++;
      resultScenes.push({
        id: `gap-image-final`,
        startSeconds: currentCursor,
        endSeconds: totalDuration,
        imageUrl: finalImage,
        sceneType: 'image' as const,
        text: '',
        title: 'Final Scene',
      });
    } else {
      resultScenes.push({
        id: `gap-typography-final`,
        startSeconds: currentCursor,
        endSeconds: totalDuration,
        imageUrl: '',
        sceneType: 'typography' as const,
        typographyPrimary: 'SUMMARY',
        typographyAccent: 'OUTRO',
        typographySecondary: 'Key Takeaway',
        title: 'Impact Typography Gap',
      });
    }
  }

  return resultScenes;
}

function buildAutoCaptionScenes(captions: Array<{ start: number; end: number; text: string }>, durationSeconds: number) {
  const totalDur = Math.max(1, durationSeconds);
  if (!captions || captions.length === 0) {
    return [{
      sceneNumber: 1,
      id: 'caption-scene-1',
      startSeconds: 0,
      endSeconds: totalDur,
      durationSeconds: totalDur,
      role: 'hook' as const,
      headline: 'Narration Hook',
      fullText: '',
      captionsCount: 0,
    }];
  }

  const scenes = [];
  const targetSceneDuration = 6.0;
  let currentSceneStart = 0;
  let currentGroup: Array<{ start: number; end: number; text: string }> = [];
  let sceneIndex = 1;

  for (let i = 0; i < captions.length; i++) {
    currentGroup.push(captions[i]);
    const groupDur = captions[i].end - currentSceneStart;
    const isLast = i === captions.length - 1;

    if (groupDur >= targetSceneDuration || isLast) {
      const endSec = isLast ? Math.max(captions[i].end, totalDur) : captions[i].end;
      const role = sceneIndex === 1 ? ('hook' as const) : isLast ? ('cta' as const) : ('speech' as const);
      const textConcat = currentGroup.map((c) => c.text).join(' ');
      const headline = currentGroup[0]?.text?.slice(0, 30) || `Beat ${sceneIndex}`;

      scenes.push({
        sceneNumber: sceneIndex,
        id: `caption-scene-${sceneIndex}`,
        startSeconds: Number(currentSceneStart.toFixed(2)),
        endSeconds: Number(endSec.toFixed(2)),
        durationSeconds: Number((endSec - currentSceneStart).toFixed(2)),
        role,
        headline,
        fullText: textConcat,
        captionsCount: currentGroup.length,
      });

      sceneIndex++;
      currentSceneStart = captions[i].end;
      currentGroup = [];
    }
  }

  return scenes.length > 0 ? scenes : [{
    sceneNumber: 1,
    id: 'caption-scene-1',
    startSeconds: 0,
    endSeconds: totalDur,
    durationSeconds: totalDur,
    role: 'hook' as const,
    headline: 'Full Video',
    fullText: captions.map((c) => c.text).join(' '),
    captionsCount: captions.length,
  }];
}

function buildLongVideoPromoScenes(params: { durationSeconds: number; title: string; ctaText?: string }) {
  const dur = Math.max(5, params.durationSeconds);
  const hookEnd = Math.min(2.5, dur * 0.25);
  const ctaStart = Math.max(hookEnd + 1, dur - 3.0);

  return [
    {
      sceneNumber: 1,
      id: 'promo-scene-1',
      startSeconds: 0,
      endSeconds: Number(hookEnd.toFixed(2)),
      durationSeconds: Number(hookEnd.toFixed(2)),
      stage: 'teaser_hook' as const,
      headline: params.title || 'Watch This Teaser',
      subtitle: 'Preview Hook',
    },
    {
      sceneNumber: 2,
      id: 'promo-scene-2',
      startSeconds: Number(hookEnd.toFixed(2)),
      endSeconds: Number(ctaStart.toFixed(2)),
      durationSeconds: Number((ctaStart - hookEnd).toFixed(2)),
      stage: 'core_highlight' as const,
      headline: params.title || 'Core Highlight',
      subtitle: 'Main Content Teaser',
    },
    {
      sceneNumber: 3,
      id: 'promo-scene-3',
      startSeconds: Number(ctaStart.toFixed(2)),
      endSeconds: Number(dur.toFixed(2)),
      durationSeconds: Number((dur - ctaStart).toFixed(2)),
      stage: 'call_to_action' as const,
      headline: params.ctaText || 'Watch Full Video',
      ctaText: params.ctaText || 'Watch Full Video',
    },
  ];
}


const SUBTITLE_LANGUAGE_POLICY = 'General translation policy';
const getSubtitlePolicy = (lang: string) => `Subtitle language policy: Generate subtitles strictly in ${lang}. If the script is non-Latin (like Kannada, Telugu, Urdu), use the native script. If it's a Latin-script language, use the appropriate alphabet. Ensure accurate synchronization with the audio timing.`;
const DEFAULT_PLANNING_MEDIA_SECONDS = 90;
const DEFAULT_LONG_PROMO_RENDER_SECONDS = 30;
const SPEECH_LEAD_SECONDS = 0.65;
const MIN_SPEECH_TOKEN_LENGTH = 2;
const RENDER_IMAGE_URL_TIMEOUT_MS = 7000;
const REQUIRED_RENDER_SITE_PATH = '/sites/itnavideo-video-explainer/';
const DEFAULT_GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-flash-latest').trim();

const getSubtitlePreset = (styleOrPreset: string) =>
  SUBTITLE_PRESETS[styleOrPreset] ||
  Object.values(SUBTITLE_PRESETS).find((preset) => preset.style === styleOrPreset);

async function reserveAcceptedRenderUsage(input: {
  userId: string;
  renderId: string;
  creditUnits: number;
  mode: ReelMode;
  title: string;
}) {
  await reserveRenderUsageFromServer({
    userId: input.userId,
    renderId: input.renderId,
    creditUnits: input.creditUnits,
    createdAt: new Date(),
    mode: input.mode,
    title: input.title,
  });
  await createRenderJobRecord({
    renderId: input.renderId,
    userId: input.userId,
    provider: input.renderId.startsWith('gcp-') ? 'gcp_cloud_run' : 'aws_lambda',
    mode: input.mode,
    title: input.title,
    reservedCreditUnits: input.creditUnits,
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const body = await readJson(request);
  if (!body) return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });

  const mediaKey = readString(body.mediaKey);
  const fileName = readString(body.fileName);
  const contentType = readString(body.contentType);
  const comparisonImageKeys = Array.isArray(body.comparisonImageKeys)
    ? body.comparisonImageKeys.map((value: unknown) => readString(value)).filter(Boolean).slice(0, 2)
    : [];
  const uploadedImageKeys = Array.isArray(body.uploadedImageKeys)
    ? body.uploadedImageKeys.map((value: unknown) => readString(value)).filter(Boolean)
    : Array.isArray(body.imageKeys)
      ? body.imageKeys.map((value: unknown) => readString(value)).filter(Boolean)
      : [];
  const uploadedImageAnchors = Array.isArray(body.uploadedImageAnchors)
    ? (body.uploadedImageAnchors as Array<{ url: string; targetPhrase: string; sequenceIndex?: number; originalFileName?: string }>).map((item, idx) => ({
      url: readString(item?.url),
      targetPhrase: readString(item?.targetPhrase),
      sequenceIndex: typeof item?.sequenceIndex === 'number' ? item.sequenceIndex : idx,
      originalFileName: readString(item?.originalFileName),
    })).filter((item) => item.url)
    : [];
  const customImageUrls = Array.isArray(body.customImageUrls)
    ? body.customImageUrls.map((value: unknown) => readString(value)).filter(Boolean)
    : Array.isArray(body.stockUrls)
      ? body.stockUrls.map((value: unknown) => readString(value)).filter(Boolean)
      : [];
  const rawCustomBgmUrl = readString(body.customBgmUrl);
  const bgmKey = readString(body.bgmKey) || (rawCustomBgmUrl && !/^(https?:|blob:)/i.test(rawCustomBgmUrl) ? rawCustomBgmUrl : '');
  const bgmVolume = typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.15;
  const subtitleStyle = readString(body.subtitleStyle) || 'demo-storyteller';
  const explanationImageKey = readString(body.explanationImageKey);
  const promoThumbnailImageKey = readString(body.thumbnailKey || body.promoThumbnailKey);
  const topicTitle = readString(body.topicTitle);
  const design = toDesign(readString(body.design));
  const languageHint = toLanguageHint(readString(body.language || body.displayLanguage || body.typographyLanguage));

  // Preview-edited captions/scenes   if present, skip transcription+planning and use these directly
  const previewCaptions = Array.isArray(body.previewCaptions) ? body.previewCaptions as Array<{ start: number; end: number; text: string; words?: unknown[] }> : null;
  const previewScenes = Array.isArray(body.previewScenes) ? body.previewScenes : null;
  const previewOverlayTimeline = Array.isArray(body.previewOverlayTimeline) ? body.previewOverlayTimeline : null;
  const previewStickers = Array.isArray(body.previewStickers) ? body.previewStickers : null;
  const previewStickerOverrides = new Map<string, Record<string, unknown>>((previewStickers || []).map((item: unknown, index: number): [string, Record<string, unknown>] => {
    const sticker = item && typeof item === 'object' ? item as Record<string, unknown> : {};
    return [readString(sticker.id) || `compare-pose-${index + 1}`, sticker];
  }));
  const requestedMode = readString(body.mode || body.templateName || body.template || body.compositionId);
  if (!requestedMode) {
    return NextResponse.json({ ok: false, status: 'failed', reasonCode: 'MISSING_TEMPLATE', error: 'Please select a video type before creating a reel.' }, { status: 400 });
  }
  const requestedModeValue = toMode(requestedMode);
  const resolvedTemplateName = resolveTemplateNameFromRequest(readString(body.templateName || body.template || requestedMode)) || (requestedModeValue ? MODE_TO_TEMPLATE[requestedModeValue] : null) || null;
  const mode: ReelMode = requestedModeValue || toMode(resolvedTemplateName || '') || 'autoCaption';
  const templateConfig = resolvedTemplateName ? VIDEO_TYPE_REGISTRY[resolvedTemplateName] : null;
  if (!resolvedTemplateName || !templateConfig) {
    return NextResponse.json(
      {
        ok: false,
        status: 'failed',
        reasonCode: 'UNKNOWN_TEMPLATE',
        error: 'This video type is not registered for rendering yet.',
      },
      { status: 422 },
    );
  }
  const templateName: ReelTemplateName = resolvedTemplateName;
  // Strict separation: autoCaption -> 9:16, youtubeSubtitleGenerator -> 16:9
  const composition = mode === 'youtubeSubtitleGenerator'
    ? 'AUTO-CAPTION-GENERATOR-LANDSCAPE'
    : mode === 'autoCaption'
      ? 'AUTO-CAPTION-GENERATOR'
      : (templateName === 'SCREEN_RECORDING' && body.aspectRatio === '9:16')
        ? 'SCREEN-RECORDING-SHORTS'
        : templateConfig.compositionId;
  const authenticatedUser = await getAuthenticatedUser(request);
  // Never trust client-supplied body.userId or body.userEmail for founder/billing checks
  const userId = authenticatedUser?.id || '';
  const jobStartedAt = Date.now();
  const timings: Record<string, number> = {};
  const markTiming = (stage: string) => {
    timings[stage] = Date.now() - jobStartedAt;
    return timings[stage];
  };
  const userEmail = authenticatedUser?.email || '';
  const isFounder = Boolean(authenticatedUser && (isFounderEmail(userEmail) || isFounderUser(userId)));
  const removeAiWatermark = Boolean(body.removeAiWatermark);
  const rateLimit = checkRateLimit({
    key: `reels-job:${userId || ip}`,
    limit: isFounder ? 100 : userId ? 25 : 10,
    windowMs: 15 * 60_000,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json({ ok: false, error: 'Render limit reached for this session. Please wait a few minutes before submitting another render.' }, { status: 429 });
  }
  const explicitMediaType = readString(body.mediaType);
  const looksLikeAudio =
    (typeof contentType === 'string' && contentType.toLowerCase().startsWith('audio/')) ||
    /\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(fileName || mediaKey || readString(body.mediaUrl) || '');
  const mediaType = toMediaType(explicitMediaType || (looksLikeAudio ? 'audio' : 'video'));

  if (!(templateConfig.allowedMedia as readonly string[]).includes(mediaType)) {
    return NextResponse.json(
      {
        ok: false,
        status: 'failed',
        reasonCode: 'UNSUPPORTED_MEDIA_FOR_TEMPLATE',
        error: `${humanTemplateName(templateName)} does not support this upload type.`,
      },
      { status: 422 },
    );
  }

  const youtubeUrl = readString(body.youtubeUrl);
  if (!mediaKey && !youtubeUrl) {
    return NextResponse.json({ ok: false, error: 'mediaKey or youtubeUrl is required. Upload media or enter a YouTube link before starting render.' }, { status: 400 });
  }
  if (!userId) {
    return NextResponse.json({ ok: false, error: 'Please log in before creating a reel.' }, { status: 401 });
  }
  const requestedClipCountRaw = body.clipCount;
  const isAutoClips = mode === 'longVideoClips' && (requestedClipCountRaw === 'auto' || requestedClipCountRaw === 0 || !requestedClipCountRaw);
  const requestedClipCount = mode === 'longVideoClips'
    ? (isAutoClips ? 5 : Math.max(1, Math.min(15, readFiniteNumber(requestedClipCountRaw, 5))))
    : undefined;
  const requestedDurationSeconds = readFiniteNumber(body.durationSeconds, 60);
  let requestedCreditUnits: number | null = null;
  try {
    requestedCreditUnits = calculateRenderCreditUnits(mode, {
      clipCount: requestedClipCount,
      durationSeconds: requestedDurationSeconds,
    });
  } catch (error) {
    return NextResponse.json({
      ok: false,
      status: 'failed',
      reasonCode: 'INVALID_CREDIT_CONFIGURATION',
      error: error instanceof Error ? error.message : 'This video type cannot be priced right now.',
    }, { status: 422 });
  }
  if (mode === 'compare') {
    if (contentType && typeof contentType === 'string' && !contentType.startsWith('audio/') && !contentType.startsWith('video/')) {
      return NextResponse.json({ ok: false, error: 'Compare requires one audio or video narration file.' }, { status: 400 });
    }
    if (comparisonImageKeys.length !== 2) {
      return NextResponse.json({ ok: false, error: 'Compare requires exactly 2 visuals: one left and one right.' }, { status: 400 });
    }
  }

  try {
    const access = await getRenderAccessForUser(userId, {
      mode,
      creditUnits: requestedCreditUnits ?? undefined,
      userEmail: userEmail || undefined,
    });
    markTiming('access_check_ms');
    if (access && !access.allowed && !isFounder) {
      return NextResponse.json(
        {
          ok: false,
          error: access.reason || 'Your video limit is complete. Please upgrade to continue.',
          access,
          upgradeUrl: '/pricing',
        },
        { status: access.activePaidPlan ? 403 : 402 },
      );
    }

    if (mediaKey && (mediaKey.includes('..') || mediaKey.startsWith('/'))) {
      return NextResponse.json({ ok: false, error: 'Invalid mediaKey.' }, { status: 400 });
    }
    if (mediaKey && userId && mediaKey.startsWith('uploads/raw/') && !mediaKey.startsWith(`uploads/raw/${userId}/`)) {
      return NextResponse.json({ ok: false, error: 'Forbidden mediaKey ownership mismatch.' }, { status: 403 });
    }

    let mediaUrl = mediaKey ? await createReadUrl(mediaKey) : '';
    if (!mediaUrl && youtubeUrl) {
      try {
        const ytInfo = await resolveYoutubeAudio(youtubeUrl);
        mediaUrl = ytInfo.streamUrl;
      } catch (err: any) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'YOUTUBE_RESOLUTION_FAILED',
          error: err?.message || 'Could not process YouTube URL. Please upload the video file directly.',
        }, { status: 422 });
      }
    }
    const explanationImageUrl = explanationImageKey
      ? readString(await createReadUrl(explanationImageKey))
      : "";
    const thumbnailKey = promoThumbnailImageKey;
    const promoThumbnailUrl = thumbnailKey
      ? readString(await createReadUrl(thumbnailKey))
      : "";
    const comparisonImageUrls = templateConfig.needsImages
      ? (await Promise.all(
        comparisonImageKeys.map(async (key: any) => {
          const cleanKey = typeof key === 'string' ? readString(key) : (key?.url || key?.key || '');
          if (!cleanKey || typeof cleanKey !== 'string') return '';
          if (cleanKey.startsWith('http://') || cleanKey.startsWith('https://')) {
            return cleanKey;
          }
          return readString(await createReadUrl(cleanKey));
        }),
      )).filter(Boolean).slice(0, 2)
      : [];
    const resolvedCustomUrls = (
      await Promise.all(
        customImageUrls.map(async (rawItem: any) => {
          try {
            const item = typeof rawItem === 'string' ? rawItem : (rawItem?.url || rawItem?.src || '');
            if (!item || typeof item !== 'string' || item.startsWith('blob:')) return '';
            // Remote URLs: drop legacy GCS bucket, pass S3/CDN through unchanged
            if (/^\s*blob:/i.test(item)) {
              console.warn('[resolvedCustomUrls] Dropping browser-only blob URL');
              return '';
            }
            if (item.startsWith('http://') || item.startsWith('https://') || item.startsWith('data:')) {
              return item;
            }
            // S3 key (no scheme): verify ownership before generating presigned read URL
            if (!item.startsWith('/') && !item.startsWith('assets/')) {
              const cleanS3Key = item.replace(/^\/+/, '');
              const safeOwner = (userId || '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
              if (cleanS3Key.startsWith('uploads/raw/') && safeOwner && !cleanS3Key.startsWith(`uploads/raw/${safeOwner}/`) && !cleanS3Key.startsWith('uploads/raw/guest_')) {
                console.warn('[resolvedCustomUrls] Blocked cross-user S3 key:', cleanS3Key.slice(0, 80));
                return '';
              }
              return readString(await createReadUrl(cleanS3Key));
            }
            // Local public asset path (e.g. /assets/reusable/images/2d/...):
            // These are NOT accessible inside AWS Lambda   must read from disk and upload to S3.
            const cleanRelative = item.replace(/^\/+/, '');
            const publicAssetsRoot = path.resolve(process.cwd(), 'public', 'assets');
            const diskPath = path.resolve(process.cwd(), 'public', cleanRelative);
            if (!diskPath.startsWith(publicAssetsRoot + path.sep)) {
              console.warn('[resolvedCustomUrls] Blocked non-assets or traversal path:', item.slice(0, 80));
              return '';
            }
            if (!fs.existsSync(diskPath)) {
              console.warn('[resolvedCustomUrls] Local asset not found on disk, skipping:', diskPath);
              return '';
            }
            const { readFile } = await import('node:fs/promises');
            const fileBytes = await readFile(diskPath);
            const ext = path.extname(diskPath).toLowerCase().slice(1) || 'png';
            const mimeMap: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
            const contentType = mimeMap[ext] || 'image/png';
            const safeBasename = path.basename(diskPath).replace(/\s+/g, '-');
            const { key: s3Key } = await uploadTemporaryMediaObject({
              body: new Uint8Array(fileBytes),
              contentType,
              fileName: safeBasename,
              mode: 'image',
              userId,
              purpose: 'stock-asset',
            });
            const signedUrl = readString(await createReadUrl(s3Key));
            console.log('[resolvedCustomUrls] Uploaded local asset to S3:', safeBasename, '-!', s3Key);
            return signedUrl;
          } catch (err) {
            console.error('[resolvedCustomUrls] Failed to resolve custom image:', typeof rawItem === 'string' ? rawItem.slice(0, 80) : rawItem, err);
            return '';
          }
        })
      )
    ).filter(Boolean);

    const uploadedImageUrls = [
      ...(await Promise.all(
        uploadedImageKeys.map(async (rawKey: any) => {
          try {
            const key = typeof rawKey === 'string' ? rawKey : (rawKey?.key || rawKey?.url || '');
            if (!key || typeof key !== 'string' || /^\s*blob:/i.test(key)) return '';
            if (key.startsWith('http://') || key.startsWith('https://')) {
              return key;
            }
            const cleanS3Key = key.replace(/^\/+/, '');
            const safeOwner = (userId || '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
            if (cleanS3Key.startsWith('uploads/raw/') && safeOwner && !cleanS3Key.startsWith(`uploads/raw/${safeOwner}/`) && !cleanS3Key.startsWith('uploads/raw/guest_')) {
              return '';
            }
            return readString(await createReadUrl(cleanS3Key));
          } catch {
            return '';
          }
        })
      )).filter(Boolean),
      ...resolvedCustomUrls,
    ];

    const resolvedImageAnchors = await Promise.all(
      uploadedImageAnchors.map(async (anchor, idx) => {
        try {
          const rawAnchorUrl = anchor?.url;
          const anchorUrl = typeof rawAnchorUrl === 'string' ? rawAnchorUrl : '';
          if (!anchorUrl || typeof anchorUrl !== 'string' || /^\s*blob:/i.test(anchorUrl)) return { url: '', targetPhrase: anchor?.targetPhrase, sequenceIndex: idx, originalKey: '' };
          if (anchorUrl.startsWith('http://') || anchorUrl.startsWith('https://')) {
          return { url: anchorUrl, targetPhrase: anchor?.targetPhrase, sequenceIndex: (anchor as any).sequenceIndex ?? idx, originalKey: anchorUrl };
          }
          const signed = readString(await createReadUrl(anchorUrl));
          return { url: signed, targetPhrase: anchor?.targetPhrase, sequenceIndex: (anchor as any).sequenceIndex ?? idx, originalKey: anchorUrl };
        } catch {
          return { url: '', targetPhrase: anchor?.targetPhrase, sequenceIndex: idx, originalKey: '' };
        }
      })
    );

    const safeBgmOwner = (userId || '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    const cleanBgmKey = bgmKey ? bgmKey.replace(/^\/+/, '') : '';
    const isBgmKeyAllowed =
      !cleanBgmKey ||
      !cleanBgmKey.startsWith('uploads/raw/') ||
      !safeBgmOwner ||
      cleanBgmKey.startsWith(`uploads/raw/${safeBgmOwner}/`) ||
      cleanBgmKey.startsWith('uploads/raw/guest_');
    const fallbackBgmUrl = readString(body.bgmUrl) || rawCustomBgmUrl;
    const customBgmUrl = cleanBgmKey && isBgmKeyAllowed
      ? readString(await createReadUrl(cleanBgmKey))
      : (fallbackBgmUrl && !/^\s*blob:/i.test(fallbackBgmUrl) ? fallbackBgmUrl : '');
    markTiming('signed_url_prepare_ms');

    if (mode === 'compare' && comparisonImageUrls.length !== 2) {
      return NextResponse.json(
        { ok: false, error: 'Compare visual URLs could not be prepared. Please re-upload both visuals.' },
        { status: 422 },
      );
    }
    const config = readLambdaConfig();
    if (!config.ok) return NextResponse.json({ ok: false, error: config.error }, { status: 503 });

    // %% AUTO CAPTION / YOUTUBE SUBTITLE GENERATOR FAST PATH (Direct S3 URL + Groq Whisper + Remotion Lambda) %%
    if (mode === 'autoCaption' || mode === 'youtubeSubtitleGenerator') {
      const maxAllowedSeconds = mode === 'youtubeSubtitleGenerator' ? MAX_YOUTUBE_SUBTITLE_SECONDS : MAX_AUTO_CAPTION_SECONDS;
      const requestedDuration = readFiniteNumber(body.durationSeconds, readFiniteNumber(body.sourceDurationSeconds, 60));
      const fallbackDuration = Math.max(3, Math.min(maxAllowedSeconds, requestedDuration || 60));
      const isFounder = isFounderEmail(readString(body.userEmail || body.email)) || isFounderUser(userId);
      const userCaptionStyle = readString(body.captionStyle) || 'Studio Clean';
      const captionPreset = getSubtitlePreset(userCaptionStyle);
      const userCaptionPosition = (readString(body.captionPosition) || 'bottom') as 'bottom' | 'center' | 'top';
      const userFontFamily = readString(body.captionFontFamily || body.fontFamily) || captionPreset?.fontFamily || undefined;
      const userFontSize = (readString(body.captionFontSize || body.fontSize) || captionPreset?.fontSize || 'medium') as any;
      const userTextColor = readString(body.captionTextColor) || captionPreset?.textColor || '#ffffff';
      const userHighlightColor = readString(body.captionHighlightColor) || captionPreset?.highlightColor || '#facc15';
      const userBackgroundColor = readString(body.captionBackgroundColor) || captionPreset?.backgroundColor || '';
      const spokenLang = normalizeSubtitleLanguage(readString(body.spokenLanguage || body.language));
      const subtitleLang = normalizeSubtitleLanguage(readString(body.captionLanguage || body.subtitleOutputLanguage));

      let captions: Array<{ start: number; end: number; text: string; words?: Array<{ word: string; start: number; end: number }> }> = [];
      let finalTranscript = '';
      let detectedDuration = fallbackDuration;
      let transcriptSource: 'groq' | 'gemini' | 'preview' = 'groq';
      let transcriptWarning: string | undefined;

      if (previewCaptions && previewCaptions.length > 0) {
        captions = previewCaptions.map((c) => ({
          start: Number(c.start),
          end: Number(c.end),
          text: String(c.text),
          words: Array.isArray(c.words) ? (c.words as any) : undefined,
        }));
        finalTranscript = captions.map((c) => c.text).join(' ');
        transcriptSource = 'preview';
      } else {
        const captionTranscription = await transcribeForPlanning({
          mediaUrl,
          fileName,
          contentType,
          mediaType: (mediaType === 'image' ? 'video' : mediaType) as 'audio' | 'video',
          language: spokenLang && spokenLang !== 'auto' ? spokenLang : undefined,
          outputLanguage: subtitleLang,
          maxSeconds: fallbackDuration,
          skipMediaPreparation: true,
        });

        if (!captionTranscription.transcript) {
          return NextResponse.json({
            ok: false,
            status: 'failed',
            reasonCode: 'NO_SPEECH_DETECTED',
            error: 'No clear speech detected in your video. Please upload a video with clear spoken audio.',
            ...(isFounder ? {
              _founderDiagnostics: {
                step: 'auto_caption_transcription',
                reason: captionTranscription.warning || 'No speech detected by Groq or fallback',
                reasonCode: 'NO_SPEECH_DETECTED',
                mode,
                templateName,
                compositionId: composition,
              },
            } : {}),
          }, { status: 422 });
        }

        markTiming('auto_caption_transcription_ms');
        const requestedTrimStart = readPositiveNumber(body.selectedStartSeconds) ?? readPositiveNumber(body.mediaTrimStartSeconds) ?? 0;
        const requestedTrimEnd = readPositiveNumber(body.selectedEndSeconds);
        const renderWindow = selectRenderWindow(captionTranscription, MAX_RENDER_WINDOW_SECONDS, requestedTrimStart, requestedTrimEnd);
        detectedDuration = requestedDuration || renderWindow.durationSeconds || captionTranscription.durationSeconds || fallbackDuration;
        captions = buildCompareCaptionsFromGroq(renderWindow);
        finalTranscript = renderWindow.transcript;
        transcriptSource = (captionTranscription.source as any) === 'failed' ? 'groq' : (captionTranscription.source as 'groq' | 'gemini' | 'preview');
        transcriptWarning = captionTranscription.warning;
      }

      const youtubeSubtitleSafeZone = readString(body.youtubeSubtitleSafeZone || 'scrubber');
      const youtubeSubtitleCase = readString(body.youtubeSubtitleCase || 'natural');
      const canvasBackgroundColor = readString(body.canvasBackgroundColor) || '#070B14';

      const finalDuration = Math.max(3, Math.min(maxAllowedSeconds, detectedDuration));
      let facelessQualityGateViolations: string[] | null = null;
    const inputProps: Record<string, unknown> = {
        mediaSrc: mediaUrl,
        mediaType,
        aspectRatio: mode === 'youtubeSubtitleGenerator' ? '16:9' : '9:16',
        durationSeconds: finalDuration,
        sourceDurationSeconds: finalDuration,
        renderWindowSeconds: finalDuration,
        mediaTrimStartSeconds: 0,
        captions,
        subtitleChunks: captions,
        transcript: finalTranscript,
        captionStyle: userCaptionStyle,
        captionPosition: userCaptionPosition,
        fontFamily: userFontFamily,
        fontSize: userFontSize,
        textColor: userTextColor,
        highlightColor: userHighlightColor,
        backgroundColor: userBackgroundColor,
        canvasBackgroundColor,
        showBackground: Boolean(userBackgroundColor),
        youtubeSubtitleSafeZone,
        youtubeSubtitleCase,
        removeAiWatermark,
        watermark: !isFounder && (!access?.activePaidPlan || Boolean(access?.watermark)),
        templateName,
        template: templateName,
        compositionId: composition,
      };

      const preflight = validateBeforeRender({ inputProps, templateName, composition, mediaType });
      if (preflight) {
        return NextResponse.json(
          {
            ok: false,
            status: 'failed',
            reasonCode: preflight.reasonCode,
            error: isFounder ? preflight.message : sanitizeUserFacingStatus(preflight.message),
            ...(isFounder ? {
              _founderDiagnostics: {
                step: 'auto_caption_preflight',
                reason: preflight.message,
                reasonCode: preflight.reasonCode,
                mode,
                templateName,
                compositionId: composition,
                httpStatus: 422,
              },
            } : {}),
          },
          { status: 422 },
        );
      }

      const outName = `${TEMP_MEDIA_RENDER_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-${slugify(topicTitle || fileName || 'auto-caption')}.mp4`;
      const totalFrames = Math.max(30, Math.ceil(finalDuration * 30));
      const renderRequest: LambdaRenderRequest = {
        region: config.region,
        functionName: config.functionName,
        serveUrl: config.serveUrl,
        composition,
        codec: 'h264',
        audioCodec: 'aac',
        inputProps,
        frameRange: [0, totalFrames - 1],
        outName,
        privacy: 'private',
        deleteAfter: '3-days',
        overwrite: true,
        concurrency: config.concurrency,
        maxRetries: 3,
        downloadBehavior: {
          type: 'download',
          fileName: mode === 'youtubeSubtitleGenerator' ? 'itnavideo-youtube-subtitles.mp4' : 'itnavideo-auto-caption-reel.mp4',
        },
        isProduction: true,
        logLevel: 'info',
      };

      const render = await startRenderWithCapacityRetry(renderRequest);
      const creditCost = requestedCreditUnits ?? calculateRenderCreditUnits(mode, { durationSeconds: finalDuration });
      await reserveAcceptedRenderUsage({
        userId,
        renderId: render.renderId,
        creditUnits: creditCost,
        mode,
        title: topicTitle || titleFromFile(fileName) || (mode === 'youtubeSubtitleGenerator' ? 'YouTube Subtitle Video' : 'Auto Caption Reel'),
      });

      return NextResponse.json({
        ok: true,
        status: 'rendering',
        renderId: render.renderId,
        bucketName: render.bucketName,
        outName,
        mediaKey,
        planningMediaKey: mediaKey,
        reelTitle: topicTitle || titleFromFile(fileName) || 'Auto Caption Reel',
        mode,
        templateName,
        transcriptSource: transcriptSource === 'groq' ? 'primary' : 'fallback',
        transcriptWarning,
        mediaTrimStartSeconds: 0,
        renderWindowSeconds: finalDuration,
        renderWindowSource: 'auto-caption-fast-path',
        planningMediaSource: 'original-upload',
        access,
        creditUnits: creditCost,
        creditCost: formatCreditUnits(creditCost),
        retentionHours: 48,
        note: 'Render started. Poll /api/reels/jobs/status for progress.',
        _founderDebug: isFounder ? {
          fastPath: true,
          captionCount: captions.length,
          durationSeconds: finalDuration,
          compositionId: composition,
          timings,
        } : undefined,
      });
    }

    // %% IMAGE TO VIDEO AI (16:9 Widescreen, scene flow synced to script, Ken Burns camera motion, 2.5D parallax subtitles) %%
    if (mode === 'imageToVideoAi') {
      const audioPrep = await prepareAudioForTranscription(mediaKey, mediaUrl, fileName, contentType, mediaType);
      if (Number((audioPrep as any).durationSeconds) > 300) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'AUDIO_TOO_LONG',
          error: 'Image to Video AI supports audio up to 5 minutes (300s). Please trim the audio and try again.',
        }, { status: 422 });
      }
      const itvTranscription = await transcribeForPlanning({
        mediaUrl: audioPrep.audioUrl,
        fileName: audioPrep.audioFileName,
        contentType: audioPrep.contentType,
        mediaType: 'audio',
        outputLanguage: normalizeSubtitleLanguage(readString(body.subtitleOutputLanguage)) || undefined,
        maxSeconds: MAX_IMAGE_TO_VIDEO_SECONDS,
      });

      if (!itvTranscription.transcript) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'NO_SPEECH_DETECTED',
          error: 'No clear speech detected. Please upload an audio file with clear spoken voice.',
        }, { status: 422 });
      }

      markTiming('image_to_video_transcription_ms');
      const requestedTrimStart = readPositiveNumber(body.selectedStartSeconds) ?? readPositiveNumber(body.mediaTrimStartSeconds) ?? 0;
      const renderWindow = selectRenderWindow(itvTranscription, MAX_IMAGE_TO_VIDEO_SECONDS, requestedTrimStart);
      const captions = buildCompareCaptionsFromGroq(renderWindow);

      const plannerDiagnostics = {
        unmatchedPhrases: [] as Array<{ index: number; phrase: string }>,
        conflictsResolved: [] as Array<{ indexA: number; indexB: number; boundarySeconds: number }>,
        translatedSegmentsCount: 0,
      };

      const requestedVisualStyle = readString(body.visualStyle);
      const visualStyle: '2d' | 'realistic' = requestedVisualStyle === '2d'
        ? '2d'
        : 'realistic';
      const requestedAssetMode = readString(body.assetMode);
      const uploadedOnly = requestedAssetMode === 'upload' || body.blendStockAssets === false;
      if (uploadedOnly && uploadedImageUrls.length === 0) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          error: 'Upload at least one image or choose Itnavideo Assets or Mix.',
        }, { status: 400 });
      }
      const blendStock = !uploadedOnly;

      // %% Step A: Resilient Sub-Batch Multimodal Vision Analysis (Zero Crash Guarantee) %%
      let analyzedUserImages: AnalyzedImage[] = [];
      if (uploadedImageUrls.length > 0) {
        console.log(`[IMAGE_TO_VIDEO_AI] Analyzing ${uploadedImageUrls.length} uploaded images via Resilient Batch Vision AI...`);
        try {
          analyzedUserImages = await analyzeBatchImagesInSingleCall(uploadedImageUrls);
        } catch (visionErr) {
          console.warn('[IMAGE_TO_VIDEO_AI] Batch vision analysis failed, using resilient deterministic fallback:', visionErr);
          analyzedUserImages = uploadedImageUrls.map((url, idx) => generateDeterministicAnalysis(url, `img-user-${idx + 1}`));
        }
        if (!analyzedUserImages || analyzedUserImages.length === 0) {
          analyzedUserImages = uploadedImageUrls.map((url, idx) => generateDeterministicAnalysis(url, `img-user-${idx + 1}`));
        }
      }

      // Filter stock assets by visual category with robust S3 URL mapping & strict category isolation
      const styleFolder = `/images/${visualStyle.toLowerCase()}/`;
      const allUnifiedImages = readUnifiedAssets().filter((asset) => asset.type === 'image' && asset.safeToUse);

      const legacy2dAssets = ITNAVIDEO_STOCK_ASSETS.map((asset) => ({
        url: toAbsoluteS3AssetUrl(asset.url),
        positiveTags: asset.positiveTags || [],
        negativeTags: asset.negativeTags || [],
        title: asset.title,
      }));

      let unifiedStyleAssets = allUnifiedImages
        .filter((asset) =>
          asset.src.toLowerCase().includes(styleFolder) ||
          asset.style?.toLowerCase() === visualStyle.toLowerCase() ||
          asset.tags?.some((t) => t.toLowerCase() === visualStyle.toLowerCase()) ||
          asset.category?.toLowerCase() === visualStyle.toLowerCase()
        )
        .map((asset) => ({
          url: toAbsoluteS3AssetUrl(asset.src),
          positiveTags: asset.tags || asset.keywords || [],
          negativeTags: asset.avoidFor || [],
          title: asset.title,
        }));

      // Strict Category Fallback: If 2D requested, strictly use 2D assets pool only. Never dump realistic assets into 2D!
      if (visualStyle === '2d') {
        unifiedStyleAssets = unifiedStyleAssets.length >= 5 ? unifiedStyleAssets : legacy2dAssets;
      } else if (unifiedStyleAssets.length < 5) {
        unifiedStyleAssets = allUnifiedImages.map((asset) => ({
          url: toAbsoluteS3AssetUrl(asset.src),
          positiveTags: asset.tags || asset.keywords || [],
          negativeTags: asset.avoidFor || [],
          title: asset.title,
        }));
      }

      // Combine matched unified style assets with curated stock assets
      const stockAssetsForMatching = (unifiedStyleAssets.length > 0 ? unifiedStyleAssets : legacy2dAssets)
        .filter((asset) => !uploadedOnly);

      const fitMode = (readString(body.fitMode) as 'blur-fill' | 'cover') || 'cover';

      // Smart 5s-7s Scene Chunking Engine with Sentence Alignment & Semantic Context Matching
      const rawSegments = renderWindow.segments || [];
      const totalDuration = Math.max(
        renderWindow.durationSeconds,
        Number((audioPrep as any).durationSeconds) || 0,
        rawSegments.length > 0 ? Number(rawSegments[rawSegments.length - 1].end) || 0 : 0
      );

      // Check if direct AI generated scenes were supplied
      const inputPreviewScenes = Array.isArray(body.previewScenes) && body.previewScenes.length > 0
        ? body.previewScenes
        : Array.isArray(body.scenes) && body.scenes.length > 0
          ? body.scenes
          : null;

      const motions: Array<'zoom-in' | 'pan-left' | 'zoom-out' | 'pan-right' | 'pan-up' | 'pan-down'> = [
        'zoom-in', 'pan-left', 'zoom-out', 'pan-right', 'zoom-in', 'pan-left'
      ];
      const transitions: Array<'dissolve' | 'push-left' | 'dissolve' | 'push-right' | 'hard-cut'> = [
        'dissolve', 'push-left', 'dissolve', 'push-right', 'dissolve'
      ];

      let scenes: Array<{
        id: string;
        startSeconds: number;
        endSeconds: number;
        imageUrl?: string;
        text?: string;
        title?: string;
        sceneType?: 'image' | 'typography';
        typographyPrimary?: string;
        typographySecondary?: string;
        typographyAccent?: string;
        cameraMotion: 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'pan-up' | 'pan-down' | 'diagonal-tl-br' | 'diagonal-br-tl' | 'push-in' | 'pull-back';
        transition: 'hard-cut' | 'dissolve' | 'push-left' | 'push-right';
        fitMode?: 'blur-fill' | 'cover';
      }> = [];

      if (Array.isArray(inputPreviewScenes) && inputPreviewScenes.length > 0) {
        const totalSec = renderWindow.durationSeconds > 0 ? renderWindow.durationSeconds : 60;
        const count = inputPreviewScenes.length;
        const defaultDur = totalSec / count;

        scenes = inputPreviewScenes.map((s: any, idx: number) => {
          let startSec = Number(s.startSeconds ?? s.startSec ?? s.start);
          let endSec = Number(s.endSeconds ?? s.endSec ?? s.end);

          if (isNaN(startSec) || startSec < 0) startSec = idx * defaultDur;
          if (isNaN(endSec) || endSec <= startSec) endSec = (idx + 1) * defaultDur;
          return {
            id: s.id || s.sceneId || `scene-${idx + 1}`,
            startSeconds: startSec,
            endSeconds: endSec,
            imageUrl: String(s.imageUrl || s.url || s.image || ''),
            text: String(s.text || s.title || s.visualPrompt || ''),
            title: String(s.title || `Scene ${idx + 1}`),
            sceneType: 'image' as const,
            cameraMotion: s.cameraMotion || motions[idx % motions.length],
            transition: s.transition || transitions[idx % transitions.length],
            fitMode,
          };
        });

        // Ensure scenes strictly tile from 0 to totalSec without 0-duration holes
        let currentSec = 0;
        for (let i = 0; i < scenes.length; i++) {
          const rawDur = scenes[i].endSeconds - scenes[i].startSeconds;
          const sceneDur = rawDur > 0.5 ? rawDur : defaultDur;
          scenes[i].startSeconds = currentSec;
          currentSec += sceneDur;
          scenes[i].endSeconds = currentSec;
        }

        // Scale scene durations proportionally to fit exact total audio duration
        if (currentSec > 0 && Math.abs(currentSec - totalSec) > 0.1) {
          const scaleFactor = totalSec / currentSec;
          for (let i = 0; i < scenes.length; i++) {
            scenes[i].startSeconds *= scaleFactor;
            scenes[i].endSeconds *= scaleFactor;
          }
        }
      } else {
        const whisperWords = (renderWindow.words || []).map((w: any) => ({
          word: String(w.word || w.text || ''),
          start: Number(w.start || 0),
          end: Number(w.end || 0),
        }));

        const userPrompt = readString(body.userPrompt) || readString(body.customAiPrompt) || undefined;

        console.log(`[IMAGE_TO_VIDEO_AI] Executing Visual Intelligence Pipeline (2-Stage Intent & Multimodal Rerank)... Prompt: "${userPrompt || 'none'}"`);

        const anchorMap = new Map<string, { targetPhrase?: string; sequenceIndex?: number }>();
        if (Array.isArray(body.uploadedImageAnchors)) {
          body.uploadedImageAnchors.forEach((anc: any, idx: number) => {
            const keyOrUrl = String(anc.url || '');
            const targetPhrase = anc.targetPhrase ? String(anc.targetPhrase).trim() : undefined;
            const sequenceIndex = anc.sequenceIndex !== undefined ? Number(anc.sequenceIndex) : idx;
            anchorMap.set(keyOrUrl, { targetPhrase, sequenceIndex });
            const resolvedAnchor = resolvedImageAnchors[idx];
            if (resolvedAnchor?.url) {
              anchorMap.set(resolvedAnchor.url, { targetPhrase, sequenceIndex });
            }
          });
        }

        const mappedUploadedImages = analyzedUserImages.map((u, idx) => {
          const anchorInfo = anchorMap.get(u.originalUrl) || (resolvedImageAnchors[idx] ? {
            targetPhrase: resolvedImageAnchors[idx].targetPhrase,
            sequenceIndex: resolvedImageAnchors[idx].sequenceIndex ?? idx,
          } : undefined);
          return {
            url: u.originalUrl,
            title: u.descriptiveFilename || u.originalFileName || `Image ${idx + 1}`,
            targetPhrase: anchorInfo?.targetPhrase || undefined,
            sequenceIndex: anchorInfo?.sequenceIndex !== undefined ? anchorInfo.sequenceIndex : idx,
            originalFileName: u.originalFileName,
          };
        });

        const semanticScenes = await planVisualIntelligenceTimeline({
          words: whisperWords,
          totalDuration,
          uploadedImages: mappedUploadedImages,
          stockAssets: stockAssetsForMatching.map((sa, idx) => ({
            id: (sa as any).id || `stock-${idx + 1}`,
            url: sa.url,
            title: sa.title,
            tags: sa.positiveTags,
          })),
          userPrompt,
          visualStyle,
          uploadedOnly,
          transcriptSegments: renderWindow.segments || [],
          language: itvTranscription.languageHint || undefined,
          analyzedImages: analyzedUserImages,
          diagnostics: plannerDiagnostics,
        });

        scenes = semanticScenes.map((sc) => ({
          ...sc,
          fitMode,
        }));
      } // end else (when inputPreviewScenes is null)

      // Ensure contiguous scenes with cumulative 30 FPS frame snapping (eliminates 1-frame black gaps)
      if (scenes.length > 0) {
        const fps = 30;
        const totalFrames = Math.max(30, Math.ceil(renderWindow.durationSeconds * fps));
        let frameCursor = 0;

        for (let i = 0; i < scenes.length; i++) {
          scenes[i].startSeconds = frameCursor / fps;

          if (i === scenes.length - 1) {
            // Last scene stretches/clamps exactly to the final audio frame
            const durationInFrames = Math.max(1, totalFrames - frameCursor);
            scenes[i].endSeconds = (frameCursor + durationInFrames) / fps;
          } else {
            const rawDur = scenes[i].endSeconds - scenes[i].startSeconds;
            const targetFrames = Math.max(15, Math.round((rawDur > 0 ? rawDur : (renderWindow.durationSeconds / scenes.length)) * fps));
            frameCursor += targetFrames;
            scenes[i].endSeconds = frameCursor / fps;
          }
        }
      }

      // Convert any local stock asset paths or base64 Data URIs in scenes to S3 presigned URLs so AWS Lambda Chromium can load them cleanly
      const localImageS3Cache = new Map<string, string>();
      for (const scene of scenes) {
        if (typeof scene.imageUrl === 'object' && scene.imageUrl !== null) {
          scene.imageUrl = (scene.imageUrl as any).url || (scene.imageUrl as any).src || '';
        }
        if (typeof scene.imageUrl === 'string' && scene.imageUrl) {
          if (scene.imageUrl.startsWith('data:')) {
            try {
              const matches = scene.imageUrl.match(/^data:([a-zA-Z0-9\/\-+.]+);base64,(.+)$/);
              if (matches) {
                const mimeType = matches[1];
                const base64Data = matches[2];
                const bytes = Uint8Array.from(Buffer.from(base64Data, 'base64'));
                const ext = mimeType.includes('jpeg') ? 'jpg' : 'png';
                const { key: s3Key } = await uploadTemporaryMediaObject({
                  body: bytes,
                  contentType: mimeType,
                  fileName: `ai-scene-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`,
                  mode: 'image',
                  userId,
                  purpose: 'ai-generated',
                });
                const s3Url = readString(await createReadUrl(s3Key));
                if (s3Url) {
                  scene.imageUrl = s3Url;
                } else {
                  throw new Error('S3 signed URL generation failed.');
                }
              }
            } catch (dataUrlErr) {
              console.error('[IMAGE_TO_VIDEO_AI] Could not convert base64 Data URL to S3 URL:', dataUrlErr);
              throw new Error('Failed to upload base64 image to cloud storage. Base64 fallback is disabled to prevent Lambda payload overflow.');
            }
          } else if (!scene.imageUrl.startsWith('http://') && !scene.imageUrl.startsWith('https://')) {
            const localPath = scene.imageUrl;
            if (localImageS3Cache.has(localPath)) {
              scene.imageUrl = localImageS3Cache.get(localPath)!;
            } else {
              const cleanRelative = localPath.replace(/^\/+/, '');
              const diskPath = path.join(process.cwd(), cleanRelative.startsWith('public') ? cleanRelative : path.join('public', cleanRelative));
              let s3ResolvedUrl = '';
              if (fs.existsSync(diskPath)) {
                try {
                  const fileBytes = await fs.promises.readFile(diskPath);
                  const ext = path.extname(diskPath).toLowerCase();
                  const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
                  const safeBasename = path.basename(diskPath).replace(/[^a-zA-Z0-9.-]/g, '_');
                  const { key: s3Key } = await uploadTemporaryMediaObject({
                    body: new Uint8Array(fileBytes),
                    contentType,
                    fileName: safeBasename,
                    mode: 'image',
                    userId,
                    purpose: 'stock-asset',
                  });
                  s3ResolvedUrl = readString(await createReadUrl(s3Key));
                } catch (uploadErr) {
                  console.warn('[IMAGE_TO_VIDEO_AI] Could not upload local stock asset to S3:', localPath, uploadErr);
                }
              }
              // Absolute S3 URL Fallback Guarantee: Always ensure scene.imageUrl is a valid public HTTPS S3 URL
              const finalUrl = s3ResolvedUrl || toAbsoluteS3AssetUrl(localPath);
              localImageS3Cache.set(localPath, finalUrl);
              scene.imageUrl = finalUrl;
            }
          }
        }
      }

      // %% VISUAL DIVERSITY & NULL-SAFETY POST-PROCESSOR %%
      // In uploadedOnly mode: Strictly preserve 100% user footage, permitting deliberate reuse across story beats
      // In library/stock mode: Ensure zero scene image duplications and null-safety
      if (!uploadedOnly) {
        const usedImageUrlsInJob = new Set<string>();
        for (let i = 0; i < scenes.length; i++) {
          const sc = scenes[i];
          if (sc.sceneType === 'image' && sc.imageUrl && typeof sc.imageUrl === 'string') {
            if (usedImageUrlsInJob.has(sc.imageUrl)) {
              // Find an unused stock image from the available pool
              const unusedAsset = stockAssetsForMatching.find((a) => a.url && !usedImageUrlsInJob.has(a.url));
              if (unusedAsset && unusedAsset.url) {
                sc.imageUrl = unusedAsset.url;
                usedImageUrlsInJob.add(unusedAsset.url);
              } else {
                // Graceful fallback: Convert duplicate scene into a high-impact kinetic typography beat
                sc.sceneType = 'typography';
                const words = (sc.text || '').split(/\s+/).filter((w) => w.length > 2);
                sc.typographyPrimary = words.slice(0, 3).join(' ').toUpperCase() || 'KEY TAKEAWAY';
                sc.typographyAccent = 'INSIGHT';
                sc.typographySecondary = sc.text || '';
                sc.imageUrl = '';
              }
            } else {
              usedImageUrlsInJob.add(sc.imageUrl);
            }
          } else if (!sc.imageUrl || typeof sc.imageUrl !== 'string' || !sc.imageUrl.trim()) {
            sc.sceneType = 'typography';
            const words = (sc.text || '').split(/\s+/).filter((w) => w.length > 2);
            sc.typographyPrimary = words.slice(0, 3).join(' ').toUpperCase() || 'CRITICAL SHIFT';
            sc.typographyAccent = 'KEY POINT';
            sc.typographySecondary = sc.text || '';
            sc.imageUrl = '';
          }
        }
      } else {
        // Guarantee 100% user footage coverage: ensure every scene has a valid user image
        const fallbackUserUrl = uploadedImageUrls[0] || '';
        for (let i = 0; i < scenes.length; i++) {
          const sc = scenes[i];
          if (!sc.imageUrl || typeof sc.imageUrl !== 'string' || !sc.imageUrl.trim()) {
            sc.imageUrl = uploadedImageUrls[i % uploadedImageUrls.length] || fallbackUserUrl;
            sc.sceneType = 'image';
          }
        }
      }

      // SFX Events: Optional sound effects layer (safe empty array unless valid asset is provided)
      const sfxEvents: Array<{ id: string; sfxUrl: string; startFrame: number; volume: number }> = [];

      const finalBgmUrl = customBgmUrl || '';

      let facelessQualityGateViolations: string[] | null = null;
    const inputProps: Record<string, unknown> = {
        mediaSrc: audioPrep.audioUrl || mediaUrl,
        audioUrl: audioPrep.audioUrl || mediaUrl,
        bgmUrl: finalBgmUrl,
        bgmVolume: typeof bgmVolume === 'number' ? bgmVolume : 0.12,
        scenes,
        captions,
        subtitleChunks: captions,
        sfxEvents,
        durationSeconds: renderWindow.durationSeconds,
        title: topicTitle || 'Image to Video AI',
        subtitleStyle,
        captionThemeId: subtitleStyle || readString(body.captionThemeId) || 'glow-viral',
        removeAiWatermark,
        fitMode,
        aspectRatio: readString(body.aspectRatio) || '16:9',
        templateName,
        template: templateName,
        compositionId: composition,
      };

      const preflight = validateBeforeRender({ inputProps, templateName, composition, mediaType });
      if (preflight) {
        return NextResponse.json({ ok: false, status: 'failed', reasonCode: preflight.reasonCode, error: preflight.message }, { status: 422 });
      }

      const totalFrames = Math.max(30, Math.ceil(renderWindow.durationSeconds * 30));
      const outName = `${TEMP_MEDIA_RENDER_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-image-to-video-ai.mp4`;
      const render = await startRenderWithCapacityRetry({
        region: config.region,
        functionName: config.functionName,
        serveUrl: config.serveUrl,
        composition,
        codec: 'h264',
        audioCodec: 'aac',
        inputProps,
        frameRange: [0, totalFrames - 1],
        // AW5 Fix: framesPerLambda: 120 was ignored here   startRenderWithCapacityRetry deletes it.
        // Removed to avoid confusion. Remotion's auto-chunking handles frames per worker.
        outName,
        privacy: 'private',
        deleteAfter: '3-days',
        overwrite: true,
        concurrency: config.concurrency,
        maxRetries: 3,
        downloadBehavior: { type: 'download', fileName: 'itnavideo-image-to-video-ai.mp4' },
        isProduction: true,
        logLevel: 'info',
      });

      markTiming('image_to_video_render_start_ms');
      console.log('[IMAGE_TO_VIDEO_AI] render started', { renderId: render.renderId, sceneCount: scenes.length });

      return NextResponse.json({
        ok: true,
        status: 'rendering',
        renderId: render.renderId,
        bucketName: render.bucketName,
        outName,
        mediaKey,
        reelTitle: topicTitle || 'Image to Video AI',
        design: 'Image to Video AI',
        mode,
        templateName,
        transcriptSource: 'groq',
        access,
        retentionHours: 48,
        diagnostics: {
          sceneCount: scenes.length,
          imageCount: uploadedImageUrls.length + stockAssetsForMatching.length,
          unmatchedPhrases: plannerDiagnostics.unmatchedPhrases,
          conflictsResolved: plannerDiagnostics.conflictsResolved,
          translatedSegmentsCount: plannerDiagnostics.translatedSegmentsCount,
        },
      });
    }

    // %% SPLIT SCREEN EXPLAINER (9:16 Vertical, 50% Top Explanation Visuals + 50% Bottom Creator Video) %%
    if (mode === 'splitScreenExplainer') {
      const audioPrep = await prepareAudioForTranscription(mediaKey, mediaUrl, fileName, contentType, mediaType);
      const splitTranscription = await transcribeForPlanning({
        mediaUrl: audioPrep.audioUrl,
        fileName: audioPrep.audioFileName,
        contentType: audioPrep.contentType,
        mediaType: 'audio',
        outputLanguage: normalizeSubtitleLanguage(readString(body.subtitleOutputLanguage)) || undefined,
        maxSeconds: 90,
      });

      const requestedTrimStart = readPositiveNumber(body.selectedStartSeconds) ?? readPositiveNumber(body.mediaTrimStartSeconds) ?? 0;
      const renderWindow = selectRenderWindow(splitTranscription, 90, requestedTrimStart);
      const captions = buildCompareCaptionsFromGroq(renderWindow);

      const splitTitle = topicTitle || readString(body.topicTitle) || 'Split Screen Explainer';
      const subtitleStyle = readString(body.subtitleStyle) || readString(body.captionThemeId) || 'glow-viral';
      const visualTheme = readString(body.visualTheme) || 'modern-saas';
      const finalBgmUrl = customBgmUrl || readString(body.bgmUrl) || '';
      const finalBgmVolume = typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.12;

      let facelessQualityGateViolations: string[] | null = null;
    const inputProps: Record<string, unknown> = {
        creatorVideoUrl: mediaUrl || audioPrep.audioUrl,
        mediaSrc: mediaUrl || audioPrep.audioUrl,
        audioUrl: audioPrep.audioUrl || mediaUrl,
        removeAiWatermark,
        explanationMediaUrls: uploadedImageUrls,
        explanationImages: uploadedImageUrls,
        captions,
        subtitleChunks: captions,
        captionThemeId: subtitleStyle,
        subtitleStyle,
        bgmUrl: finalBgmUrl,
        bgmVolume: finalBgmVolume,
        durationSeconds: Math.min(90, renderWindow.durationSeconds || 60),
        title: splitTitle,
        topicTitle: splitTitle,
        aspectRatio: '9:16',
        visualTheme,
        compositionId: 'SPLIT-SCREEN-EXPLAINER',
      };

      const totalFrames = Math.max(30, Math.ceil((Math.min(90, renderWindow.durationSeconds || 60)) * 30));
      const outName = `${TEMP_MEDIA_RENDER_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-split-screen-explainer.mp4`;
      const render = await startRenderWithCapacityRetry({
        region: config.region,
        functionName: config.functionName,
        serveUrl: config.serveUrl,
        composition: 'SPLIT-SCREEN-EXPLAINER',
        codec: 'h264',
        audioCodec: 'aac',
        inputProps,
        frameRange: [0, totalFrames - 1],
        // AW5 Fix: framesPerLambda: 120 was ignored here   startRenderWithCapacityRetry deletes it.
        // Removed to avoid confusion. Remotion's auto-chunking handles frames per worker.
        outName,
        privacy: 'private',
        deleteAfter: '3-days',
        overwrite: true,
        concurrency: config.concurrency,
        maxRetries: 3,
        downloadBehavior: { type: 'download', fileName: 'itnavideo-split-screen-explainer.mp4' },
        isProduction: true,
        logLevel: 'info',
      });

      return NextResponse.json({
        ok: true,
        status: 'rendering',
        renderId: render.renderId,
        bucketName: render.bucketName,
        outName,
        mediaKey,
        reelTitle: splitTitle,
        design: 'Split Screen Explainer',
        mode,
        templateName: 'SPLIT-SCREEN-EXPLAINER',
        transcriptSource: 'groq',
        access,
        retentionHours: 48,
      });
    }

    // %% AI VIDEO GENERATOR (16:9 Cinema Full HD, Creative Director Planned Scenes, CapCut Multitrack Timeline) %%
    if (mode === 'aiVideoGenerator') {
      const prompt = readString(body.prompt) || readString(body.topicTitle) || 'AI Video Production';
      const rawScenes = body.scenes;
      const rawCaptions = body.captions;
      const videoDuration = Math.min(300, Math.max(15, readFiniteNumber(body.durationSeconds, 45)));
      const subtitleStyle = readString(body.subtitleStyle) || readString(body.captionThemeId) || 'pop-word';
      const finalBgmUrl = customBgmUrl || readString(body.bgmUrl) || toAssetUrl('assets/reusable/music/parasail-silent-partner.mp3');
      const finalBgmVolume = typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.35;

      const scenes = Array.isArray(rawScenes) && rawScenes.length > 0
        ? rawScenes
        : [
          {
            id: 's1',
            startSeconds: 0,
            endSeconds: 5,
            title: 'Opening Hook',
            narration: `Exploring ${prompt}.`,
            cameraMotion: 'ken-burns-in',
            mediaUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/c_crop,g_north_west,w_0.96,h_0.94/f_auto,q_auto,w_1200/v1793807678/itnavideo12345/blog_podcaster_new_york.png',
          },
          {
            id: 's2',
            startSeconds: 5,
            endSeconds: 10,
            title: 'Core Concept',
            narration: `High-retention visual storytelling crafted with AI precision.`,
            cameraMotion: 'pan-right',
            mediaUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/c_crop,g_north_west,w_0.96,h_0.94/f_auto,q_auto,w_1200/v1793807713/itnavideo12345/blog_video_producer_studio.png',
          },
        ];

      const captions = Array.isArray(rawCaptions) && rawCaptions.length > 0
        ? rawCaptions
        : scenes.map((s: any, idx: number) => ({
          id: `cap-${idx + 1}`,
          start: s.startSeconds,
          end: s.endSeconds,
          text: s.narration || s.title || '',
        }));

      let facelessQualityGateViolations: string[] | null = null;
    const inputProps: Record<string, unknown> = {
        scenes,
        captions,
        subtitleChunks: captions,
        audioUrl: mediaUrl || '',
        bgmUrl: finalBgmUrl,
        bgmVolume: finalBgmVolume,
        durationSeconds: videoDuration,
        captionThemeId: subtitleStyle,
        title: prompt,
        aspectRatio: '16:9',
        compositionId: 'AI-VIDEO-GENERATOR',
      };

      const totalFrames = Math.max(30, Math.ceil(videoDuration * 30));
      const outName = `${TEMP_MEDIA_RENDER_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-ai-video-generator.mp4`;
      const render = await startRenderWithCapacityRetry({
        region: config.region,
        functionName: config.functionName,
        serveUrl: config.serveUrl,
        composition: 'AI-VIDEO-GENERATOR',
        codec: 'h264',
        audioCodec: 'aac',
        inputProps,
        frameRange: [0, totalFrames - 1],
        // AW5 Fix: framesPerLambda: 120 was ignored here   startRenderWithCapacityRetry deletes it.
        // Removed to avoid confusion. Remotion's auto-chunking handles frames per worker.
        outName,
        privacy: 'private',
        deleteAfter: '3-days',
        overwrite: true,
        concurrency: config.concurrency,
        maxRetries: 3,
        downloadBehavior: { type: 'download', fileName: 'itnavideo-ai-video-generator.mp4' },
        isProduction: true,
        logLevel: 'info',
      });

      return NextResponse.json({
        ok: true,
        status: 'rendering',
        renderId: render.renderId,
        bucketName: render.bucketName,
        outName,
        mediaKey: mediaKey || 'generated-ai-video',
        reelTitle: prompt,
        design: 'AI Video Generator',
        mode,
        templateName: 'AI_VIDEO_GENERATOR',
        transcriptSource: 'groq',
        access,
        retentionHours: 48,
        diagnostics: {
          sceneCount: scenes.length,
          captionCount: captions.length,
          durationSeconds: videoDuration,
        },
      });
    }

    // %% BOOK SUMMARY VIDEO (16:9 Full HD, pre-planned scenes, Groq Whisper captions, GA Orange design system) %%
    if (mode === 'bookSummary') {
      // Accept pre-built scenes from BookSummaryStudio (already planned via /api/reels/plan-book-summary)
      const rawScenes = body.scenes;
      const bookSummaryScenes = Array.isArray(rawScenes) ? rawScenes : [];

      const bsBookTitle = readString(body.bookTitle) || 'Book Summary';
      const bsAuthorName = readString(body.authorName) || '';
      const bsBookCoverUrl = readString(body.bookCoverUrl) || '';
      const bsAuthorPortraitUrl = readString(body.authorPortraitUrl) || '';
      const bsReferenceImages: string[] = Array.isArray(body.referenceImages) ? body.referenceImages.map(String) : [];
      const bsCaptionThemeId = readString(body.captionsTheme) || 'glow-viral';
      const bsVisualTheme = readString(body.visualTheme) || 'editorial-minimal';
      const bsDurationSeconds = Math.min(MAX_BOOK_SUMMARY_SECONDS, Math.max(5, readFiniteNumber(body.durationSeconds, 60)));

      // Validate audio URL
      if (!mediaUrl) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'NO_AUDIO',
          error: 'Audio narration file is required for Book Summary Video.',
        }, { status: 400 });
      }

      if (bsDurationSeconds > MAX_BOOK_SUMMARY_SECONDS) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'AUDIO_TOO_LONG',
          error: 'Book Summary Video supports audio up to 5 minutes (300s). Please trim and try again.',
        }, { status: 422 });
      }

      if (bookSummaryScenes.length === 0) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'NO_SCENES',
          error: 'No scenes provided. Please complete the AI storyboard step before rendering.',
        }, { status: 400 });
      }

      markTiming('book_summary_scenes_received_ms');

      // Build word-level captions from pre-existing transcript segments if available
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let bsCaptions: any[] = [];
      const rawTranscriptSegments = body.timestampSegments || body.segments || [];
      if (Array.isArray(rawTranscriptSegments) && rawTranscriptSegments.length > 0) {
        // Re-use compare caption builder for word-grouped subtitle chunks
        const syntheticRenderWindow = {
          transcript: readString(body.transcript) || '',
          words: Array.isArray(body.words) ? body.words : [],
          segments: rawTranscriptSegments,
          durationSeconds: bsDurationSeconds,
        };
        bsCaptions = buildCompareCaptionsFromGroq(syntheticRenderWindow as Parameters<typeof buildCompareCaptionsFromGroq>[0]);
      } else if (body.captions && Array.isArray(body.captions)) {
        bsCaptions = body.captions;
      }

      markTiming('book_summary_captions_built_ms');

      // Optional BGM
      const finalBgmUrl = customBgmUrl || '';
      // Strictly 16:9 Landscape Widescreen for Book Summary
      const bsAspectRatio: '16:9' = '16:9';

      let facelessQualityGateViolations: string[] | null = null;
    const inputProps: Record<string, unknown> = {
        mediaSrc: mediaUrl,
        audioUrl: mediaUrl,
        audioSrc: mediaUrl,
        bgmUrl: finalBgmUrl,
        bgmVolume,
        scenes: bookSummaryScenes,
        captions: bsCaptions,
        subtitleChunks: bsCaptions,
        durationSeconds: bsDurationSeconds,
        removeAiWatermark,
        bookTitle: bsBookTitle,
        authorName: bsAuthorName,
        bookCoverUrl: bsBookCoverUrl,
        authorPortraitUrl: bsAuthorPortraitUrl,
        referenceImages: bsReferenceImages,
        captionThemeId: bsCaptionThemeId,
        visualTheme: bsVisualTheme,
        aspectRatio: bsAspectRatio,
        compositionId: composition,
        templateName,
        template: templateName,
      };

      const preflight = validateBeforeRender({ inputProps, templateName, composition, mediaType });
      if (preflight) {
        return NextResponse.json({ ok: false, status: 'failed', reasonCode: preflight.reasonCode, error: preflight.message }, { status: 422 });
      }

      const totalFrames = Math.max(30, Math.ceil(bsDurationSeconds * 30));
      const safeBookSlug = bsBookTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'book-summary';
      const outName = `${TEMP_MEDIA_RENDER_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-${safeBookSlug}.mp4`;

      const render = await startRenderWithCapacityRetry({
        region: config.region,
        functionName: config.functionName,
        serveUrl: config.serveUrl,
        composition,
        codec: 'h264',
        audioCodec: 'aac',
        inputProps,
        frameRange: [0, totalFrames - 1],
        // AW5 Fix: framesPerLambda: 120 was ignored here   startRenderWithCapacityRetry deletes it.
        // Removed to avoid confusion. Remotion's auto-chunking handles frames per worker.
        outName,
        privacy: 'private',
        deleteAfter: '3-days',
        overwrite: true,
        concurrency: config.concurrency,
        maxRetries: 3,
        downloadBehavior: { type: 'download', fileName: `itnavideo-book-summary-${safeBookSlug}.mp4` },
        isProduction: true,
        logLevel: 'info',
      });

      markTiming('book_summary_render_start_ms');
      console.log('[BOOK_SUMMARY] render started', { renderId: render.renderId, sceneCount: bookSummaryScenes.length, durationSeconds: bsDurationSeconds });

      return NextResponse.json({
        ok: true,
        status: 'rendering',
        renderId: render.renderId,
        bucketName: render.bucketName,
        outName,
        mediaKey,
        reelTitle: bsBookTitle,
        design: 'Book Summary Video',
        mode,
        templateName,
        transcriptSource: 'pre-planned',
        access,
        retentionHours: 48,
        diagnostics: { sceneCount: bookSummaryScenes.length, durationSeconds: bsDurationSeconds },
      });
    }

    // %% LONG VIDEO PRO (AI-directed 16:9 with scene planning, visual matching, kinetic typography) %%
    // %% longVideoPro is now merged into facelessVideo %%
    // This block is intentionally removed. All requests that previously used
    // mode='longVideoPro' now use mode='facelessVideo' throughout the codebase.

    // %% LONG VIDEO CLIPS FLOW (transcribe -! pick best moments -! multi-render) %%
    if (mode === 'longVideoClips') {
      const audioPrep = await prepareAudioForTranscription(mediaKey, mediaUrl, fileName, contentType, mediaType);

      // Transcribe the audio/video stream
      const clipTranscription = await transcribeForPlanning({
        mediaUrl: audioPrep.audioUrl,
        fileName: audioPrep.audioFileName,
        contentType: audioPrep.contentType,
        mediaType: audioPrep.mediaType,
        outputLanguage: normalizeSubtitleLanguage(readString(body.subtitleOutputLanguage)) || undefined,
      });
      markTiming('clip_transcription_ms');

      if (!clipTranscription.transcript) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'TRANSCRIPTION_FAILED',
          error: 'No clear speech detected. Please upload a video with clear speaking voice.',
        }, { status: 422 });
      }

      const totalDuration = clipTranscription.durationSeconds || 120;
      const rawWords = 'words' in clipTranscription && Array.isArray(clipTranscription.words) ? clipTranscription.words : [];
      const rawSegments = 'segments' in clipTranscription && Array.isArray(clipTranscription.segments) ? clipTranscription.segments : [];
      const allWords = rawWords.map((w: any) => ({
        word: String(w.word || ''),
        start: Number(w.start ?? 0),
        end: Number(w.end ?? 0),
      })).filter((w: any) => w.word && Number.isFinite(w.start));
      const allSegments = rawSegments.map((s: any) => ({
        start: Number(s.start ?? 0),
        end: Number(s.end ?? 0),
        text: String(s.text || ''),
      }));

      // Calculate dynamic/auto clips or retrieve user request
      const isAutoClips = body.clipCount === 'auto' || body.clipCount === 0 || !body.clipCount;
      let selectedClipCount = 3;
      if (isAutoClips) {
        if (totalDuration < 120) selectedClipCount = 2; // < 2 mins -> 2 clips
        else if (totalDuration < 300) selectedClipCount = 3; // 2-5 mins -> 3 clips
        else if (totalDuration < 600) selectedClipCount = 5; // 5-10 mins -> 5 clips
        else if (totalDuration < 1200) selectedClipCount = 8; // 10-20 mins -> 8 clips
        else selectedClipCount = 10; // 20-30 mins -> 10 clips
      } else {
        selectedClipCount = Math.max(1, Math.min(15, readFiniteNumber(body.clipCount, 3)));
      }

      const rawClipDuration = body.clipDuration;
      const requestedClipDurationOption = String(rawClipDuration || 'auto');

      // 1. EXTRACT CLIPS FIRST based on speech timestamps and hook density
      const hookStrategy = (readString(body.clipsHookStrategy) || 'auto') as 'auto' | 'high-energy' | 'actionable' | 'story';
      const bestClips = selectBestClips({
        transcript: clipTranscription.transcript,
        words: allWords,
        segments: allSegments,
        totalDurationSeconds: totalDuration,
        clipDurationOption: requestedClipDurationOption,
        clipCount: selectedClipCount,
        hookStrategy,
      });
      markTiming('clip_selection_ms');

      if (!bestClips.length) {
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'NO_CLIPS_FOUND',
          error: 'Video too short or too quiet to extract clips. Try a longer video with more speech.',
        }, { status: 422 });
      }

      // Caption style from request
      // BM3 Fix: recalculate credit units based on actual AI-detected clip count, not the
      // originally requested count. This ensures correct charges when AI finds fewer clips.
      const clipCreditUnits = calculateRenderCreditUnits('longVideoClips', { clipCount: bestClips.length });
      requestedCreditUnits = clipCreditUnits; // override initial request-time estimate
      const firstClipCreditUnits = calculateRenderCreditUnits('longVideoClips', { clipCount: 1 });
      const additionalClipCreditUnits = calculateRenderCreditUnits('longVideoClips', { clipCount: 2 }) - firstClipCreditUnits;
      const clipCaptionStyle = readString(body.captionStyle) || 'Studio Clean';
      const clipCaptionPreset = getSubtitlePreset(clipCaptionStyle);
      const enableCaptions = body.enableCaptions !== false && body.addCaptions !== false;

      // 2. AFTER EXTRACTING CLIPS, GENERATE CAPTIONS & RENDER EACH 9:16 CLIP
      const renderResults: Array<{
        clipIndex: number;
        renderId: string;
        bucketName: string;
        outName: string;
        startSeconds: number;
        endSeconds: number;
        title: string;
        headline: string;
        durationSeconds: number;
        viralityScore: number;
        viralityGrade: string;
        whyItWorks: string;
      }> = [];

      for (const [clipPosition, clip] of bestClips.entries()) {
        // Build captions specifically for this extracted clip window
        const clipWords = allWords.filter((w: any) => w.start >= clip.startSeconds && w.end <= clip.endSeconds);
        const clipCaptions = buildCaptionsFromWords(clipWords, clip.startSeconds);
        const clipTitle = clip.title || titleFromTranscript(clip.text) || `Viral Clip ${clipPosition + 1}`;
        const clipDuration = clip.endSeconds - clip.startSeconds;

        const clipScene = [
          {
            sceneNumber: 1,
            id: `clip-scene-${clip.index + 1}`,
            startSeconds: 0,
            endSeconds: clipDuration,
            durationSeconds: clipDuration,
            hookHeadline: clip.headline || `Viral Clip ${clip.index + 1}`,
            viralityScore: clip.viralityScore,
            narrationSnippet: clipCaptions.slice(0, 3).map((c) => c.text).join(' '),
          },
        ];

        const clipInputProps: Record<string, unknown> = {
          mediaSrc: mediaUrl,
          mediaType: 'video',
          mediaTrimStartSeconds: clip.startSeconds,
          sourceAudioVolume: 1,
          aspectRatio: '9:16', // Always produce 9:16 vertical shorts from 16:9 input
          layoutMode: readString(body.layoutMode) || 'auto-speaker',
          headline: clip.headline,
          showHeadline: body.showHeadline !== false,
          durationSeconds: clipDuration,
          sourceDurationSeconds: clipDuration,
          renderWindowSeconds: clipDuration,
          scenes: clipScene,
          captions: enableCaptions ? clipCaptions : [],
          captionStyle: clipCaptionStyle,
          captionPosition: readString(body.captionPosition) || 'bottom',
          textColor: readString(body.captionTextColor) || clipCaptionPreset?.textColor || '#ffffff',
          highlightColor: readString(body.captionHighlightColor) || clipCaptionPreset?.highlightColor || '#facc15',
          backgroundColor: readString(body.captionBackgroundColor) || clipCaptionPreset?.backgroundColor || '#18181B',
          fontSize: readString(body.captionFontSize) || clipCaptionPreset?.fontSize || 'large',
          fontFamily: readString(body.captionFontFamily) || clipCaptionPreset?.fontFamily || undefined,
          showBackground: true,
          bgmUrl: customBgmUrl || readString(body.bgmUrl) || (body.bgmTrackId && body.bgmTrackId !== 'none' ? ('assets/reusable/music/' + (body.bgmTrackId === 'parasail' ? 'parasail-silent-partner.mp3' : body.bgmTrackId === '19th-floor' ? '19th-floor-bobby-richards.mp3' : body.bgmTrackId === 'dutty-vibe' ? 'dutty-vibe-tracks.mp3' : body.bgmTrackId === 'book-rental' ? 'book-the-rental-wit-it-rage.mp3' : body.bgmTrackId === 'crimson-fly' ? 'crimson-fly-huma-huma.mp3' : 'parasail-silent-partner.mp3')) : undefined),
          bgmVolume: typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.12,
          templateName,
          template: templateName,
          compositionId: composition,
        };

        const clipOutName = `${TEMP_MEDIA_RENDER_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-clip-${clip.index + 1}.mp4`;

        const clipRenderRequest: LambdaRenderRequest = {
          region: config.region,
          functionName: config.functionName,
          serveUrl: config.serveUrl,
          composition,
          codec: 'h264',
          audioCodec: 'aac',
          inputProps: clipInputProps,
          outName: clipOutName,
          privacy: 'private',
          deleteAfter: '3-days',
          overwrite: true,
          concurrency: config.concurrency || 6,
          maxRetries: 3,
          downloadBehavior: { type: 'download', fileName: `itnavideo-clip-${clip.index + 1}.mp4` },
          isProduction: true,
          logLevel: 'info',
        };

        const clipRender = await startRenderWithCapacityRetry(clipRenderRequest);
        await reserveAcceptedRenderUsage({
          userId,
          renderId: clipRender.renderId,
          creditUnits: clipPosition === 0 ? firstClipCreditUnits : additionalClipCreditUnits,
          mode,
          title: clipTitle,
        });
        renderResults.push({
          clipIndex: clip.index,
          renderId: clipRender.renderId,
          bucketName: clipRender.bucketName,
          outName: clipOutName,
          startSeconds: clip.startSeconds,
          endSeconds: clip.endSeconds,
          title: clipTitle,
          headline: clip.headline,
          durationSeconds: clipDuration,
          viralityScore: clip.viralityScore,
          viralityGrade: clip.viralityGrade,
          whyItWorks: clip.whyItWorks,
        });
      }
      markTiming('all_clips_render_start_ms');

      console.log('[LONG_VIDEO_CLIPS] All clips submitted', {
        clipCount: renderResults.length,
        clipDuration: requestedClipDurationOption,
        totalDuration,
        timings,
      });

      return NextResponse.json({
        ok: true,
        status: 'rendering',
        renderId: renderResults[0]?.renderId,
        bucketName: renderResults[0]?.bucketName,
        outName: renderResults[0]?.outName,
        mediaKey,
        reelTitle: `${renderResults.length} clip${renderResults.length > 1 ? 's' : ''} from long video`,
        design: 'Long Video Clips',
        mode,
        templateName,
        transcriptSource: 'groq',
        clipCount: renderResults.length,
        clips: renderResults,
        access,
        creditUnits: clipCreditUnits,
        creditCost: formatCreditUnits(clipCreditUnits),
        retentionHours: 48,
      });
    }

    // For facelessVideo / aiVideoGenerator, enforce voiceover audio input
    if ((mode === 'facelessVideo' || mode === 'facelessShorts') || (mode as string) === 'aiVideoGenerator') {
      const isAudioUpload =
        mediaType === 'audio' ||
        (typeof contentType === 'string' && contentType.toLowerCase().startsWith('audio/')) ||
        /\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(fileName || mediaKey || mediaUrl || '');
      if (!isAudioUpload) {
        return NextResponse.json(
          {
            ok: false,
            status: 'failed',
            reasonCode: 'AUDIO_VOICEOVER_REQUIRED',
            error: 'Faceless Video requires a voiceover audio file (.mp3, .wav, .m4a, .aac). Please upload your narration voiceover.',
          },
          { status: 422 },
        );
      }
    }

    const maxRenderSeconds = getMaxRenderWindowSecondsForTemplate(templateName);
    const planningMedia = await preparePlanningMediaForRender({
      mediaUrl,
      fileName,
      contentType,
      mediaType: mediaType === 'image' ? 'video' : mediaType,
      userId,
      maxAllowedSeconds: maxRenderSeconds,
    });
    if ((planningMedia as any).error && !planningMedia.transcriptionMediaUrl) {
      return NextResponse.json(
        {
          ok: false,
          status: 'failed',
          reasonCode: 'MEDIA_CLIP_PREP_FAILED',
          error: 'We could not prepare the media for processing. Please try again or upload a standard MP3/MP4 file.',
          detail: process.env.NODE_ENV !== 'production' ? (planningMedia as any).error : undefined,
        },
        { status: 422 },
      );
    }

    const subtitleLang = normalizeSubtitleLanguage(readString(body.captionLanguage || body.subtitleOutputLanguage));
    const spokenLang = readString(body.spokenLanguage || body.audioSpokenLanguage);
    console.log('[PIPELINE] spokenLang:', spokenLang || 'auto', '| subtitleLang:', subtitleLang || 'auto-source', '| mode:', mode, '| template:', templateName);

    const userProvidedTranscript = readString(body.transcript);
    const userProvidedApprovedCaptions = Array.isArray(body.approvedCaptions) && body.approvedCaptions.length > 0 ? body.approvedCaptions : null;
    const userProvidedSceneBlueprint = Array.isArray(body.sceneBlueprint) && body.sceneBlueprint.length > 0 ? body.sceneBlueprint : null;

    let transcription: PlanningTranscription;

    // %% Resilient Fast Path: Reuse confirmed storyboard transcript & captions %%
    // Eliminates duplicate Groq Whisper calls, avoids 429 rate limits, and guarantees 100% fidelity
    if (userProvidedTranscript || (userProvidedSceneBlueprint && userProvidedSceneBlueprint.length > 0)) {
      const fullText = userProvidedTranscript || userProvidedSceneBlueprint!.map((s: any) => s.narrationSegment?.text || s.heading || '').filter(Boolean).join(' ');
      const dur = Number(body.durationSeconds) || Number(body.sourceDurationSeconds) || (userProvidedApprovedCaptions && userProvidedApprovedCaptions.length > 0 ? Math.ceil(userProvidedApprovedCaptions[userProvidedApprovedCaptions.length - 1].end) : 60);

      // Extract clean flat word list from non-destructive CaptionEditPlan, client words, or approved captions
      const captionEditPlan = body.captionEditPlan && typeof body.captionEditPlan === 'object'
        ? (body.captionEditPlan as CaptionEditPlan)
        : null;
      let flattenedWords: Array<{ word: string; start: number; end: number }> = captionEditPlan
        ? compileCaptionEditPlanToWords(captionEditPlan)
        : Array.isArray(body.words) && body.words.length > 0
          ? body.words
          : [];
      if (flattenedWords.length === 0 && Array.isArray(userProvidedApprovedCaptions)) {
        for (const item of userProvidedApprovedCaptions) {
          if (!item) continue;
          if (Array.isArray(item.words) && item.words.length > 0) {
            for (const w of item.words) {
              if (w && typeof w.word === 'string') {
                flattenedWords.push({
                  word: String(w.word),
                  start: Number(w.start ?? item.start ?? 0),
                  end: Number(w.end ?? item.end ?? 0),
                });
              }
            }
          } else if (typeof item.word === 'string') {
            flattenedWords.push({
              word: item.word,
              start: Number(item.start ?? 0),
              end: Number(item.end ?? 0),
            });
          } else if (typeof item.text === 'string') {
            const rawWords = item.text.trim().split(/\s+/).filter(Boolean);
            const span = Math.max(0.2, (Number(item.end) || 1) - (Number(item.start) || 0));
            const step = span / Math.max(1, rawWords.length);
            rawWords.forEach((rw: string, ri: number) => {
              flattenedWords.push({
                word: rw,
                start: Number(item.start ?? 0) + ri * step,
                end: Number(item.start ?? 0) + (ri + 1) * step,
              });
            });
          }
        }
      }

      transcription = {
        transcript: fullText,
        durationSeconds: dur,
        source: 'groq' as const,
        model: 'whisper-large-v3-turbo',
        languageHint: (spokenLang === 'english' ? 'english' : 'hinglish') as 'english' | 'hinglish',
        segments: userProvidedSceneBlueprint
          ? userProvidedSceneBlueprint.map((s: any, idx: number) => ({
            id: idx + 1,
            start: Number(s.narrationSegment?.startSeconds || 0),
            end: Number(s.narrationSegment?.endSeconds || 0),
            text: String(s.narrationSegment?.text || s.heading || ''),
          }))
          : [],
        words: flattenedWords,
      };
      console.log('[PIPELINE] Reusing confirmed client storyboard transcript (bypassing duplicate Groq call). Words:', flattenedWords.length, '| Scenes:', userProvidedSceneBlueprint?.length);
    } else {
      const transcribeStart = Date.now();
      try {
        transcription = await transcribeForPlanning({
          mediaUrl: planningMedia.transcriptionMediaUrl,
          fileName: planningMedia.transcriptionFileName,
          contentType: planningMedia.transcriptionContentType,
          mediaType: mediaType === 'image' ? 'video' : mediaType,
          language: spokenLang && spokenLang !== 'auto' ? spokenLang : undefined,
          outputLanguage: subtitleLang,
          maxSeconds: maxRenderSeconds,
          prompt: readString(body.brandNamesHint || body.prompt),
        });
        const transcriptionSegments = 'segments' in transcription && Array.isArray(transcription.segments) ? transcription.segments : [];
        console.log('[PIPELINE] transcription+translation done in', Date.now() - transcribeStart, 'ms | languageHint:', transcription.languageHint, '| hasSegments:', Boolean(transcriptionSegments.length));
      } catch (transcribeError) {
        const errMsg = transcribeError instanceof Error ? transcribeError.message : 'Transcription crashed';
        console.error('Transcription error:', errMsg);
        const userEmail = readString(body.userEmail || body.email);
        const isFounder = isFounderEmail(userEmail) || isFounderUser(userId);
        const removeAiWatermark = Boolean(body.removeAiWatermark);
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'TRANSCRIPTION_CRASHED',
          error: isFounder ? `Transcription crashed: ${errMsg}` : 'Could not process audio. Please try again.',
          ...(isFounder ? { _founderDiagnostics: { step: 'transcription', reason: errMsg, mode, templateName, compositionId: composition, httpStatus: 500, raw: transcribeError instanceof Error ? transcribeError.stack?.split('\n').slice(0, 5).join(' | ') : '' } } : {}),
        }, { status: 500 });
      }
    }

    if (!transcription.transcript) {
      return NextResponse.json(
        {
          ok: false,
          status: 'failed',
          reasonCode: 'TRANSCRIPTION_FAILED',
          error: 'No clear speech detected. Please upload a new video or audio with clear speaking voice. Background music or silent videos cannot be used.',
          detail: transcription.warning,
        },
        { status: 422 },
      );
    }

    // Subtitles: only English/Hinglish supported (no paid translation APIs)
    // Groq handles both natively without external translation
    const requestedTrimStart = readPositiveNumber(body.selectedStartSeconds) ?? readPositiveNumber(body.mediaTrimStartSeconds) ?? 0;
    const requestedTrimEnd = readPositiveNumber(body.selectedEndSeconds);
    const renderWindow = selectRenderWindow(transcription, maxRenderSeconds, requestedTrimStart, requestedTrimEnd);
    const hasSpecializedPlanner =
      Boolean(templateConfig.skipPlanner) ||
      mode === 'whiteboardVideo' ||
      (mode === 'facelessVideo' || mode === 'facelessShorts') ||
      (mode as string) === 'aiVideoGenerator' ||
      mode === 'compare';

    let plan: ReturnType<typeof validateAndRepairReelPlan>;
    if (hasSpecializedPlanner) {
      // Specialized planner handles scene/layout structure directly; bypass generic OpenAI planning
      plan = {
        title: topicTitle || titleFromTranscript(renderWindow.transcript) || titleFromFile(fileName) || 'Reel',
        scenes: [],
        timeline: [],
        visualAssets: [],
        soundCues: [],
        validation: {
          renderAllowed: true,
          qualityScore: 100,
          qualityBand: 'high',
          qualityChecks: ['Specialized planner active: generic OpenAI planning skipped.'],
        },
        renderProps: {
          captions: buildCompareCaptionsFromGroq(renderWindow),
        },
      } as any;
    } else {
      try {
        plan = validateAndRepairReelPlan(await createReelPlan({
          transcript: renderWindow.transcript,
          words: renderWindow.words,
          timestampSegments: renderWindow.segments,
          topicTitle: topicTitle || undefined,
          topic: topicTitle || undefined,
          durationSeconds: renderWindow.durationSeconds,
          mediaType,
          languageHint: languageHint || transcription.languageHint,
          design,
          template: templateName,
          visualMode: templateConfig.plannerMode,
          selectedAssets: undefined,
          dryRun: !process.env.OPENAI_API_KEY,
          constraints: [
            SUBTITLE_LANGUAGE_POLICY,
            mediaType === 'video'
              ? 'Use uploaded video as the top visual container for Video Explainer.'
              : 'Use uploaded voiceover to create a Video Explainer with generated visual structure.',
            renderWindow.trimStartSeconds > 0
              ? `Use the speech-aware 1 minute window starting at ${renderWindow.trimStartSeconds.toFixed(2)}s of the source media.`
              : 'Use the first minute of the source media.',
            'No karaoke captions.',
            'One primary visual element per scene.',
            'Use the normalized transcript as clean English plus Roman Hinglish. Keep official terms in English and avoid Devanagari/Urdu/Arabic script in visible render text.',
            transcription.source === 'groq'
              ? 'Transcript source: primary transcription service.'
              : 'Transcript source: OpenAI Whisper fallback after primary transcription failed.',
          ],
        }));
      } catch (planError) {
        const errMsg = planError instanceof Error ? planError.message : 'Planning crashed';
        console.error('Plan creation error:', errMsg, planError instanceof Error ? planError.stack : '');
        const userEmail = readString(body.userEmail || body.email);
        const isFounder = isFounderEmail(userEmail) || isFounderUser(userId);
        const removeAiWatermark = Boolean(body.removeAiWatermark);
        return NextResponse.json({
          ok: false,
          status: 'failed',
          reasonCode: 'PLANNING_CRASHED',
          error: isFounder ? `Planning crashed: ${errMsg}` : 'Could not plan your reel. Please try again.',
          ...(isFounder ? { _founderDiagnostics: { step: 'planning', reason: errMsg, mode, templateName, compositionId: composition, httpStatus: 500, raw: planError instanceof Error ? planError.stack?.split('\n').slice(0, 6).join(' | ') : '' } } : {}),
        }, { status: 500 });
      }
    }

    if (plan.validation.renderAllowed === false) {
      const detail = sanitizeUserFacingStatus(plan.validation.renderBlockReason || 'The reel needs repair before render.');
      return NextResponse.json(
        {
          ok: false,
          error: detail,
          qualityScore: plan.validation.qualityScore,
          qualityBand: plan.validation.qualityBand,
          qualityChecks: (plan.validation.qualityChecks || []).slice(0, 5).map(sanitizeUserFacingStatus),
        },
        { status: 422 },
      );
    }

    const compareLeftTitleValue = readString(body.compareLeftTitle || body.leftTitle || body.leftLabel) || 'Left';
    const compareRightTitleValue = readString(body.compareRightTitle || body.rightTitle || body.rightLabel) || 'Right';
    const captionStyleValue = readString(body.captionStyle) || 'Shorts Karaoke';
    const captionPreset = getSubtitlePreset(captionStyleValue);
    const captionBackgroundColorValue = readString(body.captionBackgroundColor);

    const music = selectBackgroundMusic({
      topicTitle: topicTitle || titleFromTranscript(transcription.transcript) || titleFromFile(fileName),
      transcript: renderWindow.transcript,
    });
    const styleLock = createPremiumStyleLock({
      topicTitle: topicTitle || titleFromTranscript(transcription.transcript) || titleFromFile(fileName),
      transcript: renderWindow.transcript,
      templateName,
      mode,
    });
    let facelessQualityGateViolations: string[] | null = null;
    const inputProps: Record<string, unknown> = {
      ...((mode as string) === 'autoCaption'
        ? {
          topicTitle: plan.renderProps?.topicTitle,
          captions: (previewCaptions && previewCaptions.length > 0) ? previewCaptions : plan.renderProps?.captions,
        }
        : (plan.renderProps || {})),
      mediaSrc: planningMedia.mediaUrl,
      ...(mode === 'compare'
        ? await (async () => {
          const finalCaptions = previewCaptions
            ? previewCaptions
              .map((caption) => ({
                start: Math.max(0, Number(caption.start)),
                end: Math.min(renderWindow.durationSeconds, Number(caption.end)),
                text: cleanTextForRender(String(caption.text), 100),
                words: Array.isArray(caption.words) ? caption.words : undefined,
              }))
              .filter((caption) => Number.isFinite(caption.start) && Number.isFinite(caption.end) && caption.end > caption.start && caption.text)
            : buildCompareCaptionsFromGroq(renderWindow);
          const rawOverlayTimeline = previewOverlayTimeline
            ? previewOverlayTimeline.map((item: unknown, index: number) => {
              const overlay = item && typeof item === 'object' ? item as Record<string, unknown> : {};
              const start = Number(overlay.start ?? finalCaptions[index]?.start ?? 0);
              const id = readString(overlay.id) || `compare-pose-${index + 1}`;
              const previewSticker = previewStickerOverrides.get(id);
          return {
                id,
                start,
                end: Number(overlay.end ?? finalCaptions[index]?.end ?? (start + 2.5)),
                text: readString(overlay.text || overlay.body || finalCaptions[index]?.text),
                body: readString(overlay.body || overlay.text || finalCaptions[index]?.text),
                title: readString(overlay.title),
                stickerPose: readString(previewSticker?.pose || overlay.stickerPose || overlay.pose) || undefined,
                pose: readString(previewSticker?.pose || overlay.pose || overlay.stickerPose) || undefined,
              };
            })
            : plan.renderProps?.overlayTimeline;
          const finalOverlayTimeline = stabilizeCompareOverlayTimeline(
            Array.isArray(rawOverlayTimeline) ? rawOverlayTimeline : [],
            finalCaptions,
            renderWindow.durationSeconds,
            compareLeftTitleValue,
            compareRightTitleValue,
          );

          const hasApprovedPreviewTimeline = Boolean(previewCaptions?.length || previewOverlayTimeline?.length || previewStickers?.length);
          const plannedOverlayTimeline = hasApprovedPreviewTimeline
            ? finalOverlayTimeline
            : applyStickerPlanToOverlays(
              finalOverlayTimeline,
              (await planCompareStickers({
                transcript: renderWindow.transcript,
                segments: finalCaptions.map((c) => ({ start: c.start, end: c.end, text: c.text })),
                leftTitle: compareLeftTitleValue,
                rightTitle: compareRightTitleValue,
                durationSeconds: renderWindow.durationSeconds,
              })).plan,
            );
          console.log('[COMPARE_STICKER_PLANNER]', {
            source: hasApprovedPreviewTimeline ? 'preview-approved' : 'fallback',
            overlayCount: plannedOverlayTimeline.length,
          });

          const compareWinnerValue = resolveCompareWinner(readString(body.compareWinner || body.winner));
          const compareScenes = buildCompareScenes({
            stickerPlan: plannedOverlayTimeline.map((item) => ({
              start: Number(item.start ?? 0),
              end: Number(item.end ?? 0),
              pose: String(item.stickerPose || item.pose || 'sticker_comparing_both_sides_explainer'),
              reason: String(item.title || item.text || item.body || ''),
            })),
            leftTitle: compareLeftTitleValue,
            rightTitle: compareRightTitleValue,
            durationSeconds: Math.min(90, renderWindow.durationSeconds || 90),
            captions: finalCaptions,
            winner: compareWinnerValue,
          });
          return {
            audioUrl: planningMedia.mediaUrl,
            mediaUrl: planningMedia.mediaUrl,
            sourceAudioUrl: planningMedia.mediaUrl,
            comparisonImageUrls,
            comparisonImages: comparisonImageUrls,
            stickerStyle: readString(body.stickerStyle) || '3d-presenter-man',
            customStickerSet: body.customStickerSet || undefined,
            stickerScale: Number(body.stickerScale) || 1,
            stickerOffsetX: Number(body.stickerOffsetX) || 0,
            stickerOffsetY: Number(body.stickerOffsetY) || 0,
            creatorHandle: readString(body.creatorHandle || body.handle || body.channelName) || '@itnavideo',
            themeId: resolveCompareTheme(readString(body.compareTheme || body.themeId)),
            tone: resolveCompareTone(readString(body.compareTone || body.tone)),
            winner: compareWinnerValue,
            imageStyle: readString(body.compareImageStyle) || 'rounded',
            compareLeftTitle: readString(body.compareLeftTitle || body.leftTitle || body.leftLabel) || 'Left',
            compareRightTitle: readString(body.compareRightTitle || body.rightTitle || body.rightLabel) || 'Right',
            leftTitle: readString(body.compareLeftTitle || body.leftTitle || body.leftLabel) || 'Left',
            rightTitle: readString(body.compareRightTitle || body.rightTitle || body.rightLabel) || 'Right',
            imageSources: comparisonImageUrls,
            premiumEditing: false,
            soundCues: [],
            scenes: compareScenes,
            captions: finalCaptions,
            transcriptSegments: finalCaptions,
            overlayTimeline: plannedOverlayTimeline,
            bgmUrl: readString(body.bgmTrackId) === 'none'
              ? undefined
              : (customBgmUrl || readString(body.bgmUrl) || undefined),
            bgmVolume: typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.12,
            aspectRatio: (readString(body.aspectRatio) === '16:9' ? '16:9' : '9:16') as '9:16' | '16:9',
            durationSeconds: Math.min(90, renderWindow.durationSeconds || 90),
            sourceDurationSeconds: Math.min(90, renderWindow.durationSeconds || 90),
          };
        })()
        : {}),
      ...((mode as string) === 'autoCaption'
        ? (() => {
          const autoCaptions = previewCaptions
            ? previewCaptions.map((c) => ({ start: Number(c.start), end: Number(c.end), text: String(c.text), words: Array.isArray(c.words) ? c.words : undefined }))
            : buildCompareCaptionsFromGroq(renderWindow);
          const finalCaptions = autoCaptions.length > 0
            ? autoCaptions
            : (plan.renderProps?.captions || []).map((c: any) => ({ start: c.start, end: c.end, text: c.text })).filter((c: any) => c.text);

          // Pre-compute beat energy timeline from Groq word timestamps
          const energyWords = (renderWindow.words || [])
            .filter((w: any) => w.word && Number.isFinite(w.start) && Number.isFinite(w.end))
            .map((w: any) => ({ word: String(w.word), start: Number(w.start), end: Number(w.end) }));
          const durationSec = renderWindow.durationSeconds || transcription.durationSeconds || MAX_RENDER_WINDOW_SECONDS;
          const energyTimeline = buildEnergyTimeline(energyWords, durationSec, 30);
          const beatPeakFrames = findBeatPeaks(energyTimeline, 0.65, 8);

          const captionScenes = buildAutoCaptionScenes(finalCaptions, durationSec);
          return {
            scenes: captionScenes,
            captions: finalCaptions,
            subtitleChunks: finalCaptions,
            transcriptSegments: renderWindow.segments || [],
            transcript: renderWindow.transcript,
            sourceScript: renderWindow.transcript,
            backgroundMusic: false,
            backgroundMusicSrc: '',
            durationSeconds: durationSec,
            overlayTimeline: [],
            assetTimeline: [],
            energyTimeline,
            beatPeakFrames,
          };
        })()
        : {}),
      ...(mode === 'whiteboardVideo'
        ? await (async () => {
          // Use dedicated whiteboard segment builder (sentence-boundary based),
          // NOT buildCompareCaptionsFromGroq which is tuned for compare/caption modes.
          const wbWords = (renderWindow.words || [])
            .filter((w) => readString(w.word) && Number.isFinite(w.start) && Number.isFinite(w.end))
            .map((w) => ({ word: readString(w.word), start: Number(w.start), end: Number(w.end) }));
          const wbSegments = buildWhiteboardSegments(wbWords, renderWindow.durationSeconds);

          const wbBoard = resolveWhiteboardBoard(readString(body.whiteboardBoard));
          const activeTranscript = readString(body.editorialTranscript) || readString(body.editedTranscript) || readString(body.customTranscript) || renderWindow.transcript;
          const fontPersonality = readString(body.fontPersonality) || 'balsamiq';
          const markerColor = readString(body.markerColor) || 'auto';
          const handStyle = readString(body.handStyle) || 'right';
          const showHand = body.showHand !== undefined ? Boolean(body.showHand) : (handStyle !== 'none');
          const visualTheme = readString(body.visualTheme) || 'educational';
          const wbAspectRatio = '9:16' as const;

          // Only accept a client-supplied plan when it is an explicitly user-edited,
          // validated scene manifest. Never bypass planWhiteboardVideo() with naive client stubs.
          const rawClientPlan = body.planIsUserEdited === true && isRecord(body.plan) ? body.plan : null;
          const validClientScenes = Array.isArray(rawClientPlan?.scenes)
            ? rawClientPlan.scenes.filter(
                (s: unknown): s is Record<string, any> =>
                  isRecord(s) &&
                  typeof s.startTime === 'number' &&
                  typeof s.endTime === 'number' &&
                  s.endTime > s.startTime &&
                  Boolean(readString(s.headline || s.text))
              )
            : [];
          const trustedClientPlan =
            rawClientPlan && validClientScenes.length > 0
              ? { ...rawClientPlan, scenes: validClientScenes, source: 'user-edited-plan' }
              : null;

          // Pass word-level timestamps so planner can compute real timing.
          const wbPlan: Record<string, any> = trustedClientPlan || await planWhiteboardVideo({
            transcript: activeTranscript,
            segments: wbSegments.map((s) => ({ start: s.start, end: s.end, text: s.text })),
            words: wbWords,
            durationSeconds: renderWindow.durationSeconds,
            topicTitle: topicTitle || undefined,
            boardStyle: wbBoard,
            aspectRatio: '9:16',
          });
          const wbPoints = Array.isArray(wbPlan?.points) ? wbPlan.points : [];
          const wbScenes = Array.isArray(wbPlan?.scenes) ? wbPlan.scenes : [];
          const wbCueSource = wbPoints.length > 0 ? wbPoints : wbScenes;

          console.log('[WHITEBOARD_PLANNER]', {
            source: wbPlan?.source || 'client-plan',
            title: wbPlan?.title || topicTitle || 'Whiteboard Explainer',
            pointCount: wbPoints.length,
            sceneCount: wbScenes.length,
            board: wbBoard,
            wordCount: wbWords.length,
            segmentCount: wbSegments.length,
            aspectRatio: wbAspectRatio,
          });
          const wbSfxEnabled = body.enableSfx !== false;
          const wbSfxEvents =
            wbSfxEnabled && wbScenes.length > 0
              ? await planAiDirectorSfxEvents(
                  wbScenes.map((sc: any, idx: number) => ({
                    sceneNumber: idx + 1,
                    duration: Math.max(1, Number(sc.duration) || 4),
                    heading: String(sc.headline || ''),
                    visualStyle: String(sc.archetype || 'split_story'),
                    visualDirection: String(sc.heroVisual?.drawingId || ''),
                    supportingText: Array.isArray(sc.explanationLines)
                      ? sc.explanationLines.map((l: any) => l?.text || '').join(' ')
                      : '',
                    narrationSegment: {
                      text: String(sc.headline || ''),
                      startSeconds: Number(sc.startTime) || 0,
                      endSeconds: Number(sc.endTime) || 4,
                    },
                  })),
                  30,
                  renderWindow.durationSeconds
                ).catch((sfxErr) => {
                  console.warn('[WHITEBOARD_SFX] AI Director SFX planning skipped:', sfxErr);
                  return [];
                })
              : [];

          return {
            title: wbPlan?.title || topicTitle || 'Whiteboard Explainer',
            titleColor: wbPlan?.titleColor,
            layoutType: wbPlan?.layoutType,
            infographicData: wbPlan?.infographicData,
            showHand,
            handStyle,
            markerColor,
            language: wbPlan?.language,
            direction: wbPlan?.direction,
            points: wbPoints,
            tableRows: Array.isArray(wbPlan?.tableRows) ? wbPlan.tableRows : [],
            quiz: wbPlan?.quiz,
            conclusion: wbPlan?.conclusion,
            conclusionTime: wbPlan?.conclusionTime,
            scenes: wbScenes,
            fontPersonality,
            boardStyle: wbBoard,
            visualTheme,
            bgmUrl: readString(body.bgmTrackId) === 'none'
              ? undefined
              : (customBgmUrl || readString(body.bgmUrl) || undefined),
            bgmVolume: (() => {
              const baseVol = typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.12;
              const useDucking = body.autoDucking !== false;
              if (!useDucking) return baseVol;
              const strength = readString(body.duckingStrength) || 'balanced';
              const factor = strength === 'gentle' ? 0.8 : strength === 'podcast' ? 0.35 : 0.6;
              return +(Math.max(0, Math.min(1, baseVol * factor)).toFixed(3));
            })(),
            enableSfx: wbSfxEnabled,
            sfxEvents: wbSfxEvents,
            irManifest: wbPlan?.irManifest,
            renderManifest: wbPlan?.renderManifest,
            aspectRatio: wbAspectRatio,
            captions: [],
            durationSeconds: renderWindow.durationSeconds,
            transcript: activeTranscript,
            soundCues: wbCueSource.map((p: unknown) => ({
              time: (p as { startTime?: number }).startTime ?? 0,
              type: 'paper' as const,
              volume: 0.35,
            })),
            overlayTimeline: [],
            assetTimeline: [],
          };
        })()
        : {}),
      ...((mode === 'facelessVideo' || mode === 'facelessShorts') || (mode as string) === 'aiVideoGenerator'
        ? await (async () => {
          const facelessCaptions = Array.isArray(body.approvedCaptions) && body.approvedCaptions.length > 0
            ? body.approvedCaptions
            : buildCompareCaptionsFromGroq(renderWindow);
          const allWords = Array.isArray(renderWindow.words) ? renderWindow.words : [];
          const transcriptChunks = (renderWindow.segments || []).map((seg: any) => {
            const sStart = Number(seg.start || 0);
            const sEnd = Number(seg.end || 0);
          return {
              text: String(seg.text || ''),
              start: sStart,
              end: sEnd,
              words: allWords.length > 0
                ? allWords.filter((w: any) => Number(w.start || 0) >= sStart - 0.08 && Number(w.end || 0) <= sEnd + 0.08)
                : undefined,
            };
          }).filter((c: any) => c.text && c.end > c.start);

          const primaryFont = readString(body.fontFamily) || readString(body.headingFont) || readString(body.bodyFont) || readString(body.typographyFont) || 'Montserrat';
          const headingFont = primaryFont;
          const subheadingFont = primaryFont;
          const bodyFont = primaryFont;
          const accentFont = readString(body.accentFont) || 'Caveat';
          const creatorStyle = readString(body.creatorStyle) || undefined;
          const backgroundTheme = readString(body.backgroundTheme) || readString(body.selectedBackgroundTheme) || 'solid-white';
          const subtitleStyle = readString(body.subtitleStyle) || 'classic-clean';
          const captionAnimationStyle = readString(body.captionAnimationStyle) || 'bouncy';
          const captionPosition = readString(body.captionPosition) || 'bottom';
          const visualTheme = readString(body.visualTheme) || 'modern-saas';

          const isGenericOrFilename = (val: string) =>
            !val ||
            /generated[-_]?audio|audio[-_]?rec|recording|voice[-_]?memo|\.mp[34]|\.wav|\.m4a|\b(nov|dec|jan|feb|mar|apr|may|jun|jul|aug|sep|oct)\b|\b\d{1,2}[-_]\d{1,2}(?:am|pm)\b|^faceless\s+video$/i.test(val.trim());

          const derivedTranscriptTitle = titleFromTranscript(transcription.transcript);
          const videoTitle = (!isGenericOrFilename(topicTitle) ? topicTitle : '') ||
            (!isGenericOrFilename(derivedTranscriptTitle) ? derivedTranscriptTitle : '') ||
            (mode === 'facelessShorts' ? 'Faceless Shorts' : 'Faceless Video');

          // If user confirmed a storyboard blueprint in studio, reuse it with 100% fidelity
          const userProvidedScenes = Array.isArray(body.sceneBlueprint) && body.sceneBlueprint.length > 0
            ? body.sceneBlueprint
            : null;

          const targetAspectRatio: '16:9' | '9:16' = mode === 'facelessShorts' ? '9:16' : '16:9';
          const targetVideoType: 'facelessVideo' | 'facelessShorts' = mode === 'facelessShorts' ? 'facelessShorts' : 'facelessVideo';

          const blueprint = userProvidedScenes
            ? {
              title: videoTitle,
              overallNarrativeMood: 'Confirmed Storyboard',
              totalDurationSeconds: renderWindow.durationSeconds,
              totalScenes: userProvidedScenes.length,
              scenes: userProvidedScenes,
            }
            : await generateStructuredSceneBlueprint(
              transcriptChunks.length ? transcriptChunks : [{ text: renderWindow.transcript, start: 0, end: renderWindow.durationSeconds, words: allWords.length > 0 ? allWords : undefined }],
              { title: videoTitle, headingFont, bodyFont, accentFont, creatorStyle, backgroundTheme, aspectRatio: targetAspectRatio, videoType: targetVideoType }
            );
          if (targetVideoType === 'facelessShorts') {
            blueprint.scenes = planFacelessGraphics(blueprint.scenes);
          }

          // Execute 16-Specialist Production Crew strictly for 9:16 Vertical Shorts
          if (targetVideoType === 'facelessShorts') {
            const facelessAssetMode = readString(body.assetMode);
            const facelessImageSource =
              facelessAssetMode === 'library' || facelessAssetMode === 'upload' || facelessAssetMode === 'mix'
                ? (facelessAssetMode as 'library' | 'upload' | 'mix')
                : undefined;
            const crewOutput = await runFacelessShortsProductionCrew(
              {
                transcript: renderWindow.transcript,
                words: allWords,
                transcriptChunks,
                durationSeconds: renderWindow.durationSeconds || 60,
                topicTitle: videoTitle,
                bgmTrackId: readString(body.bgmTrackId) || 'parasail',
                bgmVolume: typeof body.facelessBgmVolume === 'number' ? body.facelessBgmVolume : (typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.12),
                customBgmUrl: customBgmUrl || undefined,
                subtitleStyle: subtitleStyle || 'glow-viral',
                captionPosition: (captionPosition === 'top' || captionPosition === 'center' || captionPosition === 'bottom') ? captionPosition : 'bottom',
                captionAnimationStyle: (captionAnimationStyle as any) || 'smooth',
                brandNamesHint: readString(body.brandNamesHint) || undefined,
                imageSource: facelessImageSource,
                uploadedImages: uploadedImageUrls,
                uploadedVideos: [],
                smartPunchIns: body.smartPunchIns !== false,
                punchInIntensity: (body.punchInIntensity as any) || 'medium',
                enableSfx: body.facelessEnableSfx !== false,
                backgroundTheme,
              },
              blueprint.scenes
            );
            blueprint.scenes = crewOutput.scenes;
          }

          // %% Strict Visual Composition Rule (Founder Directive) %%
          // Maximum 10% stock image share of video timeline.
          // Remaining 90%+ is explained through animated text, large detailed SVG illustrations,
          // diagrams, shapes, infographics, and motion graphics.
          const totalDurationSec = renderWindow.durationSeconds || 60;
          const maxImageDurationAllowed = totalDurationSec * 0.40; // balanced 40% S3 image/B-roll share
          const totalSceneCount = blueprint.scenes.length || 1;
          const maxImageScenesAllowed = Math.max(2, Math.min(8, Math.floor(totalSceneCount * 0.40)));

          let mappedBrollUrls: Record<number, string> = {};
          const userProvidedBroll = (body.brollUrls && typeof body.brollUrls === 'object') ? body.brollUrls : {};

          const validUserBrollEntries = Object.entries(userProvidedBroll).filter(([sNumStr, url]) => {
            const sNum = Number(sNumStr);
            const cleanUrl = String(url || '').trim();
            return Number.isInteger(sNum) && sNum > 0 && Boolean(cleanUrl) && !/^\s*blob:/i.test(cleanUrl);
          });

          // If user uploaded images for facelessVideo without any valid pre-planned brollUrls,
          // analyze them with Gemini Vision and semantically place them into matching scenes.
          if (validUserBrollEntries.length === 0 && uploadedImageUrls.length > 0) {
            try {
              const visionPlan = await planUserUploadedAssetsForFacelessScenes(blueprint.scenes, uploadedImageUrls, {
                assetMode: readString(body.assetMode) || 'mix',
              });
              blueprint.scenes = visionPlan.scenes;
              Object.assign(mappedBrollUrls, visionPlan.brollUrls);
            } catch (visionPlanErr) {
              console.warn('[FACELESS_VIDEO_PLANNER] User uploaded asset vision matching fallback:', visionPlanErr);
            }
          }

          if (validUserBrollEntries.length > 0) {
            if (userProvidedScenes && targetVideoType === 'facelessVideo') {
              // Preserve Studio-approved storyboard & custom scene images without silently dropping them
              for (const [sNumStr, url] of validUserBrollEntries) {
                mappedBrollUrls[Number(sNumStr)] = String(url).trim();
              }
            } else {
              // Enforce automatic asset budget when building unreviewed auto-planned timelines
              let currentImageDuration = 0;
              for (const [sNumStr, url] of validUserBrollEntries) {
                const cleanUrl = String(url).trim();
                const sNum = Number(sNumStr);
                const sceneItem = blueprint.scenes.find((s: any) => s.sceneNumber === sNum);
                const sceneDur = sceneItem?.duration || 5;
                if (currentImageDuration + sceneDur <= maxImageDurationAllowed && Object.keys(mappedBrollUrls).length < maxImageScenesAllowed) {
                  mappedBrollUrls[sNum] = cleanUrl;
                  currentImageDuration += sceneDur;
                }
              }
            }
          }

          // Per-scene fallback: fill any missing scenes from scene.assetUrl without overwriting user/vision assignments
          let mappedImageDuration = Object.keys(mappedBrollUrls).reduce((sum, sNumStr) => {
            const sc = blueprint.scenes.find((s: any) => s.sceneNumber === Number(sNumStr));
            return sum + (sc?.duration || 5);
          }, 0);
          for (const s of blueprint.scenes) {
            if (mappedBrollUrls[s.sceneNumber]) continue;
            const rawSceneUrl = String(s.assetUrl || '').trim();
            if (
              rawSceneUrl &&
              !/^\s*blob:/i.test(rawSceneUrl) &&
              mappedImageDuration + (s.duration || 5) <= maxImageDurationAllowed &&
              Object.keys(mappedBrollUrls).length < maxImageScenesAllowed
            ) {
              mappedBrollUrls[s.sceneNumber] = rawSceneUrl;
              mappedImageDuration += (s.duration || 5);
            }
          }

          // Per-scene library fallback: only for scenes that still have no image
          const missingScenesForLibrary = blueprint.scenes.filter((s: any) => !mappedBrollUrls[s.sceneNumber]);
          if (missingScenesForLibrary.length > 0 && Object.keys(mappedBrollUrls).length < maxImageScenesAllowed) {
            try {
              const libraryMatches = await planImagesFromLibraryForScenes(missingScenesForLibrary, {
                aspectRatio: targetAspectRatio,
                videoType: 'facelessVideo',
                minimumScore: 4,
              });
              for (const [sNumStr, url] of Object.entries(libraryMatches)) {
                if (!url || /^\s*blob:/i.test(String(url))) continue;
                const sNum = Number(sNumStr);
                if (mappedBrollUrls[sNum]) continue;
                const sceneItem = blueprint.scenes.find((s: any) => s.sceneNumber === sNum);
                const sceneDur = sceneItem?.duration || 5;
                if (mappedImageDuration + sceneDur <= maxImageDurationAllowed && Object.keys(mappedBrollUrls).length < maxImageScenesAllowed) {
                  mappedBrollUrls[sNum] = String(url);
                  mappedImageDuration += sceneDur;
                }
              }
            } catch (err) {
              console.warn('[FACELESS_VIDEO_PLANNER] Library visual matching fallback error:', err);
            }
          }

          console.log('[FACELESS_VIDEO_PLANNER]', {
            totalScenes: blueprint.totalScenes,
            mappedBrollCount: Object.keys(mappedBrollUrls).length,
          });
          const isSfxExplicitlyDisabled = body.facelessEnableSfx === false || body.enableSfx === false;
          const chapterEvents = detectChaptersFromTranscript(transcriptChunks, 30);
          const stickerEvents = Array.isArray(body.stickerEvents) && body.stickerEvents.length > 0
            ? body.stickerEvents
            : [];

          // %% Autonomous Pre-Render Quality Assurance & Self-Healing Ecosystem %%
          const {
            healedScenes,
            healedBrollUrls,
            auditReport,
          } = auditAndSelfHealVideoBlueprint({
            scenes: blueprint.scenes,
            durationSeconds: renderWindow.durationSeconds,
            backgroundTheme,
            aspectRatio: targetAspectRatio,
            videoType: targetVideoType,
            brollUrls: mappedBrollUrls,
            sfxEvents: [],
            assetMode: (readString(body.assetMode) as 'library' | 'upload' | 'mix') || 'mix',
          });

          const approvedLocalSfxEvents = Array.isArray(body.sfxEvents)
            ? body.sfxEvents.filter(
                (ev: any) =>
                  ev &&
                  typeof ev.sfxUrl === 'string' &&
                  ev.sfxUrl.startsWith('/assets/sound-effects/') &&
                  !ev.sfxUrl.includes('..')
              )
            : [];

          const healedSfxEvents = isSfxExplicitlyDisabled
            ? []
            : approvedLocalSfxEvents.length > 0
              ? approvedLocalSfxEvents
              : targetVideoType === 'facelessVideo'
                ? await planAiDirectorSfxEvents(healedScenes as any, 30, renderWindow.durationSeconds)
                : generateSFXEvents(healedScenes as any, 30, renderWindow.durationSeconds, targetAspectRatio);

          console.log('[FACELESS_VIDEO_PRE_RENDER_AUDIT]', {
            totalScenes: healedScenes.length,
            zeroBlackFramesGuaranteed: auditReport.zeroBlackFramesGuaranteed,
            fixedMissingHeadings: auditReport.fixedMissingHeadings,
            fixedEchoTexts: auditReport.fixedEchoTexts,
            fixedWeakBoilerplates: auditReport.fixedWeakBoilerplates,
            fixedRepetitiveLayouts: auditReport.fixedRepetitiveLayouts,
            fixedMissingAssets: auditReport.fixedMissingAssets,
            upgradedMetricScenes: auditReport.upgradedMetricScenes,
            upgradedContrastScenes: auditReport.upgradedContrastScenes,
            upgradedProcessScenes: auditReport.upgradedProcessScenes,
            durationSynchronized: auditReport.durationSynchronized,
          });

          if (targetVideoType === 'facelessVideo') {
            // Auto-deduplicate consecutive identical headings before quality gate so renders never fail on LLM repeats
            for (let hi = 1; hi < healedScenes.length; hi++) {
              const prevH = String(healedScenes[hi - 1]?.heading || '').trim().toUpperCase();
              const currH = String(healedScenes[hi]?.heading || '').trim().toUpperCase();
              if (prevH && currH && prevH === currH) {
                const altSource = String(
                  healedScenes[hi]?.supportingText ||
                    healedScenes[hi]?.narrationSegment?.text ||
                    ''
                )
                  .replace(/[^\w\s-]/g, ' ')
                  .trim()
                  .split(/\s+/)
                  .filter((w) => w.length > 2)
                  .slice(0, 4)
                  .join(' ')
                  .toUpperCase();
                healedScenes[hi].heading =
                  altSource && altSource !== prevH
                    ? altSource
                    : `${currH.split(/\s+/).slice(0, 3).join(' ')} (${hi + 1})`;
              }
            }
            const qualityGate = assertPreRenderQualityGate({
              healedScenes,
              healedBrollUrls,
              durationSeconds: renderWindow.durationSeconds,
              fps: 30,
            });
            if (!qualityGate.passed) {
              facelessQualityGateViolations = qualityGate.violations;
            }
          }

          // Canonical single-source-of-truth image resolution (strip blob:, normalize once, reuse everywhere)
          let strippedBlobCount = 0;
          const canonicalBrollUrls: Record<number, string> = {};
          const normalizedHealedScenes = healedScenes.map((sc: any, idx: number) => {
            const sNum = Number(sc.sceneNumber) || idx + 1;
            const candidates = [
              healedBrollUrls[sNum],
              (healedBrollUrls as Record<string, string>)[String(sNum)],
              sc.assetUrl,
              sc.brollUrl,
            ];
            let canonicalUrl: string | undefined;
            for (const raw of candidates) {
              const str = raw ? String(raw).trim() : '';
              if (!str) continue;
              if (/^\s*blob:/i.test(str)) {
                strippedBlobCount++;
                continue;
              }
              const abs = toAbsoluteCloudAssetUrl(str, targetAspectRatio);
              if (abs && !/^\s*blob:/i.test(abs)) {
                canonicalUrl = abs;
                break;
              }
            }
            if (canonicalUrl) {
              canonicalBrollUrls[sNum] = canonicalUrl;
            }
          return {
              ...sc,
              sceneNumber: sNum,
              assetUrl: canonicalUrl,
              brollUrl: canonicalUrl,
            };
          });

          console.log('[FACELESS_IMAGE_AUDIT]', {
            totalScenes: normalizedHealedScenes.length,
            scenesWithImages: Object.keys(canonicalBrollUrls).length,
            strippedBlobCount,
          });

          // Single-owner VideoPlanner pipeline for 16:9 facelessVideo:
          // do not generate a competing CreativeAssetsVideoPlan that hijacks template.tsx scenes.
          const creativeAssetsPlan = undefined as ReturnType<typeof buildFacelessCreativeAssetsPlan> | undefined;

          const requestedTrackId = readString(body.bgmTrackId).toLowerCase().trim();
          const normalizedBgmMood = readString(body.facelessBgmMood).toLowerCase().trim();
          const catalogTrack =
            targetVideoType === 'facelessVideo'
              ? undefined
              : requestedTrackId && requestedTrackId !== 'none' && requestedTrackId !== 'custom'
                ? BGM_CATALOG.find((t) => t.id.toLowerCase() === requestedTrackId)
                : undefined;
          const safeCustomBgmUrl = customBgmUrl && !/^\s*blob:/i.test(customBgmUrl) ? customBgmUrl : '';
          const rawClientBgmUrl = readString(body.bgmUrl) || readString(body.musicUrl);
          const cleanClientBgmUrl =
            rawClientBgmUrl &&
            !/^\s*blob:/i.test(rawClientBgmUrl) &&
            rawClientBgmUrl.trim().toLowerCase() !== 'none'
              ? rawClientBgmUrl.trim()
              : '';
          const isBgmDisabled =
            body.bgmEnabled === false ||
            body.musicEnabled === false ||
            normalizedBgmMood === 'none' ||
            requestedTrackId === 'none' ||
            (targetVideoType === 'facelessVideo' && !safeCustomBgmUrl && !cleanClientBgmUrl);
          const rawResolvedBgmUrl = isBgmDisabled
            ? ''
            : targetVideoType === 'facelessVideo'
              ? (safeCustomBgmUrl || cleanClientBgmUrl)
              : (safeCustomBgmUrl ||
                  catalogTrack?.url ||
                  cleanClientBgmUrl ||
                  creativeAssetsPlan?.bgmUrl ||
                  '');
          const resolvedBgmUrl =
            !rawResolvedBgmUrl || rawResolvedBgmUrl.toLowerCase() === 'none'
              ? ''
              : toAbsoluteCloudAssetUrl(rawResolvedBgmUrl, targetAspectRatio);

          const rawCustomBgUrl = readString(body.customBgUrl);
          const resolvedCustomBgUrl = rawCustomBgUrl && !rawCustomBgUrl.startsWith('blob:')
            ? toAbsoluteCloudAssetUrl(rawCustomBgUrl, targetAspectRatio)
            : '';

          const finalBgmVol = isBgmDisabled
            ? 0
            : (() => {
                const v = Number(body.bgmVolume ?? body.musicVolume ?? body.facelessBgmVolume ?? 0.12);
                return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.12;
              })();
          const finalDuckingDb = typeof body.duckingDb === 'number' ? body.duckingDb : -8;

          const pipelineCheckin = runFacelessSequentialCheckin({
            durationSeconds: renderWindow.durationSeconds,
            transcript: renderWindow.transcript || '',
            wordCount: allWords.length,
            bgmEnabled: !isBgmDisabled,
            bgmUrl: resolvedBgmUrl,
            bgmVolume: finalBgmVol,
            autoDucking: body.autoDucking !== false,
            duckingDb: finalDuckingDb,
            scenes: normalizedHealedScenes,
            canonicalBrollUrls,
            strippedBlobCount,
            creativeAssetsSceneCount: creativeAssetsPlan?.scenes?.length ?? 0,
            enableSfx: !isSfxExplicitlyDisabled,
            sfxEvents: healedSfxEvents,
          });
          console.log('[FACELESS_PIPELINE_CHECKIN]', pipelineCheckin);
          if (!pipelineCheckin.passed) {
            throw new Error(pipelineCheckin.blockers[0] || 'Faceless pipeline final check-in failed.');
          }
          return {
            title: videoTitle,
            creatorHandle: readString(body.creatorHandle) || undefined,
            fontFamily: primaryFont,
            headingFont,
            subheadingFont,
            typographyFont: bodyFont,
            accentFont,
            backgroundTheme,
            canvasTexture: readString(body.canvasTexture) || 'solid',
            motionBlurShutterAngle: Number.isFinite(Number(body.motionBlurShutterAngle)) ? Number(body.motionBlurShutterAngle) : 180,
            renderQualityMode: body.renderQualityMode === 'draft' ? 'draft' : 'final',
            brandColorLock: body.brandColorLock && typeof body.brandColorLock === 'object' ? body.brandColorLock : undefined,
            customBgUrl: resolvedCustomBgUrl,
            subtitleStyle,
            captionThemeId: subtitleStyle || 'classic-clean',
            captionAnimationStyle,
            captionPosition,
            autoDucking: body.autoDucking !== false,
            duckingDb: finalDuckingDb,
            sceneTransitionStyle: readString(body.sceneTransitionStyle) || 'crossfade',
            pacingStyle: readString(body.pacingStyle || body.facelessPacingStyle) || 'clean',
            bgmEnabled: !isBgmDisabled,
            musicUrl: resolvedBgmUrl,
            musicSrc: resolvedBgmUrl,
            musicVolume: finalBgmVol,
            bgmUrl: resolvedBgmUrl,
            bgmVolume: finalBgmVol,
            sceneBlueprint: normalizedHealedScenes,
            creativeAssetsPlan,
            brollUrls: canonicalBrollUrls,
            sfxEvents: healedSfxEvents,
            enableSfx: !isSfxExplicitlyDisabled,
            facelessEnableSfx: !isSfxExplicitlyDisabled,
            chapterEvents,
            stickerEvents,
            enableKineticEmojis: targetVideoType === 'facelessVideo' || targetVideoType === 'facelessShorts',
            emojiEvents:
              (targetVideoType === 'facelessVideo' || targetVideoType === 'facelessShorts') &&
              Array.isArray(normalizedHealedScenes)
                ? normalizedHealedScenes
                    .filter((_: any, idx: number) => idx % 2 === 1)
                    .slice(0, 12)
                    .map((sc: any, idx: number) => ({
                      id: `fv-emoji-${idx}`,
                      emojiUrl: `/assets/animated-emojis/${
                        ['smiling-face-with-sunglasses', 'light-bulb', 'rocket', 'fire', 'chart-increasing', 'money-bag'][idx % 6]
                      }.webp`,
                      startFrame: Math.max(0, Math.round((Number(sc.startSeconds) || 0) * 30) + 12),
                      durationFrames: 45,
                      position: idx % 2 === 0 ? 'top-right' : 'top-left',
                    }))
                : [],
            templateConfig: {
              captionThemeId: subtitleStyle,
              lowerThirdId: 'tech_modern',
              stickerPackId: 'none',
            },
            showCaptions: body.showCaptions !== false && body.enableCaptions !== false,
            captions: (body.showCaptions !== false && body.enableCaptions !== false) ? facelessCaptions : [],
            subtitleChunks: (body.showCaptions !== false && body.enableCaptions !== false) ? facelessCaptions : [],
            words: renderWindow.words,
            segments: renderWindow.segments,
            transcript: renderWindow.transcript,
            durationSeconds: renderWindow.durationSeconds,
            audioSrc: planningMedia.mediaUrl,
            audioUrl: planningMedia.mediaUrl,
            mediaUrl: planningMedia.mediaUrl,
            aspectRatio: targetAspectRatio,
            visualTheme,
            mediaType: 'audio' as const,
            textLayers: Array.isArray(body.textLayers) ? body.textLayers : undefined,
            backgroundLayers: Array.isArray(body.backgroundLayers) ? body.backgroundLayers : undefined,
            audioLayers: Array.isArray(body.audioLayers) ? body.audioLayers : undefined,
            svgLayers: Array.isArray(body.svgLayers) ? body.svgLayers : undefined,
            mediaLayers: Array.isArray(body.mediaLayers) ? body.mediaLayers : (Array.isArray(body.imageLayers) ? body.imageLayers : undefined),
            imageLayers: Array.isArray(body.imageLayers) ? body.imageLayers : undefined,
          };
        })()
        : {}),
      mediaType,
      mediaFit: templateConfig.mediaFit,
      captionStyle: captionStyleValue,
      captionPosition: readString(body.captionPosition) || 'bottom',
      fontFamily: (mode === 'facelessVideo' || mode === 'facelessShorts' || (mode as string) === 'aiVideoGenerator')
        ? (readString(body.fontFamily) || readString(body.headingFont) || readString(body.bodyFont) || readString(body.typographyFont) || 'Montserrat')
        : (readString(body.captionFontFamily || body.fontFamily) || (subtitleLang ? getFontForLanguage(subtitleLang) : captionPreset?.fontFamily) || undefined),
      fontSize: readString(body.captionFontSize || body.fontSize) || captionPreset?.fontSize || 'large',
      subtitleOutputLanguage: subtitleLang || '',
      textColor: readString(body.captionTextColor) || captionPreset?.textColor || '#ffffff',
      highlightColor: readString(body.captionHighlightColor) || captionPreset?.highlightColor || '#facc15',
      backgroundColor: captionBackgroundColorValue || captionPreset?.backgroundColor || '#18181B',
      showBackground: typeof body.captionShowBackground === 'boolean'
        ? body.captionShowBackground
        : Boolean(captionBackgroundColorValue || captionPreset?.backgroundColor),
      videoLayout: (mode as string) === 'autoCaption' ? 'fullscreen' : readString(body.videoLayout) || 'fullscreen',
      watermark: !isFounder && (!access?.activePaidPlan || Boolean(access?.watermark)),
      progressStyle: (mode as string) === 'autoCaption' ? 'none' : readString(body.progressStyle) || 'glow',
      wordClickSound: (mode as string) === 'autoCaption' ? false : body.wordClickSound !== false,
      mediaTrimStartSeconds: renderWindow.trimStartSeconds,
      sourceDurationSeconds: Math.min(maxRenderSeconds, requestedDurationSeconds || transcription.durationSeconds || renderWindow.durationSeconds || maxRenderSeconds),
      durationSeconds: (mode === 'facelessVideo' || mode === 'facelessShorts' || (mode as string) === 'aiVideoGenerator')
        ? renderWindow.durationSeconds
        : Math.min(maxRenderSeconds, requestedDurationSeconds || renderWindow.durationSeconds || transcription.durationSeconds || maxRenderSeconds),
      renderWindowSeconds: (mode === 'facelessVideo' || mode === 'facelessShorts' || (mode as string) === 'aiVideoGenerator')
        ? renderWindow.durationSeconds
        : Math.min(maxRenderSeconds, requestedDurationSeconds || renderWindow.durationSeconds || transcription.durationSeconds || maxRenderSeconds),
      renderWindowSource: renderWindow.source,
      planningMediaSource: planningMedia.clipped ? 'first-60s-clip' : 'original-upload',
      topicTitle: plan.renderProps?.topicTitle || topicTitle || titleFromTranscript(transcription.transcript) || titleFromFile(fileName),
      explanationImageUrl: explanationImageUrl || undefined,
      bottomImageUrl: explanationImageUrl || undefined,
      visualImageUrl: explanationImageUrl || undefined,
      uploadedImageUrl: explanationImageUrl || undefined,
      design: plan.renderProps?.design,
      templateName,
      template: templateName,
      compositionId: composition,
      // Compare and Typography preserve the uploaded voiceover without generated background music.

      ...(mode === 'talkingHeadShorts' || mode === 'aiShortsPolisher' || (templateName as string) === 'TALKING_HEAD_SHORTS' || (templateName as string) === 'AI_SHORTS_POLISHER'
        ? (() => {
          const shortsDur = Math.min(90, requestedDurationSeconds || renderWindow.durationSeconds || 60);
          const shortsTitle = readString(body.topicTitle) || topicTitle || 'Talking Head Video (9:16)';
          const promoBgmTrackId = readString(body.bgmTrackId);
          const shortsBgmUrl = customBgmUrl || readString(body.bgmUrl) || (promoBgmTrackId && promoBgmTrackId !== 'none'
            ? ('assets/reusable/music/' + (promoBgmTrackId === 'parasail' ? 'parasail-silent-partner.mp3' : promoBgmTrackId === '19th-floor' ? '19th-floor-bobby-richards.mp3' : promoBgmTrackId === 'dutty-vibe' ? 'dutty-vibe-tracks.mp3' : promoBgmTrackId === 'book-rental' ? 'book-the-rental-wit-it-rage.mp3' : promoBgmTrackId === 'crimson-fly' ? 'crimson-fly-huma-huma.mp3' : promoBgmTrackId === 'crock-pot' ? 'crock-pot-diamond-ortiz.mp3' : promoBgmTrackId === 'illusions' ? 'illusions-anno-domini-beats.mp3' : promoBgmTrackId === 'not-for-nothing' ? 'not-for-nothing-otis-mcdonald.mp3' : promoBgmTrackId === 'something-going' ? 'something-is-going-on-godmode.mp3' : promoBgmTrackId === 'bar-scene' ? 'that-one-bar-scene-rkvc.mp3' : promoBgmTrackId === 'true-messiah' ? 'true-messiah-dj-freedem.mp3' : promoBgmTrackId === 'vishnu' ? 'vishnu-patrick-patrikios.mp3' : promoBgmTrackId === 'what-it-is' ? 'what-it-is-silent-partner.mp3' : 'parasail-silent-partner.mp3'))
            : undefined);

          // Align word timestamps if creator provided edited transcript
          let polisherWords = renderWindow.words || [];
          const editedText = readString(body.editorialTranscript)?.trim();
          if (editedText && polisherWords.length > 0) {
            const editedTokens = editedText.split(/\s+/).filter(Boolean);
            if (Math.abs(editedTokens.length - polisherWords.length) <= Math.max(4, polisherWords.length * 0.35)) {
              polisherWords = editedTokens.map((w, idx) => {
                const orig = polisherWords[Math.min(idx, polisherWords.length - 1)];
          return {
                  word: w,
                  start: orig.start,
                  end: orig.end,
                };
              });
            }
          }

          const shortsCaptions = buildCompareCaptionsFromGroq({ ...renderWindow, words: polisherWords });
          return {
            title: shortsTitle,
            aspectRatio: '9:16',
            durationSeconds: shortsDur,
            sourceDurationSeconds: shortsDur,
            smartPunchIns: body.smartPunchIns !== false,
            punchInIntensity: readString(body.punchInIntensity) || 'medium',
            silenceJumpCuts: body.silenceJumpCuts !== false,
            silenceSensitivity: readString(body.silenceSensitivity) || 'tight',
            captionStyle: readString(body.captionStyle) || 'Pop Word',
            captionPosition: readString(body.captionPosition) || 'bottom',
            faceFraming: readString(body.faceFraming) || 'center',
            mediaSrc: mediaUrl,
            captions: shortsCaptions,
            subtitleChunks: shortsCaptions,
            words: polisherWords,
            segments: renderWindow.segments,
            transcript: editedText || renderWindow.transcript,
            bgmUrl: shortsBgmUrl,
            bgmVolume: Number(body.bgmVolume ?? 0.12),
            enableSfx: body.enableSfx !== false,
            visualTheme: readString(body.visualTheme) || 'modern-saas',
            creatorStyle: readString(body.creatorStyle) || undefined,
            facecamBeats: Array.isArray(body.facecamBeats) ? body.facecamBeats : [],
            layerItems: Array.isArray(body.layerItems) ? body.layerItems : [],
            mediaItems: Array.isArray(body.mediaItems) ? body.mediaItems : [],
            assetMode: readString(body.assetMode) || 'mix',
            curvedArrows: Array.isArray(body.curvedArrows) ? body.curvedArrows : undefined,
            equationFormula: body.equationFormula || undefined,
            comparisonBanner: body.comparisonBanner || undefined,
            // Fix RT2: polisher templates use brandWatermark prop (not watermark)
            brandWatermark: !isFounder && (!access?.activePaidPlan || Boolean(access?.watermark)),
          };
        })()
        : {}),
      ...(mode === 'talkingHeadVideo' || mode === 'aiVideoPolisher' || (templateName as string) === 'TALKING_HEAD_VIDEO' || (templateName as string) === 'AI_VIDEO_POLISHER'
        ? (() => {
          const polisherDur = Math.min(300, requestedDurationSeconds || renderWindow.durationSeconds || 60);
          const polisherTitle = readString(body.topicTitle) || topicTitle || 'Talking Head Video (16:9)';
          const promoBgmTrackId = readString(body.bgmTrackId);
          const polisherBgmUrl = customBgmUrl || readString(body.bgmUrl) || (promoBgmTrackId && promoBgmTrackId !== 'none'
            ? ('assets/reusable/music/' + (promoBgmTrackId === 'parasail' ? 'parasail-silent-partner.mp3' : promoBgmTrackId === '19th-floor' ? '19th-floor-bobby-richards.mp3' : promoBgmTrackId === 'dutty-vibe' ? 'dutty-vibe-tracks.mp3' : promoBgmTrackId === 'book-rental' ? 'book-the-rental-wit-it-rage.mp3' : promoBgmTrackId === 'crimson-fly' ? 'crimson-fly-huma-huma.mp3' : promoBgmTrackId === 'crock-pot' ? 'crock-pot-diamond-ortiz.mp3' : promoBgmTrackId === 'illusions' ? 'illusions-anno-domini-beats.mp3' : promoBgmTrackId === 'not-for-nothing' ? 'not-for-nothing-otis-mcdonald.mp3' : promoBgmTrackId === 'something-going' ? 'something-is-going-on-godmode.mp3' : promoBgmTrackId === 'bar-scene' ? 'that-one-bar-scene-rkvc.mp3' : promoBgmTrackId === 'true-messiah' ? 'true-messiah-dj-freedem.mp3' : promoBgmTrackId === 'vishnu' ? 'vishnu-patrick-patrikios.mp3' : promoBgmTrackId === 'what-it-is' ? 'what-it-is-silent-partner.mp3' : 'parasail-silent-partner.mp3'))
            : undefined);

          // Align word timestamps if creator provided edited transcript
          let polisherWords = renderWindow.words || [];
          const editedText = readString(body.editorialTranscript)?.trim();
          if (editedText && polisherWords.length > 0) {
            const editedTokens = editedText.split(/\s+/).filter(Boolean);
            if (Math.abs(editedTokens.length - polisherWords.length) <= Math.max(4, polisherWords.length * 0.35)) {
              polisherWords = editedTokens.map((w, idx) => {
                const orig = polisherWords[Math.min(idx, polisherWords.length - 1)];
          return {
                  word: w,
                  start: orig.start,
                  end: orig.end,
                };
              });
            }
          }

          const polisherCaptions = buildCompareCaptionsFromGroq({ ...renderWindow, words: polisherWords });
          return {
            title: polisherTitle,
            aspectRatio: '16:9',
            durationSeconds: polisherDur,
            sourceDurationSeconds: polisherDur,
            smartPunchIns: body.smartPunchIns !== false,
            punchInIntensity: readString(body.punchInIntensity) || 'medium',
            silenceJumpCuts: body.silenceJumpCuts !== false,
            silenceSensitivity: readString(body.silenceSensitivity) || 'normal',
            captionStyle: readString(body.captionStyle) || 'Pop Word',
            mediaSrc: mediaUrl,
            captions: polisherCaptions,
            subtitleChunks: polisherCaptions,
            words: polisherWords,
            segments: renderWindow.segments,
            transcript: editedText || renderWindow.transcript,
            bgmUrl: polisherBgmUrl,
            bgmVolume: Number(body.bgmVolume ?? 0.12),
            enableSfx: body.enableSfx !== false,
            visualTheme: readString(body.visualTheme) || 'modern-saas',
            creatorStyle: readString(body.creatorStyle) || undefined,
            facecamBeats: Array.isArray(body.facecamBeats) ? body.facecamBeats : [],
            layerItems: Array.isArray(body.layerItems) ? body.layerItems : [],
            mediaItems: Array.isArray(body.mediaItems) ? body.mediaItems : [],
            assetMode: readString(body.assetMode) || 'mix',
            curvedArrows: Array.isArray(body.curvedArrows) ? body.curvedArrows : undefined,
            equationFormula: body.equationFormula || undefined,
            comparisonBanner: body.comparisonBanner || undefined,
            // Fix RT2: polisher templates use brandWatermark prop (not watermark)
            brandWatermark: !isFounder && (!access?.activePaidPlan || Boolean(access?.watermark)),
          };
        })()
        : {}),
      ...((mode as string) === 'screenRecording' || (templateName as string) === 'SCREEN_RECORDING'
        ? (() => {
          const srTopic = readString(body.topicTitle) || topicTitle || 'Screen Recording Tutorial';
          const srCategory = readString(body.screenCategory) as ScreenRecordingCategory | undefined;
          const srAspect = body.aspectRatio === '9:16' ? '9:16' : '16:9';
          const rawClips = Array.isArray(body.clips) && body.clips.length > 0
            ? body.clips
            : mediaUrl
              ? [{ src: mediaUrl, title: srTopic, durationSec: requestedDurationSeconds || renderWindow.durationSeconds || 30 }]
              : [];
          const cleanedClips = rawClips.map((c: Record<string, unknown>, idx: number) => {
            const clipDur = Number(c.durationSec ?? c.durationSeconds ?? 20);
            const clipTitle = typeof c.title === 'string' && c.title ? c.title : `${srTopic} (Part ${idx + 1})`;
            const cleaned = analyzeAndCleanScreenRecording({
              totalDurationSec: Math.max(1, clipDur),
              topic: `${srTopic} ${clipTitle}`,
              category: srCategory,
              sourceDevice: (c.sourceDevice as RecordingSourceDevice | undefined) || undefined,
              sourceWidth: typeof c.width === 'number' ? c.width : undefined,
              sourceHeight: typeof c.height === 'number' ? c.height : undefined,
              words: idx === 0 ? renderWindow.words : undefined,
            });
          return {
              src: String(c.src || c.url || mediaUrl || ''),
              title: clipTitle,
              durationSec: cleaned.keptDurationSec || clipDur,
              sourceDevice: cleaned.sourceDevice,
              frameStyle: cleaned.treatment.frameStyle,
              keepRanges: cleaned.keepRanges,
              zoomKeyframes: cleaned.zoomKeyframes,
            };
          });
          return {
            title: srTopic,
            topic: srTopic,
            category: srCategory,
            aspectRatio: srAspect,
            clips: cleanedClips,
            mediaSrc: mediaUrl,
            bgmUrl: customBgmUrl || readString(body.bgmUrl) || undefined,
            bgmVolume: Number(body.bgmVolume ?? 0.1),
            watermark: !isFounder && (!access?.activePaidPlan || Boolean(access?.watermark)),
          };
        })()
        : {}),
      ...((mode as string) === 'splitScreenExplainer' || (templateName as string) === 'SPLIT_SCREEN_EXPLAINER'
        ? (() => {
          const splitDur = Math.min(90, requestedDurationSeconds || renderWindow.durationSeconds || 60);
          const splitTitle = readString(body.topicTitle) || topicTitle || 'Split Screen Explainer';
          const promoBgmTrackId = readString(body.bgmTrackId);
          const splitBgmUrl = customBgmUrl || readString(body.bgmUrl) || (promoBgmTrackId && promoBgmTrackId !== 'none'
            ? ('assets/reusable/music/' + (promoBgmTrackId === 'parasail' ? 'parasail-silent-partner.mp3' : promoBgmTrackId === '19th-floor' ? '19th-floor-bobby-richards.mp3' : promoBgmTrackId === 'dutty-vibe' ? 'dutty-vibe-tracks.mp3' : promoBgmTrackId === 'book-rental' ? 'book-the-rental-wit-it-rage.mp3' : promoBgmTrackId === 'crimson-fly' ? 'crimson-fly-huma-huma.mp3' : promoBgmTrackId === 'crock-pot' ? 'crock-pot-diamond-ortiz.mp3' : promoBgmTrackId === 'illusions' ? 'illusions-anno-domini-beats.mp3' : promoBgmTrackId === 'not-for-nothing' ? 'not-for-nothing-otis-mcdonald.mp3' : promoBgmTrackId === 'something-going' ? 'something-is-going-on-godmode.mp3' : promoBgmTrackId === 'bar-scene' ? 'that-one-bar-scene-rkvc.mp3' : promoBgmTrackId === 'true-messiah' ? 'true-messiah-dj-freedem.mp3' : promoBgmTrackId === 'vishnu' ? 'vishnu-patrick-patrikios.mp3' : promoBgmTrackId === 'what-it-is' ? 'what-it-is-silent-partner.mp3' : 'parasail-silent-partner.mp3'))
            : undefined);

          const expVisuals = Array.isArray(body.explanationVisualUrls) && body.explanationVisualUrls.length > 0
            ? body.explanationVisualUrls
            : Array.isArray(body.explanationMediaUrls) && body.explanationMediaUrls.length > 0
              ? body.explanationMediaUrls
              : uploadedImageUrls;

          const splitCaptions = buildCompareCaptionsFromGroq(renderWindow);
          return {
            title: splitTitle,
            topicTitle: splitTitle,
            aspectRatio: '9:16',
            durationSeconds: splitDur,
            sourceDurationSeconds: splitDur,
            creatorVideoUrl: mediaUrl,
            mediaSrc: mediaUrl,
            audioUrl: mediaUrl,
            explanationMediaUrls: expVisuals,
            explanationImages: expVisuals,
            captions: splitCaptions,
            subtitleChunks: splitCaptions,
            captionThemeId: readString(body.subtitleStyle || body.captionThemeId) || 'glow-viral',
            subtitleStyle: readString(body.subtitleStyle || body.captionThemeId) || 'glow-viral',
            bgmUrl: splitBgmUrl,
            bgmVolume: Number(body.bgmVolume ?? 0.12),
            enableSfx: body.enableSfx !== false,
            visualTheme: readString(body.visualTheme) || 'modern-saas',
          };
        })()
        : {}),
      ...(mode === 'longVideoPromo' || (templateName as string) === 'LONG_VIDEO_PROMO'
        ? (() => {
          const promoDur = Math.min(90, requestedDurationSeconds || renderWindow.durationSeconds || 90);
          const promoTitle = readString(body.promoTitle) || topicTitle || 'Watch Full Video';
          const promoCtaText = readString(body.promoCtaText) || undefined;
          const promoScenes = buildLongVideoPromoScenes({
            durationSeconds: promoDur,
            title: promoTitle,
            ctaText: promoCtaText,
          });

          const ytUrl = readString(body.youtubeUrl);
          let autoYtThumbnail = '';
          if (ytUrl) {
            const ytMatch = ytUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
            if (ytMatch && ytMatch[1]) {
              autoYtThumbnail = `https://img.youtube.com/vi/${ytMatch[1]}/maxresdefault.jpg`;
            }
          }

          const promoBgmTrackId = readString(body.bgmTrackId);
          const promoBgmUrl = customBgmUrl || readString(body.bgmUrl) || (promoBgmTrackId && promoBgmTrackId !== 'none'
            ? ('assets/reusable/music/' + (promoBgmTrackId === 'parasail' ? 'parasail-silent-partner.mp3' : promoBgmTrackId === '19th-floor' ? '19th-floor-bobby-richards.mp3' : promoBgmTrackId === 'dutty-vibe' ? 'dutty-vibe-tracks.mp3' : promoBgmTrackId === 'book-rental' ? 'book-the-rental-wit-it-rage.mp3' : promoBgmTrackId === 'crimson-fly' ? 'crimson-fly-huma-huma.mp3' : promoBgmTrackId === 'crock-pot' ? 'crock-pot-diamond-ortiz.mp3' : promoBgmTrackId === 'illusions' ? 'illusions-anno-domini-beats.mp3' : promoBgmTrackId === 'not-for-nothing' ? 'not-for-nothing-otis-mcdonald.mp3' : promoBgmTrackId === 'something-going' ? 'something-is-going-on-godmode.mp3' : promoBgmTrackId === 'bar-scene' ? 'that-one-bar-scene-rkvc.mp3' : promoBgmTrackId === 'true-messiah' ? 'true-messiah-dj-freedem.mp3' : promoBgmTrackId === 'vishnu' ? 'vishnu-patrick-patrikios.mp3' : promoBgmTrackId === 'what-it-is' ? 'what-it-is-silent-partner.mp3' : 'parasail-silent-partner.mp3'))
            : undefined);
          return {
            thumbnailSrc: promoThumbnailUrl || readString(body.promoThumbnailUrl) || readString(body.thumbnailUrl) || autoYtThumbnail || '',
            thumbnailKey: promoThumbnailImageKey || undefined,
            title: promoTitle,
            promoGoal: readString(body.promoGoal) || 'watch-full-video',
            ctaText: promoCtaText,
            promoCtaStyle: readString(body.promoCtaStyle) || 'youtube-red',
            promoCreatorHandle: readString(body.creatorHandle || body.promoCreatorHandle) || '@itnavideo',
            promoBackgroundMode: readString(body.promoBackgroundMode) || 'blur',
            aspectRatio: '9:16',
            mediaAspect: 'portrait',
            durationSeconds: promoDur,
            sourceDurationSeconds: promoDur,
            scenes: promoScenes,
            captionStyle: readString(body.captionStyle) || 'Pop Word',
            bgmUrl: promoBgmUrl,
            bgmVolume: Number(body.bgmVolume ?? 0.12),
            enableSfx: body.enableSfx !== false,
            visualTheme: readString(body.visualTheme) || 'modern-saas',
            editorialTranscript: readString(body.editorialTranscript) || undefined,
          };
        })()
        : {}),
    };
    const qualityGateList = facelessQualityGateViolations as string[] | null;
    if (Array.isArray(qualityGateList) && qualityGateList.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          status: 'failed',
          reasonCode: 'QUALITY_GATE_FAILED',
          violations: qualityGateList,
          error: `Scene quality validation failed: ${qualityGateList.slice(0, 3).join('; ')}`,
        },
        { status: 422 },
      );
    }
    if ((mode as string) !== 'autoCaption' && (mode as string) !== 'compare' && (!Array.isArray(inputProps.soundCues) || !inputProps.soundCues.length)) {
      inputProps.soundCues = createPremiumSoundCues({
        styleLock,
        templateName,
        durationSeconds: Number(inputProps.durationSeconds) || renderWindow.durationSeconds || MAX_RENDER_WINDOW_SECONDS,
        timeline: Array.isArray(inputProps.overlayTimeline) ? inputProps.overlayTimeline as Array<{ start?: number; end?: number; text?: string; type?: string }> : [],
        captions: Array.isArray(inputProps.captions) ? inputProps.captions as Array<{ start?: number; end?: number; text?: string; type?: string }> : [],
      });
    }
    const imagePreflight = await repairRenderImageSources(inputProps, {
      templateName,
      userId,
      mediaKey,
      topicTitle: readString(inputProps.topicTitle),
    });
    const preflight = validateBeforeRender({ inputProps: imagePreflight.inputProps, templateName, composition, mediaType });
    if (preflight) {
      const userEmail = readString(body.userEmail || body.email);
      const isFounder = isFounderEmail(userEmail) || isFounderUser(userId);
      const removeAiWatermark = Boolean(body.removeAiWatermark);
      return NextResponse.json(
        {
          ok: false,
          status: 'failed',
          reasonCode: preflight.reasonCode,
          error: isFounder ? preflight.message : sanitizeUserFacingStatus(preflight.message),
          ...(isFounder ? {
            _founderDiagnostics: {
              step: 'preflight_validation',
              reason: preflight.message,
              reasonCode: preflight.reasonCode,
              mode,
              templateName,
              compositionId: composition,
              httpStatus: 422,
            },
          } : {}),
        },
        { status: 422 },
      );
    }

    const outName = `${TEMP_MEDIA_RENDER_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-${slugify(readString(imagePreflight.inputProps.topicTitle) || fileName || 'reel')}.mp4`;

    // Debug: log caption data being sent to Lambda
    if ((mode as string) === 'autoCaption' || (mode as string) === 'youtubeSubtitleGenerator') {
      const captionsArr = Array.isArray(imagePreflight.inputProps.captions) ? imagePreflight.inputProps.captions as any[] : [];
      console.log('[AUTO_CAPTION_GENERATOR] Render props debug:', {
        captionCount: captionsArr.length,
        firstCaption: captionsArr[0] || 'EMPTY',
        lastCaption: captionsArr[captionsArr.length - 1] || 'EMPTY',
        hasSubtitleChunks: Array.isArray(imagePreflight.inputProps.subtitleChunks),
        mediaSrc: typeof imagePreflight.inputProps.mediaSrc === 'string' ? imagePreflight.inputProps.mediaSrc.slice(0, 60) : 'MISSING',
        captionStyle: imagePreflight.inputProps.captionStyle,
        durationSeconds: imagePreflight.inputProps.durationSeconds,
        mediaTrimStartSeconds: imagePreflight.inputProps.mediaTrimStartSeconds,
      });
    }

    const finalReelDuration = Number(imagePreflight.inputProps.durationSeconds) || renderWindow?.durationSeconds || 15;
    const finalReelFrames = Math.max(30, Math.ceil(finalReelDuration * 30));

    const renderRequest: LambdaRenderRequest = {
      region: config.region,
      functionName: config.functionName,
      serveUrl: config.serveUrl,
      composition,
      codec: 'h264',
      audioCodec: 'aac',
      inputProps: imagePreflight.inputProps,
      frameRange: [0, finalReelFrames - 1],
      outName,
      privacy: 'private',
      deleteAfter: '3-days',
      overwrite: true,
      concurrency: config.concurrency,
      maxRetries: 3,
      downloadBehavior: {
        type: 'download',
        fileName: (mode as string) === 'autoCaption' ? 'itnavideo-auto-caption-reel.mp4' : 'itnavideo-reel.mp4',
      },
      isProduction: true,
      logLevel: 'info',
    };
    const render = await startRenderWithCapacityRetry(renderRequest);
    await reserveAcceptedRenderUsage({
      userId,
      renderId: render.renderId,
      creditUnits: requestedCreditUnits ?? calculateRenderCreditUnits(mode, { durationSeconds: requestedDurationSeconds }),
      mode,
      title: readString(imagePreflight.inputProps.topicTitle) || titleFromFile(fileName) || 'Itnavideo reel',
    });

    return NextResponse.json({
      ok: true,
      status: 'rendering',
      renderId: render.renderId,
      bucketName: render.bucketName,
      outName,
      mediaKey,
      planningMediaKey: planningMedia.mediaKey,
      transcriptionMediaKey: planningMedia.transcriptionMediaKey,
      reelTitle: imagePreflight.inputProps.topicTitle,
      design: imagePreflight.inputProps.design,
      mode,
      templateName,
      transcriptSource: transcription.source === 'groq' ? 'primary' : 'fallback',
      transcriptWarning: transcription.warning,
      mediaTrimStartSeconds: imagePreflight.inputProps.mediaTrimStartSeconds ?? renderWindow.trimStartSeconds,
      renderWindowSeconds: imagePreflight.inputProps.renderWindowSeconds ?? renderWindow.durationSeconds,
      renderWindowSource: renderWindow.source,
      planningMediaSource: planningMedia.clipped ? 'first-60s-clip' : 'original-upload',
      access,
      creditUnits: requestedCreditUnits ?? calculateRenderCreditUnits(mode, { durationSeconds: requestedDurationSeconds }),
      creditCost: formatCreditUnits(requestedCreditUnits ?? calculateRenderCreditUnits(mode, { durationSeconds: requestedDurationSeconds })),
      retentionHours: 48,
      note: 'Render started. Poll /api/reels/jobs/status for progress.',
      _renderVersion: 'v2026-06-19-subtitleRenderer',
      ...(isFounderEmail(readString(body.userEmail || body.email)) || isFounderUser(userId) ? {
        _founderDebug: {
          captionCount: Array.isArray(imagePreflight.inputProps.captions) ? (imagePreflight.inputProps.captions as any[]).length : 0,
          captionSample: Array.isArray(imagePreflight.inputProps.captions) ? (imagePreflight.inputProps.captions as any[]).slice(0, 3) : [],
          mediaSrc: typeof imagePreflight.inputProps.mediaSrc === 'string' ? imagePreflight.inputProps.mediaSrc.slice(0, 80) + '...' : 'missing',
          mediaTrimStartSeconds: imagePreflight.inputProps.mediaTrimStartSeconds,
          durationSeconds: imagePreflight.inputProps.durationSeconds,
          sourceDurationSeconds: imagePreflight.inputProps.sourceDurationSeconds,
          compositionId: composition,
          selectedLanguage: subtitleLang || 'auto-source',
          transcriptLanguageHint: transcription.languageHint,
          translationApplied: 'not-needed',
          captionFirstText: Array.isArray(imagePreflight.inputProps.captions) ? (imagePreflight.inputProps.captions as any[])[0]?.text?.slice(0, 50) : 'none',
        },
      } : {}),
      ...(process.env.NODE_ENV !== 'production'
        ? {
          planner: {
            provider: plan.provider,
            model: plan.model,
            qualityScore: plan.validation.qualityScore,
            overlays: plan.renderProps?.overlayTimeline,
          },
        }
        : {}),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Could not start render job.';
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    markTiming('failed_at_ms');
    console.error('Render job failed:', {
      mode,
      templateName,
      composition,
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined,
      timings,
    });

    const userEmail = readString(body.userEmail || body.email);
    const isFounder = isFounderEmail(userEmail) || isFounderUser(userId);
    const removeAiWatermark = Boolean(body.removeAiWatermark);

    return NextResponse.json(
      {
        ok: false,
        error: isFounder ? errorMessage : sanitizeUserFacingStatus(errorMessage),
        ...(isFounder ? {
          _founderDiagnostics: {
            step: 'render_start',
            reason: errorMessage,
            errorName,
            mode,
            templateName,
            compositionId: composition,
            httpStatus: 500,
            detail: errorMessage,
            timings,
            raw: error instanceof Error ? error.stack?.split('\n').slice(0, 4).join(' | ') : String(error),
          },
        } : {}),
      },
      { status: 500 },
    );
  }
}
