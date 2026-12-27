import { z } from 'zod';
import type { CaptionChunk } from '../_vendor/video-components/captions/videocaptions';
import type { CreativeAssetsVideoPlan } from '../../../services/ai/visualLibraryBridge';
import type { ChapterCardEvent } from '../_vendor/video-components/shared/overlays/UniversalLowerThird';
import type { StickerEvent } from '../_vendor/video-components/shared/overlays/UniversalStickerLayer';
import type { KineticEmojiEvent } from '../_vendor/video-components/shared/overlays/KineticEmojiLayer';
import type { DynamicTextLayer } from '../_vendor/video-components/shared/overlays/MultiLayerTextOverlay';
import type { DynamicImageLayer } from '../_vendor/video-components/shared/overlays/MultiLayerImageOverlay';
import type { DynamicSvgLayer } from '../_vendor/video-components/shared/overlays/MultiLayerSvgOverlay';
import type { DynamicEffectLayer } from '../_vendor/video-components/shared/overlays/MultiLayerEffectsOverlay';
import type { DynamicAdjustmentLayer } from '../_vendor/video-components/shared/overlays/MultiLayerAdjustmentOverlay';
import type { DynamicTransitionEvent } from '../_vendor/video-components/shared/overlays/MultiLayerTransitionOverlay';
import type { DynamicMaskLayer } from '../_vendor/video-components/shared/overlays/MultiLayerMaskOverlay';
import type { DynamicPatternLayer } from '../_vendor/video-components/shared/overlays/MultiLayerPatternOverlay';
import type { DynamicCalloutLayer } from '../_vendor/video-components/shared/overlays/MultiLayerCalloutOverlay';
import type { DynamicIsometricLayer } from '../_vendor/video-components/shared/overlays/IsometricPerspectiveOverlay';
import type { DynamicGaugeLayer } from '../_vendor/video-components/shared/overlays/MultiLayerGaugeOverlay';
import type { DynamicAudioVisualizerLayer } from '../_vendor/video-components/shared/overlays/MultiLayerAudioVisualizerOverlay';
import type { DynamicBackgroundLayer } from '../_vendor/video-components/shared/overlays/MultiLayerBackgroundOverlay';
import type { DynamicAudioLayer } from '../_vendor/video-components/shared/overlays/MultiLayerAudioOverlay';
import type { VirtualCameraConfig } from '../_vendor/video-components/shared/overlays/VirtualCameraLayer';
import type { VideoVisualTheme } from '../../theme/VideoVisualTheme';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';
import { getBackgroundPalette, type BackgroundColorPalette } from '../_vendor/video-components/backgrounds/BackgroundCatalog';

export const FACELESS_IMAGE_VISUALS_ENABLED = true;

export const EMPTY_LAYER_ARRAY: never[] = [];

export const MODULAR_EXPLICIT_LAYOUTS = new Set([
  'rough_notation',
  'lottie_motion',
  'code_diff',
  'three_globe',
  'map_flyover',
  'rotating_globe',
  'watercolor_map',
  'news_article_highlight',
  'spinning_text_wheel',
  'terminal_simulator',
  'browser_window',
  'line_chart_animated',
  'progress_ring_kpi',
  'soft_blur_reveal',
  'hello_zoom',
  'snap_text_reveal',
  'snap_text_highlight',
  'snap_text_swap',
  'snap_punch_lines',
  'snap_announce_title',
  'snap_spec_sweep',
  'snap_answer_highlight',
  'snap_agent_steps',
  'snap_count_grid',
  'kinetic_kit',
  'curved_roadmap',
  'scorecard_dashboard',
  'table_of_contents',
  'mission_vision',
  'circular_org_chart',
  'horizontal_shelves',
  'medical_infographic',
]);

export type DynamicMediaLayer =
  | (Omit<DynamicImageLayer, 'mediaType' | 'volume' | 'trimStartSeconds'> & {
      mediaType: 'image';
      crop?: { x: number; y: number; width: number; height: number };
    })
  | (Omit<DynamicImageLayer, 'mediaType'> & {
      mediaType: 'video';
      trimStartSeconds?: number;
      trimEndSeconds?: number;
      sourceDurationSeconds?: number;
      volume?: number;
      loop?: boolean;
      playbackRate?: number;
      crop?: { x: number; y: number; width: number; height: number };
    });

