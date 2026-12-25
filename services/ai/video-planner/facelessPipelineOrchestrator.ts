import { buildFrameByFramePlan, type FrameByFramePlanResult } from './frameByFramePlanner';
import { getReusableAssetsSummary } from '../reusableAssetsRegistry';
import { buildRenderChunkManifest } from '../scenePlanner';
import { buildInspectionTimestamps } from '../outputFrameInspector';

export type FacelessWorkerStageId =
  | 'audio_voiceover'
  | 'background_music'
  | 'scenes_text'
  | 'images_broll'
  | 'icons_visuals'
  | 'sfx_sync'
  | 'final_checkin';

export interface FacelessWorkerResult {
  stage: FacelessWorkerStageId;
  order: number;
  status: 'passed' | 'skipped' | 'failed';
  summary: string;
  metrics?: Record<string, number | string | boolean>;
}

export interface FacelessPipelineCheckinReport {
  passed: boolean;
  completedAt: string;
  workers: FacelessWorkerResult[];
  blockers: string[];
  frameByFramePlan?: FrameByFramePlanResult;
}

export function runFacelessSequentialCheckin(input: {
  durationSeconds: number;
  transcript: string;
  wordCount: number;
  bgmEnabled: boolean;
  bgmUrl: string;
  bgmVolume: number;
  autoDucking: boolean;
  duckingDb: number;
  scenes: Array<{
    sceneNumber?: number;
    heading?: string;
    conceptSticker?: string;
    visualStartFrame?: number;
    visualEndFrame?: number;
    assetUrl?: string;
  }>;
  canonicalBrollUrls: Record<number, string>;
  strippedBlobCount: number;
  creativeAssetsSceneCount: number;
  enableSfx: boolean;
  sfxEvents: Array<{ id?: string; sfxUrl?: string; startFrame?: number; volume?: number }>;
}): FacelessPipelineCheckinReport {
  const workers: FacelessWorkerResult[] = [];
  const blockers: string[] = [];

  // Worker 1: Audio & Voiceover
  const hasValidAudio = Number.isFinite(input.durationSeconds) && input.durationSeconds > 0;
  if (!hasValidAudio) blockers.push('Worker 1 (Audio): Invalid voiceover duration.');
  workers.push({
    stage: 'audio_voiceover',
    order: 1,
    status: hasValidAudio ? 'passed' : 'failed',
    summary: hasValidAudio
      ? `${Math.round(input.durationSeconds)}s audio, ${input.wordCount} timed words`
      : 'Missing or invalid audio duration',
    metrics: { durationSeconds: input.durationSeconds, wordCount: input.wordCount },
  });

  // Worker 2: Background Music & Ducking
  const hasBlobBgm = /^\s*blob:/i.test(input.bgmUrl || '');
  if (hasBlobBgm) blockers.push('Worker 2 (BGM): Browser blob URL cannot be rendered on Cloud Run.');
  workers.push({
    stage: 'background_music',
    order: 2,
    status: hasBlobBgm ? 'failed' : !input.bgmEnabled ? 'skipped' : 'passed',
    summary: !input.bgmEnabled
      ? 'Background music disabled by user'
      : `BGM active (vol=${input.bgmVolume}, ducking=${input.autoDucking ? `${input.duckingDb}dB` : 'off'})`,
    metrics: { bgmEnabled: input.bgmEnabled, bgmVolume: input.bgmVolume, autoDucking: input.autoDucking },
  });

  // Worker 3: Scenes, Text & Integer Timeline
  const hasScenes = Array.isArray(input.scenes) && input.scenes.length > 0;
  const contiguousFrames = hasScenes && input.scenes.every(
    (sc) => Number.isFinite(sc.visualStartFrame) && Number.isFinite(sc.visualEndFrame) && Number(sc.visualEndFrame) > Number(sc.visualStartFrame)
  );
  if (!hasScenes) blockers.push('Worker 3 (Scenes): No scenes in blueprint.');
  workers.push({
    stage: 'scenes_text',
    order: 3,
    status: hasScenes ? 'passed' : 'failed',
    summary: hasScenes
      ? `${input.scenes.length} scenes locked (${contiguousFrames ? 'integer-frame timeline' : 'seconds timeline'})`
      : 'No scenes available',
    metrics: { sceneCount: input.scenes.length, contiguousFrames },
  });

  // Worker 4: Images & B-Roll
  const brollCount = Object.keys(input.canonicalBrollUrls || {}).length;
  const hasAnyBlobInScenes = input.scenes.some((sc) => sc.assetUrl && /^\s*blob:/i.test(sc.assetUrl));
  if (hasAnyBlobInScenes) blockers.push('Worker 4 (Images): Unresolved blob URL found in scene asset.');
  workers.push({
    stage: 'images_broll',
    order: 4,
    status: hasAnyBlobInScenes ? 'failed' : 'passed',
    summary: `${brollCount} canonical B-roll images attached (${input.strippedBlobCount} blob URLs stripped)`,
    metrics: { brollCount, strippedBlobCount: input.strippedBlobCount },
  });

  // Worker 5: Icons & Creative Visuals
  const iconCount = input.scenes.filter((sc) => Boolean(sc.conceptSticker && sc.conceptSticker !== 'none')).length;
  workers.push({
    stage: 'icons_visuals',
    order: 5,
    status: 'passed',
    summary: `${iconCount} SVG icons assigned, ${input.creativeAssetsSceneCount} creative scenes planned`,
    metrics: { iconCount, creativeAssetsSceneCount: input.creativeAssetsSceneCount },
  });

  // Worker 6: SFX Sync (Last creative worker before Final Check-in)
  const validSfxCount = (input.sfxEvents || []).filter(
    (s) => Boolean(s?.sfxUrl) && Number.isFinite(s.startFrame) && Number(s.startFrame) >= 0
  ).length;
  workers.push({
    stage: 'sfx_sync',
    order: 6,
    status: !input.enableSfx ? 'skipped' : 'passed',
    summary: !input.enableSfx
      ? 'SFX disabled by user'
      : `${validSfxCount} frame-synced SFX cues ready`,
    metrics: { enableSfx: input.enableSfx, validSfxCount },
  });

  // Worker 7: Final Check-in Gate + Frame-by-Frame Plan + Standardized Asset Registry + Bounded Render Chunks
  const normalizedSfxEvents = (input.sfxEvents || []).map((ev) => ({
    ...ev,
    startFrame: ev.startFrame ?? 0,
  }));
  const frameByFramePlan = buildFrameByFramePlan(input.scenes, 30, normalizedSfxEvents);
  const assetsSummary = getReusableAssetsSummary();
  const renderChunks = buildRenderChunkManifest(input.scenes, 30, 1800);
  const inspectionCheckpoints = buildInspectionTimestamps(input.scenes, input.durationSeconds);
  const passed = blockers.length === 0;
  workers.push({
    stage: 'final_checkin',
    order: 7,
    status: passed ? 'passed' : 'failed',
    summary: passed
      ? `All 6 workers verified (${frameByFramePlan.beats.length} frame beats · ${renderChunks.length} render chunks · ${inspectionCheckpoints.length} output frame checkpoints)`
      : blockers.join(' | '),
    metrics: { ...assetsSummary, renderChunkCount: renderChunks.length, inspectionCheckpoints: inspectionCheckpoints.length },
  });

  return {
    passed,
    completedAt: new Date().toISOString(),
    workers,
    blockers,
    frameByFramePlan,
  };
}

