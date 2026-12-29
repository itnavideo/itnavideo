import type { ReelTemplateName } from '@/services/ai/scenePlanner';

export interface NativeRenderRequest {
  region?: string;
  functionName?: string;
  serveUrl?: string;
  composition: string;
  inputProps?: Record<string, unknown>;
  codec?: string;
  imageFormat?: string;
  jpegQuality?: number;
  maxRetries?: number;
  concurrency?: number;
  privacy?: string;
  outName?: string;
  frameRange?: [number, number] | number[] | null;
  deleteAfter?: string;
  timeoutInMilliseconds?: number;
  [key: string]: unknown;
}

export type LambdaRenderRequest = NativeRenderRequest;

// BO4 Fix: 'audioClean' removed from ReelMode — Audio Cleaner uses separate API routes
// (/api/audio-clean/analyze and /api/audio-clean), never /api/videos/jobs.
export type ReelMode =
  | 'compare'
  | 'autoCaption'
  | 'whiteboardVideo'
  | 'longVideoClips'
  | 'facelessVideo'
  | 'facelessShorts'
  | 'aiVideoGenerator'
  | 'imageToVideoAi'
  | 'youtubeSubtitleGenerator'
  | 'bookSummary'
  | 'longVideoPromo'
  | 'splitScreenExplainer'
  | 'talkingHeadVideo'
  | 'talkingHeadShorts'
  | 'aiVideoPolisher'
  | 'aiShortsPolisher'
  | 'screenRecording';

export const MODE_TO_TEMPLATE: Partial<Record<ReelMode, ReelTemplateName>> = {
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
  talkingHeadVideo: 'TALKING_HEAD_VIDEO',
  talkingHeadShorts: 'TALKING_HEAD_SHORTS',
  aiVideoPolisher: 'TALKING_HEAD_VIDEO',
  aiShortsPolisher: 'TALKING_HEAD_SHORTS',
  screenRecording: 'SCREEN_RECORDING',
};

// AW2 Fix: Remotion deleteAfter aligned to match the S3 lifecycle (TEMP_MEDIA_EXPIRATION_DAYS=2 = 48h).
// All renderMediaOnLambda calls use '2-days' so both deletion mechanisms are consistent.
// The API response retentionHours: 48 also matches.
export const MAX_RENDER_WINDOW_SECONDS = 90;

const MAX_AUTO_CAPTION_SECONDS = 90;
// BE6 Fix: explicit named constants for all 9:16 video types (all cap at 90s)
const MAX_SPLIT_SCREEN_SECONDS = 90;
const MAX_AI_SHORTS_POLISHER_SECONDS = 90;
const MAX_YOUTUBE_SUBTITLE_SECONDS = 5 * 60;  // 300 seconds (5 minutes)
const MAX_IMAGE_TO_VIDEO_SECONDS = 5 * 60;    // 300 seconds (5 minutes)
const MAX_FACELESS_VIDEO_SECONDS = 5 * 60;    // 300 seconds (5 minutes)
const MAX_WHITEBOARD_SECONDS = 5 * 60;        // 300 seconds (5 minutes)
const MAX_BOOK_SUMMARY_SECONDS = 5 * 60;      // 300 seconds (5 minutes)
const MAX_AI_VIDEO_POLISHER_SECONDS = 5 * 60; // 300 seconds (5 minutes)

export function getMaxRenderWindowSecondsForTemplate(templateName?: ReelTemplateName | null): number {
  if (templateName === 'AUTO_CAPTION_GENERATOR') return MAX_AUTO_CAPTION_SECONDS;
  if (templateName === 'YOUTUBE_SUBTITLE_GENERATOR') return MAX_YOUTUBE_SUBTITLE_SECONDS;
  if (templateName === 'IMAGE_TO_VIDEO_AI') return MAX_IMAGE_TO_VIDEO_SECONDS;
  if (templateName === 'WHITEBOARD_VIDEO') return MAX_WHITEBOARD_SECONDS;
  if (templateName === 'BOOK_SUMMARY') return MAX_BOOK_SUMMARY_SECONDS;
  if (templateName === 'TALKING_HEAD_VIDEO' || templateName === 'AI_VIDEO_POLISHER') return MAX_AI_VIDEO_POLISHER_SECONDS;
  if (templateName === 'TALKING_HEAD_SHORTS' || templateName === 'AI_SHORTS_POLISHER') return MAX_AI_SHORTS_POLISHER_SECONDS;
  if (templateName === 'SPLIT_SCREEN_EXPLAINER') return MAX_SPLIT_SCREEN_SECONDS;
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

// Compare Explainer visual options — validated against fixed allow-lists.
export const COMPARE_THEMES = new Set(['light', 'dark', 'bold', 'white']);
export const COMPARE_TONES = new Set(['versus', 'goodBad']);
export const COMPARE_WINNERS = new Set(['left', 'right', 'none']);

export function resolveCompareTheme(value: string): string {
  const v = String(value || '').trim();
  return COMPARE_THEMES.has(v) ? v : 'light';
}

export function resolveCompareTone(value: string): string {
  const v = String(value || '').trim();
  return COMPARE_TONES.has(v) ? v : 'versus';
}

export function resolveCompareWinner(value: string): string {
  const v = String(value || '').trim();
  return COMPARE_WINNERS.has(v) ? v : 'none';
}

// Curated whiteboard boards the dashboard can choose from. Unknown values fall back safely.
export const WHITEBOARD_BOARDS = new Set(['corporate-luxury', 'classroom', 'dark-modern', 'coworking']);

export function resolveWhiteboardBoard(value: string): string {
  const normalized = String(value || '').trim().toLowerCase();
  return WHITEBOARD_BOARDS.has(normalized) ? normalized : 'corporate-luxury';
}
