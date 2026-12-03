import { NextResponse } from 'next/server';
import * as fs from 'node:fs';
import path from 'node:path';
import { renderMediaOnLambda, type AwsRegion } from '@remotion/lambda/client';
import { compileCaptionEditPlanToWords, type CaptionEditPlan } from '@/lib/editing/nonDestructiveEditPlan';
import { createReadUrl, TEMP_MEDIA_RENDER_PREFIX, uploadTemporaryMediaObject } from '@/lib/aws/mediaStorage';
import { resolveYoutubeAudio } from '@/lib/media/youtubeResolver';
import { transcribeMediaUrlWithGroq } from '@/services/ai/groqTranscription';
import { transcribeMediaWithGeminiFallback } from '@/services/ai/geminiTranscription';
import { createReelPlan, VIDEO_TYPE_REGISTRY, validateAndRepairReelPlan, type ReelTemplateName, type ReelTranscriptSegment, type ReelWord } from '@/services/ai/reelPlanner';
import { readUnifiedAssets } from '@/services/ai/assetPicker';
import { hasHindiUrduScript, hasRomanHinglish } from '@/services/ai/hinglishTranscript';
import { checkRateLimit, getClientIp } from '@/services/rateLimit/inMemoryRateLimiter';
import { getRenderAccessForUser, reserveRenderUsageFromServer } from '@/services/billing/renderAccess';
import { calculateRenderCreditUnits, formatCreditUnits, LONG_FORM_CAPTION_MAX_SECONDS } from '@/lib/billing/creditPricing';
import { createPlanningMediaClip } from '@/services/media/mediaClipper';
import { buildEnergyTimeline, findBeatPeaks } from '@/lib/audio/energyTimeline';
import { createPremiumSoundCues, createPremiumStyleLock } from '@/services/ai/premiumStylePlanner';
import { planCompareStickers, buildCompareScenes } from '@/services/ai/compareStickerPlanner';
import { planScenes } from '@/services/ai/sceneDirector';
import { matchAssetsToScenes, loadAssetLibrary } from '@/services/ai/assetMatcher';
import { enhanceScenePlanWithIntelligence } from '@/services/ai/visualIntelligence';
import { makeDirectorDecision, buildVisualContinuity, checkConstraints, type VisualContinuity, type DirectorDecision } from '@/services/ai/directorBrain';
import { getOptimalFramesPerLambda } from '@/lib/media/optimizeUpload';
import { detectScenes } from '@/services/ai/sceneDetector';
import { planWhiteboardVideo, buildWhiteboardSegments } from '@/services/ai/whiteboardPlanner';
import { selectBestClips } from '@/services/ai/clipSelector';
import { resolveBlueprintAssets } from '@/services/ai/assetResolver';
import { toAbsoluteS3AssetUrl, ITNAVIDEO_STOCK_ASSETS } from '@/constants/itnavideoStockAssets';
import { cleanFaceCamSilenceAndFillers } from '@/services/ai/faceCamSilenceCleaner';
import { extractFaceKeyframes } from '@/services/vision/faceTracker';
import { generateStructuredSceneBlueprint, generateFacelessStickerEvents } from '@/services/ai/aiScenePlanner';
import { planFacelessGraphics } from '@/services/ai/facelessGraphicPlanner';
import { runFacelessShortsProductionCrew } from '@/services/ai/facelessShortsProductionCrew';
import { planBrollForScenes } from '@/services/ai/brollMatcher';
import { planImagesFromLibraryForScenes } from '@/services/ai/aiImageLibraryMatcher';
import { planSemanticImageToVideoTimeline, planVisualIntelligenceTimeline } from '@/services/ai/visualPlanner';
import { SUBTITLE_PRESETS } from '@/remotion/types/subtitles';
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
import { generateSFXEvents } from '@/services/ai/sfxEngine';
import { detectChaptersFromTranscript } from '@/services/ai/chapterDetector';
import { smartMatchUploadedImagesToScenes, planUserUploadedAssetsForFacelessScenes } from '@/services/ai/smartMediaMatcher';
import { analyzeMultipleImages, analyzeBatchImagesInSingleCall, generateDeterministicAnalysis, matchScriptToAnalyzedImages, isGenericFilename, type AnalyzedImage } from '@/services/ai/imageUnderstanding';
import { searchPexelsFallbackImages, matchPexelsMediaForScenes } from '@/services/ai/pexelsImages';
import {
  analyzeAndCleanScreenRecording,
  type RecordingSourceDevice,
  type ScreenRecordingCategory,
} from '@/services/ai/screenRecordingCleaner';
import { planCreativeAssetsForScenes } from '@/services/ai/creativeAssetsBridge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type LambdaRenderRequest = Parameters<typeof renderMediaOnLambda>[0];
type ReelMode =
  // BO4 Fix: 'audioClean' removed from ReelMode — Audio Cleaner uses separate API routes
  // (/api/audio-clean/analyze and /api/audio-clean), never /api/reels/jobs.
  | 'compare' | 'autoCaption' | 'whiteboardVideo' | 'longVideoClips' | 'facelessVideo' | 'facelessShorts' | 'aiVideoGenerator' | 'imageToVideoAi' | 'youtubeSubtitleGenerator' | 'bookSummary' | 'longVideoPromo' | 'splitScreenExplainer' | 'talkingHeadVideo' | 'talkingHeadShorts' | 'aiVideoPolisher' | 'aiShortsPolisher' | 'screenRecording';

const MODE_TO_TEMPLATE: Partial<Record<ReelMode, ReelTemplateName>> = {
  compare: 'comparisonImages',
  autoCaption: 'AUTO_CAPTION_GENERATOR',
  youtubeSubtitleGenerator: 'YOUTUBE_SUBTITLE_GENERATOR',
  whiteboardVideo: 'WHITEBOARD_VIDEO',
  longVideoClips: 'LONG_VIDEO_CLIPS',
  facelessVideo: 'FACELESS_VIDEO',
  facelessShorts: 'FACELESS_SHORTS',
  aiVideoGenerator: 'AI_VIDEO_GENERATOR',
  imageToVideoAi: 'IMAGE_TO_VIDEO_AI',
  bookSummary: 'BOOK_SUMMARY',
  longVideoPromo: 'LONG_VIDEO_PROMO',
  splitScreenExplainer: 'SPLIT_SCREEN_EXPLAINER',
  talkingHeadVideo: 'AI_VIDEO_POLISHER',
  talkingHeadShorts: 'AI_SHORTS_POLISHER',
  aiVideoPolisher: 'AI_VIDEO_POLISHER',
  aiShortsPolisher: 'AI_SHORTS_POLISHER',
  screenRecording: 'SCREEN_RECORDING',
};

// AW2 Fix: Remotion deleteAfter aligned to match the S3 lifecycle (TEMP_MEDIA_EXPIRATION_DAYS=2 = 48h).
// All renderMediaOnLambda calls use '2-days' so both deletion mechanisms are consistent.
// The API response retentionHours: 48 also matches.
const MAX_RENDER_WINDOW_SECONDS = 90;
const MAX_AUTO_CAPTION_SECONDS = 90;
// BE6 Fix: explicit named constants for all 9:16 video types (all cap at 90s)
const MAX_SPLIT_SCREEN_SECONDS = 90;
const MAX_AI_SHORTS_POLISHER_SECONDS = 90;
const MAX_YOUTUBE_SUBTITLE_SECONDS = 5 * 60; // 300 seconds (5 minutes strictly per user standard)
const MAX_IMAGE_TO_VIDEO_SECONDS = 5 * 60; // 300 seconds (5 minutes strictly per user standard)
const MAX_FACELESS_VIDEO_SECONDS = 5 * 60; // 300 seconds (5 minutes strictly per user standard)
const MAX_BOOK_SUMMARY_SECONDS = 5 * 60; // 300 seconds (5 minutes strictly per user standard)
const MAX_AI_VIDEO_POLISHER_SECONDS = 5 * 60; // 300 seconds (5 minutes strictly per user standard)

function getMaxRenderWindowSecondsForTemplate(templateName?: ReelTemplateName | null): number {
  if (templateName === 'AUTO_CAPTION_GENERATOR') {
    return MAX_AUTO_CAPTION_SECONDS;
  }
  if (templateName === 'YOUTUBE_SUBTITLE_GENERATOR') {
    return MAX_YOUTUBE_SUBTITLE_SECONDS;
  }
  if (templateName === 'IMAGE_TO_VIDEO_AI') {
    return MAX_IMAGE_TO_VIDEO_SECONDS;
  }
  if (templateName === 'BOOK_SUMMARY') {
    return MAX_BOOK_SUMMARY_SECONDS;
  }
  if (templateName === 'AI_VIDEO_POLISHER') {
    return MAX_AI_VIDEO_POLISHER_SECONDS;
  }
  if (
    templateName === 'FACELESS_VIDEO' ||
    templateName === 'AI_VIDEO_GENERATOR' ||
    // RT7 Fix: LONG_VIDEO_PRO was merged into facelessVideo — removed stale case
    (templateName as string) === 'FACELESS_LONG_VIDEO'
  ) {
    return MAX_FACELESS_VIDEO_SECONDS;
  }
  return MAX_RENDER_WINDOW_SECONDS;
}

// Curated whiteboard boards the dashboard can choose from. Unknown values fall back safely.
// Compare Explainer visual options — validated against fixed allow-lists.
const COMPARE_THEMES = new Set(['light', 'dark', 'bold', 'white']);
const COMPARE_TONES = new Set(['versus', 'goodBad']);
const COMPARE_WINNERS = new Set(['left', 'right', 'none']);
function resolveCompareTheme(value: string): string {
  const v = String(value || '').trim();
  return COMPARE_THEMES.has(v) ? v : 'light';
}
function resolveCompareTone(value: string): string {
  const v = String(value || '').trim();
  return COMPARE_TONES.has(v) ? v : 'versus';
}
function resolveCompareWinner(value: string): string {
  const v = String(value || '').trim();
  return COMPARE_WINNERS.has(v) ? v : 'none';
}

