import type { FacelessLongVideoProps } from '@/VideoTypes/FACELESS_LONG_VIDEO/VideoBuilder';
import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import type { DynamicTextLayer } from '@/video-components/shared/overlays/MultiLayerTextOverlay';
import type { DynamicImageLayer } from '@/video-components/shared/overlays/MultiLayerImageOverlay';
import type {
  EditorLayer,
  EditorLayerKind,
  EditorTrack,
  EditorTrackKind,
  FacelessEditorProject,
} from './facelessProjectTypes';

const DEFAULT_TRACKS: EditorTrack[] = [
  { id: 'track-text', kind: 'text', name: 'Text 1', order: 1, visible: true, locked: false },
  { id: 'track-media', kind: 'media', name: 'Media 1', order: 2, visible: true, locked: false },
  { id: 'track-scenes', kind: 'video-scene', name: 'Scenes & Graphics 1', order: 3, visible: true, locked: false },
  { id: 'track-effects', kind: 'effects', name: 'Effects & Transitions 1', order: 4, visible: true, locked: false },
  { id: 'track-captions', kind: 'caption', name: 'Captions', order: 5, visible: true, locked: false },
  { id: 'track-bg', kind: 'background', name: 'Background', order: 6, visible: true, locked: false },
  { id: 'track-voice', kind: 'voiceover', name: 'Voiceover', order: 7, visible: true, locked: false, muted: false },
  { id: 'track-music', kind: 'music', name: 'Music 1', order: 8, visible: true, locked: false, muted: false },
  { id: 'track-sfx', kind: 'sfx', name: 'SFX 1', order: 9, visible: true, locked: false, muted: false },
];

const TRACK_BASE_NAMES: Record<EditorTrackKind, string> = {
  text: 'Text',
  media: 'Media',
  'video-scene': 'Scenes & Graphics',
  effects: 'Effects & Transitions',
  caption: 'Captions',
  background: 'Background',
  voiceover: 'Voiceover',
  music: 'Music',
  sfx: 'SFX',
};

export function layerKindToTrackKind(kind: EditorLayerKind): EditorTrackKind {
  switch (kind) {
    case 'text':
      return 'text';
    case 'media':
      return 'media';
    case 'scene':
    case 'graphic':
    case 'webgl':
      return 'video-scene';
    case 'effect':
    case 'transition':
      return 'effects';
    case 'caption':
      return 'caption';
    case 'background':
      return 'background';
    case 'voiceover':
      return 'voiceover';
    case 'music':
      return 'music';
    case 'sfx':
      return 'sfx';
  }
}

export function createTrackForKind(
  tracks: EditorTrack[],
  kind: EditorTrackKind
): { tracks: EditorTrack[]; newTrack: EditorTrack } {
  const sameKind = tracks.filter((t) => t.kind === kind);
  const nextNum = sameKind.length + 1;
  const baseName = TRACK_BASE_NAMES[kind] || 'Track';
  const isAudio = kind === 'voiceover' || kind === 'music' || kind === 'sfx';
  const newTrack: EditorTrack = {
    id: `track-${kind}-${nextNum}-${Date.now().toString(36).slice(-4)}`,
    kind,
    name: `${baseName} ${nextNum}`,
    order: 0,
    visible: true,
    locked: false,
    ...(isAudio ? { muted: false } : {}),
  };

  const sorted = [...tracks].sort((a, b) => a.order - b.order);
  const lastIdx = sorted.map((t) => t.kind).lastIndexOf(kind);
  if (lastIdx >= 0) {
    sorted.splice(lastIdx + 1, 0, newTrack);
  } else {
    sorted.unshift(newTrack);
  }

  const reindexed = sorted.map((t, i) => ({ ...t, order: i + 1 }));
  return { tracks: reindexed, newTrack: reindexed.find((t) => t.id === newTrack.id)! };
}

