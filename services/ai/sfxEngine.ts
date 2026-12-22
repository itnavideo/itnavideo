/**
 * Timed Sound Effects (SFX) Sync Engine
 *
 * Intelligently maps scene blueprints, narrative intent, and visual layouts
 * to curated Cloudinary SFX assets. Enforces studio audio pacing and volume
 * ducking to keep voiceover perfectly crisp.
 */

import { DEFAULT_FPS } from '../../VideoTypes/constants';
import { toAbsoluteCloudAssetUrl } from '../../constants/itnavideoStockAssets';
import {
  SFX_BY_ROLE,
  SFX_BY_FOLDER,
  FAVORITE_SFX_CATALOG,
  DEFAULT_SFX_URLS,
  type SfxRole,
  type CloudinarySfxAsset,
} from './cloudinarySfxCatalog';

export interface IntentionalSilenceWindow {
  startSec: number;
  endSec: number;
  duckDb: number;
}

const SILENCE_DROP_RE = /\b(headphone|headphones|quiet|silence|silent|pause|listen|secret|truth|stop)\b/i;

/**
 * Detects intentional silence / dramatic pause windows where BGM drops
 * cleanly (-28 dB) so key voiceover moments land with cinema weight.
 */
export function detectIntentionalSilenceWindows(
  scenes: Array<{
    duration?: number;
    narrationSegment?: { text?: string; startSeconds?: number };
    heading?: string;
    cinematography?: { storytellingBeat?: string };
  }>
): IntentionalSilenceWindow[] {
  const windows: IntentionalSilenceWindow[] = [];
  let cursor = 0;
  for (let i = 0; i < (scenes || []).length; i++) {
    const sc = scenes[i];
    const startSec = Number.isFinite(Number(sc?.narrationSegment?.startSeconds))
      ? Number(sc.narrationSegment!.startSeconds)
      : cursor;
    const dur = Math.max(1, Number(sc?.duration || 4));
    cursor = startSec + dur;

    const text = `${sc?.heading || ''} ${sc?.narrationSegment?.text || ''}`;
    if (SILENCE_DROP_RE.test(text)) {
      windows.push({
        startSec,
        endSec: Math.min(cursor, startSec + 1.35),
        duckDb: -28,
      });
    }
  }
  return windows;
}

export interface TimedSfxEvent {
  id: string;
  sfxType: SfxRole | 'pop' | 'whoosh' | 'chime' | 'rise' | string;
  startFrame: number;
  volume: number;
  sfxUrl: string;
}

export interface SceneSfxContext {
  sceneNumber: number;
  duration: number;
  SFX?: string;
  transition?: string;
  sceneType?: string;
  layoutType?: string;
  heading?: string;
  narrationSegment: {
    startSeconds: number;
    endSeconds?: number;
    text?: string;
  };
}

/**
 * Detects the most effective SFX role for a scene based on its visual layout,
 * narrative intent, explicit planner tags, and textual keywords.
 */
