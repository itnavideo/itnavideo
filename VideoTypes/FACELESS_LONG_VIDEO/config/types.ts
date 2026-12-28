import type React from 'react';

/**
 * CREATIVE ASSETS — Unified Asset Categories
 * Shared across all Itnavideo video types (16:9, 9:16, Whiteboard, Shorts, etc.).
 */
export interface AssetPaletteInput {
  isDark?: boolean;
  accent?: string;
  /** Primary brand color (used by curatedPropsAdapters as the first-choice accent) */
  primary?: string;
  bg?: string;
  text?: string;
  muted?: string;
}
export type CreativeAssetCategory =
  | 'heading'
  | 'subheading'
  | 'text'
  | 'number'
  | 'image'
  | 'video-clip'
  | 'recorded-video'
  | 'graphic'
  | 'svg'
  | 'chart'
  | 'card'
  | 'diagram'
  | 'callout'
  | 'ui-mockup'
  | 'layer'
  | 'overlay'
  | 'transition'
  | 'animation'
  | 'caption';

export type CreativeAssetIntent =
  | 'hook'
  | 'chapter'
  | 'tech'
  | 'comparison'
  | 'quote'
  | 'stat'
  | 'process'
  | 'concept'
  | 'story'
  | 'context'
  | 'kicker'
  | 'editorial'
  | 'metric'
  | 'cta';

export type AspectRatio = '16:9' | '9:16';
export type ImageAlphaMode = 'opaque' | 'transparent' | 'any';
export type VisualWeight = 'light' | 'medium' | 'heavy';
export type SceneDensity = 'minimal' | 'split' | 'dense';
export type EmphasisRole = 'hero' | 'primary' | 'secondary' | 'ambient';

export interface AssetConstraints {
  minWords?: number;
  maxWords?: number;
  requiresImage?: boolean;
  requiresVideoClip?: boolean;
  requiresNumber?: boolean;
  requiresAttribution?: boolean;
  /** Asset is only suitable when intent is 'quote' or attribution is provided */
  requiresQuoteOrAttribution?: boolean;
  /** Boosts ranking when scene provides an index/chapter number */
  prefersIndexNumber?: boolean;
  /** Boosts ranking when scene provides a quote attribution */
  prefersAttribution?: boolean;
  /** Allows repeating across consecutive parallel steps (e.g. Step 1 -> Step 2) */
  supportsEditorialSeries?: boolean;
  /** 'opaque' = normal photo needing a box/frame; 'transparent' = alpha cutout (NO box/frame) */
  imageMode?: ImageAlphaMode;
  allowedDensities?: SceneDensity[];
}

export interface CreativeAssetManifest<TProps = Record<string, unknown>> {
  id: string;
  category: CreativeAssetCategory;
  /** Strict aspect-ratio isolation: 16:9 assets only load for 16:9, 9:16 only for 9:16 */
  aspectRatio: AspectRatio;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
  visualWeight: VisualWeight;
  constraints?: AssetConstraints;
  /** Each component adapts live scene data into its own props (scales cleanly to 500+ assets) */
  adaptProps?: (req: SceneCompositionRequest) => TProps;
  component: React.ComponentType<TProps>;
}

export type NarrativeBeat = 'setup' | 'escalation' | 'climax' | 'resolution';

export type ContinuityState = 'introduced' | 'carried-over' | 'transformed' | 'callback';

export interface SlotContinuityMeta {
  anchorId: string;
  state: ContinuityState;
  fromRegion?: CanvasRegionId;
}

export interface SceneCarryOverInput {
  anchorId: string;
  assetId: string;
  category: CreativeAssetCategory;
  previousRegion?: CanvasRegionId;
  adaptedProps?: Record<string, any>;
  state?: Extract<ContinuityState, 'carried-over' | 'transformed' | 'callback'>;
}

