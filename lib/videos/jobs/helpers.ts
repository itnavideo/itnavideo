import * as fs from 'node:fs';
import path from 'node:path';
type AwsRegion = string;
import { startAwsNative9x16Render } from '@/lib/aws-renderer/client';
import { isGcp16x9RendererEnabled, isLandscape16x9Composition, startGcp16x9Render } from '@/lib/gcp-renderer/client';
import { resolveRenderTarget } from '@/services/render-routing/renderRouter';
import { generateSFXEvents } from '@/services/ai/sfxEngine';
import { searchApprovedIcons } from '@/lib/icons/iconRegistry';
import { searchTransparentPngCatalog } from '@/services/ai/whiteboard2dCatalog';
import { autoTagUploadedMediaAssets } from '@/services/ai/visionAutoTagger';
import { runPreRenderQualityCheck } from '@/services/video-pipeline/preRenderQualityCheck';
import { createReadUrl, TEMP_MEDIA_RENDER_PREFIX, uploadTemporaryMediaObject } from '@/lib/aws/mediaStorage';
import { transcribeMediaUrlWithGroq } from '@/services/ai/groqTranscription';
import { transcribeMediaWithGeminiFallback } from '@/services/ai/geminiTranscription';
import { VIDEO_TYPE_REGISTRY, type ReelTemplateName, type ReelTranscriptSegment, type ReelWord } from '@/services/ai/scenePlanner';
import { readUnifiedAssets } from '@/services/ai/assetPicker';
import { hasHindiUrduScript, hasRomanHinglish } from '@/services/ai/hinglishTranscript';
import { createPlanningMediaClip } from '@/services/media/mediaClipper';
import { getOptimalFramesPerLambda } from '@/lib/media/optimizeUpload';
import { inspectAndAutoFixComposition } from '@/lib/inspector/bhideCompositionInspector';
import { toAbsoluteCloudAssetUrl } from '@/constants/itnavideoStockAssets';
import {
  MAX_RENDER_WINDOW_SECONDS,
  MODE_TO_TEMPLATE,
  getMaxRenderWindowSecondsForTemplate,
  resolveCompareTheme,
  resolveCompareTone,
  resolveCompareWinner,
  resolveWhiteboardBoard,
  type LambdaRenderRequest,
  type ReelMode,
} from './constants';

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const DEFAULT_PLANNING_MEDIA_SECONDS = 300;
const MIN_SPEECH_TOKEN_LENGTH = 2;
const RENDER_IMAGE_URL_TIMEOUT_MS = 4500;

// ─── Types ────────────────────────────────────────────────────────────────────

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

type PlanningTranscription = Awaited<ReturnType<typeof transcribeForPlanning>>;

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

type RenderPreflightFailure = {
  reasonCode: string;
  message: string;
};

// ─── Image Preflight Repair ───────────────────────────────────────────────────

