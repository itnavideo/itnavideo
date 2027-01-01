import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import { callWorkforceJson } from '@/services/workforce/modelRouter';
import type { CreativeBrief, RunScratchpad } from '@/services/workforce/types';

type BlueprintTransition = NonNullable<SceneBlueprintItem['transition']>;

/**
 * Intentional 16:9 transitions aligned to narrative purpose (replaces idx % 4 modulo cycling).
 */
const TRANSITION_BY_PURPOSE: Record<string, BlueprintTransition[]> = {
  hook: ['zoom', 'whip', 'cut'],
  example_stat: ['slide', 'wipe', 'zoom'],
  emphasis: ['dissolve', 'zoom', 'crossfade'],
  explanation: ['slide', 'wipe', 'crossfade'],
  transition: ['whip', 'wipe', 'fade_to_black'],
  main_point: ['slide', 'dissolve', 'crossfade'],
};

const CAMERA_BY_TONE: Record<CreativeBrief['narrativeTone'], string[]> = {
  authoritative: ['slow-push-in', 'subtle-pan-right', 'static-lock'],
  cinematic: ['slow-push-in', 'dramatic-pull-out', 'pan-left'],
  documentary: ['slow-push-in', 'editorial-drift', 'pan-right'],
  energetic: ['dynamic-zoom-in', 'whip-pan', 'punch-zoom'],
  analytical: ['static-lock', 'slow-push-in', 'subtle-pan-right'],
  storytelling: ['slow-push-in', 'warm-drift', 'pull-out'],
};

interface AiMotionItem {
  sceneNumber: number;
  transition?: BlueprintTransition;
  cameraMovement?: CameraMovementType;
  shotType?: ShotType;
  storytellingBeat?: StorytellingBeat;
}

const VALID_TRANSITIONS = new Set<BlueprintTransition>([
  'zoom',
  'whip',
  'cut',
  'slide',
  'wipe',
  'dissolve',
  'crossfade',
  'fade_to_black',
]);

const VALID_CAMERAS = new Set<CameraMovementType>([
  'slow_push_in',
  'subtle_pan_left',
  'subtle_pan_right',
  'punch_in_hold',
  'static_lock',
]);

/**
 * AI Motion Design Director (Faceless 16:9 Team)
 * Uses LLM cinematography direction to assign varied transitions, camera moves, and storytelling beats.
 */
export async function runFaceless16x9MotionDirector(params: {
  scenes: SceneBlueprintItem[];
  creativeBrief: CreativeBrief;
  scratchpad: RunScratchpad;
}): Promise<SceneBlueprintItem[]> {
  const cameraPool = CAMERA_BY_TONE[params.creativeBrief.narrativeTone] || CAMERA_BY_TONE.documentary;

  const sceneInputs = params.scenes.map((s, idx) => ({
    sceneNumber: Number(s.sceneNumber) || idx + 1,
    sceneType: s.sceneType || 'explanation',
    layoutType: s.layoutType,
    duration: s.duration,
    heading: s.heading || '',
  }));

  const aiMotion = await callWorkforceJson<{ scenes?: AiMotionItem[] }>({
    systemInstruction: `You are a Cinematography & Motion Design Director for 16:9 documentaries.
Tone: ${params.creativeBrief.narrativeTone} | Pacing: ${params.creativeBrief.pacingStrategy}.
Assign each scene a deliberate transition ("zoom", "whip", "cut", "slide", "wipe", "dissolve", "crossfade"), cameraMovement ("slow_push_in", "subtle_pan_left", "subtle_pan_right", "punch_in_hold", "static_lock"), shotType ("establishing_wide", "medium_editorial", "close_up_emphasis", "detail_macro"), and storytellingBeat ("hook_setup", "rising_context", "climax_proof", "resolution_takeaway").
Never repeat the exact same transition + cameraMovement on consecutive scenes.`,
    prompt: `Scenes:\n${JSON.stringify(sceneInputs)}\n\nReturn JSON: { "scenes": [{ "sceneNumber": number, "transition": string, "cameraMovement": string, "shotType": string, "storytellingBeat": string }] }`,
    temperature: 0.4,
    maxOutputTokens: 2000,
  });

  const aiByNum = new Map<number, AiMotionItem>();
  if (Array.isArray(aiMotion?.scenes)) {
    for (const item of aiMotion.scenes) {
      if (item && Number.isFinite(Number(item.sceneNumber))) {
        aiByNum.set(Number(item.sceneNumber), item);
      }
    }
  }

  return params.scenes.map((scene, idx) => {
    const next = { ...scene } as SceneBlueprintItem & {
      transitionType?: string;
      cameraMotion?: string;
    };
    const sceneNum = Number(next.sceneNumber) || idx + 1;
    const directed = aiByNum.get(sceneNum);

    const purposeKey = next.sceneType || 'explanation';
    const candidates = TRANSITION_BY_PURPOSE[purposeKey] || TRANSITION_BY_PURPOSE.explanation;
    const prevTransition = params.scratchpad.usedTransitions[params.scratchpad.usedTransitions.length - 1];
    const pickedTransition =
      directed?.transition && VALID_TRANSITIONS.has(directed.transition) && directed.transition !== prevTransition
        ? directed.transition
        : candidates.find((t) => t !== prevTransition) || candidates[0];

    next.transition = pickedTransition;
    next.transitionType = pickedTransition;
    params.scratchpad.usedTransitions.push(pickedTransition);

    const fallbackCine = planSceneCinematography(next, idx, params.scenes.length);
    const pickedCam: CameraMovementType =
      directed?.cameraMovement && VALID_CAMERAS.has(directed.cameraMovement)
        ? directed.cameraMovement
        : fallbackCine.cameraMovement;

    next.cameraMotion =
      pickedCam === 'subtle_pan_left'
        ? 'pan-left'
        : pickedCam === 'subtle_pan_right'
          ? 'pan-right'
          : pickedCam === 'punch_in_hold'
            ? 'punch-zoom'
            : pickedCam === 'static_lock'
              ? 'static-lock'
              : cameraPool[0] || 'slow-push-in';

    next.cinematography = {
      ...fallbackCine,
      ...(next.cinematography || {}),
      cameraMovement: pickedCam,
      shotType: directed?.shotType || fallbackCine.shotType,
      storytellingBeat: directed?.storytellingBeat || fallbackCine.storytellingBeat,
    };

    return next;
  });
}

