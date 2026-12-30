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
import { LOCAL_SFX_CATALOG, type LocalSfxAsset } from './localSfxCatalog';
import { fetchGroqWithFailover } from './groqKeyPool';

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
 * Picks a local SFX asset from LOCAL_SFX_CATALOG (in public/assets/sound-effects/)
 * with context-aware keyword matching and anti-repetition rotation.
 */
function pickAssetWithRotation(
  role: SfxRole,
  recentAssetNames: Set<string>,
  lastVariationByGroup?: Map<string, string>,
  sceneText = ''
): CloudinarySfxAsset {
  const localPool: LocalSfxAsset[] = LOCAL_SFX_CATALOG.filter((item) => item.role === role);
  if (localPool.length > 0) {
    const lowerText = sceneText.toLowerCase();
    // Prefer contextually relevant category when narration mentions money/camera/typing/mistake
    const contextual = localPool.filter((item) => {
      if (/\b(money|cash|dollar|rupee|rich|wealth|profit|income|save|saving|bank|price|cost)\b/.test(lowerText)) {
        return item.category === 'Money' || item.category === 'Bell' || item.category === 'Positive';
      }
      if (/\b(mistake|wrong|error|warning|fail|loss|trap|avoid|danger)\b/.test(lowerText)) {
        return item.category === 'Negative';
      }
      if (/\b(photo|picture|camera|screenshot|snapshot|lens)\b/.test(lowerText)) {
        return item.category === 'Camera';
      }
      if (/\b(type|typing|code|prompt|write|keyboard|search|click)\b/.test(lowerText)) {
        return item.category === 'Keyboard & Mouse' || item.category === 'Button';
      }
      return false;
    });

    const activePool = contextual.length > 0 ? contextual : localPool;
    const fresh = activePool.filter(
      (item) =>
        !recentAssetNames.has(item.filename) &&
        lastVariationByGroup?.get(item.category) !== item.filename
    );
    const pool = fresh.length > 0 ? fresh : activePool;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (lastVariationByGroup) {
      lastVariationByGroup.set(chosen.category, chosen.filename);
    }
    return {
      id: chosen.id,
      name: chosen.filename,
      url: chosen.url,
      durationSec: chosen.durationSec,
      role: chosen.role,
      folder: chosen.folder,
      variationGroup: chosen.category,
      defaultVolume: chosen.defaultVolume,
    };
  }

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

function resolveEventSfxUrl(rawUrl: string, aspectRatio: '16:9' | '9:16'): string {
  if (rawUrl.startsWith('/assets/sound-effects/')) return rawUrl;
  return toAbsoluteCloudAssetUrl(rawUrl, aspectRatio);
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
    const elemTimings = (scene as {
      elementTimings?: { listItemAppearSecs?: number[]; statAppearSec?: number; comparisonRightAppearSec?: number };
    }).elementTimings;
    const baseSceneFrame = Number.isFinite(explicitVisualStartFrame)
      ? Math.max(0, Math.round(Number(explicitVisualStartFrame)))
      : Math.round(startSeconds * fps);

    const layoutLower = String(scene.layoutType || (scene as { visualStyle?: string }).visualStyle || '').toLowerCase();
    const spokenAnchorSec =
      (layoutLower.includes('stat') || layoutLower.includes('chart')) && typeof elemTimings?.statAppearSec === 'number'
        ? elemTimings.statAppearSec
        : layoutLower.includes('compar') && typeof elemTimings?.comparisonRightAppearSec === 'number'
          ? elemTimings.comparisonRightAppearSec
          : (layoutLower.includes('list') || layoutLower.includes('check') || layoutLower.includes('process')) &&
              typeof elemTimings?.listItemAppearSecs?.[0] === 'number'
            ? elemTimings.listItemAppearSecs[0]
            : undefined;
    const anchorFrame =
      typeof spokenAnchorSec === 'number'
        ? Math.max(baseSceneFrame, Math.round(spokenAnchorSec * fps))
        : baseSceneFrame;
    const cutStyle = (scene as { cutStyle?: string }).cutStyle;
    // J-Cut: audio leads visual cut by ~8f; L-Cut: audio trails across visual cut by ~8f
    const cutAudioOffset = cutStyle === 'j-cut' ? -8 : cutStyle === 'l-cut' ? 8 : 0;
    const sceneStartFrame = Math.max(0, anchorFrame + cutAudioOffset);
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

    const sceneContextText = `${scene.heading || ''} ${scene.narrationSegment?.text || ''}`;
    const asset = pickAssetWithRotation(role, recentNames, lastVariationByGroup, sceneContextText);

    // Keep track of recent names (sliding window of 6)
    recentNames.add(asset.name);
    if (recentNames.size > 6) {
      const first = recentNames.values().next().value;
      if (first) recentNames.delete(first);
    }

    const baseAssetVol = asset.defaultVolume ?? 0.32;
    const localRisers = LOCAL_SFX_CATALOG.filter((item) => item.folder === 'risers');
    const localAmbience = LOCAL_SFX_CATALOG.filter((item) => item.folder === 'ambience');
    const localClicks = LOCAL_SFX_CATALOG.filter((item) => item.folder === 'clicks');

    // Layer 1 (Pre-Hit Anticipation Riser): subtle riser 0.6s before major hits/stats
    const riserLeadFrames = Math.round(0.6 * fps);
    if (
      (role === 'DRAMATIC_HOOK' || role === 'ACCENT_STAT') &&
      sceneStartFrame >= riserLeadFrames &&
      events.length + 1 < maxBudget
    ) {
      const riserPool = localRisers.length > 0 ? localRisers : (SFX_BY_FOLDER.risers || []);
      const riser = riserPool[idx % Math.max(1, riserPool.length)];
      if (riser) {
        events.push({
          id: `sfx-riser-${scene.sceneNumber || idx}-${idx}`,
          sfxType: 'filename' in riser ? riser.filename : riser.name,
          startFrame: Math.max(0, sceneStartFrame - riserLeadFrames),
          volume: 0.28,
          sfxUrl: resolveEventSfxUrl(riser.url, aspectRatio),
        });
      }
    }

    events.push({
      id: `sfx-${scene.sceneNumber || idx}-${idx}`,
      sfxType: asset.name,
      startFrame: sceneStartFrame,
      volume: Math.min(0.65, Math.max(0.32, Number((baseAssetVol * 1.35).toFixed(2)))),
      sfxUrl: resolveEventSfxUrl(asset.url, aspectRatio),
    });

    // Layer 2 (Subtle Foley / Ambience / Clicks): grounded texture on quote/tech/list beats
    if ((role === 'TEXT_QUOTE' || role === 'TECH_ACCENT') && events.length + 1 < maxBudget) {
      const ambiencePool = localAmbience.length > 0 ? localAmbience : (SFX_BY_FOLDER.ambience || []);
      const foley = ambiencePool[idx % Math.max(1, ambiencePool.length)];
      const foleyName = foley ? ('filename' in foley ? foley.filename : foley.name) : '';
      if (foley && foleyName !== asset.name) {
        events.push({
          id: `sfx-foley-${scene.sceneNumber || idx}-${idx}`,
          sfxType: foleyName,
          startFrame: sceneStartFrame + Math.round(0.25 * fps),
          volume: 0.24,
          sfxUrl: resolveEventSfxUrl(foley.url, aspectRatio),
        });
      }
    } else if (
      (scene.layoutType === 'checklist' || scene.layoutType === 'workflow' || scene.layoutType === 'horizontal_process') &&
      events.length + 1 < maxBudget
    ) {
      const clickPool = localClicks.length > 0 ? localClicks : (SFX_BY_FOLDER.clicks || []);
      const clickCue = clickPool[idx % Math.max(1, clickPool.length)];
      const clickName = clickCue ? ('filename' in clickCue ? clickCue.filename : clickCue.name) : '';
      if (clickCue && clickName !== asset.name) {
        events.push({
          id: `sfx-click-${scene.sceneNumber || idx}-${idx}`,
          sfxType: clickName,
          startFrame: sceneStartFrame + Math.round(0.45 * fps),
          volume: 0.24,
          sfxUrl: resolveEventSfxUrl(clickCue.url, aspectRatio),
        });
      }
    }

    lastSfxFrame = sceneStartFrame;
  }

  return events;
}

