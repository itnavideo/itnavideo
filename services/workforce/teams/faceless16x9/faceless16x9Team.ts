import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import { inspectRenderedMp4 } from '@/services/workforce/mp4RenderInspector';
import {
  createWorkforceRun,
  readBrandMemory,
  recordAgentTask,
  recordQualityInspection,
  updateWorkforceRun,
  writeWorkforceMemory,
} from '@/services/workforce/workforceStore';
import type {
  AgentTaskReport,
  QualityInspectionResult,
  RunScratchpad,
  ScenePatchAction,
  WorkforcePlanSummary,
} from '@/services/workforce/types';
import { runFaceless16x9CreativeDirector } from './creativeDirector';
import { runFaceless16x9ImprovementAgent } from './improvementAgent';
import { runFaceless16x9MotionDirector } from './motionDirector';
import { runFaceless16x9SceneAndVisualDirector } from './sceneAndVisualDirector';

/**
 * Orchestrates the independent Faceless Video 16:9 AI Team during the planning phase.
 */
export async function planFaceless16x9Autonomous(params: {
  userId?: string;
  topicTitle: string;
  transcript: string;
  durationSeconds: number;
  scenes: SceneBlueprintItem[];
  brollUrls: Record<number, string>;
  userBackgroundTheme?: string;
}): Promise<{
  scenes: SceneBlueprintItem[];
  brollUrls: Record<number, string>;
  workforceSummary: WorkforcePlanSummary;
}> {
  const runId = await createWorkforceRun({
    userId: params.userId,
    scope: 'product',
    studioType: 'facelessVideo',
    goal: `Produce a non-repetitive, studio-directed 16:9 Faceless Video for "${params.topicTitle || 'topic'}"`,
    maxRetries: 2,
  });

  const scratchpad: RunScratchpad = {
    runId,
    usedLayouts: [],
    usedAssetUrls: [],
    usedTransitions: [],
    usedComponentIds: [],
    notes: [],
  };

  const agentReports: AgentTaskReport[] = [];
  const brandMemory = await readBrandMemory(params.userId, 'facelessVideo');

  // 1. AI Creative Director
  const t1 = Date.now();
  const creativeBrief = await runFaceless16x9CreativeDirector({
    topicTitle: params.topicTitle,
    transcript: params.transcript,
    durationSeconds: params.durationSeconds,
    brandMemory,
    userBackgroundTheme: params.userBackgroundTheme,
  });
  const d1 = Date.now() - t1;
  agentReports.push({
    agentRole: 'creative_director',
    status: 'completed',
    summary: `Established ${creativeBrief.narrativeTone} tone with ${creativeBrief.recommendedVisualTheme} visual direction.`,
    durationMs: d1,
  });
  await recordAgentTask({
    runId,
    agentRole: 'creative_director',
    status: 'completed',
    inputSummary: `Topic: ${params.topicTitle || 'Untitled'} (${params.durationSeconds}s)`,
    outputArtifact: creativeBrief as unknown as Record<string, unknown>,
    durationMs: d1,
  });

  // 2. AI Scene & Visual Research Director
  const t2 = Date.now();
  const directed = await runFaceless16x9SceneAndVisualDirector({
    scenes: params.scenes,
    brollUrls: params.brollUrls,
    creativeBrief,
    scratchpad,
  });
  const d2 = Date.now() - t2;
  agentReports.push({
    agentRole: 'scene_director',
    status: 'completed',
    summary: `Directed ${directed.scenes.length} scenes with ${directed.diversityScore}% layout diversity and zero asset reuse.`,
    durationMs: d2,
  });
  await recordAgentTask({
    runId,
    agentRole: 'scene_director',
    status: 'completed',
    inputSummary: `${params.scenes.length} candidate scenes`,
    outputArtifact: { diversityScore: directed.diversityScore, uniqueAssets: scratchpad.usedAssetUrls.length },
    durationMs: d2,
  });

  // 3. AI Motion Design Director
  const t3 = Date.now();
  const motionScenes = await runFaceless16x9MotionDirector({
    scenes: directed.scenes,
    creativeBrief,
    scratchpad,
  });
  const d3 = Date.now() - t3;
  agentReports.push({
    agentRole: 'motion_design_director',
    status: 'completed',
    summary: `Assigned narrative-aligned transitions and camera grammar across ${motionScenes.length} scenes.`,
    durationMs: d3,
  });
  await recordAgentTask({
    runId,
    agentRole: 'motion_design_director',
    status: 'completed',
    inputSummary: `${motionScenes.length} directed scenes`,
    outputArtifact: { transitionsAssigned: scratchpad.usedTransitions.length },
    durationMs: d3,
  });

  // 4. Pre-Render Critic Gate (catches consecutive repeats, missing SVGs, and clipped headings before dispatch)
  const t4 = Date.now();
  let criticFixes = 0;
  const seenSvgIds = new Set<string>();
  const criticRotation = ['full_bleed_visual', 'split_screen', 'stat_card', 'timeline', 'comparison'] as const;
  const criticScenes = motionScenes.map((sc, idx) => {
    const next = { ...sc } as SceneBlueprintItem & { transition?: string; transitionType?: string };
    const prev = idx > 0 ? motionScenes[idx - 1] : undefined;

    if (prev && next.layoutType === prev.layoutType) {
      next.layoutType = criticRotation.find((l) => l !== prev.layoutType) || 'full_bleed_visual';
      criticFixes++;
    }
    if (next.heading && next.heading.length > 56) {
      next.heading = next.heading.slice(0, 53).replace(/\s+\S*$/, '').trim();
      criticFixes++;
    }
    if (next.graphicPlan?.svgAssetId) {
      if (seenSvgIds.has(next.graphicPlan.svgAssetId)) {
        next.graphicPlan = { ...next.graphicPlan, svgAssetId: undefined };
      } else {
        seenSvgIds.add(next.graphicPlan.svgAssetId);
      }
    }
    return next;
  });
  const d4 = Date.now() - t4;
  agentReports.push({
    agentRole: 'render_inspector',
    status: 'completed',
    summary: `Pre-render critic audited ${criticScenes.length} scenes (${criticFixes} auto-fixes applied).`,
    durationMs: d4,
  });
  await recordAgentTask({
    runId,
    agentRole: 'render_inspector',
    status: 'completed',
    inputSummary: `Pre-render audit of ${criticScenes.length} scenes`,
    outputArtifact: { criticFixes, uniqueSvgs: seenSvgIds.size },
    durationMs: d4,
  });

  await updateWorkforceRun(runId, {
    status: 'producing',
    creativeBrief,
  });

  // Persist user's preferred visual direction in brand memory
  if (params.userId) {
    await writeWorkforceMemory({
      scope: 'brand',
      userId: params.userId,
      studioType: 'facelessVideo',
      key: 'last_creative_direction',
      value: {
        narrativeTone: creativeBrief.narrativeTone,
        recommendedVisualTheme: creativeBrief.recommendedVisualTheme,
        typographyPairing: creativeBrief.typographyPairing,
      },
    });
  }

  return {
    scenes: criticScenes,
    brollUrls: directed.brollUrls,
    workforceSummary: {
      runId,
      studioType: 'facelessVideo',
      creativeBrief,
      diversityScore: directed.diversityScore,
      agentReports,
    },
  };
}