const WHITEBOARD_BOARDS = new Set(['corporate-luxury', 'classroom', 'dark-modern', 'coworking']);
function resolveWhiteboardBoard(value: string): string {
  const normalized = String(value || '').trim().toLowerCase();
  return WHITEBOARD_BOARDS.has(normalized) ? normalized : 'corporate-luxury';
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

  // ── SEQUENTIAL MODE: no phrases provided — distribute images evenly across duration ──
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

  // Collect images that were NOT used in anchor matches — use them to fill gaps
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
  const bgmKey = readString(body.bgmKey);
  const bgmVolume = typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.15;
  const subtitleStyle = readString(body.subtitleStyle) || 'demo-storyteller';
  const explanationImageKey = readString(body.explanationImageKey);
  const promoThumbnailImageKey = readString(body.thumbnailKey || body.promoThumbnailKey);
  const topicTitle = readString(body.topicTitle);
  const design = toDesign(readString(body.design));
  const languageHint = toLanguageHint(readString(body.language || body.displayLanguage || body.typographyLanguage));

  // Preview-edited captions/scenes — if present, skip transcription+planning and use these directly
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
  const composition = (templateName === 'AUTO_CAPTION_GENERATOR' && body.aspectRatio === '16:9')
    ? 'AUTO-CAPTION-GENERATOR-LANDSCAPE'
    : (templateName === 'SCREEN_RECORDING' && body.aspectRatio === '9:16')
      ? 'SCREEN-RECORDING-SHORTS'
      : templateConfig.compositionId;
  const userId = readString(body.userId);
  const jobStartedAt = Date.now();
  const timings: Record<string, number> = {};
  const markTiming = (stage: string) => {
    timings[stage] = Date.now() - jobStartedAt;
    return timings[stage];
  };
  const userEmail = readString(body.userEmail || body.email);
  const isFounder = isFounderEmail(userEmail) || isFounderUser(userId);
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
            if (item.startsWith('http://') || item.startsWith('https://') || item.startsWith('data:')) {
              if (item.includes('storage.googleapis.com')) {
                console.warn('[resolvedCustomUrls] Dropping legacy GCS URL:', item.slice(0, 80));
                return '';
              }
              return item;
            }
            // S3 key (no scheme): generate presigned read URL
            if (!item.startsWith('/') && !item.startsWith('assets/')) {
              return readString(await createReadUrl(item));
            }
            // Local public asset path (e.g. /assets/reusable/images/2d/...):
            // These are NOT accessible inside AWS Lambda — must read from disk and upload to S3.
            const cleanRelative = item.replace(/^\/+/, '');
            const diskPath = path.join(process.cwd(), 'public', cleanRelative);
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
            console.log('[resolvedCustomUrls] Uploaded local asset to S3:', safeBasename, '→', s3Key);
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
            if (!key || typeof key !== 'string') return '';
            if (key.startsWith('http://') || key.startsWith('https://')) {
              return key;
            }
            return readString(await createReadUrl(key));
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
          if (!anchorUrl || typeof anchorUrl !== 'string') return { url: '', targetPhrase: anchor?.targetPhrase, sequenceIndex: idx, originalKey: '' };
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

    const customBgmUrl = bgmKey ? readString(await createReadUrl(bgmKey)) : (readString(body.bgmUrl) || '');
    markTiming('signed_url_prepare_ms');

    if (mode === 'compare' && comparisonImageUrls.length !== 2) {
      return NextResponse.json(
        { ok: false, error: 'Compare visual URLs could not be prepared. Please re-upload both visuals.' },
        { status: 422 },
      );
    }
    const config = readLambdaConfig();
    if (!config.ok) return NextResponse.json({ ok: false, error: config.error }, { status: 503 });

    // ── AUTO CAPTION / YOUTUBE SUBTITLE GENERATOR FAST PATH (Direct S3 URL + Groq Whisper + Remotion Lambda) ──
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
      const inputProps: Record<string, unknown> = {
        mediaSrc: mediaUrl,
        mediaType,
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

    // ── IMAGE TO VIDEO AI (16:9 Widescreen, scene flow synced to script, Ken Burns camera motion, 2.5D parallax subtitles) ──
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

      // ── Step A: Resilient Sub-Batch Multimodal Vision Analysis (Zero Crash Guarantee) ──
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

      // ── VISUAL DIVERSITY & NULL-SAFETY POST-PROCESSOR ──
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
        // AW5 Fix: framesPerLambda: 120 was ignored here — startRenderWithCapacityRetry deletes it.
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

    // ── SPLIT SCREEN EXPLAINER (9:16 Vertical, 50% Top Explanation Visuals + 50% Bottom Creator Video) ──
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
        // AW5 Fix: framesPerLambda: 120 was ignored here — startRenderWithCapacityRetry deletes it.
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

    // ── AI VIDEO GENERATOR (16:9 Cinema Full HD, Creative Director Planned Scenes, CapCut Multitrack Timeline) ──
    if (mode === 'aiVideoGenerator') {
      const prompt = readString(body.prompt) || readString(body.topicTitle) || 'AI Video Production';
      const rawScenes = body.scenes;
      const rawCaptions = body.captions;
      const videoDuration = Math.min(300, Math.max(15, readFiniteNumber(body.durationSeconds, 45)));
      const subtitleStyle = readString(body.subtitleStyle) || readString(body.captionThemeId) || 'pop-word';
      const finalBgmUrl = customBgmUrl || readString(body.bgmUrl) || 'https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com/assets/reusable/music/parasail-silent-partner.mp3';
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
        // AW5 Fix: framesPerLambda: 120 was ignored here — startRenderWithCapacityRetry deletes it.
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

    // ── BOOK SUMMARY VIDEO (16:9 Full HD, pre-planned scenes, Groq Whisper captions, GA Orange design system) ──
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
        // AW5 Fix: framesPerLambda: 120 was ignored here — startRenderWithCapacityRetry deletes it.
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

    // ── LONG VIDEO PRO (AI-directed 16:9 with scene planning, visual matching, kinetic typography) ──
    // ── longVideoPro is now merged into facelessVideo ──
    // This block is intentionally removed. All requests that previously used
    // mode='longVideoPro' now use mode='facelessVideo' throughout the codebase.

    // ── LONG VIDEO CLIPS FLOW (transcribe → pick best moments → multi-render) ──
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

    // ── Resilient Fast Path: Reuse confirmed storyboard transcript & captions ──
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
            bgmUrl: customBgmUrl || readString(body.bgmUrl) || (body.bgmTrackId && body.bgmTrackId !== 'none' ? ('assets/reusable/music/' + (body.bgmTrackId === 'parasail' ? 'parasail-silent-partner.mp3' : body.bgmTrackId === '19th-floor' ? '19th-floor-bobby-richards.mp3' : body.bgmTrackId === 'dutty-vibe' ? 'dutty-vibe-tracks.mp3' : body.bgmTrackId === 'book-rental' ? 'book-the-rental-wit-it-rage.mp3' : body.bgmTrackId === 'crimson-fly' ? 'crimson-fly-huma-huma.mp3' : 'parasail-silent-partner.mp3')) : undefined),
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

          // Pass word-level timestamps so planner can compute real timing.
          const wbPlan = body.plan ? body.plan : await planWhiteboardVideo({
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
            bgmUrl: customBgmUrl || readString(body.bgmUrl) || (body.bgmTrackId && body.bgmTrackId !== 'none' ? ('assets/reusable/music/' + (body.bgmTrackId === 'parasail' ? 'parasail-silent-partner.mp3' : body.bgmTrackId === '19th-floor' ? '19th-floor-bobby-richards.mp3' : body.bgmTrackId === 'dutty-vibe' ? 'dutty-vibe-tracks.mp3' : body.bgmTrackId === 'book-rental' ? 'book-the-rental-wit-it-rage.mp3' : body.bgmTrackId === 'crimson-fly' ? 'crimson-fly-huma-huma.mp3' : 'parasail-silent-partner.mp3')) : undefined),
            bgmVolume: typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.12,
            enableSfx: body.enableSfx !== false,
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
              { title: videoTitle, headingFont, bodyFont, backgroundTheme, aspectRatio: targetAspectRatio, videoType: targetVideoType }
            );
          const graphicScenes = planFacelessGraphics(blueprint.scenes);
          blueprint.scenes = graphicScenes;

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

          // ── Strict Visual Composition Rule (Founder Directive) ──
          // Maximum 10% stock image share of video timeline.
          // Remaining 90%+ is explained through animated text, large detailed SVG illustrations,
          // diagrams, shapes, infographics, and motion graphics.
          const totalDurationSec = renderWindow.durationSeconds || 60;
          const maxImageDurationAllowed = totalDurationSec * 0.40; // balanced 40% S3 image/B-roll share
          const totalSceneCount = blueprint.scenes.length || 1;
          const maxImageScenesAllowed = Math.max(2, Math.min(8, Math.floor(totalSceneCount * 0.40)));

          let mappedBrollUrls: Record<number, string> = {};
          const userProvidedBroll = (body.brollUrls && typeof body.brollUrls === 'object') ? body.brollUrls : {};

          // If user uploaded images for facelessVideo without pre-planned brollUrls,
          // analyze them with Gemini Vision and semantically place them into matching scenes.
          if (Object.keys(userProvidedBroll).length === 0 && uploadedImageUrls.length > 0) {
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

          if (Object.keys(userProvidedBroll).length > 0) {
            // If user provided brollUrls in studio, strictly enforce the 10% maximum budget
            let currentImageDuration = 0;
            for (const [sNumStr, url] of Object.entries(userProvidedBroll)) {
              if (!url) continue;
              const sNum = Number(sNumStr);
              const sceneItem = blueprint.scenes.find((s: any) => s.sceneNumber === sNum);
              const sceneDur = sceneItem?.duration || 5;
              if (currentImageDuration + sceneDur <= maxImageDurationAllowed && Object.keys(mappedBrollUrls).length < maxImageScenesAllowed) {
                mappedBrollUrls[sNum] = String(url);
                currentImageDuration += sceneDur;
              }
            }
          }

          // If no broll mapped yet, check if AI planner assigned assetUrls directly onto scenes
          if (Object.keys(mappedBrollUrls).length === 0) {
            let currentImageDuration = 0;
            for (const s of blueprint.scenes) {
              if (s.assetUrl && currentImageDuration + (s.duration || 5) <= maxImageDurationAllowed && Object.keys(mappedBrollUrls).length < maxImageScenesAllowed) {
                mappedBrollUrls[s.sceneNumber] = String(s.assetUrl);
                currentImageDuration += (s.duration || 5);
              }
            }
          }

          if (Object.keys(mappedBrollUrls).length === 0 && maxImageScenesAllowed > 0) {
            try {
              const libraryMatches = await planImagesFromLibraryForScenes(blueprint.scenes, {
                aspectRatio: targetAspectRatio,
                videoType: 'facelessVideo',
                minimumScore: 4,
              });
              let currentImageDuration = 0;
              for (const [sNumStr, url] of Object.entries(libraryMatches)) {
                if (!url) continue;
                const sNum = Number(sNumStr);
                const sceneItem = blueprint.scenes.find((s: any) => s.sceneNumber === sNum);
                const sceneDur = sceneItem?.duration || 5;
                if (currentImageDuration + sceneDur <= maxImageDurationAllowed && Object.keys(mappedBrollUrls).length < maxImageScenesAllowed) {
                  mappedBrollUrls[sNum] = String(url);
                  currentImageDuration += sceneDur;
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
          const sfxEvents = isSfxExplicitlyDisabled ? [] : generateSFXEvents(blueprint.scenes as any, 30, renderWindow.durationSeconds);
          const chapterEvents = detectChaptersFromTranscript(transcriptChunks, 30);
          const stickerEvents = Array.isArray(body.stickerEvents) && body.stickerEvents.length > 0
            ? body.stickerEvents
            : [];

          // ── Autonomous Pre-Render Quality Assurance & Self-Healing Ecosystem ──
          const {
            healedScenes,
            healedBrollUrls,
            healedSfxEvents,
            auditReport,
          } = auditAndSelfHealVideoBlueprint({
            scenes: blueprint.scenes,
            durationSeconds: renderWindow.durationSeconds,
            backgroundTheme,
            aspectRatio: targetAspectRatio,
            videoType: targetVideoType,
            brollUrls: mappedBrollUrls,
            sfxEvents: isSfxExplicitlyDisabled ? [] : sfxEvents,
          });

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
            const qualityGate = assertPreRenderQualityGate({
              healedScenes,
              healedBrollUrls,
              durationSeconds: renderWindow.durationSeconds,
              fps: 30,
            });
            if (!qualityGate.passed) {
              throw new Error(`QUALITY_GATE_FAILED: ${qualityGate.violations.join('; ')}`);
            }
          }

          const creativeAssetsPlan =
            targetVideoType === 'facelessVideo'
              ? planCreativeAssetsForScenes(
                  healedScenes.map((sc: any, idx: number) => ({
                    headingText: sc.heading || videoTitle,
                    subheadingText: sc.supportingText || undefined,
                    bodyText:
                      typeof sc.bodyText === 'string' && sc.bodyText.trim()
                        ? sc.bodyText
                        : undefined,
                    // ── Correct field name mapping from SceneBlueprintItem ──
                    bulletItems:
                      Array.isArray(sc.listItems) && sc.listItems.length > 0
                        ? sc.listItems
                        : Array.isArray(sc.checklistItems) && sc.checklistItems.length > 0
                          ? sc.checklistItems
                          : undefined,
                    steps:
                      Array.isArray(sc.timelineSteps) && sc.timelineSteps.length > 0
                        ? sc.timelineSteps.map((s: string, i: number) => ({ title: s, label: `Step ${i + 1}` }))
                        : undefined,
                    chartData:
                      Array.isArray(sc.chartItems) && sc.chartItems.length > 0
                        ? sc.chartItems
                        : undefined,
                    comparison:
                      sc.comparisonItems?.left && sc.comparisonItems?.right
                        ? {
                            leftLabel: sc.comparisonItems.left,
                            rightLabel: sc.comparisonItems.right,
                            leftPoints: Array.isArray(sc.comparisonItems.leftPoints) ? sc.comparisonItems.leftPoints : undefined,
                            rightPoints: Array.isArray(sc.comparisonItems.rightPoints) ? sc.comparisonItems.rightPoints : undefined,
                          }
                        : undefined,
                    pros: undefined,
                    cons: undefined,
                    intent:
                      idx === 0 || sc.sceneType === 'hook'
                        ? 'hook'
                        : sc.sceneType === 'example_stat' || sc.statValue !== undefined
                          ? 'stat'
                          : sc.sceneType === 'transition' || sc.layoutType === 'chapter_title'
                            ? 'chapter'
                          : sc.comparisonItems?.left || sc.layoutType === 'comparison' || sc.layoutType === 'vs_battle' || sc.layoutType === 'before_after_transformation'
                            ? 'comparison'
                          : sc.layoutType === 'horizontal_process' || sc.layoutType === 'workflow' || sc.layoutType === 'checklist' || sc.layoutType === 'roadmap'
                            ? 'process'
                          : sc.sceneType === 'cta' || sc.layoutType === 'creator_celebration' || sc.layoutType === 'fullscreen_statement'
                            ? 'cta'
                          : sc.layoutType === 'quote'
                            ? 'quote'
                          : sc.layoutType === 'image_text' || sc.layoutType === 'full_bleed_visual'
                            ? 'story'
                            : 'concept',
                    durationSec: Number(sc.duration) || 5,
                    highlightWords: Array.isArray(sc.highlightedWords)
                      ? sc.highlightedWords
                      : undefined,
                    imageUrl: healedBrollUrls[Number(sc.sceneNumber)]
                      ? toAbsoluteS3AssetUrl(healedBrollUrls[Number(sc.sceneNumber)])
                      : (sc.assetUrl ? toAbsoluteS3AssetUrl(sc.assetUrl) : undefined),
                    imageRegion:
                      sc.imagePlacement === 'left-half' || sc.imagePlacement === 'right-half' || sc.imagePlacement === 'full' || sc.imagePlacement === 'top-half'
                        ? sc.imagePlacement
                        : undefined,
                    imageEffect: sc.imageEffect || undefined,
                    numberStat:
                      sc.statValue !== undefined && sc.statValue !== null && sc.statValue !== ''
                        ? {
                            value: Number(String(sc.statValue).replace(/[^0-9.-]/g, '')) || 0,
                            prefix: /^[$€£₹]/.test(String(sc.statValue)) ? String(sc.statValue)[0] : undefined,
                            suffix: /%$/.test(String(sc.statValue)) ? '%' : /x$/i.test(String(sc.statValue)) ? 'x' : undefined,
                            label: sc.statLabel || sc.heading || '',
                          }
                        : undefined,
                  })),
                  {
                    aspectRatio: targetAspectRatio,
                    captionsEnabled:
                      body.showCaptions !== false && body.enableCaptions !== false,
                    headingFont,
                    bodyFont,
                    visualTheme,
                    bgmMood: readString(body.facelessBgmMood) || readString(body.bgmMood) || undefined,
                    autoAttachS3Images: true,
                  }
                )
              : undefined;

          const isBgmDisabled =
            body.bgmEnabled === false ||
            body.musicEnabled === false ||
            readString(body.facelessBgmMood) === 'none' ||
            readString(body.bgmTrackId) === 'none';
          const resolvedBgmUrl = isBgmDisabled
            ? 'none'
            : (customBgmUrl ||
                readString(body.bgmUrl) ||
                readString(body.musicUrl) ||
                creativeAssetsPlan?.bgmUrl ||
                'assets/reusable/music/parasail-silent-partner.mp3');

          return {
            title: videoTitle,
            creatorHandle: readString(body.creatorHandle) || undefined,
            fontFamily: primaryFont,
            headingFont,
            subheadingFont,
            typographyFont: bodyFont,
            accentFont: readString(body.accentFont) || 'Lora',
            backgroundTheme,
            canvasTexture: readString(body.canvasTexture) || 'solid',
            customBgUrl: readString(body.customBgUrl) || '',
            subtitleStyle,
            captionThemeId: subtitleStyle || 'classic-clean',
            captionAnimationStyle,
            captionPosition,
            autoDucking: body.autoDucking !== false,
            duckingDb: typeof body.duckingDb === 'number' ? body.duckingDb : -14,
            sceneTransitionStyle: readString(body.sceneTransitionStyle) || 'crossfade',
            pacingStyle: readString(body.pacingStyle || body.facelessPacingStyle) || 'clean',
            bgmEnabled: !isBgmDisabled,
            musicUrl: resolvedBgmUrl,
            musicSrc: resolvedBgmUrl,
            musicVolume: (body.bgmEnabled === false || body.musicEnabled === false) ? 0 : (typeof body.bgmVolume === 'number' ? body.bgmVolume : (typeof body.facelessBgmVolume === 'number' ? body.facelessBgmVolume : 0.12)),
            bgmUrl: resolvedBgmUrl,
            bgmVolume: (body.bgmEnabled === false || body.musicEnabled === false) ? 0 : (typeof body.bgmVolume === 'number' ? body.bgmVolume : (typeof body.facelessBgmVolume === 'number' ? body.facelessBgmVolume : 0.12)),
            sceneBlueprint: healedScenes,
            creativeAssetsPlan,
            brollUrls: Object.fromEntries(
              Object.entries(healedBrollUrls).map(([k, v]) => [k, toAbsoluteS3AssetUrl(v)])
            ),
            sfxEvents: healedSfxEvents,
            chapterEvents,
            stickerEvents,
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
      fontFamily: readString(body.captionFontFamily || body.fontFamily) || (subtitleLang ? getFontForLanguage(subtitleLang) : captionPreset?.fontFamily) || undefined,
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
      durationSeconds: Math.min(maxRenderSeconds, requestedDurationSeconds || renderWindow.durationSeconds || transcription.durationSeconds || maxRenderSeconds),
      renderWindowSeconds: Math.min(maxRenderSeconds, requestedDurationSeconds || renderWindow.durationSeconds || transcription.durationSeconds || maxRenderSeconds),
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

      ...(mode === 'talkingHeadShorts' || mode === 'aiShortsPolisher' || (templateName as string) === 'AI_SHORTS_POLISHER'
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
            layerItems: Array.isArray(body.layerItems) ? body.layerItems : [],
            mediaItems: Array.isArray(body.mediaItems) ? body.mediaItems : [],
            curvedArrows: Array.isArray(body.curvedArrows) ? body.curvedArrows : undefined,
            equationFormula: body.equationFormula || undefined,
            comparisonBanner: body.comparisonBanner || undefined,
            // Fix RT2: polisher templates use brandWatermark prop (not watermark)
            brandWatermark: !isFounder && (!access?.activePaidPlan || Boolean(access?.watermark)),
          };
        })()
        : {}),
      ...(mode === 'talkingHeadVideo' || mode === 'aiVideoPolisher' || (templateName as string) === 'AI_VIDEO_POLISHER'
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
            layerItems: Array.isArray(body.layerItems) ? body.layerItems : [],
            mediaItems: Array.isArray(body.mediaItems) ? body.mediaItems : [],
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

type RenderImageRepairContext = {
  templateName: ReelTemplateName;
  userId: string;
  mediaKey: string;
  topicTitle?: string;
};

type RenderImageReference = {
  path: string;
  sceneId?: string;
  assetId?: string;
  s3Key?: string;
  url: string;
  set: (value: string) => void;
  repairAsFrame?: (reason: string) => void;
};

async function repairRenderImageSources(inputProps: Record<string, unknown>, context: RenderImageRepairContext) {
  const fallback = getRenderImageFallback();
  const refs = collectRenderImageReferences(inputProps);
  const failures: Array<{ path: string; sceneId?: string; assetId?: string; s3Key?: string; url: string; reason: string; fallback: string }> = [];
  const localS3UploadCache = new Map<string, string>();

  for (const ref of refs) {
    const rawUrl = typeof ref.url === 'string' ? ref.url : (ref.url ? String((ref.url as any).url || ref.url) : '');
    if (!rawUrl || typeof rawUrl !== 'string') {
      ref.set(fallback.src);
      continue;
    }

    // If local asset path, upload to S3 so AWS Lambda can fetch it
    if (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://') && !rawUrl.startsWith('data:')) {
      if (localS3UploadCache.has(rawUrl)) {
        ref.set(localS3UploadCache.get(rawUrl)!);
        continue;
      }
      const localResult = await uploadLocalAssetToS3(rawUrl, context.userId);
      if (localResult.ok && localResult.s3Url) {
        localS3UploadCache.set(rawUrl, localResult.s3Url);
        ref.set(localResult.s3Url);
        continue;
      }
      ref.set(fallback.src);
      failures.push({
        path: ref.path,
        sceneId: ref.sceneId,
        assetId: ref.assetId,
        s3Key: ref.s3Key || extractS3KeyFromUrl(ref.url),
        url: redactSignedUrl(ref.url),
        reason: 'reason' in localResult ? (localResult as any).reason : 'LOCAL_ASSET_S3_UPLOAD_FAILED',
        fallback: fallback.src,
      });
      continue;
    }

    const validation = await validateRenderableImageSource(ref.url);
    if (validation.ok) continue;
    ref.set(fallback.src);
    failures.push({
      path: ref.path,
      sceneId: ref.sceneId,
      assetId: ref.assetId,
      s3Key: ref.s3Key || extractS3KeyFromUrl(ref.url),
      url: redactSignedUrl(ref.url),
      reason: validation.reason,
      fallback: fallback.src,
    });
  }

  if (failures.length) {
    console.error('Render image preflight repaired failed sources', {
      templateName: context.templateName,
      userId: sanitizeSegment(context.userId),
      mediaKey: context.mediaKey,
      topicTitle: context.topicTitle,
      failures,
    });
  }

  return { inputProps, failures };
}

async function uploadLocalAssetToS3(src?: string, userId?: string): Promise<{ ok: true; s3Url: string } | { ok: false; reason: string }> {
  try {
    const cleanSrc = String(src || '').replace(/^\/+/, '');
    if (!cleanSrc) return { ok: false, reason: 'EMPTY_SRC' };
    const possible = [
      path.join(process.cwd(), cleanSrc),
      path.join(process.cwd(), 'public', cleanSrc),
      path.join(process.cwd(), 'public', decodeURIComponent(cleanSrc)),
    ];
    const diskPath = possible.find((f) => fs.existsSync(f));
    if (!diskPath) {
      return { ok: false, reason: 'LOCAL_IMAGE_FILE_NOT_FOUND' };
    }
    const fileBytes = await fs.promises.readFile(diskPath);
    const ext = path.extname(diskPath).toLowerCase();
    const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    const safeBasename = path.basename(diskPath).replace(/[^a-zA-Z0-9.-]/g, '_');
    const { key: s3Key } = await uploadTemporaryMediaObject({
      body: new Uint8Array(fileBytes),
      contentType,
      fileName: safeBasename,
      mode: 'image',
      userId: userId || 'anonymous',
      purpose: 'render-stock-asset',
    });
    const signedUrl = readString(await createReadUrl(s3Key));
    if (signedUrl) {
      return { ok: true, s3Url: signedUrl };
    }
    return { ok: false, reason: 'S3_SIGNED_URL_FAILED' };
  } catch (err) {
    return { ok: false, reason: `LOCAL_UPLOAD_FAILED_${sanitizeSegment(err instanceof Error ? err.message : 'unknown')}` };
  }
}

function collectRenderImageReferences(inputProps: Record<string, unknown>) {
  const refs: RenderImageReference[] = [];
  const assetTimeline = Array.isArray(inputProps.assetTimeline) ? inputProps.assetTimeline : [];
  assetTimeline.forEach((item, index) => {
    if (!isRecord(item)) return;
    const kind = readString(item.kind);
    if (kind === 'frame') return;
    if (!readString(item.src)) {
      convertAssetTimelineItemToFrame(item, index, 'EMPTY_IMAGE_SRC');
      return;
    }
    refs.push({
      path: `assetTimeline[${index}].src`,
      sceneId: readString(item.overlayId || item.id),
      assetId: readString(item.id),
      s3Key: readString(item.s3Key || item.key),
      url: readString(item.src),
      set: (value) => {
        item.src = value;
      },
      repairAsFrame: (reason) => convertAssetTimelineItemToFrame(item, index, reason),
    });
  });

  const overlayTimeline = Array.isArray(inputProps.overlayTimeline) ? inputProps.overlayTimeline : [];
  overlayTimeline.forEach((item, index) => {
    if (!isRecord(item) || !isRecord(item.primaryVisual)) return;
    const primaryVisual = item.primaryVisual;
    const type = readString(primaryVisual.type);
    if (type && type !== 'image') return;
    const assetId = readString(primaryVisual.assetId);
    if (!assetId && !type) return;
    refs.push({
      path: `overlayTimeline[${index}].primaryVisual.assetId`,
      sceneId: readString(item.id),
      assetId,
      s3Key: readString(primaryVisual.s3Key || primaryVisual.key),
      url: assetId,
      set: (value) => {
        primaryVisual.assetId = value;
        primaryVisual.type = 'image';
      },
      repairAsFrame: () => {
        primaryVisual.assetId = '';
        primaryVisual.type = 'none';
      },
    });
  });

  const externalVisualAssets = Array.isArray(inputProps.externalVisualAssets) ? inputProps.externalVisualAssets : [];
  externalVisualAssets.forEach((item, index) => {
    if (!isRecord(item)) return;
    refs.push({
      path: `externalVisualAssets[${index}].src`,
      assetId: readString(item.id),
      s3Key: readString(item.s3Key || item.key),
      url: readString(item.src),
      set: (value) => {
        item.src = value;
      },
    });
  });

  const imageSources = Array.isArray(inputProps.imageSources) ? inputProps.imageSources : [];
  imageSources.forEach((src, index) => {
    refs.push({
      path: `imageSources[${index}]`,
      url: readString(src),
      set: (value) => {
        imageSources[index] = value;
      },
    });
  });

  const imageScenes = Array.isArray(inputProps.imageScenes) ? inputProps.imageScenes : [];
  imageScenes.forEach((item, index) => {
    if (!isRecord(item)) return;
    refs.push({
      path: `imageScenes[${index}].imageSrc`,
      sceneId: readString(item.id),
      assetId: readString(item.imageId),
      s3Key: readString(item.s3Key || item.key),
      url: readString(item.imageSrc),
      set: (value) => {
        item.imageSrc = value;
      },
    });
  });

  const scenes = Array.isArray(inputProps.scenes) ? inputProps.scenes : [];
  scenes.forEach((item, index) => {
    if (!isRecord(item)) return;
    const url = readString(item.imageUrl);
    if (!url) return;
    refs.push({
      path: `scenes[${index}].imageUrl`,
      sceneId: readString(item.id),
      url,
      set: (value) => {
        item.imageUrl = value;
      },
    });
  });

  // Direct top-level single image props across modes (compare, promo, etc.)
  ['leftImageUrl', 'rightImageUrl', 'thumbnailUrl', 'thumbnailSrc', 'backgroundImageUrl', 'customImageUrl', 'characterImageUrl'].forEach((propKey) => {
    const rawVal = readString(inputProps[propKey]);
    if (rawVal) {
      refs.push({
        path: propKey,
        url: rawVal,
        set: (value) => {
          inputProps[propKey] = value;
        },
      });
    }
  });

  return refs;
}

function convertAssetTimelineItemToFrame(item: Record<string, unknown>, index: number, reason: string) {
  const source = [
    item.frameText,
    item.title,
    item.assetBrief,
    item.category,
    item.overlayId,
  ].map(readString).filter(Boolean).join(' ');
  item.kind = 'frame';
  item.src = '';
  item.title = readString(item.title) || buildRenderFrameKeyword(source || `Scene ${index + 1}`);
  item.frameText = readString(item.frameText) || buildRenderFrameKeyword(source || readString(item.title) || `Scene ${index + 1}`);
  item.frameLabel = readString(item.frameLabel) || 'KEY POINT';
  item.frameType = readString(item.frameType) || 'InfoCard';
  item.frameReason = reason === 'EMPTY_IMAGE_SRC' ? 'missing-image' : 'low-confidence-image';
  item.tags = Array.isArray(item.tags)
    ? uniqueStrings([...item.tags.map(readString), 'remotion-frame', reason].filter(Boolean))
    : ['remotion-frame', reason];
}

function buildRenderFrameKeyword(value: string) {
  const stopWords = new Set(['scene', 'image', 'visual', 'asset', 'selected', 'bottom', 'layer', 'the', 'and', 'for', 'with']);
  const words = String(value || '')
    .replace(/[^a-zA-Z0-9₹$% ]+/g, ' ')
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 2 || /^[₹$%]?\d/.test(word))
    .filter((word) => !stopWords.has(word.toLowerCase()));
  return (words.slice(0, 2).join(' ') || 'KEY POINT').toUpperCase();
}

async function validateRenderableImageSource(src: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const value = readString(src);
  if (!value) return { ok: false, reason: 'EMPTY_IMAGE_SRC' };
  if (/^data:image\//i.test(value)) return { ok: true };
  if (/^blob:/i.test(value)) return { ok: false, reason: 'BLOB_URL_NOT_RENDERABLE' };
  if (/^https?:\/\//i.test(value)) return validateRemoteImageUrl(value);
  return validateLocalImageSource(value);
}

async function validateRemoteImageUrl(url: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (/cloudinary\.com/i.test(url) || /amazonaws\.com/i.test(url)) {
    return { ok: true };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), RENDER_IMAGE_URL_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, reason: `REMOTE_IMAGE_HTTP_${response.status}` };
    const contentType = response.headers.get('content-type') || '';
    if (contentType && !/^image\//i.test(contentType) && !/octet-stream/i.test(contentType)) {
      return { ok: false, reason: `REMOTE_IMAGE_BAD_CONTENT_TYPE_${contentType.slice(0, 48)}` };
    }
    return { ok: true };
  } catch (error) {
    const reason = error instanceof Error && error.name === 'AbortError'
      ? 'REMOTE_IMAGE_TIMEOUT'
      : `REMOTE_IMAGE_FETCH_FAILED_${sanitizeSegment(error instanceof Error ? error.message : 'unknown')}`;
    return { ok: false, reason };
  } finally {
    clearTimeout(timeout);
  }
}

function validateLocalImageSource(src?: string): { ok: true } | { ok: false; reason: string } {
  const cleanSrc = String(src || '').replace(/^\/+/, '');
  if (!cleanSrc) return { ok: false, reason: 'EMPTY_LOCAL_IMAGE_SRC' };
  if (!/\.(?:png|jpe?g|webp|avif)$/i.test(cleanSrc)) return { ok: false, reason: 'LOCAL_IMAGE_UNSUPPORTED_EXTENSION' };
  const possible = [
    path.join(process.cwd(), 'public', cleanSrc),
    path.join(process.cwd(), 'public', decodeURIComponent(cleanSrc)),
  ];
  return possible.some((file) => fs.existsSync(file))
    ? { ok: true }
    : { ok: false, reason: 'LOCAL_IMAGE_FILE_MISSING' };
}

function getRenderImageFallback() {
  return {
    src: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1788688233/person_calculating_typing_laptop_npimij.png',
    title: 'Fallback visual',
  };
}

function extractS3KeyFromUrl(value: string) {
  try {
    const url = new URL(value);
    const pathKey = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    if (/\.s3[.-]/i.test(url.hostname)) return pathKey;
    const [, ...rest] = pathKey.split('/');
    return rest.join('/') || pathKey;
  } catch {
    return '';
  }
}

function redactSignedUrl(value: string) {
  try {
    const url = new URL(value);
    for (const key of [...url.searchParams.keys()]) {
      if (/signature|credential|algorithm|expires|security-token|x-amz/i.test(key)) {
        url.searchParams.set(key, 'REDACTED');
      }
    }
    return url.toString();
  } catch {
    return value ? value.slice(0, 220) : '';
  }
}

async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function readLambdaConfig():
  | { ok: true; region: AwsRegion; functionName: string; serveUrl: string; concurrency: number }
  | { ok: false; error: string } {
  const region = readAwsRegion(process.env.REMOTION_AWS_REGION || process.env.AWS_REGION);
  const functionName = clean(process.env.REMOTION_LAMBDA_FUNCTION_NAME);
  const serveUrl = normalizeServeUrl(clean(process.env.REMOTION_LAMBDA_SERVE_URL));
  // AW10 Fix: Default aligned to 6 (matches .env.example REMOTION_LAMBDA_CONCURRENCY=6).
  // Note: memory/timeout/disk are set at deploy time via `npm run reel:lambda:deploy`, NOT here.
  // The concurrency field returned here is passed into renderMediaOnLambda but then overridden
  // by startRenderWithCapacityRetry which caps to a safe level per video length. (AW4)
  const configuredConcurrency = Number(process.env.REMOTION_LAMBDA_CONCURRENCY || 6);
  const concurrency = Math.min(30, Math.max(4, Number.isFinite(configuredConcurrency) ? configuredConcurrency : 6));
  if (!functionName || !serveUrl) {
    return { ok: false, error: 'The render system is not deployed yet.' };
  }
  return { ok: true, region, functionName, serveUrl, concurrency };
}

function normalizeServeUrl(value: string) {
  const latestSiteUrl = 'https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com/sites/itnavideo-render-30fps/index.html';
  if (!value) return latestSiteUrl;
  if (value.includes('itnavideo-video-explainer') || value.includes('apsouth1')) {
    return latestSiteUrl;
  }
  return value.includes('/sites/')
    ? value
    : latestSiteUrl;
}

async function startRenderWithCapacityRetry(request: LambdaRenderRequest) {
  // Bhide Composition Inspector: Strict audit & auto-fix before rendering
  if (request.inputProps && typeof request.inputProps === 'object') {
    const compositionId = String((request.inputProps as any).compositionId || request.composition || '');
    const bhideResult = inspectAndAutoFixComposition(compositionId, request.inputProps as Record<string, any>);
    if (bhideResult.appliedFixes.length > 0) {
      console.log(`[BHIDE_INSPECTOR_AUTO_FIX] Video composition "${compositionId}" auto-fixed:`, bhideResult.appliedFixes);
      request.inputProps = bhideResult.compositionProps;
    }
  }
  const frameRange = request.frameRange;
  const frameCount = frameRange && Array.isArray(frameRange) && typeof frameRange[0] === 'number' && typeof frameRange[1] === 'number' ? Math.max(30, frameRange[1] - frameRange[0] + 1) : 1800;

  // AWS Lambda in us-east-1 account concurrency quota is strictly limited (default ~10).
  // Total running Lambdas (workers + orchestrator) must NEVER exceed 6, otherwise AWS rejects with Rate Exceeded.
  // With max 5 minutes (9,000 frames), concurrency: 5 gives 1,800 frames per worker (~3.5 minutes render time, safely under the 15-minute Lambda timeout).
  // For a short video (e.g. 708 frames = ~24s), concurrency: 2 gives ~354 frames per worker (~30s render time).
  const cleanRequest = { ...request };
  delete (cleanRequest as any).framesPerLambda;

  // AWS Lambda in us-east-1 account concurrency quota is 10 total (orchestrator + workers).
  // Use 4 workers (5 total Lambdas) for short-form and 5 workers (6 total Lambdas) for long-form
  // so chunks finish well within the 900s Lambda timeout without exceeding the 10-execution quota.
  const configuredConcurrency = Number(process.env.REMOTION_LAMBDA_CONCURRENCY) || 5;
  const maxAccountConcurrency = Math.max(2, Math.min(5, configuredConcurrency));
  const safeConcurrency = Math.min(
    maxAccountConcurrency,
    frameCount > 3600 ? 5 : 4
  );

  const attempts: LambdaRenderRequest[] = [
    // Attempt 1: Optimal safe concurrency (2 to 4 workers max)
    { ...cleanRequest, concurrency: safeConcurrency, maxRetries: 3 },
    // Attempt 2: Conservative fallback (2 workers)
    { ...cleanRequest, concurrency: Math.max(2, Math.floor(safeConcurrency / 2)), maxRetries: 3 },
    // Attempt 3: Minimum parallel fail-safe (2 workers)
    { ...cleanRequest, concurrency: 2, maxRetries: 3 },
    // Attempt 4: Single-worker fail-safe when AWS account is heavily throttled
    { ...cleanRequest, concurrency: 1, maxRetries: 3 },
  ];
  let lastError: unknown;

  for (let index = 0; index < attempts.length; index += 1) {
    try {
      console.log(`[RENDER_INVOKE_ATTEMPT] Attempt ${index + 1}/${attempts.length}`, {
        concurrency: (attempts[index] as any).concurrency,
        maxRetries: attempts[index].maxRetries,
        composition: attempts[index].composition,
        frameCount,
      });
      return await renderMediaOnLambda(attempts[index]);
    } catch (error) {
      lastError = error;
      console.warn(`[RENDER_INVOKE_ERROR] Attempt ${index + 1} failed:`, error instanceof Error ? error.message : error);
      if (!isTemporaryRenderCapacityError(error) || index === attempts.length - 1) {
        throw error;
      }
      // Progressive backoff: 4s, 8s, 12s so AWS token bucket refills
      await sleep([4000, 8000, 12000][index] ?? 12000);
    }
  }

  throw lastError;
}

function isTemporaryRenderCapacityError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || '');
  return /concurrent.*limit|concurrency.*limit|rate exceeded|too many requests|toomanyrequests|limit exceeded|throttl/i.test(message);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function prepareAudioForTranscription(
  mediaKey: string,
  mediaUrl: string,
  fileName: string,
  contentType?: string,
  mediaType?: 'audio' | 'video' | 'image'
) {
  const isAudio = mediaType === 'audio' || /\.(mp3|wav|m4a|aac|flac|ogg)$/i.test(fileName);
  if (isAudio || !mediaKey) {
    return {
      audioUrl: mediaUrl,
      audioFileName: fileName,
      contentType: contentType || 'audio/mpeg',
      mediaType: 'audio' as const,
    };
  }

  return {
    audioUrl: mediaUrl,
    audioFileName: fileName,
    contentType: contentType || 'video/mp4',
    mediaType: 'video' as const,
  };
}

async function preparePlanningMediaForRender({
  mediaUrl,
  fileName,
  contentType,
  mediaType,
  userId,
  maxAllowedSeconds,
}: {
  mediaUrl: string;
  fileName: string;
  contentType?: string;
  mediaType: 'audio' | 'video';
  userId: string;
  maxAllowedSeconds?: number;
}) {
  const maxSeconds = maxAllowedSeconds && maxAllowedSeconds > 0
    ? maxAllowedSeconds
    : readPlanningMediaMaxSeconds();

  // Hardware safety (4GB RAM / slow disk): Zero local FFmpeg or disk downloads.
  // Direct S3 URL passes directly into cloud transcription (Groq/Gemini),
  // and Remotion Lambda trims dynamically via mediaTrimStartSeconds and durationSeconds.
  return {
    mediaUrl,
    fileName,
    contentType,
    transcriptionMediaUrl: mediaUrl,
    transcriptionFileName: fileName,
    transcriptionContentType: contentType,
    mediaKey: undefined,
    transcriptionMediaKey: undefined,
    clipped: false,
    maxSeconds,
  };
}

function readPlanningMediaMaxSeconds() {
  const value = Number(process.env.PLANNING_MEDIA_MAX_SECONDS || process.env.TRANSCRIPTION_MAX_SECONDS || DEFAULT_PLANNING_MEDIA_SECONDS);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.max(1, Math.min(MAX_RENDER_WINDOW_SECONDS, Math.round(value)));
}

async function transcribeForPlanning({
  mediaUrl,
  fileName,
  contentType,
  mediaType,
  language,
  outputLanguage,
  maxSeconds,
  skipMediaPreparation,
  prompt,
}: {
  mediaUrl: string;
  fileName: string;
  contentType?: string;
  mediaType: 'audio' | 'video';
  language?: string;
  outputLanguage?: string;
  maxSeconds?: number;
  skipMediaPreparation?: boolean;
  prompt?: string;
}) {
  let primaryWarning = '';
  try {
    const groqStart = Date.now();
    const result = await transcribeMediaUrlWithGroq({ mediaUrl, fileName, contentType, language, maxSeconds, skipMediaPreparation, prompt });
    console.log('[TIMING] Groq transcription:', Date.now() - groqStart, 'ms | hasTranscript:', Boolean(result.transcript));
    if (result.transcript) {
      if (!outputLanguage) {
        return { ...result, source: 'groq' as const };
      }
      const translateStart = Date.now();
      const translated = await repairTranscriptionToLanguage({
        ...result,
        source: 'groq' as const,
      }, outputLanguage);
      console.log('[TIMING] Translation to', outputLanguage, ':', Date.now() - translateStart, 'ms | applied:', translated.languageHint === outputLanguage);
      return translated;
    }
    primaryWarning = result.warning || 'Primary transcription returned an empty result.';
  } catch (error) {
    primaryWarning = error instanceof Error ? error.message : 'Primary transcription failed.';
    console.error('Groq transcription failed or rate-limited', {
      message: sanitizeUserFacingStatus(primaryWarning),
      contentType,
      mediaType,
    });
  }

  // Fallback to free Gemini Transcription Engine if Groq fails / rate-limits (429)
  try {
    console.log('[PIPELINE] Groq transcription unavailable/empty. Initiating Gemini audio transcription fallback...');
    const geminiStart = Date.now();
    const geminiResult = await transcribeMediaWithGeminiFallback({
      mediaUrl,
      fileName,
      contentType,
      maxSeconds,
    });

    if (geminiResult && geminiResult.transcript) {
      console.log(
        '[TIMING] Gemini fallback transcription succeeded in',
        Date.now() - geminiStart,
        'ms | words:',
        geminiResult.words?.length,
        '| segments:',
        geminiResult.segments?.length
      );
      if (!outputLanguage) {
        return { ...geminiResult, source: 'gemini' as const };
      }
      return repairTranscriptionToLanguage(
        { ...geminiResult, source: 'gemini' as const },
        outputLanguage
      );
    }
  } catch (geminiError) {
    console.error('[PIPELINE] Gemini transcription fallback also failed:', geminiError);
  }

  return {
    transcript: '',
    durationSeconds: 0,
    source: 'failed' as const,
    model: process.env.GROQ_TRANSCRIPTION_MODEL || 'whisper-large-v3-turbo',
    languageHint: undefined,
    warning: sanitizeUserFacingStatus(
      `Audio transcription failed: ${primaryWarning || 'No speech detected or audio quality too low.'}`,
    ),
  };
}

type PlanningTranscription = Awaited<ReturnType<typeof transcribeForPlanning>>;

async function repairTranscriptionEnglishIfNeeded<T extends GroqLikeTranscription>(transcription: T): Promise<T> {
  const combined = [
    transcription.transcript,
    ...(transcription.segments || []).map((segment) => segment.text),
  ].join(' ');
  if (!combined || (!hasHindiUrduScript(combined) && !hasRomanHinglish(combined))) return transcription;

  // Try Gemini first (free), fallback to OpenAI
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const prompt = [
        'Translate this short-form video transcription into clean natural English only.',
        'Preserve exact meaning, names, numbers, official terms, and factual claims.',
        'Do not add scene notes, summaries, headings, timestamps, or extra facts.',
        'Return ONLY valid JSON with keys "transcript" and "segments" (array of {index, text}). Segment count must match input. No markdown.',
        '',
        'CORRECTION DICTIONARY: sip→SIP, emi→EMI, rbi→RBI, nps→NPS, ppf→PPF, pan→PAN, gst→GST, nifty fifty→Nifty 50, demat→Demat, kyc→KYC, ipo→IPO, etf→ETF, upsc→UPSC, ssc→SSC',
        '',
        'INPUT:',
        JSON.stringify({ transcript: transcription.transcript, segments: (transcription.segments || []).map((seg, i) => ({ index: i, text: seg.text })) }),
      ].join('\n');

      const response = await ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: { temperature: 0.2, maxOutputTokens: 3000 },
      });
      const text = (response.text || '').replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
      const repaired = parseTranslationResponse(text);
      if (repaired?.transcript) {
        const repairedSegments = mergeRepairedSegments(transcription.segments, repaired.segments);
        return { ...transcription, transcript: repaired.transcript, segments: repairedSegments, words: undefined, languageHint: 'english', rawTranscript: transcription.rawTranscript || transcription.transcript };
      }
    } catch (err) {
      console.warn('[ENGLISH_REPAIR] Gemini processing bypassed:', err instanceof Error ? err.message : '');
    }
  }

  return transcription;
}

type GroqLikeTranscription = {
  transcript: string;
  words?: ReelWord[];
  segments?: ReelTranscriptSegment[];
  durationSeconds?: number;
  languageHint?: 'english' | 'hinglish';
  model: string;
  warning?: string;
  rawTranscript?: string;
  source: 'groq' | 'openai' | 'gemini';
};

const LANGUAGE_NAMES: Record<string, string> = {
  english: 'English',
  hinglish: 'clean Roman Hinglish (Hindi words in Latin script mixed with English)',
  hindi: 'Hindi in Devanagari script',
  urdu: 'Urdu in Urdu/Arabic script',
  kannada: 'Kannada in Kannada script',
  tamil: 'Tamil in Tamil script',
  telugu: 'Telugu in Telugu script',
  bengali: 'Bengali in Bengali script',
  marathi: 'Marathi in Devanagari script',
  gujarati: 'Gujarati in Gujarati script',
  farsi: 'Farsi/Persian in Persian script',
  arabic: 'Arabic in Arabic script',
  spanish: 'Spanish',
  french: 'French',
  german: 'German',
  portuguese: 'Portuguese',
  indonesian: 'Indonesian',
  russian: 'Russian',
  japanese: 'Japanese',
};

async function repairTranscriptionToLanguage<T extends GroqLikeTranscription>(transcription: T, outputLanguage: string): Promise<T> {
  // If output is English or Hinglish, use the existing English repair
  if (outputLanguage === 'english' || outputLanguage === 'hinglish') {
    return repairTranscriptionEnglishIfNeeded(transcription);
  }

  // For ALL other languages — translate via Gemini (free) or OpenAI (fallback)
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    console.error('[TRANSLATION] GEMINI_API_KEY missing — cannot translate to:', outputLanguage);
    return transcription;
  }

  const targetLang = LANGUAGE_NAMES[outputLanguage] || outputLanguage;

  try {
    console.log('[TRANSLATION] Gemini translating to:', targetLang, '| segments:', transcription.segments?.length || 0);
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: geminiKey });

    const prompt = `Translate this video transcription into ${targetLang}. Preserve meaning, names, numbers, and factual claims. Keep it natural and readable for short-form video subtitles. Return ONLY valid JSON with keys "transcript" (full translated text) and "segments" (array of {index, text}). Segment count must match input. No markdown, no explanation.\n\nINPUT:\n${JSON.stringify({ transcript: transcription.transcript, segments: (transcription.segments || []).map((seg, i) => ({ index: i, text: seg.text })) })}`;

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.3, maxOutputTokens: 3000 },
    });

    const text = (response.text || '').replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
    const parsed = parseTranslationResponse(text);
    if (!parsed?.transcript) {
      console.error('[TRANSLATION] Gemini empty result for:', outputLanguage, '| raw:', text.slice(0, 100));
      return transcription;
    }

    console.log('[TRANSLATION] Gemini success:', outputLanguage, '| segments:', parsed.segments.length);
    const translatedSegments = mergeRepairedSegments(transcription.segments, parsed.segments);
    return {
      ...transcription,
      transcript: parsed.transcript,
      segments: translatedSegments,
      words: undefined,
      languageHint: outputLanguage as any,
      rawTranscript: transcription.rawTranscript || transcription.transcript,
    };
  } catch (err) {
    console.warn('[TRANSLATION] Gemini translation bypassed:', err instanceof Error ? err.message : String(err));
    return transcription;
  }
}