export const CreativeAssetsPlanSchema = z.object({
  aspectRatio: z.enum(['16:9', '9:16']),
  captionsEnabled: z.boolean(),
  bgmUrl: z.string().optional(),
  scenes: z.array(
    z.object({
      sceneIndex: z.number().int().nonnegative(),
      sceneNumber: z.number().int().positive().optional(),
      plan: z.record(z.string(), z.unknown()),
      sfxUrl: z.string().optional(),
    })
  ),
});

export function parseCreativeAssetsPlan(raw: unknown): CreativeAssetsVideoPlan | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const parsed = CreativeAssetsPlanSchema.safeParse(raw);
  return parsed.success ? (parsed.data as unknown as CreativeAssetsVideoPlan) : undefined;
}

export interface BaseLayer {
  id: string;
  startFrame: number;
  durationFrames: number;
  zIndex: number;
  enabled: boolean;
}

export type TimedLayer<T> = T & Partial<BaseLayer>;

export function normalizeLayerTiming<T extends Record<string, any>>(
  layers: Array<TimedLayer<T>> | undefined,
  fps = 30,
  totalFrames = 1800,
  defaultZIndex = 20
): Array<T & BaseLayer> {
  if (!Array.isArray(layers) || layers.length === 0) return [];
  const safeFps = Math.max(1, fps);
  const safeTotal = Math.max(1, totalFrames);

  return layers
    .filter((l) => Boolean(l) && l.enabled !== false)
    .map((l, idx) => {
      const startFrame = Number.isFinite(Number(l.startFrame))
        ? Math.max(0, Math.round(Number(l.startFrame)))
        : Math.max(0, Math.round(Number(l.startSeconds ?? 0) * safeFps));
      const rawDurFrames = Number.isFinite(Number(l.durationFrames))
        ? Math.round(Number(l.durationFrames))
        : Number.isFinite(Number(l.durationSeconds))
          ? Math.round(Number(l.durationSeconds) * safeFps)
          : safeTotal - startFrame;
      const durationFrames = Math.max(1, Math.min(safeTotal - startFrame, rawDurFrames));
      const zIndex = Number.isFinite(Number(l.zIndex)) ? Number(l.zIndex) : defaultZIndex + idx;

      return {
        ...l,
        id: String(l.id || `layer-${idx}`),
        startFrame,
        durationFrames,
        zIndex,
        enabled: l.enabled !== false,
      } as T & BaseLayer;
    })
    .sort((a, b) => a.zIndex - b.zIndex);
}

export interface CanonicalMediaConfig {
  type: 'audio' | 'video';
  url: string;
  trimStartSeconds?: number;
  sourceDurationSeconds?: number;
  hasSourceAudio?: boolean;
}

export interface CanonicalBackgroundMusicConfig {
  url: string;
  volume?: number;
  enabled?: boolean;
}

