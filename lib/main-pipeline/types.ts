export type MainPipelineAspectRatio = "16:9" | "9:16" | "dual" | "audio";

export type MainPipelineVideoMode =
  | "facelessVideo"
  | "facelessShorts"
  | "bookSummary"
  | "imageToVideoAi"
  | "aiVideoGenerator"
  | "autoCaption"
  | "youtubeSubtitleGenerator"
  | "whiteboardVideo"
  | "compare"
  | "longVideoClips"
  | "longVideoPromo"
  | "splitScreenExplainer"
  | "talkingHeadVideo"
  | "talkingHeadShorts"
  | "screenRecording"
  | "weddingVideo"
  | "audioClean";

export interface MainPipelineVideoTypeConfig {
  mode: MainPipelineVideoMode;
  studioKey: string;
  label: string;
  featureName: string;
  paywallDescription: string;
  aspectRatio: MainPipelineAspectRatio;
  studioPath: string;
  jobEndpoint: string;
  statusEndpoint: string | null;
  cancelEndpoint: string | null;
  isFreeTierEligible: boolean;
  requiresCredits: boolean;
  supportsTranscription: boolean;
  supportsPresignedUpload: boolean;
  supportsDraftResume: boolean;
}

export interface MainPipelineEntitlement {
  active: boolean;
  planId: string;
  planName: string;
  monthlyVideoLimit: number;
  expiresAt?: string | number;
  status?: string;
  email?: string | null;
  userId?: string | null;
  usage: {
    used: number;
    limit: number;
    remaining: number;
  };
}

export type MainPipelineJobState =
  | "idle"
  | "uploading"
  | "planning"
  | "starting"
  | "rendering"
  | "ready"
  | "error"
  | "cancelled";

export interface MainPipelineJobStatus {
  state: MainPipelineJobState;
  message?: string;
  progress?: number;
  outputFile?: string;
  renderId?: string;
  jobId?: string;
  bucketName?: string;
  title?: string;
  startedAt?: number;
  stageName?: string;
  diagnostics?: string[];
  clips?: Array<{
    clipIndex?: number;
    title?: string;
    outputFile?: string;
    downloadUrl?: string;
    durationSeconds?: number;
  }>;
}

export interface MainPipelineRecentRender {
  id: string;
  title: string;
  mode: string;
  design?: string;
  outputFile: string;
  createdAt: number;
  expiresAt: number;
}

export interface MainPipelineMediaMetadata {
  durationSeconds: number;
  width?: number;
  height?: number;
}

export interface MainPipelineUploadResult {
  key: string;
  url: string;
}

export interface MainPipelineTranscriptResult {
  ok: boolean;
  transcript: string;
  words: Array<{
    word: string;
    start: number;
    end: number;
  }>;
  segments: Array<{
    text: string;
    start: number;
    end: number;
  }>;
  warning?: string;
  reusedFromCache?: boolean;
}

/**
 * Upcoming Phase 2 requirements to be layered directly onto Main Pipeline
 * once all video types are connected to this shared foundation:
 * 1. Pre-upload auth & credit verification gate (prevent Groq/transcription spend before credit check).
 * 2. Universal Draft / Resume option when leaving mid-way and returning.
 * 3. Backend transcription reuse when skipping draft/resume and re-uploading the same audio directly.
 */
export interface MainPipelinePhase2Roadmap {
  preUploadCreditGate: boolean;
  midwayDraftResume: boolean;
  backendTranscriptionReuse: boolean;
}

export const MAIN_PIPELINE_UPCOMING_PHASES: MainPipelinePhase2Roadmap = {
  preUploadCreditGate: true,
  midwayDraftResume: true,
  backendTranscriptionReuse: true,
};