async function repairRenderImageSources(
  inputProps: Record<string, unknown>,
  context: RenderImageRepairContext
) {
  const fallback = getRenderImageFallback();
  const refs = collectRenderImageReferences(inputProps);
  const failures: Array<{
    path: string;
    sceneId?: string;
    assetId?: string;
    s3Key?: string;
    url: string;
    reason: string;
    fallback: string;
  }> = [];
  const localS3UploadCache = new Map<string, string>();

  for (const ref of refs) {
    const rawUrl = typeof ref.url === 'string' ? ref.url : (ref.url ? String((ref.url as any).url || ref.url) : '');
    if (!rawUrl || typeof rawUrl !== 'string') {
      ref.set(fallback.src);
      continue;
    }

    // If relative reusable cloud asset path (assets/reusable/...), resolve directly to CDN URL
    const cleanRel = rawUrl.replace(/^\/+/, '');
    if (cleanRel.startsWith('assets/reusable/')) {
      const targetAspect = inputProps.aspectRatio === '16:9' ? '16:9' : '9:16';
      const cloudUrl = toAbsoluteCloudAssetUrl(rawUrl, targetAspect);
      if (cloudUrl) {
        ref.set(cloudUrl);
        ref.url = cloudUrl;
      }
    }

    // If local asset path (non-cloud), upload to S3 so cloud renderer can fetch it
    if (!ref.url.startsWith('http://') && !ref.url.startsWith('https://') && !ref.url.startsWith('data:')) {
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
    if (!diskPath) return { ok: false, reason: 'LOCAL_IMAGE_FILE_NOT_FOUND' };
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
    if (signedUrl) return { ok: true, s3Url: signedUrl };
    return { ok: false, reason: 'S3_SIGNED_URL_FAILED' };
  } catch (err) {
    return { ok: false, reason: `LOCAL_UPLOAD_FAILED_${sanitizeSegment(err instanceof Error ? err.message : 'unknown')}` };
  }
}

function collectRenderImageReferences(inputProps: Record<string, unknown>): RenderImageReference[] {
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
      set: (value) => { item.src = value; },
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
      set: (value) => { primaryVisual.assetId = value; primaryVisual.type = 'image'; },
      repairAsFrame: () => { primaryVisual.assetId = ''; primaryVisual.type = 'none'; },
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
      set: (value) => { item.src = value; },
    });
  });

  const imageSources = Array.isArray(inputProps.imageSources) ? inputProps.imageSources : [];
  imageSources.forEach((src, index) => {
    refs.push({
      path: `imageSources[${index}]`,
      url: readString(src),
      set: (value) => { imageSources[index] = value; },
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
      set: (value) => { item.imageSrc = value; },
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
      set: (value) => { item.imageUrl = value; },
    });
  });

  const isVideoAssetUrl = (val: string) => /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(val);

  ['leftImageUrl', 'rightImageUrl', 'thumbnailUrl', 'thumbnailSrc', 'backgroundImageUrl', 'customImageUrl', 'characterImageUrl', 'customBgUrl'].forEach((propKey) => {
    const rawVal = readString(inputProps[propKey]);
    if (rawVal && !isVideoAssetUrl(rawVal)) {
      refs.push({
        path: propKey,
        url: rawVal,
        set: (value) => { inputProps[propKey] = value; },
      });
    }
  });

  if (Array.isArray(inputProps.brollUrls)) {
    inputProps.brollUrls.forEach((rawVal, index) => {
      const url = readString(rawVal);
      if (!url || isVideoAssetUrl(url)) return;
      refs.push({
        path: `brollUrls[${index}]`,
        url,
        set: (value) => { (inputProps.brollUrls as string[])[index] = value; },
      });
    });
  } else if (isRecord(inputProps.brollUrls)) {
    const brollRecord = inputProps.brollUrls as Record<string, unknown>;
    Object.keys(brollRecord).forEach((key) => {
      const url = readString(brollRecord[key]);
      if (!url || isVideoAssetUrl(url)) return;
      refs.push({
        path: `brollUrls[${key}]`,
        sceneId: key,
        url,
        set: (value) => { brollRecord[key] = value; },
      });
    });
  }

  const sceneBlueprint = Array.isArray(inputProps.sceneBlueprint) ? inputProps.sceneBlueprint : [];
  sceneBlueprint.forEach((item, index) => {
    if (!isRecord(item)) return;
    const assetUrl = readString(item.assetUrl);
    if (assetUrl && !isVideoAssetUrl(assetUrl)) {
      refs.push({
        path: `sceneBlueprint[${index}].assetUrl`,
        sceneId: readString(item.sceneNumber || item.id),
        url: assetUrl,
        set: (value) => { item.assetUrl = value; },
      });
    }
    const brollUrl = readString(item.brollUrl);
    if (brollUrl && !isVideoAssetUrl(brollUrl)) {
      refs.push({
        path: `sceneBlueprint[${index}].brollUrl`,
        sceneId: readString(item.sceneNumber || item.id),
        url: brollUrl,
        set: (value) => { item.brollUrl = value; },
      });
    }
  });

  if (isRecord(inputProps.creativeAssetsPlan) && Array.isArray(inputProps.creativeAssetsPlan.scenes)) {
    (inputProps.creativeAssetsPlan.scenes as unknown[]).forEach((plannedScene, sceneIdx) => {
      if (!isRecord(plannedScene) || !isRecord(plannedScene.plan) || !Array.isArray(plannedScene.plan.slots)) return;
      (plannedScene.plan.slots as unknown[]).forEach((slot, slotIdx) => {
        if (!isRecord(slot) || readString(slot.category) !== 'image' || !isRecord(slot.adaptedProps)) return;
        const srcVal = readString(slot.adaptedProps.src);
        if (!srcVal || isVideoAssetUrl(srcVal)) return;
        const adaptedProps = slot.adaptedProps;
        refs.push({
          path: `creativeAssetsPlan.scenes[${sceneIdx}].plan.slots[${slotIdx}].adaptedProps.src`,
          sceneId: readString(plannedScene.sceneNumber),
          url: srcVal,
          set: (value) => { adaptedProps.src = value; },
        });
      });
    });
  }

  return refs;
}