function parseTranslationResponse(content: string): { transcript: string; segments: Array<{ index: number; text: string }> } | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content);
    if (!isRecord(parsed)) return null;
    const transcript = readString(parsed.transcript);
    const segments = Array.isArray(parsed.segments)
      ? parsed.segments
        .map((segment) => isRecord(segment)
          ? { index: Number(segment.index), text: readString(segment.text) }
          : null)
        .filter((segment): segment is { index: number; text: string } => Boolean(segment && Number.isFinite(segment.index) && segment.text))
      : [];
    return transcript ? { transcript, segments } : null;
  } catch {
    return null;
  }
}

function parseEnglishRepairResponse(payload: unknown): { transcript: string; segments: Array<{ index: number; text: string }> } | null {
  const text = extractResponsesText(payload);
  if (!text) return null;
  try {
    const parsed = JSON.parse(text);
    if (!isRecord(parsed)) return null;
    const transcript = readString(parsed.transcript);
    const segments = Array.isArray(parsed.segments)
      ? parsed.segments
        .map((segment) => isRecord(segment)
          ? { index: Number(segment.index), text: readString(segment.text) }
          : null)
        .filter((segment): segment is { index: number; text: string } => Boolean(segment && Number.isFinite(segment.index) && segment.text))
      : [];
    return { transcript, segments };
  } catch {
    return null;
  }
}

