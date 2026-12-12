import type { AspectRatioTarget, RenderTarget } from '../../contracts';

export type VideoTypeId =
  | 'facelessVideo'
  | 'facelessShorts'
  | 'autoCaption'
  | 'youtubeSubtitleGenerator'
  | 'compare'
  | 'longVideoClips'
  | 'longVideoPromo'
  | 'splitScreenExplainer'
  | 'whiteboardVideo'
  | 'imageToVideoAi'
  | 'bookSummary'
  | 'aiVideoPolisher'
  | 'aiShortsPolisher'
  | 'aiVideoGenerator'
  | 'screenRecording'
  | 'weddingVideo';

export interface VideoTypeProfile {
  id: VideoTypeId;
  compositionId: string;
  aspectRatio: AspectRatioTarget;
  renderTarget: RenderTarget;
  maxDurationSeconds: number;
  requiresTranscription: boolean;
  supportsBrollAssets: boolean;
}

export interface VideoPlanRequest {
  videoType: VideoTypeId;
  mediaKey?: string;
  audioUrl?: string;
  existingTranscript?: string;
  existingSegments?: Array<{ text: string; start: number; end: number }> | null;
  durationSeconds?: number;
  language?: string;
  topicTitle?: string;
  backgroundTheme?: string;
  fontFamily?: string;
  accentFont?: string;
  creatorStyle?: string;
  headingFont?: string;
  subheadingFont?: string;
  bodyFont?: string;
  brandNamesHint?: string;
  uploadedImageUrls?: string[];
  assetMode?: string;
  userId?: string;
  skipPreTrim?: boolean;
  trimIfLonger?: boolean;
}

export interface VideoPlanResult {
  ok: boolean;
  videoType: VideoTypeId;
  aspectRatio: AspectRatioTarget;
  renderTarget: RenderTarget;
  compositionId: string;
  transcript?: string;
  segments?: Array<{ text: string; start: number; end: number; words?: Array<{ word: string; start: number; end: number }> }>;
  words?: Array<{ word: string; start: number; end: number }>;
  durationSeconds?: number;
  sceneBlueprint?: any[];
  brollUrls?: Record<number, string>;
  sfxEvents?: any[];
  availableAssetsPool?: any[];
  warnings?: string[];
  error?: string;
  code?: string;
  retryable?: boolean;
  statusCode?: number;
}

