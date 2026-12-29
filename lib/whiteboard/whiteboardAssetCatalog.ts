import { WHITEBOARD_VECTOR_DRAWINGS } from '@/lib/whiteboard/vectorDrawings';
import { HAND_GESTURE_CATALOG } from '@/services/ai/handGestureCatalog';
import { ANIMATED_EMOJI_CATALOG } from '@/services/ai/animatedEmojiCatalog';
import { LOCAL_SFX_CATALOG } from '@/services/ai/localSfxCatalog';
import { WHITEBOARD_2D_CATALOG } from '@/services/ai/whiteboard2dCatalog';

export type WhiteboardAssetType =
  | 'vector_drawing'
  | 'png_2d'
  | 'hand_gesture'
  | 'animated_webp'
  | 'svg_component'
  | 'animated_chart'
  | 'sfx';

export interface WhiteboardAssetEntry {
  id: string;
  type: WhiteboardAssetType;
  /** Transparent PNG/WebP path, SVG component ID, or audio path */
  src: string;
  boundingBox: { width: number; height: number };
  anchor: { x: number; y: number };
  animation: {
    mode: 'stroke_draw' | 'spring_pop' | 'glide_cue' | 'bar_grow' | 'audio_cue';
    defaultDurationFrames: number;
  };
  validate: (sceneContext?: { chartValuesCount?: number; hasText?: boolean }) => {
    ok: boolean;
    reason?: string;
  };
}

const VECTOR_ENTRIES: WhiteboardAssetEntry[] = Object.values(WHITEBOARD_VECTOR_DRAWINGS).map((def) => ({
  id: def.id,
  type: 'vector_drawing',
  src: `svg:${def.id}`,
  boundingBox: { width: 380, height: 380 },
  anchor: { x: 0.5, y: 0.5 },
  animation: { mode: 'stroke_draw', defaultDurationFrames: 36 },
  validate: () => ({ ok: Array.isArray(def.strokes) && def.strokes.length > 0 }),
}));

const PNG_2D_ENTRIES: WhiteboardAssetEntry[] = WHITEBOARD_2D_CATALOG.map((img) => ({
  id: img.id,
  type: 'png_2d',
  src: img.url,
  boundingBox: { width: 420, height: 420 },
  anchor: { x: 0.5, y: 0.5 },
  animation: { mode: 'spring_pop', defaultDurationFrames: 24 },
  validate: () => ({ ok: Boolean(img.url) }),
}));

const HAND_GESTURE_ENTRIES: WhiteboardAssetEntry[] = HAND_GESTURE_CATALOG.map((g) => ({
  id: g.id,
  type: 'hand_gesture',
  src: g.url,
  boundingBox: { width: 220, height: 220 },
  anchor: { x: 0.5, y: 0.85 },
  animation: { mode: 'glide_cue', defaultDurationFrames: 18 },
  validate: () => ({ ok: Boolean(g.url) }),
}));

const ANIMATED_WEBP_ENTRIES: WhiteboardAssetEntry[] = ANIMATED_EMOJI_CATALOG.map((e) => ({
  id: e.id,
  type: 'animated_webp',
  src: e.url,
  boundingBox: { width: 140, height: 140 },
  anchor: { x: 0.5, y: 0.5 },
  animation: { mode: 'spring_pop', defaultDurationFrames: 24 },
  validate: () => ({ ok: Boolean(e.url) }),
}));