function extractResponsesText(payload: unknown): string {
  if (!isRecord(payload)) return '';
  const direct = readString(payload.output_text);
  if (direct) return direct;
  const output = Array.isArray(payload.output) ? payload.output : [];
  for (const item of output) {
    if (!isRecord(item) || !Array.isArray(item.content)) continue;
    for (const content of item.content) {
      if (!isRecord(content)) continue;
      const text = readString(content.text);
      if (text) return text;
    }
  }
  return '';
}

function mergeRepairedSegments(original: ReelTranscriptSegment[] | undefined, repaired: Array<{ index: number; text: string }>): ReelTranscriptSegment[] | undefined {
  if (!original?.length || repaired.length !== original.length) return original;
  const repairedByIndex = new Map(repaired.map((segment) => [segment.index, segment.text]));
  return original.map((segment, index) => ({
    ...segment,
    text: repairedByIndex.get(index) || segment.text,
  }));
}


function stabilizeCompareOverlayTimeline(
  overlays: Array<Record<string, unknown>>,
  captions: Array<{ start: number; end: number; text: string }>,
  durationSeconds: number,
  leftTitle: string,
  rightTitle: string,
) {
  const source: Array<Record<string, unknown>> = overlays.length
    ? overlays
    : captions.map((caption, index) => ({
      id: `compare-beat-${index + 1}`,
      start: caption.start,
      end: caption.end,
      text: caption.text,
      body: caption.text,
      title: '',
    }));

  const isShortReel = durationSeconds <= 20;
  const minHoldSeconds = isShortReel ? 1.5 : 3.0;
  const intentMinHold = isShortReel ? 0.7 : 1.5;
  const maxHoldSeconds = 6;
  const normalized = source
    .map((overlay, index) => {
      const start = Math.max(0, Number(overlay.start ?? captions[index]?.start ?? 0) || 0);
      const end = Math.min(
        durationSeconds,
        Math.max(Number(overlay.end ?? captions[index]?.end ?? start + 2.5) || start + 2.5, start + 0.6),
      );
      const text = readString(overlay.text || overlay.body || captions[index]?.text);
      const pose = readString(overlay.stickerPose || overlay.pose) || pickComparePoseForStableBeat(text, index, source.length, leftTitle, rightTitle);
      return {
        id: readString(overlay.id) || `compare-beat-${index + 1}`,
        start,
        end,
        text,
        body: readString(overlay.body || overlay.text || text),
        title: readString(overlay.title),
        stickerPose: pose,
        pose,
      };
    })
    .filter((overlay) => overlay.start < durationSeconds && overlay.end > overlay.start);

  const groups: typeof normalized = [];
  let current: typeof normalized[number] | null = null;
  let texts: string[] = [];

  const flush = () => {
    if (!current) return;
    const combined = texts.join(' ').replace(/\s+/g, ' ').trim();
    groups.push({
      ...current,
      text: combined || current.text,
      body: combined || current.body,
    });
    current = null;
    texts = [];
  };

  normalized.forEach((overlay, index) => {
    if (!current) {
      current = { ...overlay, id: `compare-pose-${groups.length + 1}` };
      texts = [overlay.text].filter(Boolean);
      return;
    }

    const heldFor = current.end - current.start;
    const intentChanged = overlay.stickerPose !== current.stickerPose;
    const sentenceEnded = /[.!?]$/.test(texts.join(' ').trim());
    const shouldBreak =
      heldFor >= maxHoldSeconds ||
      (intentChanged && heldFor >= intentMinHold) ||
      (sentenceEnded && heldFor >= minHoldSeconds) ||
      (index === normalized.length - 1 && heldFor >= minHoldSeconds);

    if (shouldBreak) {
      flush();
      current = { ...overlay, id: `compare-pose-${groups.length + 1}` };
      texts = [overlay.text].filter(Boolean);
      return;
    }

    current.end = overlay.end;
    texts.push(overlay.text);
  });

  flush();
  return groups.map((group, index) => ({
    ...group,
    id: `compare-pose-${index + 1}`,
    start: roundSeconds(group.start),
    end: roundSeconds(index === groups.length - 1 ? Math.min(durationSeconds, group.end) : group.end),
  }));
}