function convertAssetTimelineItemToFrame(item: Record<string, unknown>, index: number, reason: string) {
  const source = [item.frameText, item.title, item.assetBrief, item.category, item.overlayId]
    .map(readString).filter(Boolean).join(' ');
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
  if (/cloudinary\.com/i.test(url) || /amazonaws\.com/i.test(url)) return { ok: true };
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
    const reason =
      error instanceof Error && error.name === 'AbortError'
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
  if (!/(\.(?:png|jpe?g|webp|avif))$/i.test(cleanSrc)) return { ok: false, reason: 'LOCAL_IMAGE_UNSUPPORTED_EXTENSION' };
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

// ─── Lambda Config & Render Dispatch ─────────────────────────────────────────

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
  return value || '';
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
  const frameCount =
    frameRange && Array.isArray(frameRange) && typeof frameRange[0] === 'number' && typeof frameRange[1] === 'number'
      ? Math.max(30, frameRange[1] - frameRange[0] + 1)
      : 1800;

  // AWS Lambda in us-east-1 account concurrency quota is strictly limited (default ~10).
  // Total running Lambdas (workers + orchestrator) must NEVER exceed 6, otherwise AWS rejects with Rate Exceeded.
  // With max 5 minutes (9,000 frames), concurrency: 5 gives 1,800 frames per worker (~3.5 minutes render time, safely under the 15-minute Lambda timeout).
  // For a short video (e.g. 708 frames = ~24s), concurrency: 2 gives ~354 frames per worker (~30s render time).
  const cleanRequest = { ...request };
  delete (cleanRequest as any).framesPerLambda;

  // Centralized routing: AWS Lambda for all 9:16 short videos (<= 90s);
  // Google Cloud Run for all 16:9 widescreen or longer (> 90s) videos.
  const inputProps = (cleanRequest.inputProps || {}) as Record<string, unknown>;
  const isLandscape = isLandscape16x9Composition(cleanRequest.composition, inputProps);
  const hasExplicitFrameRange =
    Array.isArray(frameRange) && typeof frameRange[0] === 'number' && typeof frameRange[1] === 'number';
  const propDurationSec = Number(inputProps.durationSeconds);
  const effectiveDurationSec = hasExplicitFrameRange
    ? frameCount / 30
    : Number.isFinite(propDurationSec) && propDurationSec > 0
      ? propDurationSec
      : frameCount / 30;
  const routingDecision = resolveRenderTarget({
    compositionId: cleanRequest.composition,
    videoType: typeof inputProps.videoType === 'string' ? inputProps.videoType : undefined,
    aspectRatio: isLandscape ? '16:9' : '9:16',
    durationSec: effectiveDurationSec,
  });

  // Universal Asset Brain: Vision-tag user uploads + enrich scenes missing visuals/icons (no repeats)
  try {
    const rawUserUrls = Array.isArray(inputProps.uploadedImageUrls)
      ? (inputProps.uploadedImageUrls as string[])
      : Array.isArray(inputProps.imageUrls)
        ? (inputProps.imageUrls as string[])
        : [];
    if (rawUserUrls.length > 0 && !Array.isArray(inputProps.taggedUserMedia)) {
      const tagged = await autoTagUploadedMediaAssets(
        rawUserUrls
          .filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u))
          .slice(0, 12)
          .map((u, idx) => ({ key: `user-${idx}`, url: u, fileName: u.split('/').pop() || `upload-${idx}` }))
      );
      if (tagged.length > 0) {
        inputProps.taggedUserMedia = tagged;
      }
    }

    const sceneList = Array.isArray(inputProps.sceneBlueprint)
      ? (inputProps.sceneBlueprint as Array<Record<string, any>>)
      : Array.isArray(inputProps.scenes)
        ? (inputProps.scenes as Array<Record<string, any>>)
        : null;

    if (sceneList && sceneList.length > 0 && !cleanRequest.composition.includes('WHITEBOARD')) {
      const usedPngIds = new Set<string>();
      for (const sc of sceneList) {
        if (!sc || typeof sc !== 'object') continue;
        const textHint = `${sc.heading || sc.title || sc.headline || ''} ${sc.narrationSegment?.text || sc.text || ''}`.trim();
        if (!textHint) continue;

        if (!sc.assetUrl && !sc.imageUrl && !sc.brollUrl) {
          const pngMatch = searchTransparentPngCatalog(textHint, { excludeIds: usedPngIds, limit: 1, minScore: 10 });
          if (pngMatch[0]) {
            usedPngIds.add(pngMatch[0].id);
            sc.assetUrl = pngMatch[0].absoluteUrl;
            sc.assignedAssetId = pngMatch[0].id;
            sc.assetStyle = '2d';
          }
        }
        if (!sc.iconId) {
          const iconMatch = searchApprovedIcons({ concept: textHint, style: 'outline', limit: 1 });
          if (iconMatch[0]?.iconId) {
            sc.iconId = iconMatch[0].iconId;
          }
        }
      }
    }
  } catch (assetBrainErr) {
    console.warn('[UNIVERSAL_ASSET_BRAIN_WARN]', assetBrainErr);
  }

  // Universal SFX Gate & Planner (respects user ON/OFF toggle across ALL video types)
  const sfxEnabledByUser = inputProps.enableSfx !== false && inputProps.facelessEnableSfx !== false;
  if (!sfxEnabledByUser) {
    inputProps.sfxEvents = [];
    inputProps.enableSfx = false;
    inputProps.facelessEnableSfx = false;
  } else if (!Array.isArray(inputProps.sfxEvents) || inputProps.sfxEvents.length === 0) {
    const rawScenes = Array.isArray(inputProps.sceneBlueprint)
      ? inputProps.sceneBlueprint
      : Array.isArray(inputProps.scenes)
        ? inputProps.scenes
        : [];
    const sfxScenes =
      rawScenes.length > 0
        ? rawScenes
        : [
            {
              sceneNumber: 1,
              sceneType: 'hook',
              layoutType: 'hook',
              duration: Math.min(8, effectiveDurationSec),
              narrationSegment: { text: String(inputProps.title || inputProps.topicTitle || 'Intro'), startSeconds: 0, endSeconds: Math.min(8, effectiveDurationSec) },
            },
          ];
    try {
      const autoSfx = generateSFXEvents(
        sfxScenes as any,
        30,
        effectiveDurationSec,
        isLandscape ? '16:9' : '9:16'
      );
      if (autoSfx.length > 0) {
        inputProps.sfxEvents = autoSfx;
      }
    } catch (sfxErr) {
      console.warn('[UNIVERSAL_SFX_PLANNER_WARN]', sfxErr);
    }
  }

  // Automated Pre-Render Quality Gate (logs issues & balances BGM/SFX volumes to protect voiceover clarity)
  try {
    const voiceUrl =
      typeof inputProps.audioUrl === 'string'
        ? inputProps.audioUrl
        : typeof inputProps.audioSrc === 'string'
          ? inputProps.audioSrc
          : typeof inputProps.mediaSrc === 'string'
            ? inputProps.mediaSrc
            : undefined;
    if (voiceUrl && typeof inputProps.bgmVolume === 'number' && inputProps.bgmVolume > 0.30) {
      inputProps.bgmVolume = 0.25;
    }
    if (Array.isArray(inputProps.sfxEvents)) {
      inputProps.sfxEvents = (inputProps.sfxEvents as Array<Record<string, unknown>>).map((ev) => ({
        ...ev,
        volume: typeof ev?.volume === 'number' ? Math.min(0.55, Math.max(0.05, ev.volume)) : 0.32,
      }));
    }

    const qc = runPreRenderQualityCheck({
      videoType: typeof inputProps.videoType === 'string' ? inputProps.videoType : cleanRequest.composition,
      aspectRatio: isLandscape ? '16:9' : '9:16',
      durationSeconds: effectiveDurationSec,
      title: typeof inputProps.title === 'string' ? inputProps.title : undefined,
      audioUrl: voiceUrl,
      bgmUrl: typeof inputProps.bgmUrl === 'string' ? inputProps.bgmUrl : undefined,
      bgmVolume: typeof inputProps.bgmVolume === 'number' ? inputProps.bgmVolume : undefined,
      sfxEvents: Array.isArray(inputProps.sfxEvents) ? (inputProps.sfxEvents as Array<{ audioUrl?: string; sfxUrl?: string; volume?: number }>) : undefined,
      backgroundTheme: typeof inputProps.backgroundTheme === 'string' ? inputProps.backgroundTheme : undefined,
      bookCoverUrl: typeof inputProps.bookCoverUrl === 'string' ? inputProps.bookCoverUrl : undefined,
      scenes: Array.isArray(inputProps.scenes)
        ? inputProps.scenes
        : Array.isArray(inputProps.sceneBlueprint)
          ? (inputProps.sceneBlueprint as unknown[])
          : undefined,
      captions: Array.isArray(inputProps.captions) ? inputProps.captions : undefined,
    });
    if (qc.issues.length > 0) {
      console.warn(
        `[PRE_RENDER_QC] ${cleanRequest.composition} (${isLandscape ? '16:9' : '9:16'}) score=${qc.score} errors=${qc.errorCount} warnings=${qc.warningCount}`,
        qc.issues.map((i) => i.code)
      );
    }
    if (qc.errorCount > 0) {
      const fatalMsgs = qc.issues.filter((i) => i.severity === 'error').map((i) => `${i.code}: ${i.message}`).join('; ');
      throw new Error(`PRE_RENDER_QC_BLOCKED: ${fatalMsgs}`);
    }
  } catch (qcErr) {
    if (qcErr instanceof Error && qcErr.message.startsWith('PRE_RENDER_QC_BLOCKED:')) {
      throw qcErr;
    }
    console.warn('[PRE_RENDER_QC] skipped due to error:', qcErr);
  }

  if (routingDecision.target === 'gcp-cloud-run') {
    console.log(`[RENDER_ROUTE] -> gcp-cloud-run (${routingDecision.reason})`);
    if (!isGcp16x9RendererEnabled()) {
      throw new Error(
        `Google Cloud Run render required (${routingDecision.reason}). Set GCP_RENDER_JOB_NAME=itnavideo-16x9-renderer.`
      );
    }
    return await startGcp16x9Render(cleanRequest);
  }
  console.log(`[RENDER_ROUTE] -> aws-native-9x16 (${routingDecision.reason})`);
  return await startAwsNative9x16Render(cleanRequest);
}