export function resolveNonOverlappingTrack(
  tracks: EditorTrack[],
  layers: EditorLayer[],
  layerKind: EditorLayerKind,
  startSec: number,
  endSec: number,
  preferredTrackId?: string
): { tracks: EditorTrack[]; trackId: string } {
  const trackKind = layerKindToTrackKind(layerKind);
  const candidates = tracks
    .filter((t) => t.kind === trackKind)
    .sort((a, b) => a.order - b.order);

  if (preferredTrackId) {
    const pref = candidates.find((t) => t.id === preferredTrackId);
    if (pref) {
      candidates.splice(candidates.indexOf(pref), 1);
      candidates.unshift(pref);
    }
  }

  const eps = 0.05;
  for (const tr of candidates) {
    const overlaps = layers.some(
      (l) =>
        l.trackId === tr.id &&
        l.startSec < endSec - eps &&
        l.endSec > startSec + eps
    );
    if (!overlaps) {
      return { tracks, trackId: tr.id };
    }
  }

  const created = createTrackForKind(tracks, trackKind);
  return { tracks: created.tracks, trackId: created.newTrack.id };
}

const WEBGL_OR_3D_LAYOUTS = new Set(['three_globe', 'map_flyover']);
const PROCEDURAL_GRAPHIC_LAYOUTS = new Set([
  'data_visualization',
  'donut_breakdown',
  'lottie_motion',
  'code_diff',
  'rough_notation',
  'kinetic_kit',
  'drawing_story',
  'workflow',
  'ecosystem',
  'roadmap',
  'vertical_roadmap',
  'curved_roadmap',
  'circular_org_chart',
  'scorecard_dashboard',
]);

function resolveSceneKindAndCapabilities(scene: SceneBlueprintItem) {
  const layout = String(scene.layoutType || 'big_typography').toLowerCase();
  if (WEBGL_OR_3D_LAYOUTS.has(layout)) {
    return {
      kind: 'webgl' as const,
      capabilities: {
        canEditText: true,
        canReplaceMedia: false,
        canTransform: true,
        canMove: true,
        canTrim: true,
        canDuplicate: true,
        canDelete: true,
        limitationNote:
          '3D WebGL / Map geometry is procedurally rendered by Three.js. You can edit its heading, supporting text, timing, and transform, or switch layout.',
      },
    };
  }
  if (PROCEDURAL_GRAPHIC_LAYOUTS.has(layout)) {
    return {
      kind: 'graphic' as const,
      capabilities: {
        canEditText: true,
        canReplaceMedia: Boolean(scene.assetUrl || scene.brollUrl),
        canTransform: true,
        canMove: true,
        canTrim: true,
        canDuplicate: true,
        canDelete: true,
        limitationNote:
          'Procedural SVG/Chart/Canvas graphic preserves native animation curves. Edit heading, supporting text, animation speed, or timing.',
      },
    };
  }
  return {
    kind: 'scene' as const,
    capabilities: {
      canEditText: true,
      canReplaceMedia: true,
      canTransform: true,
      canMove: true,
      canTrim: true,
      canDuplicate: true,
      canDelete: true,
    },
  };
}

function getBrollForScene(
  brollUrls: FacelessLongVideoProps['brollUrls'],
  sceneNumber: number,
  index: number
): string | undefined {
  if (!brollUrls) return undefined;
  if (Array.isArray(brollUrls)) return brollUrls[index];
  return (
    brollUrls[sceneNumber] ||
    (brollUrls as Record<string, string>)[String(sceneNumber)]
  );
}