export function resolveSceneSfxRole(scene: SceneSfxContext, sceneIndex: number): SfxRole | 'NONE' {
  // If explicitly muted by user or planner
  if (scene.SFX === 'muted') return 'NONE';

  const text = (scene.narrationSegment?.text || scene.heading || '').toLowerCase();
  const layout = (scene.layoutType || '').toLowerCase();
  const stype = (scene.sceneType || '').toLowerCase();
  const rawSfx = (scene.SFX || '').toLowerCase();

  // 1. Explicit Planner / User Tags (Priority over automatic scene-0 hook rule)
  if (rawSfx === 'rise') return 'DRAMATIC_HOOK';
  if (rawSfx === 'hit' || scene.transition === 'smash-cut') return 'DRAMATIC_HOOK';
  if (rawSfx === 'woosh' || rawSfx === 'whoosh' || rawSfx === 'swipe') return 'TRANSITION_WHOOSH';
  if (rawSfx === 'pop' || rawSfx === 'click') return 'UI_POP';
  if (rawSfx === 'chime' || rawSfx === 'bell' || rawSfx === 'ding' || rawSfx === 'coin') return 'ACCENT_STAT';

  // 2. Scene 1 / Opening Hook (0-4 seconds) -> Cinematic Impact / Boom
  if (sceneIndex === 0 || stype === 'hook' || (scene.narrationSegment?.startSeconds ?? 999) < 1.0) {
    return 'DRAMATIC_HOOK';
  }

  // 3. High-Impact Visual Archetypes (Comparisons, Versus, Before-After)
  if (
    layout === 'comparison' ||
    layout === 'comparison_versus' ||
    layout === 'vs_battle' ||
    layout === 'before_after_transformation'
  ) {
    return 'DRAMATIC_HOOK';
  }

  // 4. Key Stat Cards / Numerical Revelations -> Chime / Bell / Stat Accent
  if (
    layout === 'stat_card' ||
    layout === 'data_visualization' ||
    layout === 'data_dashboard' ||
    layout === 'metric_pill' ||
    stype === 'example_stat' ||
    text.includes('%') ||
    text.includes('$') ||
    text.includes('₹') ||
    /\b(roi|percent|growth|crore|lakh|million|billion)\b/.test(text)
  ) {
    return 'ACCENT_STAT';
  }

  // 5. Scene Transitions & Major Chapter Shifts -> Whoosh/Sweep
  if (stype === 'transition' || stype === 'next_point' || layout === 'chapter_title') {
    return 'TRANSITION_WHOOSH';
  }

  // 6. Key Text Highlight / Checklist / Multi-Step Process -> Crisp UI Pop
  if (
    layout === 'checklist' ||
    layout === 'numbered_steps' ||
    layout === 'roadmap' ||
    layout === 'horizontal_process' ||
    layout === 'process_horizontal_flow' ||
    stype === 'emphasis'
  ) {
    return 'UI_POP';
  }

  // 7. Quotes, Notebook & Paper Revelations
  if (layout === 'quote' || layout === 'takeaway') {
    return 'TEXT_QUOTE';
  }

  // 8. Avoid SFX spam on plain narrative scenes so budget lasts the entire video
  return 'NONE';
}

/**
 * Picks an asset from the specified role with anti-repetition rotation.
 */
function pickAssetWithRotation(
  role: SfxRole,
  recentAssetNames: Set<string>,
  lastVariationByGroup?: Map<string, string>
): CloudinarySfxAsset {
  const rolePool = SFX_BY_ROLE[role] || [];
  const favoritePool = FAVORITE_SFX_CATALOG.filter((item) => item.role === role);
  const pool = favoritePool.length > 0 ? favoritePool : rolePool;
  if (pool.length === 0) {
    return {
      id: `fallback-${role}`,
      name: role.toLowerCase(),
      url: DEFAULT_SFX_URLS[role],
      durationSec: 0.5,
      role,
      folder: 'ui-transitions',
      variationGroup: 'fallback',
      defaultVolume: 0.30,
    };
  }

  // Prefer sounds not recently played AND not the exact same variation just used in this variationGroup
  const freshVariationCandidates = pool.filter(
    (item) =>
      !recentAssetNames.has(item.name) &&
      lastVariationByGroup?.get(item.variationGroup) !== item.name
  );
  const freshCandidates =
    freshVariationCandidates.length > 0
      ? freshVariationCandidates
      : pool.filter((item) => lastVariationByGroup?.get(item.variationGroup) !== item.name);
  const candidatePool = freshCandidates.length > 0 ? freshCandidates : pool;

  const chosen = candidatePool[Math.floor(Math.random() * candidatePool.length)];
  if (lastVariationByGroup) {
    lastVariationByGroup.set(chosen.variationGroup, chosen.name);
  }
  return chosen;
}

/**
 * Calculates budget limits based on total video duration.
 */
function getMaxSfxBudget(durationSec: number): number {
  if (durationSec <= 30) return 8;
  if (durationSec <= 60) return 15;
  if (durationSec <= 120) return 26;
  if (durationSec <= 300) return 48;
  return Math.min(60, Math.round(durationSec / 6));
}

