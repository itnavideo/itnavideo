import { getVideoTypeProfile } from './profiles';
import { runAIDirector } from './aiDirector';
import { computeSceneCacheKey, getCachedScenePlan, setCachedScenePlan } from './sceneCache';
import { runTranscriptEmployee } from './employees/transcriptEmployee';
import { runVisualMediaEmployee } from './employees/visualMediaEmployee';
import { runGraphicsEmployee } from './employees/graphicsEmployee';
import { runTextEmployee } from './employees/textEmployee';
import { runMusicEmployee, runSfxEmployee } from './employees/audioEmployee';
import { runLayoutAndMotionForAllScenes } from './employees/layoutAndMotionEmployee';
import { validateAndHealVideoBlueprint } from './qualityValidator';
import type {
  PlacedSfxCue,
  SceneVisualPlan,
  VideoBlueprint,
  VideoPlanRequest,
} from './types';

export * from './types';
export * from './profiles';

/**
 * Central Video Planner (`services/video-planner/index.ts`).
 * Single unified entry point for all video types (using `videos` naming, zero `reels`).
 *
 * Flow:
 * 1. Load VideoTypeProfile (which specialist employees are active)
 * 2. Transcript Employee -> deterministic natural sentence timeline
 * 3. AI Director -> pure semantic intent (no URLs/IDs/timestamps)
 * 4. Scene Cache check -> skip re-planning unchanged scenes
 * 5. Specialist Employees -> resolve assets via Creative Assets Bridge
 * 6. QC Inspector (`qualityValidator`) -> deterministic auto-heal before render
 */