export function facelessPropsToProject(
  props: FacelessLongVideoProps & { topicTitle?: string },
  projectId = 'faceless-16x9-current'
): FacelessEditorProject {
  const scenes = Array.isArray(props.sceneBlueprint) ? props.sceneBlueprint : [];
  const headingFont = props.headingFont || props.fontFamily || 'Plus Jakarta Sans';
  const bodyFont = props.typographyFont || props.fontFamily || 'Inter';
  const accentFont = props.accentFont || headingFont;
  const fps = 30;

  let cursorSec = 0;
  let tracks: EditorTrack[] = DEFAULT_TRACKS.map((t) => ({ ...t }));
  const layers: EditorLayer[] = [];

  const computedTotalDuration = scenes.reduce((max, s, idx) => {
    const start = Number(s.narrationSegment?.startSeconds ?? cursorSec);
    const segEnd = s.narrationSegment?.endSeconds;
    const dur = Math.max(1, Number(s.duration || (typeof segEnd === 'number' ? segEnd - start : 6)));
    const end = Number(segEnd ?? start + dur);
    cursorSec = end;
    return Math.max(max, end, idx === 0 ? dur : 0);
  }, 0);

  const durationSeconds = Math.max(
    5,
    Number(props.durationSeconds || computedTotalDuration || 60)
  );

  // 1. Background layer
  layers.push({
    id: 'layer-bg-main',
    trackId: 'track-bg',
    kind: 'background',
    name: `Background (${props.backgroundTheme || 'solid-white'})`,
    startSec: 0,
    endSec: durationSeconds,
    visible: true,
    locked: false,
    opacity: 1,
    zIndex: 0,
    transform: { x: 0, y: 0, scale: 1, rotation: 0 },
    capabilities: {
      canEditText: false,
      canReplaceMedia: true,
      canTransform: false,
      canMove: false,
      canTrim: false,
      canDuplicate: false,
      canDelete: false,
      limitationNote: 'Background theme spans the full composition timeline.',
    },
  });

  // 2. Scenes + attached Media/B-roll layers
  let runningSec = 0;
  scenes.forEach((sc, idx) => {
    const sNum = Number(sc.sceneNumber) || idx + 1;
    const startSec = Math.max(0, Number(sc.narrationSegment?.startSeconds ?? runningSec));
    const segEnd = sc.narrationSegment?.endSeconds;
    const dur = Math.max(
      1,
      Number(sc.duration || (typeof segEnd === 'number' ? segEnd - startSec : 6))
    );
    const endSec = Math.max(startSec + 0.5, Number(segEnd ?? startSec + dur));
    runningSec = endSec;

    const { kind, capabilities } = resolveSceneKindAndCapabilities(sc);
    const mediaUrl = sc.assetUrl || sc.brollUrl || getBrollForScene(props.brollUrls, sNum, idx);

    const sceneTrackRes = resolveNonOverlappingTrack(tracks, layers, kind, startSec, endSec, 'track-scenes');
    tracks = sceneTrackRes.tracks;

    layers.push({
      id: `layer-scene-${sNum}-${idx}`,
      trackId: sceneTrackRes.trackId,
      kind,
      name: `Scene ${sNum}: ${sc.heading || sc.layoutType || 'Visual'}`,
      startSec,
      endSec,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 10 + idx,
      transform: { x: 0, y: 0, scale: 1, rotation: 0 },
      text: {
        content: sc.heading || '',
        supportingContent: sc.supportingText || '',
        fontFamily: sc.fontHierarchy?.headingFont || headingFont,
        fontSize: 56,
        fontWeight: 800,
        color: '#FFFFFF',
        backgroundColor: 'transparent',
        textAlign: 'center',
        lineHeight: 1.15,
        letterSpacing: 0,
        inAnimation: sc.animation || 'spring',
        outAnimation: 'fade-out',
      },
      animation: {
        preset: sc.animation || 'slow_zoom_in',
        transition: sc.transition || props.sceneTransitionStyle || 'crossfade',
        durationSec: endSec - startSec,
        speed: 1,
      },
      sceneNumber: sNum,
      sceneLayoutType: sc.layoutType,
      sceneData: { ...sc, sceneNumber: sNum, assetUrl: mediaUrl, brollUrl: mediaUrl },
      capabilities,
    });

    if (mediaUrl) {
      const isVid = /\.(mp4|mov|webm|mkv)(\?|$)/i.test(mediaUrl);
      const mediaTrackRes = resolveNonOverlappingTrack(tracks, layers, 'media', startSec, endSec, 'track-media');
      tracks = mediaTrackRes.tracks;
      layers.push({
        id: `layer-scene-media-${sNum}-${idx}`,
        trackId: mediaTrackRes.trackId,
        kind: 'media',
        name: `Scene ${sNum} Media`,
        startSec,
        endSec,
        visible: true,
        locked: false,
        opacity: 1,
        zIndex: 15 + idx,
        transform: { x: 0, y: 0, scale: 1, rotation: 0 },
        media: {
          src: mediaUrl,
          mediaType: isVid ? 'video' : 'image',
          objectFit: 'cover',
          crop: { zoom: 1, panX: 0, panY: 0 },
        },
        sceneNumber: sNum,
        capabilities: {
          canEditText: false,
          canReplaceMedia: true,
          canTransform: true,
          canMove: true,
          canTrim: true,
          canDuplicate: true,
          canDelete: true,
        },
      });
    }
  });

  // 3. Explicit custom text overlays (auto-stack overlapping overlays onto separate Text tracks)
  (props.textLayers || []).forEach((tl, idx) => {
    const tStart = tl.startSeconds ?? 0;
    const tEnd = tStart + (tl.durationSeconds ?? 4);
    const textTrackRes = resolveNonOverlappingTrack(tracks, layers, 'text', tStart, tEnd, 'track-text');
    tracks = textTrackRes.tracks;
    layers.push({
      id: tl.id || `layer-text-${idx}`,
      trackId: textTrackRes.trackId,
      kind: 'text',
      name: `Text: ${(tl.text || 'Overlay').slice(0, 24)}`,
      startSec: tl.startSeconds ?? 0,
      endSec: (tl.startSeconds ?? 0) + (tl.durationSeconds ?? 4),
      visible: true,
      locked: false,
      opacity: tl.opacity ?? 1,
      zIndex: 40 + idx,
      transform: {
        x: Math.round(((tl.x ?? 960) - 960) / 19.2),
        y: Math.round(((tl.y ?? 540) - 540) / 10.8),
        scale: tl.scale ?? 1,
        rotation: tl.rotationDeg ?? 0,
      },
      text: {
        content: tl.text || '',
        fontFamily: tl.fontFamily || headingFont,
        fontSize: tl.fontSize ?? 52,
        fontWeight: Number(tl.fontWeight ?? 700),
        color: tl.color || '#FFFFFF',
        backgroundColor: tl.backgroundColor || 'transparent',
        textAlign: (tl as { align?: 'left' | 'center' | 'right' }).align || 'center',
        lineHeight: tl.lineHeight ?? 1.2,
        letterSpacing: Number.parseFloat(String(tl.letterSpacing ?? 0)) || 0,
        inAnimation: tl.inAnimation || 'spring-pop',
        outAnimation: tl.outAnimation || 'fade-out',
      },
      capabilities: {
        canEditText: true,
        canReplaceMedia: false,
        canTransform: true,
        canMove: true,
        canTrim: true,
        canDuplicate: true,
        canDelete: true,
      },
    });
  });

  // 4. Explicit custom image overlays (auto-stack overlapping overlays onto separate Media tracks)
  (props.imageLayers || []).forEach((il, idx) => {
    const iStart = il.startSeconds ?? 0;
    const iEnd = iStart + (il.durationSeconds ?? 4);
    const imgTrackRes = resolveNonOverlappingTrack(tracks, layers, 'media', iStart, iEnd, 'track-media');
    tracks = imgTrackRes.tracks;
    layers.push({
      id: il.id || `layer-img-${idx}`,
      trackId: imgTrackRes.trackId,
      kind: 'media',
      name: `Overlay Image ${idx + 1}`,
      startSec: il.startSeconds ?? 0,
      endSec: (il.startSeconds ?? 0) + (il.durationSeconds ?? 4),
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 35 + idx,
      transform: {
        x: Math.round(((il.x ?? 960) - 960) / 19.2),
        y: Math.round(((il.y ?? 540) - 540) / 10.8),
        scale: il.scale ?? 1,
        rotation: il.rotationDeg ?? 0,
      },
      media: {
        src: il.src,
        mediaType: il.mediaType || 'image',
        objectFit: 'cover',
        crop: { zoom: 1, panX: 0, panY: 0 },
      },
      capabilities: {
        canEditText: false,
        canReplaceMedia: true,
        canTransform: true,
        canMove: true,
        canTrim: true,
        canDuplicate: true,
        canDelete: true,
      },
    });
  });

  // 5. Captions track
  if (props.showCaptions !== false && Array.isArray(props.captions) && props.captions.length > 0) {
    layers.push({
      id: 'layer-captions-main',
      trackId: 'track-captions',
      kind: 'caption',
      name: `Captions (${props.subtitleStyle || 'pop-word'})`,
      startSec: 0,
      endSec: durationSeconds,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 50,
      transform: { x: 0, y: 0, scale: 1, rotation: 0 },
      capabilities: {
        canEditText: false,
        canReplaceMedia: false,
        canTransform: false,
        canMove: false,
        canTrim: false,
        canDuplicate: false,
        canDelete: true,
        limitationNote: 'Word-synced captions follow the voiceover transcript; toggle visibility or style in the inspector.',
      },
    });
  }

  // 6. Voiceover track
  const voiceSrc = props.audioSrc || props.audioUrl || props.mediaUrl;
  if (voiceSrc) {
    layers.push({
      id: 'layer-voice-main',
      trackId: 'track-voice',
      kind: 'voiceover',
      name: 'Voiceover Narration',
      startSec: 0,
      endSec: durationSeconds,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 1,
      transform: { x: 0, y: 0, scale: 1, rotation: 0 },
      audio: {
        src: voiceSrc,
        volume: props.sourceAudioVolume ?? 1,
        muted: false,
        trimStartSec: props.mediaTrimStartSeconds ?? 0,
      },
      capabilities: {
        canEditText: false,
        canReplaceMedia: false,
        canTransform: false,
        canMove: false,
        canTrim: true,
        canDuplicate: false,
        canDelete: false,
      },
    });
  }

  // 7. Music track
  const bgmSrc = props.bgmUrl || props.musicUrl || props.musicSrc;
  if (bgmSrc && bgmSrc !== 'none') {
    layers.push({
      id: 'layer-music-main',
      trackId: 'track-music',
      kind: 'music',
      name: 'Background Music',
      startSec: 0,
      endSec: durationSeconds,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 1,
      transform: { x: 0, y: 0, scale: 1, rotation: 0 },
      audio: {
        src: bgmSrc,
        volume: props.bgmVolume ?? props.musicVolume ?? 0.22,
        muted: false,
        trimStartSec: 0,
        autoDucking: props.autoDucking ?? true,
        duckingDb: props.duckingDb ?? -14,
      },
      capabilities: {
        canEditText: false,
        canReplaceMedia: false,
        canTransform: false,
        canMove: false,
        canTrim: false,
        canDuplicate: false,
        canDelete: true,
      },
    });
  }

  // 8. SFX track (auto-stack overlapping SFX onto separate SFX tracks)
  (props.sfxEvents || []).forEach((sfx, idx) => {
    const startSec = Math.max(0, (sfx.startFrame || 0) / fps);
    const endSec = Math.min(durationSeconds, startSec + 1.5);
    const sfxTrackRes = resolveNonOverlappingTrack(tracks, layers, 'sfx', startSec, endSec, 'track-sfx');
    tracks = sfxTrackRes.tracks;
    layers.push({
      id: sfx.id || `layer-sfx-${idx}`,
      trackId: sfxTrackRes.trackId,
      kind: 'sfx',
      name: `SFX: ${sfx.sfxType || 'whoosh'}`,
      startSec,
      endSec,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 1,
      transform: { x: 0, y: 0, scale: 1, rotation: 0 },
      audio: {
        src: sfx.sfxUrl,
        volume: sfx.volume ?? 0.45,
        muted: false,
        trimStartSec: 0,
      },
      capabilities: {
        canEditText: false,
        canReplaceMedia: false,
        canTransform: false,
        canMove: true,
        canTrim: false,
        canDuplicate: true,
        canDelete: true,
      },
    });
  });

  return {
    version: 1,
    id: projectId,
    title: props.topicTitle || props.title || 'Faceless Video 16:9',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    fps,
    durationSeconds,
    background: {
      themeId: props.backgroundTheme || 'solid-white',
      canvasTexture: props.canvasTexture || 'solid',
      customBgUrl: props.customBgUrl,
    },
    captions: {
      enabled: props.showCaptions !== false,
      styleId: props.subtitleStyle || 'pop-word',
      position: props.captionPosition || 'bottom',
      animationStyle: props.captionAnimationStyle || 'bouncy',
      fontFamily: bodyFont,
      chunks: Array.isArray(props.captions) ? props.captions : [],
    },
    globalStyle: {
      headingFont,
      bodyFont,
      accentFont,
      transitionStyle: props.sceneTransitionStyle || 'crossfade',
      pacingStyle: props.pacingStyle || 'cinematic',
      motionBlurShutterAngle: props.motionBlurShutterAngle ?? 180,
      visualTheme: props.visualTheme,
      brandColorLock: props.brandColorLock,
      creatorHandle: props.creatorHandle,
      watermark: props.watermark,
    },
    tracks,
    layers,
    updatedAt: new Date().toISOString(),
  };
}

