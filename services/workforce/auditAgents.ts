import { inspectRenderedMp4 } from './mp4RenderInspector';
import { createWorkforceRun, recordQualityInspection, updateWorkforceRun } from './workforceStore';
import type { QualityInspectionResult, StudioType } from './types';

export type AllVideoMode =
  | 'facelessVideo'
  | 'aiVideoGenerator'
  | 'talkingHeadVideo'
  | 'youtubeSubtitleGenerator'
  | 'autoCaption'
  | 'facelessShorts'
  | 'talkingHeadShorts'
  | 'bookSummary'
  | 'imageToVideoAi'
  | 'compare'
  | 'whiteboardVideo'
  | 'longVideoClips'
  | 'longVideoPromo'
  | 'splitScreenExplainer'
  | 'audioClean';

export interface VideoTypeAuditSpec {
  mode: AllVideoMode;
  agentName: string;
  displayName: string;
  aspectRatio: '16:9' | '9:16' | 'audio-only';
  expectedWidth: number;
  expectedHeight: number;
  maxDurationSec: number;
  stallThresholdSec: number;
  targetRenderSpeedSec: number;
  requiresVideoStream: boolean;
  requiresAudioStream: boolean;
  focusChecks: string[];
}

/**
 * 15 Dedicated Audit & Quality Agents — one specialized agent per video type,
 * because each studio has distinct dimensions, pipelines, renderers, and quality criteria.
 */