function pickComparePoseForStableBeat(textValue: string, index: number, total: number, leftTitle: string, rightTitle: string) {
  const text = readString(textValue).toLowerCase();
  const left = readString(leftTitle).toLowerCase();
  const right = readString(rightTitle).toLowerCase();
  if (index === 0 && (text.includes('welcome') || text.includes('hello') || text.includes('aaj') || text.includes('today') || text.includes('compare'))) {
    return 'sticker_welcome_intro_explainer';
  }
  if (/\b(final|conclusion|winner|best|recommend|verdict|khareed lo|buy this|yaad rakho|remember)\b/i.test(text)) {
    return 'sticker_success_conclusion_explainer';
  }
  if (/[?]/.test(text) || /\b(question|confus|doubt|which|kaunsa|konsa|kya farq|kya difference|why|how)\b/i.test(text)) {
    return 'sticker_questioning_surprised_explainer';
  }
  if (/\b(risk|problem|mistake|warning|issue|loss|avoid|danger|galti|nuksan|drawback|heating|cons)\b/i.test(text)) {
    return 'sticker_warning_issue_explainer';
  }
  if (left && right && text.includes(left) && text.includes(right)) {
    return 'sticker_comparing_both_sides_explainer';
  }
  if (right && text.includes(right)) {
    return 'sticker_pointing_right_side_explainer';
  }
  if (left && text.includes(left)) {
    return 'sticker_pointing_left_side_explainer';
  }
  if (/\b(vs|compare|comparison|difference|better|both|dono|tradeoff)\b/i.test(text)) {
    return 'sticker_comparing_both_sides_explainer';
  }
  if (/\b(price|pricing|cost|worth|specs|camera|display|battery|processor)\b/i.test(text)) {
    return 'sticker_thinking_analysis_explainer';
  }
  return 'sticker_general_explaining_key_point';
}