export function projectToFacelessProps(
  project: FacelessEditorProject
): FacelessLongVideoProps & { topicTitle: string } {
  const fps = project.fps || 30;
  const trackMap = new Map(project.tracks.map((t) => [t.id, t]));

  const isLayerActive = (l: EditorLayer) => {
    const tr = trackMap.get(l.trackId);
    if (tr && tr.visible === false) return false;
    return l.visible;
  };

  // Build updated sceneBlueprint + brollUrls from scene + scene-media layers
  const sceneLayers = project.layers
    .filter((l) => (l.kind === 'scene' || l.kind === 'graphic' || l.kind === 'webgl') && isLayerActive(l))
    .sort((a, b) => a.startSec - b.startSec);

  const sceneMediaByScene = new Map<number, EditorLayer>();
  const extraImageLayers: DynamicImageLayer[] = [];

  for (const l of project.layers) {
    if (l.kind !== 'media' || !isLayerActive(l) || !l.media?.src) continue;
    if (typeof l.sceneNumber === 'number') {
      sceneMediaByScene.set(l.sceneNumber, l);
    } else {
      extraImageLayers.push({
        id: l.id,
        src: l.media.src,
        mediaType: l.media.mediaType,
        startSeconds: l.startSec,
        durationSeconds: Math.max(0.5, l.endSec - l.startSec),
        mode: 'freeform',
        x: Math.round(960 + l.transform.x * 19.2),
        y: Math.round(540 + l.transform.y * 10.8),
        width: Math.round(760 * (l.transform.scale || 1)),
        height: Math.round(440 * (l.transform.scale || 1)),
        scale: l.transform.scale || 1,
        rotationDeg: l.transform.rotation || 0,
      });
    }
  }

  const brollUrls: Record<number, string> = {};
  const sceneBlueprint: SceneBlueprintItem[] = sceneLayers.map((sl, idx) => {
    const sNum = sl.sceneNumber ?? idx + 1;
    const attachedMedia = sceneMediaByScene.get(sNum);
    const resolvedAsset = attachedMedia?.media?.src || sl.sceneData?.assetUrl || sl.sceneData?.brollUrl;
    if (resolvedAsset) {
      brollUrls[sNum] = resolvedAsset;
    }
    const dur = Math.max(1, Number((sl.endSec - sl.startSec).toFixed(2)));
    const baseScene: SceneBlueprintItem = sl.sceneData
      ? { ...sl.sceneData }
      : {
          sceneNumber: sNum,
          sceneType: 'main_point',
          layoutType: (sl.sceneLayoutType as SceneBlueprintItem['layoutType']) || 'big_typography',
          duration: dur,
          narrationSegment: { text: sl.text?.supportingContent || '', startSeconds: sl.startSec, endSeconds: sl.endSec },
          heading: sl.text?.content || sl.name,
          supportingText: sl.text?.supportingContent || '',
          highlightedWords: [],
          visualAssetRequirement: '',
          background: project.background.themeId,
          fontHierarchy: { headingFont: project.globalStyle.headingFont, bodyFont: project.globalStyle.bodyFont },
          animation: (sl.animation?.preset as SceneBlueprintItem['animation']) || 'slow_zoom_in',
          SFX: 'whoosh',
          transition: (sl.animation?.transition as SceneBlueprintItem['transition']) || 'crossfade',
        };

    return {
      ...baseScene,
      sceneNumber: sNum,
      duration: dur,
      heading: sl.text?.content ?? baseScene.heading,
      supportingText: sl.text?.supportingContent ?? baseScene.supportingText,
      fontHierarchy: {
        headingFont: sl.text?.fontFamily || project.globalStyle.headingFont,
        bodyFont: project.globalStyle.bodyFont,
      },
      animation: (sl.animation?.preset as SceneBlueprintItem['animation']) || baseScene.animation,
      transition: (sl.animation?.transition as SceneBlueprintItem['transition']) || baseScene.transition,
      assetUrl: resolvedAsset,
      brollUrl: resolvedAsset,
      narrationSegment: {
        text: baseScene.narrationSegment?.text || sl.text?.supportingContent || '',
        startSeconds: sl.startSec,
        endSeconds: sl.endSec,
      },
    };
  });

  // Explicit freeform text layers (sorted by track order & zIndex for deterministic stacking)
  const textLayers: DynamicTextLayer[] = project.layers
    .filter((l) => l.kind === 'text' && isLayerActive(l) && l.text)
    .sort((a, b) => {
      const oa = trackMap.get(a.trackId)?.order ?? 99;
      const ob = trackMap.get(b.trackId)?.order ?? 99;
      if (oa !== ob) return ob - oa;
      return (a.zIndex ?? 0) - (b.zIndex ?? 0);
    })
    .map((l) => ({
      id: l.id,
      text: l.text!.content,
      startSeconds: l.startSec,
      durationSeconds: Math.max(0.5, l.endSec - l.startSec),
      x: Math.round(960 + l.transform.x * 19.2),
      y: Math.round(540 + l.transform.y * 10.8),
      fontFamily: l.text!.fontFamily,
      fontSize: l.text!.fontSize,
      fontWeight: l.text!.fontWeight,
      color: l.text!.color,
      backgroundColor: l.text!.backgroundColor === 'transparent' ? undefined : l.text!.backgroundColor,
      align: l.text!.textAlign,
      lineHeight: l.text!.lineHeight,
      letterSpacing: `${l.text!.letterSpacing}px`,
      scale: l.transform.scale,
      rotationDeg: l.transform.rotation,
      opacity: l.opacity,
      inAnimation: (l.text!.inAnimation as DynamicTextLayer['inAnimation']) || 'spring-pop',
      outAnimation: (l.text!.outAnimation as DynamicTextLayer['outAnimation']) || 'fade-out',
    }));

  // Audio layers (check each layer's own trackId mute/visibility state)
  const voiceLayer = project.layers.find((l) => l.kind === 'voiceover');
  const voiceTrackMuted = voiceLayer ? trackMap.get(voiceLayer.trackId)?.muted : false;
  const voiceActive = voiceLayer && isLayerActive(voiceLayer) && !voiceTrackMuted && !voiceLayer.audio?.muted;

  const musicLayer = project.layers.find((l) => l.kind === 'music');
  const musicTrackMuted = musicLayer ? trackMap.get(musicLayer.trackId)?.muted : false;
  const musicActive = musicLayer && isLayerActive(musicLayer) && !musicTrackMuted && !musicLayer.audio?.muted;

  const sfxEvents = project.layers
    .filter(
      (l) =>
        l.kind === 'sfx' &&
        isLayerActive(l) &&
        !trackMap.get(l.trackId)?.muted &&
        !l.audio?.muted &&
        l.audio?.src
    )
    .map((l) => ({
      id: l.id,
      sfxType: l.name.replace(/^SFX:\s*/i, ''),
      startFrame: Math.max(0, Math.round(l.startSec * fps)),
      volume: l.audio?.volume ?? 0.45,
      sfxUrl: l.audio!.src,
    }));

  const captionLayer = project.layers.find((l) => l.kind === 'caption');
  const captionsActive = project.captions.enabled && (!captionLayer || isLayerActive(captionLayer));

  const maxLayerEnd = project.layers.reduce((m, l) => Math.max(m, l.endSec), 0);
  const durationSeconds = Math.max(5, Math.min(300, maxLayerEnd || project.durationSeconds));

  return {
    title: project.title,
    topicTitle: project.title,
    aspectRatio: '16:9',
    durationSeconds,
    renderWindowSeconds: durationSeconds,
    backgroundTheme: project.background.themeId,
    customBgUrl: project.background.customBgUrl,
    canvasTexture: project.background.canvasTexture,
    fontFamily: project.globalStyle.headingFont,
    headingFont: project.globalStyle.headingFont,
    typographyFont: project.globalStyle.bodyFont,
    accentFont: project.globalStyle.accentFont,
    sceneTransitionStyle: project.globalStyle.transitionStyle,
    pacingStyle: project.globalStyle.pacingStyle,
    motionBlurShutterAngle: project.globalStyle.motionBlurShutterAngle,
    visualTheme: project.globalStyle.visualTheme,
    brandColorLock: project.globalStyle.brandColorLock,
    creatorHandle: project.globalStyle.creatorHandle,
    watermark: project.globalStyle.watermark,
    sceneBlueprint,
    brollUrls,
    textLayers: textLayers.length > 0 ? textLayers : undefined,
    imageLayers: extraImageLayers.length > 0 ? extraImageLayers : undefined,
    mediaLayers: extraImageLayers.length > 0 ? extraImageLayers : undefined,
    showCaptions: captionsActive,
    captions: captionsActive ? project.captions.chunks : [],
    subtitleChunks: captionsActive ? project.captions.chunks : [],
    subtitleStyle: project.captions.styleId,
    captionPosition: project.captions.position,
    captionAnimationStyle: project.captions.animationStyle,
    audioSrc: voiceActive ? voiceLayer?.audio?.src : undefined,
    audioUrl: voiceActive ? voiceLayer?.audio?.src : undefined,
    sourceAudioVolume: voiceActive ? (voiceLayer?.audio?.volume ?? 1) : 0,
    mediaTrimStartSeconds: voiceLayer?.audio?.trimStartSec ?? 0,
    bgmUrl: musicActive ? musicLayer?.audio?.src : undefined,
    musicUrl: musicActive ? musicLayer?.audio?.src : undefined,
    bgmVolume: musicActive ? (musicLayer?.audio?.volume ?? 0.22) : 0,
    musicVolume: musicActive ? (musicLayer?.audio?.volume ?? 0.22) : 0,
    autoDucking: musicLayer?.audio?.autoDucking ?? true,
    duckingDb: musicLayer?.audio?.duckingDb ?? -14,
    enableSfx: sfxEvents.length > 0,
    facelessEnableSfx: sfxEvents.length > 0,
    sfxEvents,
  };
}