export async function planVideo(request: VideoPlanRequest): Promise<VideoBlueprint> {
  const startedAt = Date.now();
  const profile = getVideoTypeProfile(request.mode);
  const aspectRatio = profile.aspectRatio;
  const backgroundTheme = request.backgroundTheme || 'studio-white';
  const fontFamily = request.fontFamily || 'Plus Jakarta Sans';
  const captionsEnabled = request.captionsEnabled ?? profile.captionsDefaultOn;

  // 1. Transcript Employee
  const transcriptSegments = profile.employees.transcript
    ? runTranscriptEmployee(request, aspectRatio, profile.maxDurationSeconds)
    : [];

  // 2. AI Director (pure semantic intent only)
  const needsDirector =
    transcriptSegments.length > 0 &&
    (profile.employees.storyboard || profile.employees.layoutAndLayers || profile.employees.visualMedia);

  const directorResult = needsDirector
    ? await runAIDirector({
        mode: request.mode,
        title: request.title,
        aspectRatio,
        defaultPacing: profile.defaultPacing,
        segments: transcriptSegments.map((seg) => ({
          sceneIndex: seg.sceneIndex,
          text: seg.text,
          isChapterStart: seg.isChapterStart,
          durationSeconds: seg.durationSeconds,
        })),
      })
    : {
        globalMood: 'curious' as const,
        intents: transcriptSegments.map((seg) => ({
          sceneIndex: seg.sceneIndex,
          narrativeBeat: 'insight' as const,
          emotion: 'curious' as const,
          pacing: profile.defaultPacing,
          visualIntent: 'concept' as const,
          headingHint: seg.text.split(/\s+/).slice(0, 4).join(' ').toUpperCase(),
          needsPhoto: false,
          needsVideoClip: false,
          needsGraphicOrChart: false,
          graphicTypeHint: 'none' as const,
          sfxMoment: 'none' as const,
        })),
        llmCallsUsed: 0,
        fallbackCount: 0,
      };

  // 3. Check Scene Cache + Run Specialist Employees for cache misses
  const usedMediaUrls = new Set<string>();
  const cachedPlans = new Map<number, SceneVisualPlan>();
  const uncachedIndices: number[] = [];

  for (let i = 0; i < transcriptSegments.length; i++) {
    const seg = transcriptSegments[i];
    const intent = directorResult.intents[i];
    const cacheKey = computeSceneCacheKey({
      mode: request.mode,
      aspectRatio,
      backgroundTheme,
      fontFamily,
      text: seg.text,
      startSeconds: seg.startSeconds,
      endSeconds: seg.endSeconds,
      visualIntent: intent.visualIntent,
    });

    const cached = getCachedScenePlan(cacheKey);
    if (cached) {
      if (cached.visualLayer.url) usedMediaUrls.add(cached.visualLayer.url);
      cachedPlans.set(i, cached);
    } else {
      uncachedIndices.push(i);
    }
  }

  // Run Visual, Graphics, Text, and SFX employees for uncached scenes
  const uncachedPrepared = uncachedIndices.map((idx) => {
    const seg = transcriptSegments[idx];
    const intent = directorResult.intents[idx];

    const visualLayer = profile.employees.visualMedia
      ? runVisualMediaEmployee({
          intent,
          aspectRatio,
          usedUrls: usedMediaUrls,
          userMediaUrls: request.userMediaUrls,
        })
      : { kind: 'none' as const, region: 'none' as const, effect: 'crossfade' as const, source: 'none' as const };

    const graphicLayer = profile.employees.graphics
      ? runGraphicsEmployee({ intent, text: seg.text })
      : { kind: 'none' as const };

    const textLayer = runTextEmployee({
      intent,
      text: seg.text,
      words: seg.words,
      fontFamily,
      accentFont: request.accentFont,
      captionsEnabled,
    });

    const sfxCues = runSfxEmployee({
      enabled: profile.employees.sfx && request.sfxEnabled !== false,
      sceneIndex: seg.sceneIndex,
      startSeconds: seg.startSeconds,
      intent,
    });

    const cacheKey = computeSceneCacheKey({
      mode: request.mode,
      aspectRatio,
      backgroundTheme,
      fontFamily,
      text: seg.text,
      startSeconds: seg.startSeconds,
      endSeconds: seg.endSeconds,
      visualIntent: intent.visualIntent,
    });

    return {
      idx,
      seg,
      intent,
      visualLayer,
      graphicLayer,
      textLayer,
      sfxCues,
      cacheKey,
    };
  });

  // Layout & Motion Employee (Creative Assets Bridge)
  const layoutMotionResults =
    uncachedPrepared.length > 0
      ? runLayoutAndMotionForAllScenes({
          aspectRatio,
          backgroundTheme,
          fontFamily,
          captionsEnabled,
          bgmMood: request.musicMood,
          scenes: uncachedPrepared.map((p) => ({
            durationSeconds: p.seg.durationSeconds,
            intent: p.intent,
            textLayer: p.textLayer,
            visualLayer: p.visualLayer,
            graphicLayer: p.graphicLayer,
            chapterNumber: p.seg.chapterNumber,
          })),
        })
      : [];

  uncachedPrepared.forEach((p, pos) => {
    const lm = layoutMotionResults[pos];
    const plan: SceneVisualPlan = {
      sceneId: `scene-${p.seg.sceneIndex + 1}`,
      sceneIndex: p.seg.sceneIndex,
      startSeconds: p.seg.startSeconds,
      endSeconds: p.seg.endSeconds,
      durationSeconds: p.seg.durationSeconds,
      emotion: p.intent.emotion,
      pacing: p.intent.pacing,
      layoutType: lm.layoutType,
      compositionPlan: lm.compositionPlan,
      textLayer: p.textLayer,
      visualLayer: p.visualLayer,
      graphicLayer: p.graphicLayer,
      motion: lm.motion,
      sfxCues: p.sfxCues,
      cacheKey: p.cacheKey,
      fromCache: false,
    };
    setCachedScenePlan(p.cacheKey, plan);
    cachedPlans.set(p.idx, plan);
  });

  // Assemble full ordered timeline
  const assembledScenes: SceneVisualPlan[] = transcriptSegments
    .map((_, idx) => cachedPlans.get(idx))
    .filter((s): s is SceneVisualPlan => Boolean(s));

  const allSfxCues: PlacedSfxCue[] = assembledScenes.flatMap((s) => s.sfxCues);

  // Background Music Employee
  const musicTrack = runMusicEmployee({
    enabled: profile.employees.music && request.bgmEnabled !== false,
    globalMood: directorResult.globalMood,
    overrideMood: request.musicMood,
    speechWindows: transcriptSegments.map((s) => ({
      startSeconds: s.startSeconds,
      endSeconds: s.endSeconds,
    })),
  });

  const totalDurationSeconds =
    assembledScenes.length > 0
      ? assembledScenes[assembledScenes.length - 1].endSeconds
      : Math.min(profile.maxDurationSeconds, request.durationSeconds || 0);

  const rawBlueprint: VideoBlueprint = {
    version: '2.0',
    mode: request.mode,
    aspectRatio,
    title: request.title || 'Untitled Video',
    backgroundTheme,
    fontFamily,
    globalMood: directorResult.globalMood,
    totalDurationSeconds,
    musicTrack,
    sfxCues: allSfxCues,
    scenes: assembledScenes,
    telemetry: {
      mode: request.mode,
      aspectRatio,
      totalScenes: assembledScenes.length,
      totalDurationSeconds,
      llmCallsUsed: directorResult.llmCallsUsed,
      cacheHits: cachedPlans.size - uncachedIndices.length,
      cacheMisses: uncachedIndices.length,
      validatorAutoHeals: 0,
      selectiveAiRetries: 0,
      fallbackScenes: directorResult.fallbackCount,
      planningDurationMs: Date.now() - startedAt,
      issues: [],
    },
  };

  // 4. QC Inspector (`qualityValidator`)
  const { blueprint: validated } = validateAndHealVideoBlueprint(rawBlueprint);
  return validated;
}