/**
 * Apply AI-planned sticker poses to the overlay timeline.
 * For each overlay, find which AI plan segment covers its midpoint and assign that pose.
 */
function applyStickerPlanToOverlays(
  overlays: Array<Record<string, unknown>>,
  stickerPlan: Array<{ start: number; end: number; pose: string }>,
): Array<Record<string, unknown>> {
  if (!stickerPlan.length) return overlays;

  return overlays.map((overlay) => {
    const overlayStart = Number(overlay.start || 0);
    const overlayEnd = Number(overlay.end || overlayStart + 2);
    const midpoint = (overlayStart + overlayEnd) / 2;

    // Find the AI plan segment that covers this overlay's midpoint
    const matchingPlan = stickerPlan.find((seg) => midpoint >= seg.start && midpoint <= seg.end);
    if (matchingPlan) {
      return { ...overlay, stickerPose: matchingPlan.pose, pose: matchingPlan.pose };
    }

    // Fallback: find the nearest plan segment if exact match fails
    let nearest = stickerPlan[0];
    let nearestDist = Infinity;
    for (const seg of stickerPlan) {
      const segMid = (seg.start + seg.end) / 2;
      const dist = Math.abs(midpoint - segMid);
      if (dist < nearestDist) { nearest = seg; nearestDist = dist; }
    }
    if (nearest && nearestDist < 10) {
      return { ...overlay, stickerPose: nearest.pose, pose: nearest.pose };
    }

    return overlay;
  });
}

function buildCompareCaptionsFromGroq(renderWindow: {
  transcript: string;
  words?: ReelWord[];
  segments?: ReelTranscriptSegment[];
  durationSeconds: number;
}) {
  const words = (renderWindow.words || [])
    .filter((word) => readString(word.word) && Number.isFinite(word.start) && Number.isFinite(word.end))
    .map((word) => ({
      start: Math.max(0, Number(word.start)),
      end: Math.max(Number(word.start) + 0.12, Number(word.end)),
      word: readString(word.word),
    }));

  if (words.length) {
    type CaptionGroup = { start: number; end: number; text: string; words?: Array<{ word: string; start: number; end: number }> };
    const captions: CaptionGroup[] = [];
    let group: typeof words = [];

    // Grouping tuned for natural, readable social captions — strict 3-5 word pills so each chunk
    // always fits on a SINGLE caption line without wrapping (supports 16:9 Faceless Video & 9:16 Shorts):
    //  - break on sentence-ending punctuation (. ! ?)
    //  - break on clause punctuation (, ; :) or speech pause (>= 0.45s) once >= 3 words
    //  - cap at 5 words & 28 chars so pills stay 3-5 words on 1 clean line
    const MAX_WORDS = 5;
    const MAX_SECONDS = 1.6;
    const MAX_CHARS = 28;
    const PAUSE_GAP_SECONDS = 0.45;

    const flush = () => {
      if (!group.length) return;
      captions.push({
        start: roundSeconds(group[0].start),
        end: roundSeconds(Math.max(group[group.length - 1].end, group[0].start + 0.55)),
        text: group.map((item) => item.word).join(' '),
        words: group.map((item) => ({ word: item.word, start: roundSeconds(item.start), end: roundSeconds(item.end) })),
      });
      group = [];
    };

    for (const word of words) {
      if (group.length) {
        const groupStart = group[0].start;
        const lastWord = group[group.length - 1];
        const currentChars = group.reduce((total, item) => total + item.word.length + 1, 0);
        const endsSentence = /[.!?]$/.test(lastWord.word);
        const endsClause = /[,;:—–]$/.test(lastWord.word);
        const pause = word.start - lastWord.end;
        const shouldBreak =
          group.length >= MAX_WORDS ||
          word.end - groupStart > MAX_SECONDS ||
          currentChars + word.word.length + 1 > MAX_CHARS ||
          pause > PAUSE_GAP_SECONDS ||
          endsSentence ||
          (group.length >= 3 && endsClause);
        if (shouldBreak) flush();
      }
      group.push(word);
    }
    flush();

    // Merge a tiny orphan final group (single short word) into the previous caption
    if (captions.length >= 2) {
      const last = captions[captions.length - 1];
      const lastWordCount = last.words?.length ?? last.text.split(/\s+/).length;
      if (lastWordCount <= 1 && last.end - last.start < 0.6) {
        const prev = captions[captions.length - 2];
        prev.end = last.end;
        prev.text = `${prev.text} ${last.text}`.trim();
        if (prev.words && last.words) prev.words = [...prev.words, ...last.words];
        captions.pop();
      }
    }

    return captions.filter((caption) => caption.text.trim());
  }

  const segments = (renderWindow.segments || [])
    .filter((segment) => readString(segment.text) && Number.isFinite(segment.start) && Number.isFinite(segment.end));

  if (segments.length) {
    return segments.flatMap((segment) => {
      const parts = readString(segment.text).split(/\s+/).filter(Boolean);
      const chunks: Array<{ start: number; end: number; text: string; words?: Array<{ word: string; start: number; end: number }> }> = [];
      const chunkSize = 4; // 3-5 words per pill: matches word-level MAX_WORDS=4 above
      const duration = Math.max(0.8, Number(segment.end) - Number(segment.start));
      const totalChunks = Math.max(1, Math.ceil(parts.length / chunkSize));

      for (let index = 0; index < totalChunks; index += 1) {
        const chunkWords = parts.slice(index * chunkSize, index * chunkSize + chunkSize);
        const start = Number(segment.start) + (duration / totalChunks) * index;
        const end = Number(segment.start) + (duration / totalChunks) * (index + 1);
        const chunkSpan = Math.max(0.1, end - start);
        const wordStep = chunkSpan / Math.max(1, chunkWords.length);
        const synthesizedWords = chunkWords.map((cw, cwi) => ({
          word: cw,
          start: roundSeconds(start + cwi * wordStep),
          end: roundSeconds(start + (cwi + 1) * wordStep),
        }));
        chunks.push({
          start: roundSeconds(start),
          end: roundSeconds(end),
          text: chunkWords.join(' '),
          words: synthesizedWords,
        });
      }

      return chunks;
    });
  }

  const fallbackWords = readString(renderWindow.transcript).split(/\s+/).filter(Boolean);
  const fallbackDuration = Math.max(1, renderWindow.durationSeconds || MAX_RENDER_WINDOW_SECONDS);
  const chunkSize = 4; // 3-5 words per pill: matches word-level MAX_WORDS=4 above
  const totalChunks = Math.max(1, Math.ceil(fallbackWords.length / chunkSize));

  return Array.from({ length: totalChunks }).map((_, index) => {
    const chunkWords = fallbackWords.slice(index * chunkSize, index * chunkSize + chunkSize);
    const start = (fallbackDuration / totalChunks) * index;
    const end = (fallbackDuration / totalChunks) * (index + 1);
    const chunkSpan = Math.max(0.1, end - start);
    const wordStep = chunkSpan / Math.max(1, chunkWords.length);
    const synthesizedWords = chunkWords.map((cw, cwi) => ({
      word: cw,
      start: roundSeconds(start + cwi * wordStep),
      end: roundSeconds(start + (cwi + 1) * wordStep),
    }));
    return {
      start: roundSeconds(start),
      end: roundSeconds(end),
      text: chunkWords.join(' '),
      words: synthesizedWords,
    };
  }).filter((caption) => caption.text.trim());
}

/**
 * Build captions from word-level timestamps for a clip, adjusting times relative to clip start.
 */
function buildCaptionsFromWords(
  words: Array<{ word: string; start: number; end: number }>,
  clipStartSeconds: number
): Array<{ start: number; end: number; text: string; words?: Array<{ word: string; start: number; end: number }> }> {
  const adjusted = words
    .filter((w) => w.word && Number.isFinite(w.start) && Number.isFinite(w.end))
    .map((w) => ({
      word: w.word,
      start: Math.max(0, w.start - clipStartSeconds),
      end: Math.max(0.01, w.end - clipStartSeconds),
    }));

  if (!adjusted.length) return [];

  const captions: Array<{ start: number; end: number; text: string; words: Array<{ word: string; start: number; end: number }> }> = [];
  let group: typeof adjusted = [];

  const flush = () => {
    if (!group.length) return;
    captions.push({
      start: roundSeconds(group[0].start),
      end: roundSeconds(Math.max(group[group.length - 1].end, group[0].start + 0.5)),
      text: group.map((item) => item.word).join(' '),
      words: group.map((item) => ({ word: item.word, start: roundSeconds(item.start), end: roundSeconds(item.end) })),
    });
    group = [];
  };

  for (const word of adjusted) {
    const groupStart = group[0]?.start ?? word.start;
    if (group.length >= 5 || (group.length > 0 && word.end - groupStart > 1.55)) flush();
    group.push(word);
  }
  flush();

  return captions.filter((c) => c.text.trim());
}

function selectBackgroundMusic({
  topicTitle,
  transcript,
}: {
  topicTitle: string;
  transcript: string;
}): { category: string; mood: string; src: string; volume: number } {
  const text = `${topicTitle} ${transcript}`.toLowerCase();
  const rules = [
    {
      category: 'finance',
      mood: 'finance',
      src: 'assets/reusable/background-music/economic-pulse.mp3',
      volume: 0.03,
      pattern: /\b(rbi|reserve bank|banking|currency|rupee|note|notes|cash|money|finance|financial|salary|market|investment|loan|tax|budget|economy|economic)\b/,
    },
    {
      category: 'government-exam',
      mood: 'study',
      src: 'assets/reusable/background-music/exam-preparation.mp3',
      volume: 0.028,
      pattern: /\b(exam|ssc|upsc|ibps|railway|result|admit card|syllabus|vacancy|recruitment|government job|student|study)\b/,
    },
    {
      category: 'tech-ai',
      mood: 'ai',
      src: 'assets/reusable/background-music/digital-future.mp3',
      volume: 0.026,
      pattern: /\b(ai|artificial intelligence|software|coding|app|automation|chatgpt|startup|tech|tool|saas)\b/,
    },
    {
      category: 'breaking-news',
      mood: 'news',
      src: 'assets/reusable/background-music/serious-analysis.mp3',
      volume: 0.026,
      pattern: /\b(breaking|alert|warning|latest|update|minister|court|policy|notice|official|government)\b/,
    },
    {
      category: 'motivation',
      mood: 'motivation',
      src: 'assets/reusable/background-music/rise-again.mp3',
      volume: 0.03,
      pattern: /\b(success|motivation|life|mindset|dream|struggle|comeback|discipline|habit)\b/,
    },
    {
      category: 'story',
      mood: 'documentary',
      src: 'assets/reusable/background-music/documentary-light.mp3',
      volume: 0.024,
      pattern: /\b(story|journey|history|case study|real life|documentary|explained)\b/,
    },
  ];

  return rules.find((rule) => rule.pattern.test(text)) || {
    category: 'general-explainer',
    mood: 'corporate',
    src: 'assets/reusable/background-music/corporate-inspire.mp3',
    volume: 0.028,
  };
}

/**
 * Distributes N images across the narration so each image change lands on a natural
 * speech pause (caption boundary) nearest to an even split. Returns per-image
 * {start,end} windows in seconds. Falls back to an even split when boundaries are sparse.
 */