function isTemporaryRenderCapacityError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || '');
  return /concurrent.*limit|concurrency.*limit|rate exceeded|too many requests|toomanyrequest|limit exceeded|throttl/i.test(message);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Media & Transcription Helpers ───────────────────────────────────────────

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
  const value = Number(
    process.env.PLANNING_MEDIA_MAX_SECONDS ||
    process.env.TRANSCRIPTION_MAX_SECONDS ||
    DEFAULT_PLANNING_MEDIA_SECONDS
  );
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
      if (!outputLanguage) return { ...result, source: 'groq' as const };
      const translateStart = Date.now();
      const translated = await repairTranscriptionToLanguage({ ...result, source: 'groq' as const }, outputLanguage);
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
    const geminiResult = await transcribeMediaWithGeminiFallback({ mediaUrl, fileName, contentType, maxSeconds });
    if (geminiResult && geminiResult.transcript) {
      console.log('[TIMING] Gemini fallback transcription succeeded in', Date.now() - geminiStart, 'ms | words:', geminiResult.words?.length, '| segments:', geminiResult.segments?.length);
      if (!outputLanguage) return { ...geminiResult, source: 'gemini' as const };
      return repairTranscriptionToLanguage({ ...geminiResult, source: 'gemini' as const }, outputLanguage);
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
      `Audio transcription failed: ${primaryWarning || 'No speech detected or audio quality too low.'}`
    ),
  };
}