export type ShotType =
  | 'establishing_wide'
  | 'medium_editorial'
  | 'close_up_emphasis'
  | 'detail_macro';

export type CameraMovementType =
  | 'slow_push_in'
  | 'subtle_pan_left'
  | 'subtle_pan_right'
  | 'punch_in_hold'
  | 'static_lock';

export type StorytellingBeat =
  | 'hook_setup'
  | 'rising_context'
  | 'climax_proof'
  | 'resolution_takeaway';

export interface SceneCinematographyPlan {
  shotType: ShotType;
  focalPoint: { xPct: number; yPct: number };
  cameraMovement: CameraMovementType;
  storytellingBeat: StorytellingBeat;
  recommendedCutType: 'match-cut' | 'action-cut' | 'jump-cut' | 'crossfade' | 'cut';
}

export function planSceneCinematography(
  scene: {
    sceneType?: string;
    layoutType?: string;
    composition?: { canvasLayout?: string };
  },
  index: number,
  totalScenes: number
): SceneCinematographyPlan {
  const isFirst = index === 0;
  const isLast = totalScenes > 1 && index === totalScenes - 1;
  const layout = String(scene.layoutType || '').toLowerCase();
  const canvasLayout = String(scene.composition?.canvasLayout || '').toLowerCase();

  const storytellingBeat: StorytellingBeat =
    isFirst || scene.sceneType === 'hook'
      ? 'hook_setup'
      : isLast
        ? 'resolution_takeaway'
        : layout === 'stat_card' || layout === 'comparison' || layout === 'vs_battle'
          ? 'climax_proof'
          : 'rising_context';

  let shotType: ShotType = 'medium_editorial';
  if (isFirst) {
    shotType = 'establishing_wide';
  } else if (layout === 'stat_card' || layout === 'quote') {
    shotType = 'close_up_emphasis';
  } else if (
    layout === 'data_visualization' ||
    layout === 'data_dashboard' ||
    layout === 'horizontal_process' ||
    layout === 'workflow' ||
    layout === 'comparison'
  ) {
    shotType = 'detail_macro';
  } else {
    shotType = index % 3 === 2 ? 'close_up_emphasis' : 'medium_editorial';
  }

  const xPct =
    canvasLayout === 'split_screen_left_media'
      ? 33.3
      : canvasLayout === 'split_screen_right_media'
        ? 66.7
        : 50;
  const yPct = shotType === 'establishing_wide' ? 33.3 : 38.2;

  let cameraMovement: CameraMovementType = 'slow_push_in';
  if (shotType === 'detail_macro') {
    cameraMovement = 'static_lock';
  } else if (shotType === 'close_up_emphasis') {
    cameraMovement = 'punch_in_hold';
  } else if (shotType === 'medium_editorial') {
    cameraMovement = index % 2 === 0 ? 'subtle_pan_right' : 'subtle_pan_left';
  }

  const recommendedCutType: SceneCinematographyPlan['recommendedCutType'] =
    storytellingBeat === 'climax_proof'
      ? 'jump-cut'
      : shotType === 'detail_macro'
        ? 'match-cut'
        : cameraMovement !== 'static_lock' && storytellingBeat === 'rising_context'
          ? 'action-cut'
          : 'crossfade';

  return {
    shotType,
    focalPoint: { xPct, yPct },
    cameraMovement,
    storytellingBeat,
    recommendedCutType,
  };
}