export interface FacelessLongVideoProps {
  creatorHandle?: string;
  watermark?: boolean;
  /** Canonical primary narration/media source (authoritative) */
  media?: CanonicalMediaConfig;
  /** Canonical background music source (authoritative) */
  backgroundMusic?: CanonicalBackgroundMusicConfig;
  /** @deprecated Use `media` instead (kept for migration compatibility) */
  mediaSrc?: string;
  /** @deprecated Use `media` instead */
  audioSrc?: string;
  /** @deprecated Use `backgroundMusic.url` instead */
  musicUrl?: string;
  /** @deprecated Use `backgroundMusic.url` instead */
  musicSrc?: string;
  /** @deprecated Use `backgroundMusic.volume` instead */
  musicVolume?: number;
  subjectCutoutSrc?: string;
  enable3DTextBehindSubject?: boolean;
  showCaptions?: boolean;
  captions?: CaptionChunk[];
  subtitleChunks?: CaptionChunk[];
  durationSeconds?: number;
  mediaTrimStartSeconds?: number;
  sourceAudioVolume?: number;
  hasSourceAudio?: boolean;
  title?: string;
  backgroundTheme?: string;
  customBgUrl?: string;
  aspectRatio?: '16:9';
  creativeAssetsPlan?: CreativeAssetsVideoPlan;
  sfxEvents?: Array<{
    id: string;
    sfxType: string;
    startFrame: number;
    durationFrames?: number;
    durationSeconds?: number;
    volume: number;
    sfxUrl: string;
  }>;
  enableSfx?: boolean;
  facelessEnableSfx?: boolean;
  mediaType?: 'audio' | 'video';
  audioUrl?: string;
  bgmUrl?: string;
  bgmVolume?: number;
  mediaUrl?: string;
  renderWindowSeconds?: number;
  sourceDurationSeconds?: number;
  chapterEvents?: ChapterCardEvent[];
  stickerEvents?: StickerEvent[];
  enableKineticEmojis?: boolean;
  emojiEvents?: KineticEmojiEvent[];
  textLayers?: Array<TimedLayer<DynamicTextLayer>>;
  imageLayers?: Array<TimedLayer<DynamicImageLayer>>;
  mediaLayers?: Array<TimedLayer<DynamicMediaLayer | DynamicImageLayer>>;
  svgLayers?: Array<TimedLayer<DynamicSvgLayer>>;
  backgroundLayers?: Array<TimedLayer<DynamicBackgroundLayer>>;
  audioLayers?: Array<TimedLayer<DynamicAudioLayer>>;
  effectsLayers?: Array<TimedLayer<DynamicEffectLayer>>;
  adjustmentLayers?: Array<TimedLayer<DynamicAdjustmentLayer>>;
  transitionEvents?: DynamicTransitionEvent[];
  maskLayers?: Array<TimedLayer<DynamicMaskLayer>>;
  patternLayers?: Array<TimedLayer<DynamicPatternLayer>>;
  calloutLayers?: Array<TimedLayer<DynamicCalloutLayer>>;
  isometricLayers?: Array<TimedLayer<DynamicIsometricLayer>>;
  gaugeLayers?: Array<TimedLayer<DynamicGaugeLayer>>;
  audioVisualizerLayers?: Array<TimedLayer<DynamicAudioVisualizerLayer>>;
  cameraConfig?: VirtualCameraConfig;
  visualTheme?: string | Partial<VideoVisualTheme>;
  fontFamily?: string;
  headingFont?: string;
  subheadingFont?: string;
  typographyFont?: string;
  accentFont?: string;
  canvasTexture?: 'solid' | 'dot-grid' | 'square-grid' | 'vignette' | 'paper' | (string & {});
  enableAmbientParticles?: boolean;
  enableFilmGrain?: boolean;
  filmGrainIntensity?: number;
  motionBlurShutterAngle?: number;
  renderQualityMode?: 'draft' | 'final';
  brandColorLock?: {
    enabled?: boolean;
    primaryBgHex?: string;
    secondarySurfaceHex?: string;
    accentHex?: string;
  };
  duckingDb?: number;
  sceneTransitionStyle?:
  | 'crossfade'
  | 'slide-push'
  | 'zoom-whip'
  | 'hard-cut'
  | 'jump-cut'
  | 'match-cut'
  | 'action-cut'
  | 'cross-cut'
  | 'smash-cut'
  | 'whip-pan'
  | 'zoom-through'
  | 'flash-cut'
  | 'glitch-cut'
  | 'blur-dissolve'
  | 'iris-circle'
  | (string & {});
  subtitleStyle?: string;
  autoDucking?: boolean;
  pacingStyle?: 'clean' | 'cinematic' | 'documentary' | 'dynamic';
  captionThemeId?: string;
  captionAnimationStyle?: 'mrbeast' | 'handwriting' | 'bouncy' | 'smooth' | 'capsule' | 'stacy-pill' | 'decodingyt' | 'marker' | 'highlighter' | (string & {});
  captionPosition?: 'bottom' | 'center' | 'top';
  templateConfig?: {
    stickerPackId?: string;
    captionThemeId?: string;
    lowerThirdId?: string;
  };
  brollUrls?: Record<number, string> | string[];
  mediaAssets?: Array<{
    id: string;
    type: 'image' | 'video' | 'screenshot';
    url: string;
    startSeconds?: number;
    endSeconds?: number;
    caption?: string;
  }>;
  assetTimeline?: Record<number, { type: string; url: string }>;
  sceneBlueprint?: SceneBlueprintItem[];
}