async function repairTranscriptionEnglishIfNeeded<T extends GroqLikeTranscription>(transcription: T): Promise<T> {
  const combined = [transcription.transcript, ...(transcription.segments || []).map((segment) => segment.text)].join(' ');
  if (!combined || (!hasHindiUrduScript(combined) && !hasRomanHinglish(combined))) return transcription;

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const promptText = [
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
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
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
  if (outputLanguage === 'english' || outputLanguage === 'hinglish') {
    return repairTranscriptionEnglishIfNeeded(transcription);
  }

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

    const promptText = `Translate this video transcription into ${targetLang}. Preserve meaning, names, numbers, and factual claims. Keep it natural and readable for short-form video subtitles. Return ONLY valid JSON with keys "transcript" (full translated text) and "segments" (array of {index, text}). Segment count must match input. No markdown, no explanation.\n\nINPUT:\n${JSON.stringify({ transcript: transcription.transcript, segments: (transcription.segments || []).map((seg, i) => ({ index: i, text: seg.text })) })}`;

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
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
          .map((segment) =>
            isRecord(segment) ? { index: Number(segment.index), text: readString(segment.text) } : null
          )
          .filter((segment): segment is { index: number; text: string } =>
            Boolean(segment && Number.isFinite(segment.index) && segment.text)
          )
      : [];
    return transcript ? { transcript, segments } : null;
  } catch {
    return null;
  }
}

function mergeRepairedSegments(
  original: ReelTranscriptSegment[] | undefined,
  repaired: Array<{ index: number; text: string }>
): ReelTranscriptSegment[] | undefined {
  if (!original?.length || repaired.length !== original.length) return original;
  const repairedByIndex = new Map(repaired.map((segment) => [segment.index, segment.text]));
  return original.map((segment, index) => ({
    ...segment,
    text: repairedByIndex.get(index) || segment.text,
  }));
}

// ─── Compare Overlay Helpers ──────────────────────────────────────────────────