export const DEDICATED_VIDEO_AUDIT_AGENTS: Record<AllVideoMode, VideoTypeAuditSpec> = {
  facelessVideo: {
    mode: 'facelessVideo',
    agentName: 'Faceless16x9AuditAgent',
    displayName: 'Faceless Video (16:9)',
    aspectRatio: '16:9',
    expectedWidth: 1920,
    expectedHeight: 1080,
    maxDurationSec: 300,
    stallThresholdSec: 120,
    targetRenderSpeedSec: 180,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['scene-layout-diversity', 'no-duplicate-broll', 'background-palette-applied', 'voiceover-bgm-sfx-mux'],
  },
  aiVideoGenerator: {
    mode: 'aiVideoGenerator',
    agentName: 'AiVideo16x9AuditAgent',
    displayName: 'AI Video Generator (16:9)',
    aspectRatio: '16:9',
    expectedWidth: 1920,
    expectedHeight: 1080,
    maxDurationSec: 300,
    stallThresholdSec: 120,
    targetRenderSpeedSec: 180,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['prompt-scene-coherence', 'media-loaded', 'audio-sync'],
  },
  talkingHeadVideo: {
    mode: 'talkingHeadVideo',
    agentName: 'TalkingHead16x9AuditAgent',
    displayName: 'Talking Head Video (16:9)',
    aspectRatio: '16:9',
    expectedWidth: 1920,
    expectedHeight: 1080,
    maxDurationSec: 300,
    stallThresholdSec: 120,
    targetRenderSpeedSec: 180,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['face-safe-callout-placement', 'kinetic-typography-sync', 'silence-clean-pacing'],
  },
  youtubeSubtitleGenerator: {
    mode: 'youtubeSubtitleGenerator',
    agentName: 'YoutubeSubtitles16x9AuditAgent',
    displayName: 'YouTube Subtitles Generator (16:9)',
    aspectRatio: '16:9',
    expectedWidth: 1920,
    expectedHeight: 1080,
    maxDurationSec: 300,
    stallThresholdSec: 110,
    targetRenderSpeedSec: 150,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['subtitle-safe-zone', 'word-level-timestamp-sync', 'no-caption-clipping'],
  },
  autoCaption: {
    mode: 'autoCaption',
    agentName: 'AutoCaption9x16AuditAgent',
    displayName: 'Auto Caption Reel (9:16)',
    aspectRatio: '9:16',
    expectedWidth: 1080,
    expectedHeight: 1920,
    maxDurationSec: 90,
    stallThresholdSec: 50,
    targetRenderSpeedSec: 65,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['karaoke-word-highlight', 'vertical-safe-zone', 'audio-sync'],
  },
  facelessShorts: {
    mode: 'facelessShorts',
    agentName: 'FacelessShorts9x16AuditAgent',
    displayName: 'Faceless Shorts (9:16)',
    aspectRatio: '9:16',
    expectedWidth: 1080,
    expectedHeight: 1920,
    maxDurationSec: 90,
    stallThresholdSec: 55,
    targetRenderSpeedSec: 75,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['3s-hook-retention', 'vertical-broll-fit', 'kinetic-captions'],
  },
  talkingHeadShorts: {
    mode: 'talkingHeadShorts',
    agentName: 'TalkingHeadShorts9x16AuditAgent',
    displayName: 'Talking Head Shorts (9:16)',
    aspectRatio: '9:16',
    expectedWidth: 1080,
    expectedHeight: 1920,
    maxDurationSec: 90,
    stallThresholdSec: 55,
    targetRenderSpeedSec: 75,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['face-framing', 'callout-legibility', 'audio-sync'],
  },
  bookSummary: {
    mode: 'bookSummary',
    agentName: 'BookSummary16x9AuditAgent',
    displayName: 'Book Summary (16:9)',
    aspectRatio: '16:9',
    expectedWidth: 1920,
    expectedHeight: 1080,
    maxDurationSec: 300,
    stallThresholdSec: 120,
    targetRenderSpeedSec: 180,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['chapter-structure', 'editorial-typography', 'voiceover-balance'],
  },
  imageToVideoAi: {
    mode: 'imageToVideoAi',
    agentName: 'ImageToVideo16x9AuditAgent',
    displayName: 'Image to Video AI (16:9)',
    aspectRatio: '16:9',
    expectedWidth: 1920,
    expectedHeight: 1080,
    maxDurationSec: 300,
    stallThresholdSec: 120,
    targetRenderSpeedSec: 180,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['anchor-phrase-image-sync', 'ken-burns-motion', 'audio-clean-mux'],
  },
  compare: {
    mode: 'compare',
    agentName: 'CompareExplainer9x16AuditAgent',
    displayName: 'Compare Explainer (9:16)',
    aspectRatio: '9:16',
    expectedWidth: 1080,
    expectedHeight: 1920,
    maxDurationSec: 90,
    stallThresholdSec: 50,
    targetRenderSpeedSec: 65,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['dual-subject-cards', 'sticker-pose-sync', 'vs-badge-contrast'],
  },
  whiteboardVideo: {
    mode: 'whiteboardVideo',
    agentName: 'Whiteboard9x16AuditAgent',
    displayName: 'Whiteboard Video (9:16)',
    aspectRatio: '9:16',
    expectedWidth: 1080,
    expectedHeight: 1920,
    maxDurationSec: 300,
    stallThresholdSec: 90,
    targetRenderSpeedSec: 120,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['hand-stroke-reveal', 'board-contrast', 'marker-sfx-sync'],
  },
  longVideoClips: {
    mode: 'longVideoClips',
    agentName: 'LongVideoClips9x16AuditAgent',
    displayName: 'Long Video to Clips (9:16)',
    aspectRatio: '9:16',
    expectedWidth: 1080,
    expectedHeight: 1920,
    maxDurationSec: 90,
    stallThresholdSec: 60,
    targetRenderSpeedSec: 80,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['hook-boundary-clean', 'caption-alignment', 'audio-sync'],
  },
  longVideoPromo: {
    mode: 'longVideoPromo',
    agentName: 'LongVideoPromo9x16AuditAgent',
    displayName: 'Long Video Promo (9:16)',
    aspectRatio: '9:16',
    expectedWidth: 1080,
    expectedHeight: 1920,
    maxDurationSec: 90,
    stallThresholdSec: 55,
    targetRenderSpeedSec: 70,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['3-stage-promo-arc', 'cta-badge-visible', 'thumbnail-fallback'],
  },
  splitScreenExplainer: {
    mode: 'splitScreenExplainer',
    agentName: 'SplitScreen9x16AuditAgent',
    displayName: 'Split Screen Explainer (9:16)',
    aspectRatio: '9:16',
    expectedWidth: 1080,
    expectedHeight: 1920,
    maxDurationSec: 90,
    stallThresholdSec: 55,
    targetRenderSpeedSec: 75,
    requiresVideoStream: true,
    requiresAudioStream: true,
    focusChecks: ['50-50-divider-balance', 'top-visual-playback', 'voice-sync'],
  },
  audioClean: {
    mode: 'audioClean',
    agentName: 'AudioCleanerAuditAgent',
    displayName: 'AI Audio Cleaner',
    aspectRatio: 'audio-only',
    expectedWidth: 0,
    expectedHeight: 0,
    maxDurationSec: 900,
    stallThresholdSec: 90,
    targetRenderSpeedSec: 60,
    requiresVideoStream: false,
    requiresAudioStream: true,
    focusChecks: ['audio-stream-present', 'silence-trim-clean', 'lufs-normalization'],
  },
};

