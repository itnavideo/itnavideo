/**
 * PRE-RENDER VIDEO QUALITY CHECK HELPER
 * ============================================================================
 * Lightweight, side-effect-free validation pass run before cloud rendering
 * (works for both 16:9 Google Cloud Run and 9:16 AWS Lambda flows).
 *
 * Flags actionable issues before spending render time or credits:
 *   1. Missing or malformed media / audio / cover URLs
 *   2. Empty or overly long titles & overlapping caption timing
 *   3. Abrupt audio endings / missing fade-out or invalid BGM volume
 *   4. Consecutive duplicate scene visuals or aspect-ratio mismatches
 */

export type QualityCheckSeverity = 'error' | 'warning';

export interface QualityCheckIssue {
  code:
    | 'MISSING_MEDIA_URL'
    | 'INVALID_MEDIA_URL'
    | 'MISSING_AUDIO_URL'
    | 'EMPTY_TITLE'
    | 'TITLE_TOO_LONG'
    | 'CAPTION_OVERLAP'
    | 'EMPTY_CAPTION'
    | 'ABRUPT_AUDIO_END'
    | 'INVALID_BGM_VOLUME'
    | 'BGM_TOO_LOUD'
    | 'SFX_TOO_LOUD'
    | 'DUPLICATE_CONSECUTIVE_VISUAL'
    | 'REPEATED_ASSET_ID'
    | 'REPEATED_SFX_ASSET'
    | 'CAPTION_ONLY_SCENE'
    | 'EMPTY_SCENE'
    | 'HEADLINE_OVERFLOW'
    | 'LOW_CONTRAST_SCENE'
    | 'ASPECT_MISMATCH';
  severity: QualityCheckSeverity;
  message: string;
  sceneIndex?: number;
  field?: string;
}

export interface QualityCheckSceneInput {
  id?: string;
  title?: string;
  heading?: string;
  headline?: string;
  supportingText?: string;
  mediaUrl?: string;
  imageUrl?: string;
  assetUrl?: string;
  assignedAssetId?: string;
  vectorDrawingId?: string;
  heroVisual?: { drawingId?: string };
  overlayComponent?: { componentId?: string };
  statValue?: string;
  comparisonItems?: unknown;
  chartItems?: unknown[];
  listItems?: unknown[];
  background?: string;
  accentColor?: string;
  startSeconds?: number;
  endSeconds?: number;
  aspectRatio?: '16:9' | '9:16' | '1:1' | '4:5';
  disabled?: boolean;
}

export interface QualityCheckCaptionInput {
  text?: string;
  start?: number;
  end?: number;
}

export interface PreRenderQualityCheckInput {
  videoType?: string;
  aspectRatio: '16:9' | '9:16';
  durationSeconds: number;
  title?: string;
  audioUrl?: string;
  bgmUrl?: string;
  bgmVolume?: number;
  sourceAudioVolume?: number;
  sfxEvents?: Array<{ audioUrl?: string; sfxUrl?: string; volume?: number }>;
  backgroundTheme?: string;
  hasBgmFadeOut?: boolean;
  bookCoverUrl?: string;
  scenes?: QualityCheckSceneInput[];
  captions?: QualityCheckCaptionInput[];
  requireAudio?: boolean;
  requireVisuals?: boolean;
}

export interface PreRenderQualityCheckResult {
  passed: boolean;
  score: number;
  errorCount: number;
  warningCount: number;
  issues: QualityCheckIssue[];
}

function isValidMediaRef(value?: string): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed === '[object Object]' || trimmed.includes('[object')) {
    return false;
  }
  if (/^(https?:|data:|blob:|\/)/i.test(trimmed)) return true;
  if (/^assets\//i.test(trimmed)) return true;
  return false;
}

/**
 * Evaluates a render payload before dispatching to AWS Lambda or Cloud Run.
 * Never throws and never mutates the caller's input.
 */