function stabilizeCompareOverlayTimeline(
  overlays: Array<Record<string, unknown>>,
  captions: Array<{ start: number; end: number; text: string }>,
  durationSeconds: number,
  leftTitle: string,
  rightTitle: string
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
        Math.max(Number(overlay.end ?? captions[index]?.end ?? start + 2.5) || start + 2.5, start + 0.6)
      );
      const text = readString(overlay.text || overlay.body || captions[index]?.text);
      const pose =
        readString(overlay.stickerPose || overlay.pose) ||
        pickComparePoseForStableBeat(text, index, source.length, leftTitle, rightTitle);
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
  let current: (typeof normalized)[number] | null = null;
  let texts: string[] = [];

  const flush = () => {
    if (!current) return;
    const combined = texts.join(' ').replace(/\s+/g, ' ').trim();
    groups.push({ ...current, text: combined || current.text, body: combined || current.body });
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
  if (left && right && text.includes(left) && text.includes(right)) return 'sticker_comparing_both_sides_explainer';
  if (right && text.includes(right)) return 'sticker_pointing_right_side_explainer';
  if (left && text.includes(left)) return 'sticker_pointing_left_side_explainer';
  if (/\b(vs|compare|comparison|difference|better|both|dono|tradeoff)\b/i.test(text)) return 'sticker_comparing_both_sides_explainer';
  if (/\b(price|pricing|cost|worth|specs|camera|display|battery|processor)\b/i.test(text)) return 'sticker_thinking_analysis_explainer';
  return 'sticker_general_explaining_key_point';
}

function applyStickerPlanToOverlays(
  overlays: Array<Record<string, unknown>>,
  stickerPlan: Array<{ start: number; end: number; pose: string }>
): Array<Record<string, unknown>> {
  if (!stickerPlan.length) return overlays;

  return overlays.map((overlay) => {
    const overlayStart = Number(overlay.start || 0);
    const overlayEnd = Number(overlay.end || overlayStart + 2);
    const midpoint = (overlayStart + overlayEnd) / 2;

    const matchingPlan = stickerPlan.find((seg) => midpoint >= seg.start && midpoint <= seg.end);
    if (matchingPlan) {
      return { ...overlay, stickerPose: matchingPlan.pose, pose: matchingPlan.pose };
    }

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

// ─── Caption Builders ─────────────────────────────────────────────────────────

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
    //   - break on sentence-ending punctuation (. ! ?)
    //   - break on clause punctuation (, ; :) or speech pause (>= 0.45s) once >= 3 words
    //   - cap at 5 words & 28 chars so pills stay 3-5 words on 1 clean line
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
        const endsClause = /[,;: ]$/.test(lastWord.word);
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
      const chunkSize = 4; // 3-5 words per pill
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
        chunks.push({ start: roundSeconds(start), end: roundSeconds(end), text: chunkWords.join(' '), words: synthesizedWords });
      }

      return chunks;
    });
  }

  const fallbackWords = readString(renderWindow.transcript).split(/\s+/).filter(Boolean);
  const fallbackDuration = Math.max(1, renderWindow.durationSeconds || MAX_RENDER_WINDOW_SECONDS);
  const chunkSize = 4;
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
    return { start: roundSeconds(start), end: roundSeconds(end), text: chunkWords.join(' '), words: synthesizedWords };
  }).filter((caption) => caption.text.trim());
}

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

// ─── BGM Selection ────────────────────────────────────────────────────────────

function selectBackgroundMusic({ topicTitle, transcript }: { topicTitle: string; transcript: string }): {
  category: string;
  mood: string;
  src: string;
  volume: number;
} {
  const text = `${topicTitle} ${transcript}`.toLowerCase();
  const rules = [
    { category: 'finance', mood: 'finance', src: 'assets/reusable/background-music/economic-pulse.mp3', volume: 0.03, pattern: /\b(rbi|reserve bank|banking|currency|rupee|note|notes|cash|money|finance|financial|salary|market|investment|loan|tax|budget|economy|economic)\b/ },
    { category: 'government-exam', mood: 'study', src: 'assets/reusable/background-music/exam-preparation.mp3', volume: 0.028, pattern: /\b(exam|ssc|upsc|ibps|railway|result|admit card|syllabus|vacancy|recruitment|government job|student|study)\b/ },
    { category: 'tech-ai', mood: 'ai', src: 'assets/reusable/background-music/digital-future.mp3', volume: 0.026, pattern: /\b(ai|artificial intelligence|software|coding|app|automation|chatgpt|startup|tech|tool|saas)\b/ },
    { category: 'breaking-news', mood: 'news', src: 'assets/reusable/background-music/serious-analysis.mp3', volume: 0.026, pattern: /\b(breaking|alert|warning|latest|update|minister|court|policy|notice|official|government)\b/ },
    { category: 'motivation', mood: 'motivation', src: 'assets/reusable/background-music/rise-again.mp3', volume: 0.03, pattern: /\b(success|motivation|life|mindset|dream|struggle|comeback|discipline|habit)\b/ },
    { category: 'story', mood: 'documentary', src: 'assets/reusable/background-music/documentary-light.mp3', volume: 0.024, pattern: /\b(story|journey|history|case study|real life|documentary|explained)\b/ },
  ];

  return rules.find((rule) => rule.pattern.test(text)) || {
    category: 'general-explainer',
    mood: 'corporate',
    src: 'assets/reusable/background-music/corporate-inspire.mp3',
    volume: 0.028,
  };
}