const MODE_ALIAS_MAP: Record<string, AllVideoMode> = {
  aiVideoPolisher: 'talkingHeadVideo',
  aiShortsPolisher: 'talkingHeadShorts',
  aiAudioCleaner: 'audioClean',
  'audio-cleaner': 'audioClean',
};

export function getDedicatedAuditAgent(rawMode: string): VideoTypeAuditSpec {
  const normalized = (MODE_ALIAS_MAP[rawMode] || rawMode) as AllVideoMode;
  return DEDICATED_VIDEO_AUDIT_AGENTS[normalized] || DEDICATED_VIDEO_AUDIT_AGENTS.facelessVideo;
}

export interface VideoTypeAuditReport {
  renderId: string;
  mode: AllVideoMode;
  agentName: string;
  passed: boolean;
  overallScore: number;
  renderElapsedSec?: number;
  isSlowRender: boolean;
  reverseEngineeredFindings: string[];
  inspection: QualityInspectionResult;
}

function toStudioTypeForStore(mode: AllVideoMode): StudioType {
  const valid: StudioType[] = [
    'facelessVideo',
    'facelessShorts',
    'whiteboardVideo',
    'bookSummary',
    'compare',
    'aiVideoGenerator',
    'autoCaption',
    'imageToVideoAi',
  ];
  return valid.includes(mode as StudioType) ? (mode as StudioType) : 'facelessVideo';
}

/**
 * Runs the dedicated video-type audit agent on an exported R2 MP4 (within 48h retention),
 * reverse-engineering any duration, audio, visual, or render-speed anomalies.
 */
export async function runDedicatedVideoTypeAudit(params: {
  renderId: string;
  mode: string;
  mp4Url: string;
  userId?: string;
  expectedDurationSec?: number;
  renderElapsedSec?: number;
  scenes?: Array<{
    sceneNumber?: number;
    heading?: string;
    layoutType?: string;
    startSeconds?: number;
    endSeconds?: number;
  }>;
}): Promise<VideoTypeAuditReport> {
  const agent = getDedicatedAuditAgent(params.mode);
  const findings: string[] = [];

  const inspection = await inspectRenderedMp4({
    mp4UrlOrPath: params.mp4Url,
    expectedDurationSec: params.expectedDurationSec || 30,
    scenes: (params.scenes || []).map((s, idx) => ({
      sceneNumber: Number(s.sceneNumber) || idx + 1,
      heading: s.heading,
      layoutType: s.layoutType,
      startSeconds: s.startSeconds,
      endSeconds: s.endSeconds,
    })),
  });

  if (agent.requiresAudioStream && !inspection.audioMetrics.hasAudioStream) {
    findings.push(`[${agent.agentName}] Missing audio stream in final export.`);
  }
  if (agent.requiresVideoStream && inspection.defects.some((d) => d.category === 'blank_or_black_frame')) {
    findings.push(`[${agent.agentName}] Blank/empty frames detected in exported video.`);
  }
  if (
    params.expectedDurationSec &&
    inspection.audioMetrics.durationSec !== null &&
    Math.abs(inspection.audioMetrics.durationSec - params.expectedDurationSec) > 3
  ) {
    findings.push(
      `[${agent.agentName}] Duration mismatch: expected ~${params.expectedDurationSec.toFixed(1)}s, got ${inspection.audioMetrics.durationSec.toFixed(1)}s.`
    );
  }
  const isSlowRender =
    typeof params.renderElapsedSec === 'number' && params.renderElapsedSec > agent.targetRenderSpeedSec;
  if (isSlowRender) {
    findings.push(
      `[${agent.agentName}] Slow render: took ${params.renderElapsedSec}s (target <= ${agent.targetRenderSpeedSec}s).`
    );
  }

  const runId = await createWorkforceRun({
    userId: params.userId,
    scope: 'internal',
    studioType: toStudioTypeForStore(agent.mode),
    goal: `${agent.agentName} 48h R2 export audit for ${params.renderId}`,
    maxRetries: 0,
  });

  await recordQualityInspection({
    runId,
    cycleNumber: 1,
    renderId: params.renderId,
    inspection,
  });
  await updateWorkforceRun(runId, {
    status: inspection.passed ? 'approved' : 'completed_with_warnings',
    finalQualityScore: inspection.overallScore,
  });

  return {
    renderId: params.renderId,
    mode: agent.mode,
    agentName: agent.agentName,
    passed: inspection.passed && findings.length === 0,
    overallScore: inspection.overallScore,
    renderElapsedSec: params.renderElapsedSec,
    isSlowRender,
    reverseEngineeredFindings: findings,
    inspection,
  };
}