const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|aac)$/i;

/**
 * Discovers all real sound-effect files currently inside public/assets/sound-effects/
 * and enriches them with catalog metadata when available.
 */
export function listPublicSoundEffects(): Array<{
  filename: string;
  url: string;
  category: string;
  durationSec: number;
  description: string;
}> {
  const catalogByFilename = new Map(LOCAL_SFX_CATALOG.map((item) => [item.filename, item]));
  if (typeof window !== 'undefined') {
    return LOCAL_SFX_CATALOG.map((meta) => ({
      filename: meta.filename,
      url: meta.url,
      category: meta.category,
      durationSec: meta.durationSec,
      description: meta.description,
    }));
  }

  let files: string[] = [];
  try {
    // Dynamic require so browser esbuild bundles do not try to resolve node:fs / node:path
    const nodeRequire = eval('require') as NodeRequire;
    const fs = nodeRequire('node:fs') as typeof import('node:fs');
    const path = nodeRequire('node:path') as typeof import('node:path');
    const sfxDir = path.join(process.cwd(), 'public', 'assets', 'sound-effects');
    if (fs.existsSync(sfxDir)) {
      files = fs
        .readdirSync(sfxDir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && AUDIO_EXT_RE.test(entry.name))
        .map((entry) => entry.name)
        .sort();
    }
  } catch {
    files = [];
  }

  if (files.length === 0) {
    return LOCAL_SFX_CATALOG.map((meta) => ({
      filename: meta.filename,
      url: meta.url,
      category: meta.category,
      durationSec: meta.durationSec,
      description: meta.description,
    }));
  }

  return files.map((filename) => {
    const meta = catalogByFilename.get(filename);
    if (meta) {
      return {
        filename,
        url: meta.url,
        category: meta.category,
        durationSec: meta.durationSec,
        description: meta.description,
      };
    }
    const readable = filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    return {
      filename,
      url: `/assets/sound-effects/${filename}`,
      category: 'Custom',
      durationSec: 1.0,
      description: `Sound effect: ${readable}`,
    };
  });
}