// ─── Multi-Image Timing ───────────────────────────────────────────────────────

function planMultiImageTimings(
  captions: Array<{ start: number; end: number }>,
  imageCount: number,
  durationSeconds: number
): Array<{ start: number; end: number }> {
  if (imageCount <= 1) return [{ start: 0, end: durationSeconds }];
  const minGap = Math.max(1.2, durationSeconds / (imageCount * 3));
  const boundaries = Array.from(
    new Set(
      (captions || [])
        .map((c) => Number(c.end))
        .filter((e) => Number.isFinite(e) && e > minGap && e < durationSeconds - minGap)
    )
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

// ─── Render Window Selection ──────────────────────────────────────────────────

function selectRenderWindow(
  transcription: PlanningTranscription,
  maxSeconds: number = MAX_RENDER_WINDOW_SECONDS,
  requestedStartSeconds: number = 0,
  requestedEndSeconds?: number
): {
  transcript: string;
  words?: ReelWord[];
  segments?: ReelTranscriptSegment[];
  durationSeconds: number;
  trimStartSeconds: number;
  source: 'voice-activity' | 'timestamp-segment' | 'start';
} {
  const sourceDuration =
    Number.isFinite(transcription.durationSeconds || 0) && (transcription.durationSeconds || 0) > 0
      ? transcription.durationSeconds || maxSeconds
      : maxSeconds;
  const maxAllowedStart = Math.max(0, sourceDuration - 1);
  const trimStartSeconds = Math.max(0, Math.min(maxAllowedStart, Number(requestedStartSeconds) || 0));
  const rawEnd =
    requestedEndSeconds && requestedEndSeconds > trimStartSeconds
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
  if (wordStart !== undefined) return { startSeconds: wordStart, source: 'voice-activity' };

  const segmentStart = getTranscriptionSegments(transcription)
    ?.filter((segment) => segment && isSpeechLikeText(segment.text))
    .map((segment) => segment.start)
    .find((start) => Number.isFinite(start) && start >= 0);
  if (segmentStart !== undefined) return { startSeconds: segmentStart, source: 'timestamp-segment' };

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

function buildWindowTranscript(fallbackTranscript: string, words: ReelWord[] | undefined, segments: ReelTranscriptSegment[] | undefined) {
  const segmentText = segments?.map((segment) => segment.text.trim()).filter(Boolean).join(' ');
  if (segmentText) return segmentText;
  const wordText = words?.map((word) => word.word.trim()).filter(Boolean).join(' ');
  if (wordText) return wordText;
  return fallbackTranscript || '';
}

// ─── Validation & Pre-flight ──────────────────────────────────────────────────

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
    return { reasonCode: 'UNKNOWN_TEMPLATE', message: 'This video type is not available for rendering yet.' };
  }

  const allowedCompositions =
    templateName === 'AUTO_CAPTION_GENERATOR'
      ? ['AUTO-CAPTION-GENERATOR', 'AUTO-CAPTION-GENERATOR-LANDSCAPE']
      : templateName === 'SCREEN_RECORDING'
        ? ['SCREEN-RECORDING', 'SCREEN-RECORDING-SHORTS']
        : [templateConfig.compositionId];

  if (!allowedCompositions.includes(composition) || !allowedCompositions.includes(readString(inputProps.compositionId))) {
    return { reasonCode: 'COMPOSITION_TEMPLATE_MISMATCH', message: `${humanTemplateName(templateName)} is mapped to the wrong render composition.` };
  }

  const propTemplateName = readString(inputProps.templateName) || readString(inputProps.template);
  if (!propTemplateName || propTemplateName !== templateName) {
    return { reasonCode: 'TEMPLATE_PROPS_MISMATCH', message: 'The planned video type does not match the selected render video type.' };
  }

  if (!canSerializeRenderProps(inputProps)) {
    return { reasonCode: 'RENDER_PROPS_NOT_SERIALIZABLE', message: 'Render data could not be prepared safely. Please try again.' };
  }

  if (!(templateConfig.allowedMedia as readonly string[]).includes(mediaType)) {
    return { reasonCode: 'UNSUPPORTED_MEDIA_FOR_TEMPLATE', message: `${humanTemplateName(templateName)} does not support this upload type.` };
  }

  const renderDuration = readPositiveNumber(inputProps.durationSeconds) ?? readPositiveNumber(inputProps.renderWindowSeconds);
  const maximumDuration = getMaxRenderWindowSecondsForTemplate(templateName);
  if (!renderDuration || renderDuration > maximumDuration) {
    const maxDesc = maximumDuration >= 60 ? `${Math.round(maximumDuration / 60)} minutes` : `${Math.round(maximumDuration)} seconds`;
    return { reasonCode: 'INVALID_RENDER_DURATION', message: `Render duration must be between 1 second and ${maxDesc}.` };
  }

  const effectiveMediaSrc =
    readString(inputProps.mediaSrc) ||
    readString(inputProps.audioUrl) ||
    readString(inputProps.videoUrl) ||
    readString(inputProps.audioSrc);
  if (!effectiveMediaSrc) {
    return { reasonCode: 'MISSING_MEDIA_SOURCE', message: `${humanTemplateName(templateName)} needs uploaded media before render.` };
  }

  if (templateName === 'VIDEO_CAPTION' && mediaType !== 'video') {
    return { reasonCode: 'VIDEO_CAPTION_REQUIRES_VIDEO', message: 'Video upload required for subtitles before render.' };
  }

  if (hasVisibleTextIssue(inputProps, hasForbiddenScriptText)) {
    console.warn('[VISIBLE_TEXT_GUARD] Non-Latin script detected in render props; proceeding without blocking user render.');
  }

  if (hasVisibleTextIssue(inputProps, isForbiddenPlaceholderText)) {
    console.warn('[VISIBLE_TEXT_GUARD] Placeholder text token detected in render props; auto-continuing without blocking user render.');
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

// ─── Mode / Template Resolution ──────────────────────────────────────────────

function isAllowedRenderMode(value: string) {
  return Boolean(resolveTemplateNameFromRequest(value));
}

function resolveTemplateNameFromRequest(value: string): ReelTemplateName | null {
  const normalized = value.toLowerCase().trim();
  if (!normalized) return null;
  const lookup = normalized.replace(/[-_\s]+/g, '');

  const registryMatch = Object.keys(VIDEO_TYPE_REGISTRY).find(
    (templateKey) => templateKey.toLowerCase().replace(/[-_\s]+/g, '') === lookup
  );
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

// ─── Utility / Formatting ─────────────────────────────────────────────────────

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
    .replace(/[^\p{L}\p{N}\s₹$%.,\-]/gu, '')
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

function extractKeyword(scene: { emphasis?: string[]; assetQuery?: string }, captions: { text: string }[]): string {
  if (scene.emphasis?.length) return scene.emphasis[0];
  if (scene.assetQuery) {
    const words = scene.assetQuery.split(/\s+/).filter((w) => w.length > 3);
    if (words.length > 0) return words.slice(0, 2).join(' ');
  }
  const allText = captions.map((c) => c.text).join(' ');
  const meaningful = allText.split(/\s+/).filter((w) => w.length > 4 && !/^(about|these|those|there|which|where|their|would|could|should|after|before)$/i.test(w));
  if (meaningful.length > 0) return meaningful.sort((a, b) => b.length - a.length)[0];
  return allText.split(/\s+/).slice(0, 2).join(' ') || 'Core Insight';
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
  return /(?:scriptDetails|mediaSrc|imageSources|selectedAssets|uploadedImages|assetTimeline|assetBrief|primaryVisual\.prompt|prompt|visual|searchText|assetSearchText|detailedDescription|visualDifference|useCase|use_case|tags|category|orientation|style|motion|type|file|suggestedFilename|embeddingRef|storage|source|src|url|key|id|model|provider|debug|constraints|qualityChecks|warnings|repairNotes|renderNotes|captions|subtitleChunks|transcriptSegments|transcript|sourceScript|subtitleLanguagePolicy|subtitleOutputLanguage|overlayTimeline|topicTitle|compareLeftTitle|compareRightTitle|leftTitle|rightTitle|text|body|title|label|keyword|imageSrc|scenes)/i.test(
    keyPath
  );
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
  if (/rate exceeded|too many requests|toomanyrequest|concurrent.*limit|concurrency.*limit|limit exceeded|throttl/i.test(normalized)) {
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

// ─── Founder Access ───────────────────────────────────────────────────────────

const FOUNDER_EMAILS = ['itnavideo@gmail.com'];
const FOUNDER_USER_IDS = [
  'a50a8342-f362-4f49-adfe-fc7a9a4e14db',
  ...(process.env.FOUNDER_TEST_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean),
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

// ─── Exports ──────────────────────────────────────────────────────────────────

export {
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
};