export function runPreRenderQualityCheck(
  input: PreRenderQualityCheckInput
): PreRenderQualityCheckResult {
  const issues: QualityCheckIssue[] = [];
  const activeScenes = (input.scenes || []).filter((s) => s && !s.disabled);

  // 1. Audio URL check
  if (input.requireAudio && !input.audioUrl?.trim()) {
    issues.push({
      code: 'MISSING_AUDIO_URL',
      severity: 'error',
      field: 'audioUrl',
      message: 'Voiceover or main audio track is missing.',
    });
  } else if (input.audioUrl && !isValidMediaRef(input.audioUrl)) {
    issues.push({
      code: 'INVALID_MEDIA_URL',
      severity: 'error',
      field: 'audioUrl',
      message: 'Main audio URL is malformed or invalid.',
    });
  }

  // 2. Title length / emptiness check (if provided as part of the flow)
  if (typeof input.title === 'string') {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      issues.push({
        code: 'EMPTY_TITLE',
        severity: 'warning',
        field: 'title',
        message: 'Video title is empty; consider adding a short clear title.',
      });
    } else if (cleanTitle.length > 90) {
      issues.push({
        code: 'TITLE_TOO_LONG',
        severity: 'warning',
        field: 'title',
        message: `Title is ${cleanTitle.length} characters long and may wrap or clip in overlays.`,
      });
    }
  }

  // 3. Optional book cover URL validation
  if (input.bookCoverUrl && !isValidMediaRef(input.bookCoverUrl)) {
    issues.push({
      code: 'INVALID_MEDIA_URL',
      severity: 'warning',
      field: 'bookCoverUrl',
      message: 'Book cover image URL looks invalid; fallback cover will be used.',
    });
  }

  // 4. BGM volume & fade-out check
  if (input.bgmUrl && input.bgmUrl !== 'none') {
    if (!isValidMediaRef(input.bgmUrl)) {
      issues.push({
        code: 'INVALID_MEDIA_URL',
        severity: 'warning',
        field: 'bgmUrl',
        message: 'Background music URL looks invalid.',
      });
    }
    if (
      typeof input.bgmVolume === 'number' &&
      (input.bgmVolume < 0 || input.bgmVolume > 1)
    ) {
      issues.push({
        code: 'INVALID_BGM_VOLUME',
        severity: 'warning',
        field: 'bgmVolume',
        message: 'Background music volume should be between 0 and 1.',
      });
    } else if (
      typeof input.bgmVolume === 'number' &&
      input.audioUrl &&
      input.bgmVolume > 0.35
    ) {
      issues.push({
        code: 'BGM_TOO_LOUD',
        severity: 'warning',
        field: 'bgmVolume',
        message: `BGM volume (${input.bgmVolume}) may overpower voiceover; recommended <= 0.30.`,
      });
    }
    if (input.hasBgmFadeOut === false && input.durationSeconds >= 5) {
      issues.push({
        code: 'ABRUPT_AUDIO_END',
        severity: 'warning',
        field: 'bgmUrl',
        message: 'Background music has no fade-out enabled and may end abruptly.',
      });
    }
  }

  // 5. Scene media URLs, consecutive duplicate visuals & aspect-ratio mismatch
  if (input.requireVisuals && activeScenes.length === 0) {
    issues.push({
      code: 'MISSING_MEDIA_URL',
      severity: 'error',
      field: 'scenes',
      message: 'No active scenes or visuals were provided for rendering.',
    });
  }

  let prevVisual = '';
  const seenVisualKeys = new Set<string>();
  const isCaptionOnlyStudio = /autoCaption|youtubeSubtitle/i.test(input.videoType || '');

  activeScenes.forEach((scene, idx) => {
    const rawVisual = (scene.mediaUrl || scene.imageUrl || scene.assetUrl || '').trim();
    const drawingKey = (scene.heroVisual?.drawingId || scene.vectorDrawingId || scene.assignedAssetId || rawVisual).trim();
    const hasVisual = Boolean(
      rawVisual ||
        scene.vectorDrawingId ||
        scene.heroVisual?.drawingId ||
        scene.overlayComponent?.componentId ||
        scene.statValue ||
        scene.comparisonItems ||
        (Array.isArray(scene.chartItems) && scene.chartItems.length > 0) ||
        (Array.isArray(scene.listItems) && scene.listItems.length > 0)
    );

    const headlineText = (scene.headline || scene.heading || scene.title || '').trim();
    const supportText = (scene.supportingText || '').trim();
    if (!hasVisual && !headlineText && !supportText) {
      issues.push({
        code: 'EMPTY_SCENE',
        severity: 'error',
        sceneIndex: idx,
        field: 'scenes',
        message: `Scene ${idx + 1} has no visual or text content.`,
      });
    } else if (!hasVisual && !isCaptionOnlyStudio) {
      issues.push({
        code: 'CAPTION_ONLY_SCENE',
        severity: 'warning',
        sceneIndex: idx,
        field: 'scenes',
        message: `Scene ${idx + 1} has no visual asset or motion component (caption-only).`,
      });
    }

    if (headlineText.length > 75 || supportText.length > 160) {
      issues.push({
        code: 'HEADLINE_OVERFLOW',
        severity: 'warning',
        sceneIndex: idx,
        field: 'heading',
        message: `Scene ${idx + 1} text exceeds safe-area budget (heading=${headlineText.length}, body=${supportText.length}).`,
      });
    }

    const bgStr = (scene.background || input.backgroundTheme || '').toLowerCase();
    const accStr = (scene.accentColor || '').toLowerCase();
    if ((bgStr.includes('dark') || bgStr === '#0f172a' || bgStr === '#000000') && accStr === '#0f172a') {
      issues.push({
        code: 'LOW_CONTRAST_SCENE',
        severity: 'warning',
        sceneIndex: idx,
        field: 'accentColor',
        message: `Scene ${idx + 1} uses dark ink on a dark background.`,
      });
    }

    if (drawingKey) {
      if (seenVisualKeys.has(drawingKey)) {
        issues.push({
          code: 'REPEATED_ASSET_ID',
          severity: 'warning',
          sceneIndex: idx,
          field: 'scenes',
          message: `Scene ${idx + 1} repeats visual asset "${drawingKey}".`,
        });
      }
      seenVisualKeys.add(drawingKey);
    }

    if (rawVisual) {
      if (!isValidMediaRef(rawVisual)) {
        issues.push({
          code: 'INVALID_MEDIA_URL',
          severity: 'error',
          sceneIndex: idx,
          field: 'scenes',
          message: `Scene ${idx + 1} has a malformed media URL.`,
        });
      } else if (prevVisual && rawVisual === prevVisual) {
        issues.push({
          code: 'DUPLICATE_CONSECUTIVE_VISUAL',
          severity: 'warning',
          sceneIndex: idx,
          field: 'scenes',
          message: `Scene ${idx + 1} repeats the exact same visual as Scene ${idx}.`,
        });
      }
      prevVisual = rawVisual;
    }

    if (
      scene.aspectRatio &&
      scene.aspectRatio !== input.aspectRatio &&
      !(input.aspectRatio === '16:9' && scene.aspectRatio === '1:1')
    ) {
      issues.push({
        code: 'ASPECT_MISMATCH',
        severity: 'warning',
        sceneIndex: idx,
        field: 'scenes',
        message: `Scene ${idx + 1} aspect ratio (${scene.aspectRatio}) does not match output (${input.aspectRatio}).`,
      });
    }
  });

  // 6. Caption overlap & empty caption checks
  const captions = input.captions || [];
  let prevEnd = -1;
  captions.forEach((cap, idx) => {
    const text = (cap?.text || '').trim();
    if (!text) {
      issues.push({
        code: 'EMPTY_CAPTION',
        severity: 'warning',
        sceneIndex: idx,
        field: 'captions',
        message: `Caption segment ${idx + 1} is empty.`,
      });
    }
    const start = typeof cap?.start === 'number' ? cap.start : -1;
    const end = typeof cap?.end === 'number' ? cap.end : -1;
    if (start >= 0 && prevEnd > start + 0.15) {
      issues.push({
        code: 'CAPTION_OVERLAP',
        severity: 'warning',
        sceneIndex: idx,
        field: 'captions',
        message: `Caption segment ${idx + 1} overlaps the previous caption timing.`,
      });
    }
    if (end > prevEnd) prevEnd = end;
  });

  // 7. SFX volume & consecutive repeat check
  const sfxList = input.sfxEvents || [];
  let prevSfx = '';
  sfxList.forEach((ev, idx) => {
    const url = (ev?.audioUrl || ev?.sfxUrl || '').trim();
    if (typeof ev?.volume === 'number' && ev.volume > 0.65) {
      issues.push({
        code: 'SFX_TOO_LOUD',
        severity: 'warning',
        sceneIndex: idx,
        field: 'sfxEvents',
        message: `SFX #${idx + 1} volume (${ev.volume}) may overpower narration; recommended <= 0.55.`,
      });
    }
    if (url && prevSfx && url === prevSfx) {
      issues.push({
        code: 'REPEATED_SFX_ASSET',
        severity: 'warning',
        sceneIndex: idx,
        field: 'sfxEvents',
        message: `SFX #${idx + 1} repeats the same sound effect consecutively.`,
      });
    }
    if (url) prevSfx = url;
  });

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const score = Math.max(0, Math.min(100, 100 - errorCount * 25 - warningCount * 8));

  return {
    passed: errorCount === 0,
    score,
    errorCount,
    warningCount,
    issues,
  };
}