/**
 * AI Director SFX Planner for Faceless Video 16:9.
 * Analyzes narration, visual layout, and scene context to decide IF a sound effect
 * is needed, WHICH file from public/assets/sound-effects/ fits best, WHEN it plays,
 * and at what balanced volume (never overpowering voiceover).
 */
export async function planAiDirectorSfxEvents(
  scenes: Array<
    SceneSfxContext & {
      supportingText?: string;
      assetUrl?: string;
      brollQuery?: string;
      visualDirection?: string;
    }
  >,
  fps: number = DEFAULT_FPS,
  totalVideoDurationSec?: number,
  librosaInsights?: LibrosaSfxInsights | null
): Promise<TimedSfxEvent[]> {
  if (!scenes || scenes.length === 0) return [];

  const available = listPublicSoundEffects();
  if (available.length === 0) {
    return generateSFXEvents(scenes, fps, totalVideoDurationSec, '16:9', librosaInsights);
  }

  const availableSet = new Set(available.map((a) => a.filename));
  const lastScene = scenes[scenes.length - 1];
  const calculatedDuration =
    totalVideoDurationSec ||
    (lastScene?.narrationSegment?.endSeconds ||
      (lastScene?.narrationSegment?.startSeconds || 0) + (lastScene?.duration || 5));
  const maxBudget = getMaxSfxBudget(calculatedDuration);

  const silenceWindows = [
    ...detectIntentionalSilenceWindows(scenes),
    ...(librosaInsights?.silenceIntervalsSec || []).map((s) => ({
      startSec: s.startSec,
      endSec: s.endSec,
      duckDb: -28,
    })),
  ];

  // Compact inventory list grouped cleanly for LLM selection
  const inventoryLines = available
    .map((item) => `${item.filename} (${item.category}, ${item.durationSec}s) — ${item.description}`)
    .join('\n');

  let cumulative = 0;
  const sceneSummaries = scenes.map((sc, idx) => {
    const startSec = Number.isFinite(Number(sc.narrationSegment?.startSeconds))
      ? Number(sc.narrationSegment.startSeconds)
      : cumulative;
    const dur = Math.max(1, Number(sc.duration) || 4);
    cumulative = startSec + dur;
    return {
      sceneNumber: sc.sceneNumber || idx + 1,
      startSec: Number(startSec.toFixed(2)),
      durationSec: Number(dur.toFixed(2)),
      layout: sc.layoutType || 'unknown',
      heading: sc.heading || '',
      visualHint: sc.assetUrl ? String(sc.assetUrl).split('/').pop() || '' : (sc.brollQuery || sc.visualDirection || ''),
      narration: String(sc.narrationSegment?.text || sc.supportingText || '').slice(0, 180),
      mutedByUser: sc.SFX === 'muted',
    };
  });

  const prompt = `You are a professional video sound designer and AI Director for a 16:9 Faceless Video.
Review the scenes below and decide WHERE sound effects genuinely improve storytelling.

Rules:
1. Do NOT add a sound effect to every scene. Leave calm/plain explanatory scenes WITHOUT an SFX (useSfx: false).
2. Maximum SFX count for this ${Math.round(calculatedDuration)}s video: ${maxBudget}.
3. Keep at least 2.6 seconds between SFX placements so audio never feels cluttered.
4. Choose ONLY exact filenames from the Available Sound Effects list below.
5. Never repeat the same filename consecutively or overuse one sound.
6. Set offsetSeconds (0.0 to 1.2) relative to scene start (e.g., 0.0 for transition/hook, 0.35 for stat/visual reveal).
7. Set volume between 0.22 and 0.42 so SFX complement narration without overpowering the voiceover.
8. Respect mutedByUser: true -> always useSfx: false.

Scenes:
${JSON.stringify(sceneSummaries, null, 2)}

Available Sound Effects (in public/assets/sound-effects/):
${inventoryLines}

Return strict JSON:
{
  "decisions": [
    {
      "sceneNumber": 1,
      "useSfx": true,
      "filename": "exact-filename.mp3",
      "offsetSeconds": 0.0,
      "volume": 0.34,
      "reason": "Opening hook impact"
    }
  ]
}`;

  try {
    const res = await fetchGroqWithFailover(
      'https://api.groq.com/openai/v1/chat/completions',
      (apiKey: string) => ({
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          model: 'openai/gpt-oss-120b',
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }],
        }),
      }),
      '[AI_DIRECTOR_SFX]'
    );
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Groq SFX Director HTTP ${res.status}: ${text.slice(0, 180)}`);
    }
    const data = await res.json();

    const content = data?.choices?.[0]?.message?.content;
    const parsed = typeof content === 'string' ? JSON.parse(content) : null;
    const decisions = Array.isArray(parsed?.decisions) ? parsed.decisions : [];

    const events: TimedSfxEvent[] = [];
    const minGapFrames = Math.round(2.6 * fps);
    let lastFrame = -minGapFrames;
    let lastFilename = '';
    const usageCount = new Map<string, number>();

    for (const d of decisions) {
      if (events.length >= maxBudget) break;
      if (!d || d.useSfx !== true) continue;
      const filename = String(d.filename || '').trim();
      if (!filename || !availableSet.has(filename)) continue;
      if (filename === lastFilename) continue;
      if ((usageCount.get(filename) || 0) >= 2) continue;

      const sNum = Number(d.sceneNumber);
      const scene = sceneSummaries.find((s) => s.sceneNumber === sNum);
      if (!scene || scene.mutedByUser) continue;

      const originalScene = scenes.find((s) => s.sceneNumber === sNum) as
        | {
            elementTimings?: {
              statAppearSec?: number;
              comparisonRightAppearSec?: number;
              listItemAppearSecs?: number[];
            };
          }
        | undefined;
      const timings = originalScene?.elementTimings;
      const anchoredAppearSec =
        typeof timings?.statAppearSec === 'number' && Number.isFinite(timings.statAppearSec)
          ? timings.statAppearSec
          : typeof timings?.comparisonRightAppearSec === 'number' && Number.isFinite(timings.comparisonRightAppearSec)
            ? timings.comparisonRightAppearSec
            : Array.isArray(timings?.listItemAppearSecs) && typeof timings.listItemAppearSecs[0] === 'number'
              ? timings.listItemAppearSecs[0]
              : null;

      const offsetSec = Math.max(0, Math.min(Math.max(0, scene.durationSec - 0.4), Number(d.offsetSeconds) || 0));
      const startSec =
        anchoredAppearSec !== null
          ? Math.max(scene.startSec, Math.min(scene.startSec + Math.max(0, scene.durationSec - 0.3), anchoredAppearSec))
          : scene.startSec + offsetSec;
      const startFrame = Math.max(0, Math.round(startSec * fps));

      if (startFrame - lastFrame < minGapFrames) continue;

      const inSilence = silenceWindows.some((w) => startSec >= w.startSec + 0.1 && startSec <= w.endSec);
      if (inSilence) continue;

      const rawVol = Number(d.volume);
      const volume = Number.isFinite(rawVol) ? Math.max(0.18, Math.min(0.45, Number(rawVol.toFixed(2)))) : 0.32;

      events.push({
        id: `sfx-ai-${scene.sceneNumber}-${events.length}`,
        sfxType: filename,
        startFrame,
        volume,
        sfxUrl: `/assets/sound-effects/${filename}`,
      });

      lastFrame = startFrame;
      lastFilename = filename;
      usageCount.set(filename, (usageCount.get(filename) || 0) + 1);
    }

    if (events.length > 0) {
      console.log('[AI_DIRECTOR_SFX]', {
        scenesCount: scenes.length,
        selectedSfxCount: events.length,
        files: events.map((e) => `${e.sfxType}@${(e.startFrame / fps).toFixed(1)}s`),
      });
      return events;
    }
  } catch (err) {
    console.warn('[AI_DIRECTOR_SFX_FALLBACK]', err instanceof Error ? err.message : String(err));
  }

  return generateSFXEvents(scenes, fps, totalVideoDurationSec, '16:9', librosaInsights);
}