/**
 * Post-render closed-loop inspection + surgical improvement for Faceless 16:9.
 * Respects hard retry cap (max 2 improvement cycles).
 */
export async function inspectAndImproveFaceless16x9Render(params: {
  runId: string;
  renderId?: string;
  mp4Url: string;
  scenes: SceneBlueprintItem[];
  brollUrls: Record<number, string>;
  durationSeconds: number;
  cycleNumber: number;
  maxRetries?: number;
}): Promise<{
  inspection: QualityInspectionResult;
  improvementNeeded: boolean;
  canRetry: boolean;
  patchedScenes?: SceneBlueprintItem[];
  patchedBrollUrls?: Record<number, string>;
  patchesApplied?: ScenePatchAction[];
}> {
  const maxRetries = params.maxRetries ?? 2;

  await updateWorkforceRun(params.runId, { status: 'inspecting' });

  const tInspect = Date.now();
  const inspection = await inspectRenderedMp4({
    mp4UrlOrPath: params.mp4Url,
    scenes: params.scenes.map((s, idx) => ({
      sceneNumber: Number(s.sceneNumber) || idx + 1,
      heading: s.heading,
      layoutType: s.layoutType,
      startSeconds: s.narrationSegment?.startSeconds,
      endSeconds: s.narrationSegment?.endSeconds,
    })),
    expectedDurationSec: params.durationSeconds,
  });

  await recordQualityInspection({
    runId: params.runId,
    cycleNumber: params.cycleNumber,
    renderId: params.renderId,
    inspection,
  });

  await recordAgentTask({
    runId: params.runId,
    agentRole: 'render_inspector',
    status: 'completed',
    inputSummary: `Cycle ${params.cycleNumber} MP4 inspection`,
    outputArtifact: {
      overallScore: inspection.overallScore,
      passed: inspection.passed,
      defectCount: inspection.defects.length,
    },
    durationMs: Date.now() - tInspect,
  });

  if (inspection.passed) {
    await updateWorkforceRun(params.runId, {
      status: 'approved',
      finalQualityScore: inspection.overallScore,
      retryCount: params.cycleNumber,
      completedAt: new Date().toISOString(),
    });
    return {
      inspection,
      improvementNeeded: false,
      canRetry: false,
    };
  }

  const canRetry = params.cycleNumber < maxRetries;
  if (!canRetry) {
    await updateWorkforceRun(params.runId, {
      status: 'completed_with_warnings',
      finalQualityScore: inspection.overallScore,
      retryCount: params.cycleNumber,
      completedAt: new Date().toISOString(),
    });
    return {
      inspection,
      improvementNeeded: true,
      canRetry: false,
    };
  }

  await updateWorkforceRun(params.runId, { status: 'improving', retryCount: params.cycleNumber + 1 });
  const tImp = Date.now();
  const usedUrls = Object.values(params.brollUrls || {}).filter(Boolean);
  const improved = runFaceless16x9ImprovementAgent({
    scenes: params.scenes,
    brollUrls: params.brollUrls,
    inspection,
    usedAssetUrls: usedUrls,
  });

  await recordAgentTask({
    runId: params.runId,
    agentRole: 'quality_improvement_agent',
    status: 'completed',
    inputSummary: `Patched ${improved.patchesApplied.length} defects from cycle ${params.cycleNumber}`,
    outputArtifact: { patchesApplied: improved.patchesApplied },
    durationMs: Date.now() - tImp,
  });

  return {
    inspection,
    improvementNeeded: true,
    canRetry: improved.patchesApplied.length > 0,
    patchedScenes: improved.patchedScenes,
    patchedBrollUrls: improved.patchedBrollUrls,
    patchesApplied: improved.patchesApplied,
  };
}