/**
 * Generates timed, frame-exact SFX events from scene blueprints.
 * 
 * Rules:
 * 1. Minimum cooldown: 2.6s (78 frames at 30fps) to prevent sound clutter while keeping key beats punchy.
 * 2. Golden ratio budgeting based on duration.
 * 3. Studio volume balancing (0.28-0.38) so sound effects are clearly perceptible above BGM.
 * 4. High-availability AWS S3 CDN streaming for Remotion Lambda.
 */
export interface LibrosaSfxInsights {
  energyPeaksSec?: number[];
  silenceIntervalsSec?: Array<{ startSec: number; endSec: number }>;
}

export function generateSFXEvents(
  scenes: SceneSfxContext[],
  fps: number = DEFAULT_FPS,
  totalVideoDurationSec?: number,
  aspectRatio: '16:9' | '9:16' = '9:16',
  librosaInsights?: LibrosaSfxInsights | null
): TimedSfxEvent[] {
  if (!scenes || scenes.length === 0) return [];

  const events: TimedSfxEvent[] = [];
  // Pacing rule: 2.6s minimum gap prevents spam while ensuring key visual arrivals are audible
  const minGapFrames = Math.round(2.6 * fps);
  const recentNames = new Set<string>();
  const lastVariationByGroup = new Map<string, string>();

  // Determine overall duration
  const lastScene = scenes[scenes.length - 1];
  const calculatedDuration =
    totalVideoDurationSec ||
    (lastScene?.narrationSegment?.endSeconds ||
      (lastScene?.narrationSegment?.startSeconds || 0) + (lastScene?.duration || 5));
  const maxBudget = getMaxSfxBudget(calculatedDuration);

  let lastSfxFrame = -minGapFrames; // allow first scene (hook) to trigger at frame 0
  let cumulativeSeconds = 0;
  const silenceWindows = [
    ...detectIntentionalSilenceWindows(scenes),
    ...(librosaInsights?.silenceIntervalsSec || []).map((s) => ({
      startSec: s.startSec,
      endSec: s.endSec,
      duckDb: -28,
    })),
  ];
  const librosaPeaks = librosaInsights?.energyPeaksSec || [];

  for (let idx = 0; idx < scenes.length; idx++) {
    if (events.length >= maxBudget) break;
    const scene = scenes[idx];
    if (!scene) continue;

    const segAny = scene.narrationSegment as { startSeconds?: number; start?: number; endSeconds?: number } | undefined;
    const rawStart = Number(segAny?.startSeconds ?? segAny?.start ?? 0);
    const startSeconds = idx === 0
      ? (Number.isFinite(rawStart) && rawStart >= 0 ? rawStart : 0)
      : (Number.isFinite(rawStart) && rawStart > 0 ? rawStart : cumulativeSeconds);
    const sceneDur = Math.max(1, Number(scene.duration) || (Number(segAny?.endSeconds || 0) - startSeconds) || 4);
    cumulativeSeconds = startSeconds + sceneDur;

    const explicitVisualStartFrame = (scene as { visualStartFrame?: number }).visualStartFrame;
    const baseSceneFrame = Number.isFinite(explicitVisualStartFrame)
      ? Math.max(0, Math.round(Number(explicitVisualStartFrame)))
      : Math.round(startSeconds * fps);
    const cutStyle = (scene as { cutStyle?: string }).cutStyle;
    // J-Cut: audio leads visual cut by ~8f; L-Cut: audio trails across visual cut by ~8f
    const cutAudioOffset = cutStyle === 'j-cut' ? -8 : cutStyle === 'l-cut' ? 8 : 0;
    const sceneStartFrame = Math.max(0, baseSceneFrame + cutAudioOffset);
    // Enforce cooldown: do not trigger if too close to previous sound
    if (sceneStartFrame - lastSfxFrame < minGapFrames) {
      continue;
    }

    // Clean Silence Restraint: avoid firing SFX on top of intentional pause/silence windows
    const sceneTimeSec = sceneStartFrame / fps;
    const isInsideSilenceWindow = silenceWindows.some(
      (w) => sceneTimeSec >= w.startSec + 0.1 && sceneTimeSec <= w.endSec
    );
    if (isInsideSilenceWindow) {
      continue;
    }

    const rawRole = resolveSceneSfxRole(scene, idx);
    const isNearLibrosaPeak = librosaPeaks.some((p) => Math.abs(p - sceneTimeSec) <= 0.75);
    const role: SfxRole | 'NONE' =
      rawRole === 'UI_POP' && isNearLibrosaPeak ? 'ACCENT_STAT' : rawRole;
    if (role === 'NONE') continue;

    const asset = pickAssetWithRotation(role, recentNames, lastVariationByGroup);

    // Keep track of recent names (sliding window of 6)
    recentNames.add(asset.name);
    if (recentNames.size > 6) {
      const first = recentNames.values().next().value;
      if (first) recentNames.delete(first);
    }

    const baseAssetVol = asset.defaultVolume ?? 0.32;

    // Layer 1 (Pre-Hit Anticipation Riser): subtle riser 0.6s before major hits/stats
    const riserLeadFrames = Math.round(0.6 * fps);
    if (
      (role === 'DRAMATIC_HOOK' || role === 'ACCENT_STAT') &&
      sceneStartFrame >= riserLeadFrames &&
      events.length + 1 < maxBudget
    ) {
      const riserPool = SFX_BY_FOLDER.risers || [];
      const riser = riserPool[idx % Math.max(1, riserPool.length)];
      if (riser) {
        events.push({
          id: `sfx-riser-${scene.sceneNumber || idx}-${idx}`,
          sfxType: riser.name,
          startFrame: Math.max(0, sceneStartFrame - riserLeadFrames),
          volume: 0.28,
          sfxUrl: toAbsoluteCloudAssetUrl(riser.url, aspectRatio),
        });
      }
    }

    events.push({
      id: `sfx-${scene.sceneNumber || idx}-${idx}`,
      sfxType: asset.name,
      startFrame: sceneStartFrame,
      volume: Math.min(0.65, Math.max(0.32, Number((baseAssetVol * 1.35).toFixed(2)))),
      sfxUrl: toAbsoluteCloudAssetUrl(asset.url, aspectRatio),
    });

    // Layer 2 (Subtle Foley / Ambience / Clicks): grounded texture on quote/tech/list beats
    if ((role === 'TEXT_QUOTE' || role === 'TECH_ACCENT') && events.length + 1 < maxBudget) {
      const ambiencePool = SFX_BY_FOLDER.ambience || [];
      const foley = ambiencePool[idx % Math.max(1, ambiencePool.length)];
      if (foley && foley.name !== asset.name) {
        events.push({
          id: `sfx-foley-${scene.sceneNumber || idx}-${idx}`,
          sfxType: foley.name,
          startFrame: sceneStartFrame + Math.round(0.25 * fps),
          volume: 0.24,
          sfxUrl: toAbsoluteCloudAssetUrl(foley.url, aspectRatio),
        });
      }
    } else if (
      (scene.layoutType === 'checklist' || scene.layoutType === 'workflow' || scene.layoutType === 'horizontal_process') &&
      events.length + 1 < maxBudget
    ) {
      const clickPool = SFX_BY_FOLDER.clicks || [];
      const clickCue = clickPool[idx % Math.max(1, clickPool.length)];
      if (clickCue && clickCue.name !== asset.name) {
        events.push({
          id: `sfx-click-${scene.sceneNumber || idx}-${idx}`,
          sfxType: clickCue.name,
          startFrame: sceneStartFrame + Math.round(0.45 * fps),
          volume: 0.24,
          sfxUrl: toAbsoluteCloudAssetUrl(clickCue.url, aspectRatio),
        });
      }
    }

    lastSfxFrame = sceneStartFrame;
  }

  return events;
}