const SVG_COMPONENT_ENTRIES: WhiteboardAssetEntry[] = [
  {
    id: 'wb_flow_arrow',
    type: 'svg_component',
    src: 'component:WhiteboardFlowArrow',
    boundingBox: { width: 68, height: 56 },
    anchor: { x: 0.5, y: 0.5 },
    animation: { mode: 'stroke_draw', defaultDurationFrames: 14 },
    validate: () => ({ ok: true }),
  },
  {
    id: 'wb_callout_box',
    type: 'svg_component',
    src: 'component:CalloutBox',
    boundingBox: { width: 880, height: 220 },
    anchor: { x: 0.5, y: 0.5 },
    animation: { mode: 'spring_pop', defaultDurationFrames: 16 },
    validate: (ctx) => ({ ok: ctx?.hasText !== false, reason: 'Callout box requires text' }),
  },
  {
    id: 'wb_speech_bubble',
    type: 'svg_component',
    src: 'component:SpeechBubble',
    boundingBox: { width: 860, height: 240 },
    anchor: { x: 0.5, y: 1.0 },
    animation: { mode: 'spring_pop', defaultDurationFrames: 16 },
    validate: (ctx) => ({ ok: ctx?.hasText !== false, reason: 'Speech bubble requires text' }),
  },
  {
    id: 'wb_checklist_tick',
    type: 'svg_component',
    src: 'component:ChecklistTick',
    boundingBox: { width: 40, height: 40 },
    anchor: { x: 0.5, y: 0.5 },
    animation: { mode: 'stroke_draw', defaultDurationFrames: 10 },
    validate: () => ({ ok: true }),
  },
];

const ANIMATED_CHART_ENTRIES: WhiteboardAssetEntry[] = [
  {
    id: 'wb_bar_chart',
    type: 'animated_chart',
    src: 'component:AnimatedBarChart',
    boundingBox: { width: 860, height: 520 },
    anchor: { x: 0.5, y: 1.0 },
    animation: { mode: 'bar_grow', defaultDurationFrames: 24 },
    validate: (ctx) => ({
      ok: (ctx?.chartValuesCount ?? 0) > 0,
      reason: 'Bar chart requires non-empty numeric values',
    }),
  },
  {
    id: 'wb_line_chart',
    type: 'animated_chart',
    src: 'component:AnimatedLineChart',
    boundingBox: { width: 860, height: 520 },
    anchor: { x: 0.5, y: 1.0 },
    animation: { mode: 'stroke_draw', defaultDurationFrames: 28 },
    validate: (ctx) => ({
      ok: (ctx?.chartValuesCount ?? 0) > 1,
      reason: 'Line chart requires at least 2 numeric values',
    }),
  },
];

const SFX_ENTRIES: WhiteboardAssetEntry[] = LOCAL_SFX_CATALOG.map((sfx) => ({
  id: sfx.id,
  type: 'sfx',
  src: sfx.url,
  boundingBox: { width: 0, height: 0 },
  anchor: { x: 0, y: 0 },
  animation: { mode: 'audio_cue', defaultDurationFrames: 30 },
  validate: () => ({ ok: Boolean(sfx.url) }),
}));

export const WHITEBOARD_MASTER_ASSET_CATALOG: WhiteboardAssetEntry[] = [
  ...VECTOR_ENTRIES,
  ...PNG_2D_ENTRIES,
  ...HAND_GESTURE_ENTRIES,
  ...ANIMATED_WEBP_ENTRIES,
  ...SVG_COMPONENT_ENTRIES,
  ...ANIMATED_CHART_ENTRIES,
  ...SFX_ENTRIES,
];

const ASSET_MAP = new Map<string, WhiteboardAssetEntry>(
  WHITEBOARD_MASTER_ASSET_CATALOG.map((entry) => [entry.id, entry])
);

export function resolveWhiteboardAsset(id: string): WhiteboardAssetEntry | null {
  return ASSET_MAP.get(id) || null;
}

export function validateWhiteboardAsset(
  id: string,
  sceneContext?: { chartValuesCount?: number; hasText?: boolean }
): { ok: boolean; entry: WhiteboardAssetEntry | null; reason?: string } {
  const entry = resolveWhiteboardAsset(id);
  if (!entry) {
    return { ok: false, entry: null, reason: `Unknown whiteboard asset "${id}"` };
  }
  const res = entry.validate(sceneContext);
  return { ok: res.ok, entry, reason: res.reason };
}