export function resolveCanonicalMediaConfig(props: FacelessLongVideoProps): {
  media: CanonicalMediaConfig;
  backgroundMusic: CanonicalBackgroundMusicConfig;
} {
  const legacyCandidateMedia = props.mediaSrc || props.mediaUrl || '';
  const legacyInferredVideo = /\.(mp4|mov|webm|m4v)(\?.*)?$/i.test(legacyCandidateMedia);
  const legacyAudio = props.audioSrc || props.audioUrl || '';

  const canonicalMedia: CanonicalMediaConfig = props.media?.url
    ? {
        type: props.media.type === 'video' ? 'video' : 'audio',
        url: props.media.url,
        trimStartSeconds: props.media.trimStartSeconds ?? props.mediaTrimStartSeconds ?? 0,
        sourceDurationSeconds: props.media.sourceDurationSeconds ?? props.sourceDurationSeconds,
        hasSourceAudio: props.media.hasSourceAudio ?? props.hasSourceAudio,
      }
    : {
        type:
          props.mediaType === 'video' || (legacyInferredVideo && !legacyAudio)
            ? 'video'
            : 'audio',
        url: legacyCandidateMedia || legacyAudio,
        trimStartSeconds: props.mediaTrimStartSeconds ?? 0,
        sourceDurationSeconds: props.sourceDurationSeconds,
        hasSourceAudio: props.hasSourceAudio,
      };

  const legacyMusicEnabled =
    (props as any).bgmEnabled !== false && (props as any).musicEnabled !== false;
  const legacyMusicUrl = props.musicUrl || props.musicSrc || props.bgmUrl || '';
  const legacyMusicVol =
    typeof props.bgmVolume === 'number'
      ? props.bgmVolume
      : typeof props.musicVolume === 'number'
        ? props.musicVolume
        : 0.12;

  const canonicalMusic: CanonicalBackgroundMusicConfig = props.backgroundMusic
    ? {
        url: props.backgroundMusic.url || '',
        volume: props.backgroundMusic.volume ?? legacyMusicVol,
        enabled: props.backgroundMusic.enabled !== false && legacyMusicEnabled,
      }
    : {
        url: legacyMusicEnabled ? legacyMusicUrl : 'none',
        volume: legacyMusicVol,
        enabled: legacyMusicEnabled,
      };

  return { media: canonicalMedia, backgroundMusic: canonicalMusic };
}

export function resolveFacelessPalette(
  activeBackgroundTheme: string,
  brandColorLock?: FacelessLongVideoProps['brandColorLock']
): BackgroundColorPalette {
  const base = getBackgroundPalette(activeBackgroundTheme);
  if (!brandColorLock?.enabled) return base;
  const isHex = (v?: string) => typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v.trim());
  const bgHex = isHex(brandColorLock.primaryBgHex) ? brandColorLock.primaryBgHex!.trim().toUpperCase() : base.bg;
  const surfaceHex = isHex(brandColorLock.secondarySurfaceHex)
    ? brandColorLock.secondarySurfaceHex!.trim().toUpperCase()
    : base.cardBg;
  const accentHex = isHex(brandColorLock.accentHex) ? brandColorLock.accentHex!.trim().toUpperCase() : base.accent;
  const r = parseInt(bgHex.slice(1, 3), 16) / 255;
  const g = parseInt(bgHex.slice(3, 5), 16) / 255;
  const b = parseInt(bgHex.slice(5, 7), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const isDarkLocked = lum < 0.45;
  return {
    ...base,
    isDark: isDarkLocked,
    bg: bgHex,
    cardBg: surfaceHex,
    accent: accentHex,
    accentSecondary: accentHex,
    textPrimary: isDarkLocked ? '#F8FAFC' : '#0F172A',
    textSecondary: isDarkLocked ? '#CBD5E1' : '#475569',
  };
}

