import {
  resolveApprovedMicroTemplateForBeat,
  type MicroTemplateId,
  type MicroTemplateSfxHint,
} from '@/video-components/scenes/microTemplatesIndex';

export type FaceSafePlacement =
  | 'lower-third'
  | 'side-split-right'
  | 'side-split-left'
  | 'corner-top-right'
  | 'corner-bottom-right';

export interface FacecamVisualBeat {
  id: string;
  sceneNumber: number;
  startSec: number;
  endSec: number;
  templateId: MicroTemplateId;
  templateName: string;
  headline: string;
  narration: string;
  placement: FaceSafePlacement;
  enabled: boolean;
  /** Internal audio cue metadata only — never rendered on-screen */
  sfxHint: MicroTemplateSfxHint;
  clearCenterFace: true;
}

const FACE_SAFE_ROTATION: FaceSafePlacement[] = [
  'lower-third',
  'side-split-right',
  'corner-top-right',
  'side-split-left',
  'corner-bottom-right',
];

export function formatFaceSafePlacementLabel(placement: FaceSafePlacement): string {
  switch (placement) {
    case 'lower-third':
      return 'Lower Third (Face-Safe)';
    case 'side-split-right':
      return 'Side Split · Right';
    case 'side-split-left':
      return 'Side Split · Left';
    case 'corner-top-right':
      return 'Corner · Top Right';
    case 'corner-bottom-right':
      return 'Corner · Bottom Right';
  }
}

/**
 * Maps planned scene blueprints onto approved transparent-alpha Micro-Templates
 * with face-safe placement presets for 16:9 YouTube Facecam / Talking-Head videos.
 */
export function buildFacecamVisualBeats(
  sceneBlueprint: Array<{
    sceneNumber?: number;
    startSeconds?: number;
    endSeconds?: number;
    duration?: number;
    headlineText?: string;
    narrationText?: string;
    layoutType?: string;
  }>,
  options?: { creatorStyle?: string }
): FacecamVisualBeat[] {
  if (!Array.isArray(sceneBlueprint) || sceneBlueprint.length === 0) {
    return [];
  }

  let cursorSec = 0;
  const beats: FacecamVisualBeat[] = [];
  const preferEditorialLowerThird = options?.creatorStyle === 'ali-abdaal';

  for (let idx = 0; idx < sceneBlueprint.length; idx++) {
    const sc = sceneBlueprint[idx] || {};
    const rawStart = typeof sc.startSeconds === 'number' ? sc.startSeconds : cursorSec;
    const rawDur = typeof sc.duration === 'number' && sc.duration > 0 ? sc.duration : 5;
    const rawEnd =
      typeof sc.endSeconds === 'number' && sc.endSeconds > rawStart
        ? sc.endSeconds
        : rawStart + rawDur;
    cursorSec = rawEnd;

    const narration = String(sc.narrationText || '').trim();
    const headline = String(sc.headlineText || narration || `Beat ${idx + 1}`).trim();
    const prevId = idx > 0 ? beats[idx - 1]?.templateId : undefined;

    const tpl = resolveApprovedMicroTemplateForBeat({
      text: `${headline} ${narration}`,
      layoutType: sc.layoutType,
      previousTemplateId: prevId,
      recentTemplateIds: beats.map((b) => b.templateId),
      beatIndex: idx,
    });

    const defaultPlacement: FaceSafePlacement = preferEditorialLowerThird
      ? idx % 2 === 0
        ? 'lower-third'
        : 'side-split-right'
      : FACE_SAFE_ROTATION[idx % FACE_SAFE_ROTATION.length];

    beats.push({
      id: `facecam-beat-${sc.sceneNumber ?? idx + 1}`,
      sceneNumber: sc.sceneNumber ?? idx + 1,
      startSec: Number(rawStart.toFixed(2)),
      endSec: Number(rawEnd.toFixed(2)),
      templateId: tpl.id,
      templateName: tpl.name,
      headline,
      narration,
      placement: defaultPlacement,
      enabled: true,
      sfxHint: tpl.defaultSfxHint,
      clearCenterFace: true,
    });
  }

  return beats;
}

