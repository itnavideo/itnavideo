import type {
  AspectRatio,
  CreativeAssetIntent,
  NarrativeBeat,
  SceneCompositionPlan,
} from '@/Visual Library/engine/core/types';

export type VideoMode =
  | 'facelessVideo'
  | 'facelessShorts'
  | 'bookSummary'
  | 'imageToVideoAi'
  | 'aiVideoGenerator'
  | 'autoCaption'
  | 'youtubeSubtitleGenerator'
  | 'whiteboardVideo'
  | 'compare'
  | 'longVideoClips'
  | 'longVideoPromo'
  | 'splitScreenExplainer'
  | 'talkingHeadVideo'
  | 'talkingHeadShorts'
  | 'aiVideoPolisher'
  | 'aiShortsPolisher'
  | 'screenRecording';

export type VideoEmotion =
  | 'curious'
  | 'urgent'
  | 'inspiring'
  | 'analytical'
  | 'dramatic'
  | 'calm'
  | 'energetic';

export type VideoPacing = 'fast' | 'medium' | 'calm';

export type EmployeeId =
  | 'transcript'
  | 'emotion'
  | 'storyboard'
  | 'layoutAndLayers'
  | 'visualMedia'
  | 'graphics'
  | 'textAndCaptions'
  | 'music'
  | 'sfx'
  | 'motion';

export interface VideoTypeProfile {
  mode: VideoMode;
  aspectRatio: AspectRatio;
  maxDurationSeconds: number;
  employees: Record<EmployeeId, boolean>;
  defaultPacing: VideoPacing;
  captionsDefaultOn: boolean;
}

export interface VideoWord {
  word: string;
  start: number;
  end: number;
}

export interface VideoTranscriptSegment {
  id?: string | number;
  start: number;
  end: number;
  text: string;
  words?: VideoWord[];
}

export interface VideoPlanRequest {
  jobId?: string;
  mode: VideoMode;
  title?: string;
  transcript?: string;
  segments?: VideoTranscriptSegment[];
  words?: VideoWord[];
  durationSeconds?: number;
  backgroundTheme?: string;
  fontFamily?: string;
  accentFont?: string;
  creatorStyle?: string;
  captionPreset?: string;
  captionsEnabled?: boolean;
  musicMood?: string;
  bgmEnabled?: boolean;
  sfxEnabled?: boolean;
  userMediaUrls?: string[];
  purpose?: 'preview' | 'render';
}

/**
 * Pure semantic output from the AI Director.
 * Strict rule: NEVER contains real asset IDs, URLs, pixel coordinates, or timestamps.
 */
export interface DirectorSceneIntent {
  sceneIndex: number;
  narrativeBeat: NarrativeBeat;
  emotion: VideoEmotion;
  pacing: VideoPacing;
  visualIntent: CreativeAssetIntent;
  headingHint: string;
  supportingHint?: string;
  visualSearchQuery?: string;
  needsPhoto: boolean;
  needsVideoClip: boolean;
  needsGraphicOrChart: boolean;
  graphicTypeHint?: 'stat' | 'comparison' | 'steps' | 'chart' | 'quote' | 'icon' | 'none';
  sfxMoment: 'hook' | 'transition' | 'stat' | 'reveal' | 'cta' | 'none';
  extractedPoints?: string[];
  statCandidate?: { value: string; label: string };
}

export interface StoryboardSceneSkeleton {
  sceneId: string;
  sceneIndex: number;
  chapterNumber: number;
  isChapterStart: boolean;
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  text: string;
  words: VideoWord[];
  directorIntent: DirectorSceneIntent;
  dependencies: {
    previousSceneId?: string;
    avoidLayouts: string[];
    carryOverTopic: boolean;
  };
}

export interface PlacedMusicTrack {
  id: string;
  title: string;
  url: string;
  mood: string;
  baseVolume: number;
  duckVolume: number;
  duckRanges: Array<{ startSeconds: number; endSeconds: number }>;
}

export interface PlacedSfxCue {
  id: string;
  title: string;
  url: string;
  atSeconds: number;
  volume: number;
  reason: string;
}

export interface PlacedTextLayer {
  heading: string;
  subheading?: string;
  bodyText?: string;
  bulletItems?: string[];
  fontFamily: string;
  accentFont?: string;
  captionsEnabled: boolean;
  words: VideoWord[];
}

export interface PlacedVisualLayer {
  kind: 'image' | 'video' | 'none';
  url?: string;
  source?: 'visual-library' | 'platform-media' | 'user-upload' | 'none';
  region: 'full' | 'left-half' | 'right-half' | 'top-half' | 'none';
  effect: 'zoom' | 'pan' | 'parallax' | 'focus-zoom' | 'wipe-left' | 'crossfade';
}

export interface PlacedGraphicLayer {
  kind: 'chart' | 'comparison' | 'steps' | 'stat' | 'icon' | 'none';
  data?: Record<string, unknown>;
}

export interface PlacedMotionPreset {
  enterAnimation: string;
  transitionType: 'cut' | 'fade' | 'slide' | 'wipe' | 'zoom';
  transitionDurationSeconds: number;
  cameraMove: 'static' | 'slow-zoom-in' | 'slow-zoom-out' | 'pan-right';
}

export interface SceneVisualPlan {
  sceneId: string;
  sceneIndex: number;
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  emotion: VideoEmotion;
  pacing: VideoPacing;
  layoutType: string;
  compositionPlan: SceneCompositionPlan;
  textLayer: PlacedTextLayer;
  visualLayer: PlacedVisualLayer;
  graphicLayer: PlacedGraphicLayer;
  motion: PlacedMotionPreset;
  sfxCues: PlacedSfxCue[];
  cacheKey: string;
  fromCache: boolean;
}

export interface QualityIssue {
  sceneId: string;
  code:
    | 'EMPTY_SPACE'
    | 'TEXT_OVERFLOW'
    | 'COMPONENT_OVERLAP'
    | 'CONTEXT_MISMATCH'
    | 'REPETITION'
    | 'MISSING_ANIMATION'
    | 'CAPTION_CONTRAST'
    | 'TOO_MANY_ELEMENTS'
    | 'BROKEN_ASSET';
  severity: 'warn' | 'auto-healed' | 'ai-retried';
  message: string;
}

export interface PlannerTelemetry {
  mode: VideoMode;
  aspectRatio: AspectRatio;
  totalScenes: number;
  totalDurationSeconds: number;
  llmCallsUsed: number;
  cacheHits: number;
  cacheMisses: number;
  validatorAutoHeals: number;
  selectiveAiRetries: number;
  fallbackScenes: number;
  planningDurationMs: number;
  issues: QualityIssue[];
}

export interface VideoBlueprint {
  version: '2.0';
  mode: VideoMode;
  aspectRatio: AspectRatio;
  title: string;
  backgroundTheme: string;
  fontFamily: string;
  globalMood: VideoEmotion;
  totalDurationSeconds: number;
  musicTrack: PlacedMusicTrack | null;
  sfxCues: PlacedSfxCue[];
  scenes: SceneVisualPlan[];
  telemetry: PlannerTelemetry;
}