function planMultiImageTimings(
  captions: Array<{ start: number; end: number }>,
  imageCount: number,
  durationSeconds: number,
): Array<{ start: number; end: number }> {
  if (imageCount <= 1) return [{ start: 0, end: durationSeconds }];
  const minGap = Math.max(1.2, durationSeconds / (imageCount * 3));
  const boundaries = Array.from(
    new Set(
      (captions || [])
        .map((c) => Number(c.end))
        .filter((e) => Number.isFinite(e) && e > minGap && e < durationSeconds - minGap),
    ),
  ).sort((a, b) => a - b);

  const cuts: number[] = [];
  let prev = 0;
  for (let k = 1; k < imageCount; k += 1) {
    const target = (k * durationSeconds) / imageCount;
    let best = target;
    let bestDist = Infinity;
    for (const b of boundaries) {
      if (b <= prev + minGap) continue;
      const d = Math.abs(b - target);
      if (d < bestDist) { bestDist = d; best = b; }
    }
    if (!(best > prev + minGap) || best > durationSeconds - minGap) {
      best = Math.min(durationSeconds - minGap * (imageCount - k), Math.max(prev + minGap, target));
    }
    cuts.push(best);
    prev = best;
  }

  const points = [0, ...cuts, durationSeconds];
  const windows = Array.from({ length: imageCount }, (_, i) => ({
    start: Number(points[i].toFixed(2)),
    end: Number(points[i + 1].toFixed(2)),
  }));
  const ok = windows.every((w, i) => w.end > w.start && (i === 0 || w.start >= windows[i - 1].start));
  if (!ok) {
    return Array.from({ length: imageCount }, (_, i) => ({
      start: Number(((i * durationSeconds) / imageCount).toFixed(2)),
      end: Number((((i + 1) * durationSeconds) / imageCount).toFixed(2)),
    }));
  }
  return windows;
}

function selectRenderWindow(
  transcription: PlanningTranscription,
  maxSeconds: number = MAX_RENDER_WINDOW_SECONDS,
  requestedStartSeconds: number = 0,
  requestedEndSeconds?: number,
): {
  transcript: string;
  words?: ReelWord[];
  segments?: ReelTranscriptSegment[];
  durationSeconds: number;
  trimStartSeconds: number;
  source: 'voice-activity' | 'timestamp-segment' | 'start';
} {
  const sourceDuration = Number.isFinite(transcription.durationSeconds || 0) && (transcription.durationSeconds || 0) > 0
    ? transcription.durationSeconds || maxSeconds
    : maxSeconds;
  const maxAllowedStart = Math.max(0, sourceDuration - 1);
  const trimStartSeconds = Math.max(0, Math.min(maxAllowedStart, Number(requestedStartSeconds) || 0));
  const rawEnd = requestedEndSeconds && requestedEndSeconds > trimStartSeconds
    ? requestedEndSeconds
    : trimStartSeconds + maxSeconds;
  const trimEndSeconds = Math.min(sourceDuration, trimStartSeconds + maxSeconds, rawEnd);
  const durationSeconds = Math.max(1, Math.min(maxSeconds, trimEndSeconds - trimStartSeconds));
  const words = shiftWordsToWindow(getTranscriptionWords(transcription), trimStartSeconds, trimEndSeconds);
  const segments = shiftSegmentsToWindow(getTranscriptionSegments(transcription), trimStartSeconds, trimEndSeconds);

  return {
    transcript: buildWindowTranscript(transcription.transcript, words, segments),
    words,
    segments,
    durationSeconds,
    trimStartSeconds,
    source: trimStartSeconds > 0 ? 'timestamp-segment' : 'start',
  };
}

function findFirstSpeechActivity(transcription: PlanningTranscription): {
  startSeconds: number;
  source: 'voice-activity' | 'timestamp-segment' | 'start';
} {
  const wordStart = getTranscriptionWords(transcription)
    ?.filter((word) => word && isSpeechLikeText(word.word))
    .map((word) => word.start)
    .find((start) => Number.isFinite(start) && start >= 0);
  if (wordStart !== undefined) {
    return { startSeconds: wordStart, source: 'voice-activity' };
  }

  const segmentStart = getTranscriptionSegments(transcription)
    ?.filter((segment) => segment && isSpeechLikeText(segment.text))
    .map((segment) => segment.start)
    .find((start) => Number.isFinite(start) && start >= 0);
  if (segmentStart !== undefined) {
    return { startSeconds: segmentStart, source: 'timestamp-segment' };
  }

  return { startSeconds: 0, source: 'start' };
}

function getTranscriptionWords(transcription: PlanningTranscription): ReelWord[] | undefined {
  return 'words' in transcription ? transcription.words : undefined;
}

function getTranscriptionSegments(transcription: PlanningTranscription): ReelTranscriptSegment[] | undefined {
  return 'segments' in transcription ? transcription.segments : undefined;
}

function shiftWordsToWindow(words: ReelWord[] | undefined, trimStart: number, trimEnd: number) {
  const shifted = (words || [])
    .filter((word) => word.end > trimStart && word.start < trimEnd)
    .map((word) => ({
      ...word,
      start: roundSeconds(Math.max(0, word.start - trimStart)),
      end: roundSeconds(Math.min(trimEnd, word.end) - trimStart),
    }))
    .filter((word) => word.word && word.end > word.start);
  return shifted.length ? shifted : undefined;
}

function shiftSegmentsToWindow(segments: ReelTranscriptSegment[] | undefined, trimStart: number, trimEnd: number) {
  const shifted = (segments || [])
    .filter((segment) => segment.end > trimStart && segment.start < trimEnd)
    .map((segment) => ({
      ...segment,
      start: roundSeconds(Math.max(0, segment.start - trimStart)),
      end: roundSeconds(Math.min(trimEnd, segment.end) - trimStart),
    }))
    .filter((segment) => segment.text && segment.end > segment.start);
  return shifted.length ? shifted : undefined;
}

function buildWindowTranscript(
  fallbackTranscript: string,
  words: ReelWord[] | undefined,
  segments: ReelTranscriptSegment[] | undefined,
) {
  const segmentText = segments?.map((segment) => segment.text.trim()).filter(Boolean).join(' ');
  if (segmentText) return segmentText;
  const wordText = words?.map((word) => word.word.trim()).filter(Boolean).join(' ');
  if (wordText) return wordText;
  return fallbackTranscript || '';
}

function roundSeconds(value: number) {
  return Math.round(value * 1000) / 1000;
}

function isSpeechLikeText(value?: string) {
  if (!value || typeof value !== 'string') return false;
  const normalized = value
    .replace(/\[[^\]]+]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .trim();
  return normalized.length >= MIN_SPEECH_TOKEN_LENGTH;
}

function toDesign(value: string) {
  const normalized = value.toLowerCase();
  if (!normalized || normalized.includes('auto')) return undefined;
  if (normalized.includes('simple') || normalized.includes('manual')) return 'simpleManual';
  if (normalized.includes('corporate')) return 'corporateVc';
  if (normalized.includes('story')) return 'storyMotivation';
  if (normalized.includes('pink')) return 'pinkWomen';
  if (normalized.includes('fashion')) return 'fashionCommerce';
  return 'educationCreator';
}

function isAllowedRenderMode(value: string) {
  return Boolean(resolveTemplateNameFromRequest(value));
}

function resolveTemplateNameFromRequest(value: string): ReelTemplateName | null {
  const normalized = value.toLowerCase().trim();
  if (!normalized) return null;
  const lookup = normalized.replace(/[-_\s]+/g, '');

  // Direct registry lookup first — exact match against all registered template names
  const registryMatch = Object.keys(VIDEO_TYPE_REGISTRY).find((templateKey) => (
    templateKey.toLowerCase().replace(/[-_\s]+/g, '') === lookup
  ));
  if (registryMatch) return registryMatch as ReelTemplateName;

  const mode = toMode(value);
  return mode ? MODE_TO_TEMPLATE[mode] || null : null;
}

function toMode(value: string): ReelMode | null {
  const normalized = value.toLowerCase();
  if (normalized.includes('book-summary') || normalized.includes('booksummary') || normalized.includes('book_summary')) return 'bookSummary';
  if (normalized.includes('split-screen') || normalized.includes('splitscreen') || normalized.includes('split_screen')) return 'splitScreenExplainer';
  if (normalized.includes('image-to-video') || normalized.includes('imagetovideo') || normalized.includes('image_to_video')) return 'imageToVideoAi';
  // BE7 Fix: check ai-video-generator BEFORE the broader 'faceless' match to avoid wrong dispatch
  if (normalized === 'aivideogenerator' || normalized === 'ai-video-generator' || normalized === 'ai_video_generator' || normalized.includes('text-to-video') || normalized.includes('script-to-video')) return 'aiVideoGenerator';
  if (normalized.includes('faceless-shorts') || normalized.includes('facelessshorts') || normalized.includes('faceless_shorts')) return 'facelessShorts';
  if (normalized.includes('long-video-promo') || normalized.includes('longvideopromo')) return 'longVideoPromo';
  if (normalized.includes('faceless') || normalized.includes('audio-to-video') || normalized.includes('longvideopro') || normalized.includes('long-video-pro') || normalized.includes('aivideo') || normalized.includes('ai-video')) return 'facelessVideo';
  if (normalized.includes('compare') || normalized.includes('comparison') || normalized === 'vs') return 'compare';
  if (normalized.includes('long-video-clip') || normalized.includes('longvideoclip') || normalized.includes('video-clips')) return 'longVideoClips';
  if (normalized.includes('long-video') || normalized.includes('longvideo') || normalized.includes('promo')) return 'longVideoPromo';
  if (normalized.includes('whiteboard') || normalized.includes('white-board')) return 'whiteboardVideo';
  if (normalized.includes('youtube') || normalized.includes('youtubesubtitle') || normalized.includes('youtube-subtitle')) return 'youtubeSubtitleGenerator';
  if (normalized.includes('auto-caption') || normalized.includes('autocaption') || normalized.includes('caption') || normalized.includes('subtitle') || normalized.includes('captionstudio') || normalized.includes('long-form-captioned') || normalized.includes('longcaption')) return 'autoCaption';
  return null;
}

function getUploadedMediaType({ mode, contentType }: { mode: ReelMode; contentType?: string }): 'audio' | 'video' | 'image' {
  const safeType = typeof contentType === 'string' ? contentType : '';
  if (mode === 'autoCaption') return safeType.startsWith('audio/') ? 'audio' : 'video';
  if (mode === 'youtubeSubtitleGenerator') return safeType.startsWith('audio/') ? 'audio' : 'video';
  if (mode === 'compare') return safeType.startsWith('video/') ? 'video' : 'audio';
  if (mode === 'imageToVideoAi') return safeType.startsWith('video/') ? 'video' : 'audio';
  if (mode === 'bookSummary') return safeType.startsWith('video/') ? 'video' : 'audio';
  if (mode === 'whiteboardVideo') return safeType.startsWith('video/') ? 'video' : 'audio';
  if (mode === 'longVideoClips') return 'video';
  return safeType.startsWith('audio/') ? 'audio' : 'video';
}

function toMediaType(value: any): 'audio' | 'video' | 'image' {
  const safeVal = typeof value === 'string' ? value : '';
  const normalized = safeVal.toLowerCase();
  if (normalized === 'audio' || normalized.startsWith('audio/')) return 'audio';
  if (normalized === 'image' || normalized.startsWith('image/')) return 'image';
  return 'video';
}

function toLanguageHint(value: string): 'english' | 'hinglish' | undefined {
  const normalized = value.toLowerCase();
  if (!normalized || normalized.includes('auto')) return undefined;
  if (normalized.includes('hindi') || normalized.includes('urdu') || normalized.includes('hinglish')) return 'hinglish';
  if (normalized.includes('english')) return 'english';
  return undefined;
}

function normalizeSubtitleLanguage(value: string): string | undefined {
  const normalized = value.toLowerCase().replace(/[-_\s]+/g, '');
  if (!normalized || normalized === 'auto' || normalized === 'source' || normalized === 'same') return undefined;
  if (normalized === 'english' || normalized === 'en') return 'english';
  if (normalized === 'hinglish' || normalized === 'romanenglish' || normalized === 'romanhindi' || normalized === 'romanurdu') return 'hinglish';
  if (normalized === 'hindi' || normalized === 'hi') return 'hindi';
  if (normalized === 'urdu' || normalized === 'ur') return 'urdu';
  if (normalized === 'kannada' || normalized === 'kn') return 'kannada';
  if (normalized === 'tamil' || normalized === 'ta') return 'tamil';
  if (normalized === 'telugu' || normalized === 'te') return 'telugu';
  if (normalized === 'bengali' || normalized === 'bn') return 'bengali';
  if (normalized === 'marathi' || normalized === 'mr') return 'marathi';
  if (normalized === 'gujarati' || normalized === 'gu') return 'gujarati';
  if (normalized === 'arabic' || normalized === 'ar') return 'arabic';
  if (normalized === 'spanish' || normalized === 'es') return 'spanish';
  if (normalized === 'french' || normalized === 'fr') return 'french';
  if (normalized === 'german' || normalized === 'de') return 'german';
  if (normalized === 'portuguese' || normalized === 'pt') return 'portuguese';
  if (normalized === 'russian' || normalized === 'ru') return 'russian';
  if (normalized === 'japanese' || normalized === 'ja') return 'japanese';
  return normalized;
}

function titleFromFile(value: string) {
  return value.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim().slice(0, 64) || 'ItnaVideo Reel';
}