export interface SceneCompositionRequest {
  /** Target video aspect ratio — strictly isolates 16:9 vs 9:16 asset libraries */
  aspectRatio: AspectRatio;
  /** When false, reserved bottom caption space is reclaimed for scene visuals */
  captionsEnabled?: boolean;
  /** Spoken script or distilled heading text for the scene */
  headingText?: string;
  /** Optional supporting subheading / kicker text */
  subheadingText?: string;
  /** Semantic purpose of the scene */
  intent: CreativeAssetIntent;
  /** Current scene density based on other elements on canvas */
  sceneDensity?: SceneDensity;
  /** Dynamic data availability flags for Stage 1 filtering */
  hasImage?: boolean;
  /** True when the scene image has a transparent alpha channel (PNG cutout/logo) */
  imageHasAlpha?: boolean;
  hasVideoClip?: boolean;
  hasNumber?: boolean;
  hasIndexNumber?: boolean;
  hasAttribution?: boolean;
  /** Optional multi-element content payloads for full scene composition */
  bodyText?: string;
  bulletItems?: string[];
  /** Dynamic step/timeline/diagram items (renders exact count: 3 if 3, 4 if 4, etc.) */
  steps?: Array<{ title: string; description?: string; label?: string; badge?: string }>;
  /** Dynamic chart data points */
  chartData?: Array<{ label: string; value: number; formattedValue?: string; color?: string }>;
  /** Dynamic comparison / before-after / pros-cons payloads */
  comparison?: {
    leftLabel?: string;
    rightLabel?: string;
    leftPoints?: string[];
    rightPoints?: string[];
    rows?: Array<{ featureName: string; optionA: string | boolean; optionB: string | boolean }>;
  };
  pros?: string[];
  cons?: string[];
  image?: {
    url: string;
    caption?: string;
    hasAlpha?: boolean;
    region?: CanvasRegionId;
    effect?:
      | 'zoom'
      | 'pan'
      | 'parallax'
      | 'focus-zoom'
      | 'mask-iris'
      | 'mask-diagonal'
      | 'wipe-left'
      | 'wipe-up'
      | 'match-cut'
      | 'crossfade';
    previousSrc?: string;
    focusPoint?: { x: number; y: number };
    cutoutEffect?:
      | 'float'
      | 'pop-in'
      | 'independent-move'
      | 'rim-light'
      | 'outline'
      | 'layered'
      | 'assembly'
      | 'idle';
    outline?: boolean;
    rimLight?: boolean;
    parts?: string[];
  };
  numberStat?: { value: number; prefix?: string; suffix?: string; label: string };
  callout?: {
    term?: string;
    label: string;
    definition?: string;
    style?: 'box' | 'pointer' | 'handwriting';
    annotationMode?: 'handwriting' | 'arrow' | 'both' | 'neither';
    target?: 'visual' | 'comparison' | 'detail';
    direction?: 'left' | 'right';
  };
  includeBackgroundLayer?: boolean;
  /** Previous scene's chosen asset IDs (by category) for variety control */
  previousSceneAssets?: Partial<Record<CreativeAssetCategory, string>>;
  /** Rolling window of recently used asset IDs across last 2-3 scenes */
  recentAssetIds?: string[];
  /** Allow repeating previous scene's asset when editorially intentional (e.g. Step 1 -> Step 2) */
  allowEditorialRepeat?: boolean;
  /** Deterministic tie-breaker seed (e.g., scene index) */
  sceneIndex?: number;
  /** Visual storytelling continuity across consecutive scenes */
  anchorId?: string;
  carryOver?: SceneCarryOverInput;
  chapterId?: string;
  previousChapterId?: string;
  previousBackgroundAssetId?: string;
  narrativeBeat?: NarrativeBeat;
  /** Dynamic runtime theme & content props injected in Stage 4 */
  runtime?: {
    highlightWords?: string[];
    indexNumber?: number | string;
    attribution?: string;
    headingFont?: string;
    bodyFont?: string;
    palette?: AssetPaletteInput | null;
    sceneFrame?: number;
    durationSec?: number;
  };
}

export type CanvasRegionId =
  | 'full'
  | 'left-half'
  | 'right-half'
  | 'top-half'
  | 'bottom-half'
  | 'left-third'
  | 'center-third'
  | 'right-third'
  | 'top-band'
  | 'middle-band'
  | 'bottom-band';

export interface RegionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SlotTiming {
  startMs: number;
  /** Duration of the entrance animation in milliseconds (default ~400ms) */
  enterDurationMs: number;
  exitMs: number;
  /** Optional spoken word index to anchor entrance to voiceover */
  anchorWordIndex?: number;
}

export interface SelectedAssetSlot {
  slotId: string;
  assetId: string;
  category: CreativeAssetCategory;
  emphasisRole: EmphasisRole;
  zIndex: number;
  visualWeight: VisualWeight;
  region: CanvasRegionId;
  rect: RegionRect;
  timing: SlotTiming;
  adaptedProps: Record<string, unknown>;
  continuity?: SlotContinuityMeta;
}

export interface LayoutSpaceMetrics {
  canvasWidth: number;
  canvasHeight: number;
  usableAreaPx: number;
  usedAreaPx: number;
  remainingAreaPx: number;
  occupancyPct: number;
  whitespacePct: number;
}

export interface SceneValidationResult {
  valid: boolean;
  warnings: string[];
  repairedActions: string[];
}

export interface SceneCompositionPlan {
  aspectRatio: AspectRatio;
  captionsEnabled: boolean;
  intent: CreativeAssetIntent;
  sceneDensity: SceneDensity;
  totalVisualWeightScore: number;
  space: LayoutSpaceMetrics;
  validation: SceneValidationResult;
  heading?: SelectedAssetSlot;
  subheading?: SelectedAssetSlot;
  /** Unlimited ordered slots decided by AI based on scene, storyboard & timeline */
  slots: SelectedAssetSlot[];
}