function titleFromTranscript(value: string) {
  const firstSentence = String(value || '')
    .replace(/\s+/g, ' ')
    .split(/[.!?\n]/)
    .map((item) => item.trim())
    .find((item) => item.length >= 8);
  if (!firstSentence) return '';
  return firstSentence
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 7)
    .join(' ')
    .replace(/[^\p{L}\p{N}\s₹$%.,-]/gu, '')
    .trim()
    .slice(0, 64);
}

function readString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanTextForRender(value: string, maxLength: number) {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length <= maxLength ? text : `${text.slice(0, Math.max(0, maxLength - 1)).trim()}…`;
}

function readFiniteNumber(value: unknown, fallback: number) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

type RenderPreflightFailure = {
  reasonCode: string;
  message: string;
};

function validateBeforeRender({
  inputProps,
  templateName,
  composition,
  mediaType,
}: {
  inputProps: Record<string, unknown>;
  templateName: ReelTemplateName;
  composition: string;
  mediaType: 'audio' | 'video' | 'image';
}): RenderPreflightFailure | null {
  const templateConfig = VIDEO_TYPE_REGISTRY[templateName];
  if (!templateConfig) {
    return {
      reasonCode: 'UNKNOWN_TEMPLATE',
      message: 'This video type is not available for rendering yet.',
    };
  }

  const allowedCompositions =
    templateName === 'AUTO_CAPTION_GENERATOR'
      ? ['AUTO-CAPTION-GENERATOR', 'AUTO-CAPTION-GENERATOR-LANDSCAPE']
      : templateName === 'SCREEN_RECORDING'
        ? ['SCREEN-RECORDING', 'SCREEN-RECORDING-SHORTS']
        : [templateConfig.compositionId];

  if (!allowedCompositions.includes(composition) || !allowedCompositions.includes(readString(inputProps.compositionId))) {
    return {
      reasonCode: 'COMPOSITION_TEMPLATE_MISMATCH',
      message: `${humanTemplateName(templateName)} is mapped to the wrong render composition.`,
    };
  }

  const propTemplateName = readString(inputProps.templateName) || readString(inputProps.template);
  if (!propTemplateName || propTemplateName !== templateName) {
    return {
      reasonCode: 'TEMPLATE_PROPS_MISMATCH',
      message: 'The planned video type does not match the selected render video type.',
    };
  }

  if (!canSerializeRenderProps(inputProps)) {
    return {
      reasonCode: 'RENDER_PROPS_NOT_SERIALIZABLE',
      message: 'Render data could not be prepared safely. Please try again.',
    };
  }

  if (!(templateConfig.allowedMedia as readonly string[]).includes(mediaType)) {
    return {
      reasonCode: 'UNSUPPORTED_MEDIA_FOR_TEMPLATE',
      message: `${humanTemplateName(templateName)} does not support this upload type.`,
    };
  }

  const renderDuration = readPositiveNumber(inputProps.durationSeconds) ?? readPositiveNumber(inputProps.renderWindowSeconds);
  const maximumDuration = getMaxRenderWindowSecondsForTemplate(templateName);
  if (!renderDuration || renderDuration > maximumDuration) {
    const maxDesc = maximumDuration >= 60 ? `${Math.round(maximumDuration / 60)} minutes` : `${Math.round(maximumDuration)} seconds`;
    return {
      reasonCode: 'INVALID_RENDER_DURATION',
      message: `Render duration must be between 1 second and ${maxDesc}.`,
    };
  }

  const effectiveMediaSrc = readString(inputProps.mediaSrc) || readString(inputProps.audioUrl) || readString(inputProps.videoUrl) || readString(inputProps.audioSrc);
  if (!effectiveMediaSrc) {
    return {
      reasonCode: 'MISSING_MEDIA_SOURCE',
      message: `${humanTemplateName(templateName)} needs uploaded media before render.`,
    };
  }

  if (templateName === 'VIDEO_CAPTION' && mediaType !== 'video') {
    return {
      reasonCode: 'VIDEO_CAPTION_REQUIRES_VIDEO',
      message: 'Video upload required for subtitles before render.',
    };
  }

  if (hasVisibleTextIssue(inputProps, hasForbiddenScriptText)) {
    console.warn('[VISIBLE_TEXT_GUARD] Non-Latin script detected in render props; proceeding without blocking user render.');
  }

  if (hasVisibleTextIssue(inputProps, isForbiddenPlaceholderText)) {
    return {
      reasonCode: 'PLACEHOLDER_VISIBLE_TEXT',
      message: 'The plan still contains placeholder text and needs repair before render.',
    };
  }

  return null;
}

function humanTemplateName(templateName: string) {
  if (templateName === 'AI_VIDEO_GENERATOR') return 'AI Video Generator';
  if (templateName === 'BOOK_SUMMARY') return 'Book Summary Video';
  if (templateName === 'YOUTUBE_SUBTITLE_GENERATOR') return 'YouTube Subtitle Generator';
  if (templateName === 'IMAGE_TO_VIDEO_AI') return 'Image to Video AI';
  if (templateName === 'AUTO_CAPTION_GENERATOR') return 'Auto Caption Generator';
  if (templateName === 'LONG_VIDEO_PROMO') return 'Long Video Promo';
  if (templateName === 'LONG_VIDEO_PRO') return 'Long Video Pro';
  if (templateName === 'comparisonImages') return 'Compare Explainer Video';
  if (templateName === 'WHITEBOARD_VIDEO') return 'Whiteboard Animation';
  if (templateName === 'LONG_VIDEO_CLIPS') return 'Long Video Clips';
  return 'Itnavideo Reel';
}

function sceneIntentToType(intent: string): 'title' | 'narration' | 'typography' | 'image' | 'callout' | 'transition' {
  switch (intent) {
    case 'establish_atmosphere': return 'title';
    case 'introduce_topic': return 'title';
    case 'emphasize_point': return 'typography';
    case 'show_example': return 'image';
    case 'compare_contrast': return 'callout';
    case 'call_to_action': return 'title';
    case 'build_tension': return 'typography';
    case 'resolve_conclusion': return 'callout';
    default: return 'typography';
  }
}

/** Extract a meaningful keyword for typography fallback when no image is available */
function extractKeyword(scene: { emphasis?: string[]; assetQuery?: string }, captions: { text: string }[]): string {
  // Try emphasis words from scene plan
  if (scene.emphasis?.length) return scene.emphasis[0];
  // Try asset query (scene director's suggested visual)
  if (scene.assetQuery) {
    const words = scene.assetQuery.split(/\s+/).filter((w) => w.length > 3);
    if (words.length > 0) return words.slice(0, 2).join(' ');
  }
  // Pick the longest meaningful word from captions in this segment
  const allText = captions.map((c) => c.text).join(' ');
  const meaningful = allText.split(/\s+/).filter((w) => w.length > 4 && !/^(about|these|those|there|which|where|their|would|could|should|after|before)$/i.test(w));
  if (meaningful.length > 0) {
    // Pick the longest word as the most impactful keyword
    return meaningful.sort((a, b) => b.length - a.length)[0];
  }
  return allText.split(/\s+/).slice(0, 2).join(' ') || 'Key Point';
}

function readPositiveNumber(value: unknown) {
  const numeric = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : undefined;
}

function canSerializeRenderProps(value: unknown) {
  try {
    JSON.stringify(value);
    return true;
  } catch {
    return false;
  }
}

function hasImageSource(value: unknown): boolean {
  if (typeof value === 'string') return /^(https?:|data:image\/|blob:|\/)/i.test(value.trim());
  if (Array.isArray(value)) return value.some(hasImageSource);
  if (!isRecord(value)) return false;
  return ['src', 'source', 'url', 'imageUrl', 'mediaSrc', 'image'].some((key) => hasImageSource(value[key]));
}

function hasVisibleTextIssue(value: unknown, predicate: (text: string) => boolean, keyPath = ''): boolean {
  if (typeof value === 'string') {
    if (shouldSkipVisibleTextKey(keyPath)) return false;
    return predicate(value);
  }
  if (Array.isArray(value)) return value.some((item) => hasVisibleTextIssue(item, predicate, keyPath));
  if (!isRecord(value)) return false;
  return Object.entries(value).some(([key, nested]) => hasVisibleTextIssue(nested, predicate, keyPath ? `${keyPath}.${key}` : key));
}

function shouldSkipVisibleTextKey(keyPath: string) {
  return /(?:scriptDetails|mediaSrc|imageSources|selectedAssets|uploadedImages|assetTimeline|assetBrief|primaryVisual\.prompt|prompt|visual|searchText|assetSearchText|detailedDescription|visualDifference|useCase|use_case|tags|category|orientation|style|motion|type|file|suggestedFilename|embeddingRef|storage|source|src|url|key|id|model|provider|debug|constraints|qualityChecks|warnings|repairNotes|renderNotes|captions|subtitleChunks|transcriptSegments|transcript|sourceScript|subtitleLanguagePolicy|subtitleOutputLanguage|overlayTimeline|topicTitle|compareLeftTitle|compareRightTitle|leftTitle|rightTitle|text|body|title|label|keyword|imageSrc|scenes)/i.test(keyPath);
}

function hasForbiddenScriptText(value: string) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0900-\u097F]/u.test(value);
}

function isForbiddenPlaceholderText(value: string) {
  const normalized = value.trim().replace(/\s+/g, ' ').toLowerCase();
  return FORBIDDEN_VISIBLE_PLACEHOLDERS.has(normalized) || /^scene\s+\d+$/i.test(normalized);
}

const FORBIDDEN_VISIBLE_PLACEHOLDERS = new Set([
  'scene 1',
  'scene 2',
  'scene 3',
  'visual brief',
  'image brief',
  'key point',
  'typography',
  'safe zone',
  'motion',
  'placeholder',
  'todo',
  'debug',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function clean(value?: string) {
  return String(value || '').trim().replace(/^['"]|['"]$/g, '');
}

function readAwsRegion(value?: string): AwsRegion {
  return (clean(value) || 'ap-south-1') as AwsRegion;
}

function sanitizeUserFacingStatus(value: string) {
  const source = String(value || '');
  const normalized = source.toLowerCase();
  if (/rate exceeded|too many requests|toomanyrequests|concurrent.*limit|concurrency.*limit|limit exceeded|throttl/i.test(normalized)) {
    return 'Render engine is warming up or processing previous tasks. Your upload stays selected, please retry in a moment.';
  }
  if (/timed out|timeout|chunks are missing|missing chunks|main function/i.test(source)) {
    return 'Render took too long with the current workload. Please try again; the render has been split into smaller parts now.';
  }

  return source
    .replace(/\s+at\s+[\s\S]*$/i, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\bVIDEO[-_]SIMPLE[-_]EXPLAINER\b/gi, 'Video Simple Explainer')
    .replace(/\bAUTO[-_]CAPTION[-_]REEL\b/gi, 'Auto Caption Reel')
    .replace(/\bCOMPARE[-_]EXPLAINER\b/gi, 'Compare Explainer')
    .replace(/\bIMAGE[-_]STORY[-_]COLLAGE\b/gi, 'Cinematic Collage')
    .replace(/\bAUTO[-_]DRAW[-_]EXPLAINER\b/gi, 'Auto Draw Explainer')
    .replace(/\bLONG[-_]VIDEO[-_]PROMO\b/gi, 'Long Video Promo')
    .replace(/\bVOICE[-_]SYNCED[-_]NOTES\b/gi, 'Voice Synced Notes')
    .replace(/\b(?:REMOTION|GROQ|OPENAI|GEMINI|AWS|S3|FFMPEG)[A-Z0-9_]*\b/g, 'render system')
    .replace(/\bGroq\b/gi, 'transcription service')
    .replace(/\bAWS Lambda\b/gi, 'render system')
    .replace(/\bAWS\b/gi, 'render')
    .replace(/\bLambda\b/gi, 'render system')
    .replace(/\bRemotion\b/gi, 'video renderer')
    .replace(/\bS3\b/gi, 'secure storage')
    .replace(/\bffmpeg\b/gi, 'media processor')
    .replace(/\b(?:Gemini|Google AI|OpenAI|ChatGPT)\b/gi, 'AI Director')
    .trim() || 'Something went wrong. Please try again.';
}

function sanitizeSegment(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'anonymous';
}

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.map((value) => String(value || '').trim()).filter(Boolean)));
}

function slugify(value?: string) {
  if (!value || typeof value !== 'string') return 'reel';
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'reel';
}

const FOUNDER_EMAILS = ['itnavideo@gmail.com'];
const FOUNDER_USER_IDS = [
  'a50a8342-f362-4f49-adfe-fc7a9a4e14db',
  ...(process.env.FOUNDER_TEST_EMAILS || '').split(',').map(s => s.trim()).filter(Boolean)
];

function isFounderEmail(email: string) {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  return (
    FOUNDER_EMAILS.includes(normalized) ||
    normalized === 'itnavideo@gmail.com' ||
    normalized.includes('itnavideo') ||
    process.env.NODE_ENV !== 'production'
  );
}

function isFounderUser(userId: string) {
  if (!userId) return false;
  return FOUNDER_USER_IDS.includes(userId);
}


