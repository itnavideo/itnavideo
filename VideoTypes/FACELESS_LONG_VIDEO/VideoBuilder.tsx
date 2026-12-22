import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  continueRender,
  delayRender,
  Img,
  Loop,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { VideoCaptions, splitCaptionChunksToShortPills, type CaptionChunk } from '@/video-components/captions/videocaptions';
import { FilmGrainEffect, PaperTextureOverlay } from '@/video-components/animations/videoeffects';
import { UniversalLowerThird, type ChapterCardEvent } from '@/video-components/shared/overlays/UniversalLowerThird';
import { UniversalStickerLayer, type StickerEvent } from '@/video-components/shared/overlays/UniversalStickerLayer';
import { VectorDrawingIcon } from '@/video-components/shared/graphics/VectorDrawingIcon';
import { AudioWaveformProgress } from '@/video-components/shared/graphics/AudioWaveformProgress';
import { MapFlyover } from '@/video-components/shared/graphics/MapFlyover';
import { RotatingGlobe } from '@/video-components/shared/graphics/RotatingGlobe';
import { WatercolorMap } from '@/video-components/shared/graphics/WatercolorMap';
import { NewsArticleHighlight } from '@/video-components/shared/graphics/NewsArticleHighlight';
import { SpinningTextWheel } from '@/video-components/shared/graphics/SpinningTextWheel';
import {
  AnimatedLineChart,
  BrowserWindowFrame,
  ProgressRingKPI,
  SoftBlurReveal,
  TerminalSimulator,
} from '@/video-components/shared/graphics/RemocnPack';
import { HelloZoom } from '../../components/snap-cn/hello-zoom';
import { TextReveal } from '../../components/snap-cn/text-reveal';
import { TextHighlight } from '../../components/snap-cn/text-highlight';
import { TextSwap } from '../../components/snap-cn/text-swap';
import { PunchLines } from '../../components/snap-cn/punch-lines';
import { AnnounceTitle } from '../../components/snap-cn/announce-title';
import { SpecSweep } from '../../components/snap-cn/spec-sweep';
import { AnswerHighlight } from '../../components/snap-cn/answer-highlight';
import { AgentSteps } from '../../components/snap-cn/agent-steps';
import { CountGrid } from '../../components/snap-cn/count-grid';
import { SnapCnUIProvider } from '../../lib/snap-cn-ui';
import { KineticEmojiLayer, type KineticEmojiEvent } from '@/video-components/shared/overlays/KineticEmojiLayer';
import { MultiLayerTextOverlay, type DynamicTextLayer } from '@/video-components/shared/overlays/MultiLayerTextOverlay';
import { MultiLayerImageOverlay, type DynamicImageLayer } from '@/video-components/shared/overlays/MultiLayerImageOverlay';
import { MultiLayerSvgOverlay, type DynamicSvgLayer } from '@/video-components/shared/overlays/MultiLayerSvgOverlay';
import { MultiLayerEffectsOverlay, type DynamicEffectLayer } from '@/video-components/shared/overlays/MultiLayerEffectsOverlay';
import { MultiLayerAdjustmentOverlay, type DynamicAdjustmentLayer } from '@/video-components/shared/overlays/MultiLayerAdjustmentOverlay';
import { MultiLayerTransitionOverlay, type DynamicTransitionEvent } from '@/video-components/shared/overlays/MultiLayerTransitionOverlay';
import { MultiLayerMaskOverlay, type DynamicMaskLayer } from '@/video-components/shared/overlays/MultiLayerMaskOverlay';
import { MultiLayerPatternOverlay, type DynamicPatternLayer } from '@/video-components/shared/overlays/MultiLayerPatternOverlay';
import { MultiLayerCalloutOverlay, type DynamicCalloutLayer } from '@/video-components/shared/overlays/MultiLayerCalloutOverlay';
import { IsometricPerspectiveOverlay, type DynamicIsometricLayer } from '@/video-components/shared/overlays/IsometricPerspectiveOverlay';
import { MultiLayerGaugeOverlay, type DynamicGaugeLayer } from '@/video-components/shared/overlays/MultiLayerGaugeOverlay';
import { MultiLayerAudioVisualizerOverlay, type DynamicAudioVisualizerLayer } from '@/video-components/shared/overlays/MultiLayerAudioVisualizerOverlay';
import { MultiLayerBackgroundOverlay, type DynamicBackgroundLayer } from '@/video-components/shared/overlays/MultiLayerBackgroundOverlay';
import { MultiLayerAudioOverlay, type DynamicAudioLayer } from '@/video-components/shared/overlays/MultiLayerAudioOverlay';
import { detectIntentionalSilenceWindows } from '@/services/ai/sfxEngine';
import { VirtualCameraLayer, type VirtualCameraConfig } from '@/video-components/shared/overlays/VirtualCameraLayer';
import { VideoVisualThemeProvider, type VideoVisualTheme } from '../theme/VideoVisualTheme';
import { DEFAULT_SHUTTER_ANGLE_DEGREES, MOTION_CURVES, computeShutterBlurPx } from '@/video-components/16x9/designSystem';
import { CanvasGraphicsLayer } from '@/video-components/shared/layers/CanvasGraphicsLayer';
import { CreativeSceneRenderer, canRenderCreativePlan } from '@/video-components';
import type { CreativeAssetsVideoPlan } from '../../services/ai/visualLibraryBridge';
import { DEFAULT_FPS, secondsToFrames } from '../constants';
import type { SceneBlueprintItem } from '../../services/ai/sceneBlueprintTypes';
import { safeResolveMediaSrc, isValidMediaUrl, isVideoMedia as isVideoFile } from '../utils/safeMedia';
import { toDisplayText, toDisplayTextArray, stripLeadingStepLabel } from '@/lib/utils/toDisplayText';

import { Background } from '@/video-components/backgrounds/Background';
import { getBackgroundPalette, type BackgroundColorPalette } from '@/video-components/backgrounds/BackgroundCatalog';
import { HookScene } from '@/video-components/scenes/HookScene';
import { HookTypographyScene } from '@/video-components/scenes/HookTypographyScene';
import { OutroScene } from '@/video-components/scenes/OutroScene';
import { TypographyScene } from '@/video-components/scenes/TypographyScene';
import { SplitScreenLayout } from '@/video-components/16x9/components/SplitScreenLayout';
import { StatScene } from '@/video-components/scenes/StatScene';
import { NumberedTitle } from '@/video-components/components/NumberedTitle';
import { LowerThird } from '@/video-components/components/LowerThird';
import { StatCounter } from '@/video-components/components/StatCounter';
import { StepList } from '@/video-components/components/StepList';
import { Comparison } from '@/video-components/components/Comparison';
import { QuoteCard } from '@/video-components/components/QuoteCard';
import { ImageTextScene } from '@/video-components/scenes/ImageTextScene';
import { ComparisonScene } from '@/video-components/scenes/ComparisonScene';
import { QuoteScene } from '@/video-components/scenes/QuoteScene';
import { ScreenshotScene } from '@/video-components/scenes/ScreenshotScene';
import { ConclusionScene } from '@/video-components/scenes/ConclusionScene';
import { ListScene } from '@/video-components/scenes/ListScene';
import { ChartScene } from '@/video-components/scenes/ChartScene';
import { FullBleedVisualScene } from '@/video-components/scenes/FullBleedVisualScene';
import { FacelessGraphicScene } from '@/video-components/scenes/FacelessGraphicScene';
import { ChapterTitleScene } from '@/video-components/scenes/ChapterTitleScene';
import { CardConceptScene } from '@/video-components/scenes/CardConceptScene';
import { EcosystemScene } from '@/video-components/scenes/EcosystemScene';
import { RoadmapScene } from '@/video-components/scenes/RoadmapScene';
import { WorkflowScene } from '@/video-components/scenes/WorkflowScene';
import { GoalTargetScene } from '@/video-components/scenes/GoalTargetScene';
import { PromptWindowScene } from '@/video-components/scenes/PromptWindowScene';
import { CalendarGridScene } from '@/video-components/scenes/CalendarGridScene';
import { MilestoneLadderScene } from '@/video-components/scenes/MilestoneLadderScene';
import { ScriptBubbleScene } from '@/video-components/scenes/ScriptBubbleScene';
import { DrawingStoryScene } from '@/video-components/scenes/DrawingStoryScene';
import { HorizontalProcessStepsScene } from '@/video-components/scenes/HorizontalProcessStepsScene';
import { StoryCharacterDeskScene } from '@/video-components/scenes/StoryCharacterDeskScene';
import { ProductMockupFlowScene } from '@/video-components/scenes/ProductMockupFlowScene';
import { BeforeAfterTransformationScene } from '@/video-components/scenes/BeforeAfterTransformationScene';
import { CreatorCelebrationScene } from '@/video-components/scenes/CreatorCelebrationScene';
import { InfographicScene } from '@/video-components/scenes/InfographicScene';
import { RoughNotationScene } from '@/video-components/scenes/RoughNotationScene';
import { LottieScene } from '@/video-components/scenes/LottieScene';
import { AnimatedCodeDiffScene } from '@/video-components/scenes/AnimatedCodeDiffScene';
import { ThreeGlobeScene } from '@/video-components/scenes/ThreeGlobeScene';
import { MapFlyoverScene } from '@/video-components/scenes/MapFlyoverScene';
import { KineticKitScene } from '@/video-components/scenes/KineticKitScene';
import { FACELESS_DESIGN_TOKENS } from '@/video-components/16x9/facelessTokens';
import { BrandWatermark } from '../components/BrandWatermark';
import { loadGoogleFontStylesheet, resolveCreativeFontStack } from '@/video-components/fonts/fontCatalog';
import { DynamicLibraryHost } from '../components/DynamicLibraryHost';
import {
  GithubRemotionCaption,
  isGithubRemotionCaptionStyle,
} from '../captions/github-remotion-styles/GithubRemotionCaption';
// These components are used inside SceneGenerator (fallback path only).
// Primary rendering goes through Creative Assets — these remain for backward compatibility.
import { AdaptiveCard } from '@/video-components/shared/graphics/AdaptiveCard';
import { TypingSearchBar } from '@/video-components/shared/graphics/MockupFrames';
import { AnimatedBarChart, DonutBreakdown } from '@/video-components/shared/graphics/DataCharts';
import { StickyNoteCard, NumberedStepsCard } from '@/video-components/shared/graphics/EditorialCards';
import { SocialPostMockup, ChatConversation } from '@/video-components/shared/graphics/StorytellingFrames';
import {
  IPhoneNotificationCard,
  VsBattleCard,
  MetricGrowthPill,
  NewspaperHeadlineCard,
  StampBadge,
  VerticalRoadmapDiagram,
  SupportingNoteCard,
} from '@/video-components/shared/graphics/ViralMotionCards';

// Reusable image visuals and transparent PNGs enabled
const FACELESS_IMAGE_VISUALS_ENABLED = true;

export interface FacelessLongVideoProps {
  creatorHandle?: string;
  watermark?: boolean;
  mediaSrc?: string;
  audioSrc?: string;
  musicUrl?: string;
  musicSrc?: string;
  musicVolume?: number;
  subjectCutoutSrc?: string;
  enable3DTextBehindSubject?: boolean;
  showCaptions?: boolean;
  captions?: CaptionChunk[];
  subtitleChunks?: CaptionChunk[];
  durationSeconds?: number;
  mediaTrimStartSeconds?: number;
  sourceAudioVolume?: number;
  title?: string;
  backgroundTheme?: string;
  customBgUrl?: string;
  aspectRatio?: '9:16' | '16:9';
  creativeAssetsPlan?: CreativeAssetsVideoPlan;
  sfxEvents?: Array<{
    id: string;
    sfxType: string;
    startFrame: number;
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
  textLayers?: DynamicTextLayer[];
  imageLayers?: DynamicImageLayer[];
  mediaLayers?: DynamicImageLayer[];
  svgLayers?: DynamicSvgLayer[];
  backgroundLayers?: DynamicBackgroundLayer[];
  audioLayers?: DynamicAudioLayer[];
  effectsLayers?: DynamicEffectLayer[];
  adjustmentLayers?: DynamicAdjustmentLayer[];
  transitionEvents?: DynamicTransitionEvent[];
  maskLayers?: DynamicMaskLayer[];
  patternLayers?: DynamicPatternLayer[];
  calloutLayers?: DynamicCalloutLayer[];
  isometricLayers?: DynamicIsometricLayer[];
  gaugeLayers?: DynamicGaugeLayer[];
  audioVisualizerLayers?: DynamicAudioVisualizerLayer[];
  cameraConfig?: VirtualCameraConfig;
  visualTheme?: string | Partial<VideoVisualTheme>;
  fontFamily?: string;
  headingFont?: string;
  subheadingFont?: string;
  typographyFont?: string;
  accentFont?: string;
  canvasTexture?: 'solid' | 'dot-grid' | 'square-grid' | 'vignette' | 'paper' | (string & {});
  /** Camera shutter angle in degrees for motion blur (default 180° cinema shutter) */
  motionBlurShutterAngle?: number;
  /** Draft mode skips heavy SVG turbulence & blur shaders for fast preview renders */
  renderQualityMode?: 'draft' | 'final';
  /** Cohesive Brand Color Lock (60-30-10 exact hex codes) */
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

const isAudioFile = (src?: string) => {
  if (!src) return false;
  return /\.(mp3|wav|m4a|aac|ogg|flac)(\?.*)?$/i.test(src) || src.includes('/audio/');
};

const MODULAR_EXPLICIT_LAYOUTS = new Set([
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

const EMPTY_LAYER_ARRAY: never[] = [];

export function FacelessLongVideoTemplate(props: FacelessLongVideoProps) {
  const {
    mediaSrc = '',
    audioSrc = '',
    audioUrl = '',
    mediaUrl = '',
    mediaType = 'audio',
    subjectCutoutSrc = '',
    enable3DTextBehindSubject = false,
    captions = [],
    subtitleChunks = [],
    durationSeconds = 60,
    mediaTrimStartSeconds = 0,
    sourceAudioVolume = 1.0,
    title = '',
    creatorHandle = '',
    watermark = false,
    creativeAssetsPlan,
    backgroundTheme = 'solid-white',
    customBgUrl = '',
    sfxEvents = [],
    enableSfx = true,
    facelessEnableSfx = true,
    chapterEvents = [],
    stickerEvents = [],
    enableKineticEmojis = false,
    emojiEvents = [],
    textLayers = [],
    imageLayers = [],
    mediaLayers = [],
    svgLayers = [],
    backgroundLayers = [],
    audioLayers = [],
    effectsLayers = [],
    adjustmentLayers = [],
    transitionEvents = [],
    maskLayers = [],
    patternLayers = [],
    calloutLayers = [],
    isometricLayers = [],
    gaugeLayers = [],
    audioVisualizerLayers = [],
    cameraConfig,
    visualTheme = 'modern-saas',
    fontFamily,
    headingFont: rawHeadingFont = 'Montserrat, sans-serif',
    subheadingFont: rawSubheadingFont = 'Montserrat',
    typographyFont: rawTypographyFont = 'Montserrat, sans-serif',
    accentFont = 'Caveat',
    canvasTexture = 'solid',
    motionBlurShutterAngle: rawMotionBlurShutterAngle = DEFAULT_SHUTTER_ANGLE_DEGREES,
    renderQualityMode = 'final',
    brandColorLock,
    duckingDb = -14,
    sceneTransitionStyle = 'crossfade',
    pacingStyle = 'cinematic',
    templateConfig = {
      captionThemeId: 'bold_yellow',
      lowerThirdId: 'tech_modern',
      stickerPackId: 'none',
    },
    brollUrls = [],
    mediaAssets = [],
    assetTimeline = {},
    sceneBlueprint = [],
    showCaptions = true,
  } = props;

  const isDraftMode = renderQualityMode === 'draft';
  const motionBlurShutterAngle = isDraftMode ? 0 : rawMotionBlurShutterAngle;

  // Strict 2-Font Typography Rule: 1 Heading Font + 1 Body Font (accent & subheadings reuse headingFont)
  const headingFont = resolveCreativeFontStack(fontFamily || rawHeadingFont, 'display');
  const typographyFont = resolveCreativeFontStack(rawTypographyFont || fontFamily, 'body');
  const subheadingFont = headingFont;
  const resolvedAccentFont = headingFont;
  const isCinematicMood = pacingStyle === 'cinematic' || pacingStyle === 'documentary';
  const headingKerning = isCinematicMood ? '0.015em' : '-0.03em';
  const bodyKerning = isCinematicMood ? '0.01em' : '-0.01em';

  const [fontRenderHandle] = React.useState(() =>
    typeof window === 'undefined' ? null : delayRender('Loading selected Faceless fonts')
  );

  React.useEffect(() => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (fontRenderHandle !== null) {
        try {
          continueRender(fontRenderHandle);
        } catch { }
      }
    };
    const fontFamilies = [...new Set([headingFont, subheadingFont, typographyFont, resolvedAccentFont, 'Noto Sans Devanagari']
      .map((value) => String(value || '').split(',')[0].trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean))];

    Promise.all(fontFamilies.map(async (family) => {
      try {
        await loadGoogleFontStylesheet(family);
      } catch { }

      if (typeof document !== 'undefined' && document.fonts?.ready) {
        try {
          await Promise.race([
            document.fonts.ready,
            new Promise<void>((resolve) => setTimeout(resolve, 1500)),
          ]);
        } catch { }
      }
    }))
      .then(finish)
      .catch((error) => {
        console.warn('[FACELESS_FONT_LOAD]', error);
        finish();
      });

    return finish;
  }, [fontRenderHandle, headingFont, subheadingFont, typographyFont, resolvedAccentFont]);
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const isVertical = height > width;
  const frame = useCurrentFrame();

  const rawAudio =
    audioSrc ||
    audioUrl ||
    (mediaType === 'audio' || isAudioFile(mediaSrc || mediaUrl) ? mediaSrc || mediaUrl : '');
  const rawVideo =
    mediaType !== 'audio' && !isAudioFile(mediaSrc || mediaUrl) && isVideoFile(mediaSrc || mediaUrl)
      ? mediaSrc || mediaUrl
      : '';

  const resolvedMediaSrc = safeResolveMediaSrc(rawVideo);
  const resolvedAudioSrc = safeResolveMediaSrc(rawAudio);
  const resolvedCutoutSrc = safeResolveMediaSrc(subjectCutoutSrc);

  const hasBackgroundVideo = Boolean(resolvedMediaSrc && isVideoFile(rawVideo));
  const hasSubjectCutout = Boolean(enable3DTextBehindSubject && resolvedCutoutSrc);

  const usableCaptions = React.useMemo(
    () => (captions || []).filter((c) => c && String(c.text || '').trim() && Number.isFinite(Number(c.start)) && Number.isFinite(Number(c.end)) && Number(c.end) > Number(c.start)),
    [captions]
  );
  const usableSubtitleChunks = React.useMemo(
    () => (subtitleChunks || []).filter((c) => c && String(c.text || '').trim() && Number.isFinite(Number(c.start)) && Number.isFinite(Number(c.end)) && Number(c.end) > Number(c.start)),
    [subtitleChunks]
  );
  const rawActiveCaptions =
    showCaptions === false
      ? []
      : usableCaptions.length >= usableSubtitleChunks.length && usableCaptions.length > 0
        ? usableCaptions
        : usableSubtitleChunks.length > 0
          ? usableSubtitleChunks
          : usableCaptions;
  const activeCaptions = React.useMemo(
    () =>
      splitCaptionChunksToShortPills(rawActiveCaptions, {
        maxWords: isVertical ? 5 : 7,
        maxChars: isVertical ? 32 : 44,
        minDurationSec: isVertical ? 0.95 : 1.15,
      }),
    [rawActiveCaptions, isVertical]
  );
  const currentTimeSec = frame / fps;

  // ── Dynamic Background Music Auto-Ducking Engine ──
  const isMusicEnabled = (props as any).bgmEnabled !== false && (props as any).musicEnabled !== false;
  const rawMusicUrl = props.musicUrl || props.musicSrc || props.bgmUrl || '';
  const musicTrackUrl = isMusicEnabled ? rawMusicUrl : 'none';
  const resolvedMusicSrc = !isMusicEnabled || musicTrackUrl === 'none' || !musicTrackUrl
    ? ''
    : safeResolveMediaSrc(musicTrackUrl, isVertical ? '9:16' : '16:9');

  // Merged speech intervals independent of showCaptions (prevents ducking from turning off when captions are hidden)
  const mergedSpeechIntervals = React.useMemo(() => {
    const rawSource =
      usableCaptions.length > 0
        ? usableCaptions
        : usableSubtitleChunks.length > 0
          ? usableSubtitleChunks
          : (sceneBlueprint || []).map((sc) => ({
              start: Number((sc as any).originalNarrationStartSeconds ?? sc.narrationSegment?.startSeconds ?? 0),
              end: Number((sc as any).originalNarrationEndSeconds ?? sc.narrationSegment?.endSeconds ?? 0),
            }));
    const sorted = rawSource
      .map((c) => ({ start: Number(c.start), end: Number(c.end) }))
      .filter((c) => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end > c.start)
      .sort((a, b) => a.start - b.start);
    const merged: Array<{ start: number; end: number }> = [];
    for (const seg of sorted) {
      const prev = merged[merged.length - 1];
      if (prev && seg.start - prev.end < 0.8) {
        prev.end = Math.max(prev.end, seg.end);
      } else {
        merged.push({ ...seg });
      }
    }
    return merged;
  }, [usableCaptions, usableSubtitleChunks, sceneBlueprint]);

  const silenceDropWindows = React.useMemo(
    () => detectIntentionalSilenceWindows(sceneBlueprint || []),
    [sceneBlueprint]
  );

  const dynamicMusicVolume = React.useMemo(() => {
    // User configured volume level (e.g. 0.12 for 12%, 0.20 for 20%, 0.35 for 35%)
    const configuredVol = typeof props.bgmVolume === 'number'
      ? props.bgmVolume
      : (typeof props.musicVolume === 'number' ? props.musicVolume : 0.12);

    if (!isMusicEnabled || configuredVol <= 0 || !resolvedMusicSrc) return 0;
    const baseVolume = Math.min(1.0, Math.max(0.0, configuredVol));

    // Intentional silence / pause drop window (-28 dB over 0.25s ramp)
    let silenceDropFactor = 0;
    for (const w of silenceDropWindows) {
      const dist = Math.max(w.startSec - currentTimeSec, currentTimeSec - w.endSec, 0);
      const factor = 1 - Math.min(1, dist / 0.25);
      if (factor > silenceDropFactor) silenceDropFactor = factor;
    }

    if (props.autoDucking === false || mergedSpeechIntervals.length === 0) {
      return silenceDropFactor > 0
        ? baseVolume * Math.pow(10, (-28 * silenceDropFactor) / 20)
        : baseVolume;
    }

    let minDist = Infinity;
    for (const s of mergedSpeechIntervals) {
      const d = Math.max(s.start - currentTimeSec, currentTimeSec - s.end, 0);
      if (d < minDist) minDist = d;
      if (minDist === 0) break;
    }

    const clampedDuckDb = Math.min(-3, Math.max(-24, Number(duckingDb) || -8));
    const duckFactor = 1 - Math.min(1, minDist / 0.4); // 0.4s smooth ramp
    const effectiveDuckDb = Math.min(clampedDuckDb * duckFactor, -28 * silenceDropFactor);
    const fadeEnvelope = Math.max(
      0,
      Math.min(1, frame / Math.max(1, fps), (durationInFrames - 1 - frame) / Math.max(1, 2 * fps))
    );
    return fadeEnvelope * Math.max(0.045, baseVolume * Math.pow(10, effectiveDuckDb / 20));
  }, [mergedSpeechIntervals, silenceDropWindows, currentTimeSec, frame, fps, durationInFrames, props.musicVolume, props.bgmVolume, props.autoDucking, duckingDb, isMusicEnabled, resolvedMusicSrc]);

  // Collect all speech words for contextual kinetic emoji pops & kinetic typography
  const allCaptionWords = React.useMemo(() => {
    const list: Array<{ word: string; start: number; end: number }> = [];
    activeCaptions.forEach((chunk) => {
      if (Array.isArray(chunk.words) && chunk.words.length > 0) {
        list.push(...chunk.words);
      }
    });
    if (list.length === 0 && sceneBlueprint && sceneBlueprint.length > 0) {
      sceneBlueprint.forEach((sc) => {
        const seg = sc.narrationSegment;
        const sStart = Number(seg?.startSeconds ?? (seg as any)?.start ?? 0);
        const sEnd = Number(seg?.endSeconds ?? (seg as any)?.end ?? 0);
        const text = seg?.text || sc.heading || '';
        const tokens = text.split(/\s+/).filter(Boolean);
        const dur = Math.max(0.5, sEnd - sStart);
        tokens.forEach((t, i) => {
          list.push({
            word: t,
            start: sStart + (i / Math.max(1, tokens.length)) * dur,
            end: sStart + ((i + 1) / Math.max(1, tokens.length)) * dur,
          });
        });
      });
    }
    return list;
  }, [activeCaptions, sceneBlueprint]);

  const getSceneTiming = (sc: SceneBlueprintItem | undefined, idx: number) => {
    const explicitStartFrame = (sc as any)?.visualStartFrame;
    const explicitEndFrame = (sc as any)?.visualEndFrame;
    if (Number.isFinite(explicitStartFrame) && Number.isFinite(explicitEndFrame) && explicitEndFrame > explicitStartFrame) {
      const startFrame = Math.round(Number(explicitStartFrame));
      const endFrame = Math.round(Number(explicitEndFrame));
      return {
        startSec: startFrame / fps,
        endSec: endFrame / fps,
        startFrame,
        endFrame,
        totalFrames: Math.max(24, endFrame - startFrame),
      };
    }
    const startSec = Number(sc?.narrationSegment?.startSeconds ?? (sc?.narrationSegment as any)?.start ?? idx * 5);
    const fallbackEnd = startSec + Math.max(1, Number(sc?.duration || 5));
    const endSec = Number(sc?.narrationSegment?.endSeconds ?? (sc?.narrationSegment as any)?.end ?? fallbackEnd);
    const startFrame = Math.round(startSec * fps);
    const endFrame = Math.round(endSec * fps);
    return {
      startSec,
      endSec,
      startFrame,
      endFrame,
      totalFrames: Math.max(24, endFrame - startFrame),
    };
  };

  // Active Scene Selection using integer frames (matches getSceneTiming and avoids toFixed rounding drift)
  const foundSceneIdx = sceneBlueprint.findIndex((scene, idx) => {
    const timing = getSceneTiming(scene, idx);
    return frame >= timing.startFrame && frame < timing.endFrame;
  });
  const activeSceneIdx =
    foundSceneIdx >= 0
      ? foundSceneIdx
      : frame >= 0 && sceneBlueprint.length > 0
        ? Math.max(0, sceneBlueprint.length - 1)
        : 0;
  const currentScene = sceneBlueprint[activeSceneIdx] || sceneBlueprint[0];
  const prevSceneIdx = activeSceneIdx > 0 ? activeSceneIdx - 1 : -1;
  const previousScene = prevSceneIdx >= 0 ? sceneBlueprint[prevSceneIdx] : undefined;

  // Resolve legacy asset props only when the temporary image pause is lifted.
  const allBrollList = React.useMemo(() => {
    if (!brollUrls) return [];
    if (Array.isArray(brollUrls)) return brollUrls.filter(Boolean);
    if (typeof brollUrls === 'object') return Object.values(brollUrls).filter(Boolean);
    return [];
  }, [brollUrls]);

  const resolvedTextLayers = textLayers && textLayers.length > 0
    ? textLayers
    : EMPTY_LAYER_ARRAY;

  const resolvedBackgroundLayers = backgroundLayers && backgroundLayers.length > 0
    ? backgroundLayers
    : EMPTY_LAYER_ARRAY;

  const resolvedAudioLayers = audioLayers && audioLayers.length > 0
    ? audioLayers
    : EMPTY_LAYER_ARRAY;

  const resolvedSvgLayers = svgLayers && svgLayers.length > 0
    ? svgLayers
    : EMPTY_LAYER_ARRAY;

  const resolvedMediaLayers = (mediaLayers && mediaLayers.length > 0
    ? mediaLayers
    : (imageLayers && imageLayers.length > 0 ? imageLayers : EMPTY_LAYER_ARRAY));

  const speechActiveIntervals = React.useMemo(() => {
    if (activeCaptions && activeCaptions.length > 0) {
      return activeCaptions.map((c) => ({
        start: Number(c.start ?? (c as any).startSeconds ?? 0),
        end: Number(c.end ?? (c as any).endSeconds ?? 0),
      }));
    }
    return sceneBlueprint.map((sc) => ({
      start: Number(sc.narrationSegment?.startSeconds ?? 0),
      end: Number(sc.narrationSegment?.endSeconds ?? (Number(sc.narrationSegment?.startSeconds ?? 0) + (sc.duration || 5))),
    }));
  }, [activeCaptions, sceneBlueprint]);
  // Image visuals are always enabled for faceless videos.
  const currentSceneIdx = activeSceneIdx;

  // Resolve brollUrl for any scene from the brollUrls map or scene fields (picking first valid URL)
  const getSceneBrollUrl = (scene: SceneBlueprintItem | undefined, sceneIdx: number) => {
    if (!FACELESS_IMAGE_VISUALS_ENABLED) return '';
    const fromMap =
      brollUrls && typeof brollUrls === 'object' && !Array.isArray(brollUrls)
        ? (scene?.sceneNumber
            ? ((brollUrls as Record<number, string>)[scene.sceneNumber] ||
                (brollUrls as Record<string, string>)[String(scene.sceneNumber)] ||
                '')
            : '')
        : Array.isArray(brollUrls) && sceneIdx >= 0 && sceneIdx < brollUrls.length
          ? (brollUrls[sceneIdx] || '')
          : '';
    const candidates = [fromMap, scene?.assetUrl, scene?.brollUrl];
    for (const candidate of candidates) {
      if (candidate && isValidMediaUrl(candidate)) {
        return candidate;
      }
    }
    return '';
  };
  const matchedBrollUrl = getSceneBrollUrl(currentScene, currentSceneIdx);

  const resolvedCustomBgUrl = safeResolveMediaSrc(customBgUrl, isVertical ? '9:16' : '16:9');
  const hasCustomBgImage = Boolean(resolvedCustomBgUrl) && !hasBackgroundVideo;
  const activeBackgroundTheme: string =
    hasBackgroundVideo || hasCustomBgImage
      ? 'solid-black'
      : (backgroundTheme || 'solid-white');
  const palette = React.useMemo<BackgroundColorPalette>(() => {
    const base = getBackgroundPalette(activeBackgroundTheme);
    if (!brandColorLock?.enabled) return base;
    const isHex = (v?: string) => typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v.trim());
    const bgHex = isHex(brandColorLock.primaryBgHex) ? brandColorLock.primaryBgHex!.trim().toUpperCase() : base.bg;
    const surfaceHex = isHex(brandColorLock.secondarySurfaceHex)
      ? brandColorLock.secondarySurfaceHex!.trim().toUpperCase()
      : base.cardBg;
    const accentHex = isHex(brandColorLock.accentHex) ? brandColorLock.accentHex!.trim().toUpperCase() : base.accent;
    // Relative luminance check so text stays contrast-safe on locked hex background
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
  }, [activeBackgroundTheme, brandColorLock]);
  const isLightBackground = !palette.isDark;

  // ── Dynamic Scene Transition Engine (Supports all 10 studio transition styles + Dual-Scene Overlap) ──
  const activeTiming = getSceneTiming(currentScene, currentSceneIdx);
  const sceneStartFrame = activeTiming.startFrame;
  const sceneEndFrame = activeTiming.endFrame;
  const sceneTotalFrames = activeTiming.totalFrames;
  const currentFramesSinceSceneStart = Math.max(0, frame - sceneStartFrame);
  const framesUntilSceneEnd = Math.max(0, sceneEndFrame - frame);

  const normalizeTransitionKey = (raw?: string): string => {
    const norm = String(raw || '').toLowerCase().trim();
    if (!norm) return '';
    if (norm === 'hard-cut' || norm === 'cut' || norm === 'standard-cut') return 'cut';
    if (norm === 'jump-cut' || norm === 'jump_cut' || norm === 'jump') return 'jump-cut';
    if (norm === 'match-cut' || norm === 'match_cut' || norm === 'match') return 'match-cut';
    if (norm === 'action-cut' || norm === 'action_cut' || norm === 'cut-on-action') return 'action-cut';
    if (norm === 'cross-cut' || norm === 'cross_cut' || norm === 'parallel-cut') return 'cross-cut';
    if (norm === 'smash-cut' || norm === 'smash_cut' || norm === 'smash') return 'smash-cut';
    if (norm === 'slide-push' || norm === 'slide' || norm === 'wipe') return 'slide-push';
    if (norm === 'zoom-whip' || norm === 'zoom' || norm === 'zoom_blur') return 'zoom-whip';
    if (norm === 'whip-pan' || norm === 'whip' || norm === 'whip_pan') return 'whip-pan';
    if (norm === 'zoom-through') return 'zoom-through';
    if (norm === 'blur-dissolve') return 'blur-dissolve';
    if (norm === 'glitch-cut') return 'glitch-cut';
    if (norm === 'flash-cut') return 'flash-cut';
    if (norm === 'iris-circle') return 'iris-circle';
    if (norm === 'fade_to_black' || norm === 'dip_to_black') return 'fade_to_black';
    if (norm === 'crossfade' || norm === 'dissolve') return 'crossfade';
    return norm;
  };

  const TRANSITION_CYCLE = ['crossfade', 'slide-push', 'zoom-whip', 'blur-dissolve'] as const;
  const cycleTransition = TRANSITION_CYCLE[currentSceneIdx % TRANSITION_CYCLE.length];
  const normalizedStudioStyle = normalizeTransitionKey(sceneTransitionStyle);
  const rawTransitionType =
    currentSceneIdx === 0
      ? 'intro-zoom'
      : normalizedStudioStyle || normalizeTransitionKey(currentScene?.transition) || cycleTransition;
  // Clean Pacing Restraint: swap jarring glitch/flash cuts for smooth crossfades in editorial modes
  const transitionType =
    pacingStyle !== 'dynamic' && (rawTransitionType === 'glitch-cut' || rawTransitionType === 'flash-cut')
      ? 'crossfade'
      : rawTransitionType;

  const pacingMult =
    pacingStyle === 'dynamic'
      ? 0.75
      : pacingStyle === 'clean'
        ? 1.1
        : pacingStyle === 'documentary'
          ? 1.05
          : 1.0;

  const rawOverlapDuration =
    transitionType === 'cut'
      ? 0
      : transitionType === 'glitch-cut' || transitionType === 'flash-cut'
        ? Math.max(6, Math.round(9 * pacingMult))
        : Math.max(8, Math.round(14 * pacingMult));
  const prevTotalFrames = previousScene && prevSceneIdx >= 0
    ? getSceneTiming(previousScene, prevSceneIdx).totalFrames
    : 0;
  const maxSafeOverlap = Math.min(
    rawOverlapDuration,
    Math.floor(sceneTotalFrames * 0.4),
    Math.floor(prevTotalFrames * 0.4)
  );
  const transitionOverlapFrames =
    currentSceneIdx > 0 && previousScene && transitionType !== 'cut' && maxSafeOverlap >= 4
      ? maxSafeOverlap
      : 0;
  const showOutgoingTransition =
    transitionOverlapFrames > 0 && currentFramesSinceSceneStart < transitionOverlapFrames;

  const transitionPair = React.useMemo(() => {
    const f = (baseFrames: number) => Math.max(4, Math.round(baseFrames * pacingMult));
    const isLastScene = currentSceneIdx >= sceneBlueprint.length - 1;
    const outroFade =
      isLastScene && framesUntilSceneEnd < 10
        ? interpolate(framesUntilSceneEnd, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        : 1;

    const dur = Math.max(1, transitionOverlapFrames || f(12));
    const tIn = Math.min(1, currentFramesSinceSceneStart / dur);
    const outOpacityHold = interpolate(tIn, [0, 0.35, 1], [1, 0.85, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: MOTION_CURVES.easeInQuad,
    });

    if (transitionType === 'intro-zoom') {
      const scaleVal = interpolate(currentFramesSinceSceneStart, [0, f(12)], [1.08, 1.0], {
        extrapolateRight: 'clamp',
        easing: MOTION_CURVES.easeOutExpo,
      });
      const op = interpolate(currentFramesSinceSceneStart, [0, f(8)], [0, 1], {
        extrapolateRight: 'clamp',
        easing: MOTION_CURVES.easeOutExpo,
      });
      const introBlur = computeShutterBlurPx((1 - Math.min(1, currentFramesSinceSceneStart / f(12))) * 8, motionBlurShutterAngle, 5);
      return {
        incoming: { opacity: op * outroFade, transform: `scale(${scaleVal})`, filter: introBlur > 0 ? `blur(${introBlur}px)` : 'none' } as React.CSSProperties,
        outgoing: { opacity: 0 } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'cut') {
      return {
        incoming: { opacity: outroFade, transform: 'none', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: 0 } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    // Jump Cut: instant axial 112% punch-in to tighten pacing & trim dead air
    if (transitionType === 'jump-cut') {
      const jumpScale = currentSceneIdx % 2 === 1 ? 1.12 : 1.0;
      return {
        incoming: {
          opacity: outroFade,
          transform: jumpScale !== 1.0 ? `scale(${jumpScale})` : 'none',
          transformOrigin: '50% 38%',
          filter: 'none',
        } as React.CSSProperties,
        outgoing: { opacity: 0 } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    // Match Cut: links outgoing & incoming shots through shared focal scale & composition
    if (transitionType === 'match-cut') {
      const inScale = interpolate(tIn, [0, 1], [0.94, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
      const outScale = interpolate(tIn, [0, 1], [1.0, 1.08], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
      const inOp = interpolate(tIn, [0, 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      return {
        incoming: { opacity: inOp * outroFade, transform: `scale(${inScale})`, transformOrigin: '50% 38%', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `scale(${outScale})`, transformOrigin: '50% 38%', filter: 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    // Cutting on Action: transitions mid-motion so directional movement carries across the cut
    if (transitionType === 'action-cut') {
      const inY = interpolate(tIn, [0, 1], [18, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const outY = interpolate(tIn, [0, 1], [0, -18], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const inScale = interpolate(tIn, [0, 1], [1.04, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const outScale = interpolate(tIn, [0, 1], [1.0, 0.97], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const actionBlur = computeShutterBlurPx(Math.abs(inY) * 0.4, motionBlurShutterAngle, 5);
      const inOp = interpolate(tIn, [0, 0.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      return {
        incoming: { opacity: inOp * outroFade, transform: `translateY(${inY}px) scale(${inScale})`, filter: actionBlur > 0 ? `blur(${actionBlur}px)` : 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `translateY(${outY}px) scale(${outScale})`, filter: actionBlur > 0 ? `blur(${actionBlur}px)` : 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    // Cross Cut: alternates directional lateral weave to signal parallel storylines/perspectives
    if (transitionType === 'cross-cut') {
      const dir = currentSceneIdx % 2 === 0 ? 1 : -1;
      const inX = interpolate(tIn, [0, 1], [dir * 22, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const outX = interpolate(tIn, [0, 1], [0, -dir * 22], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const inOp = interpolate(tIn, [0, 0.55], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      return {
        incoming: { opacity: inOp * outroFade, transform: `translateX(${inX}%)`, filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `translateX(${outX}%)`, filter: 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    // Smash Cut: abrupt zero-fade contrast cut with 2-frame impact micro-punch
    if (transitionType === 'smash-cut') {
      const isImpactFrame = currentFramesSinceSceneStart < 3;
      const smashScale = isImpactFrame
        ? interpolate(currentFramesSinceSceneStart, [0, 3], [1.06, 1.0], { extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo })
        : 1.0;
      return {
        incoming: {
          opacity: outroFade,
          transform: smashScale !== 1.0 ? `scale(${smashScale})` : 'none',
          filter: isImpactFrame ? 'contrast(1.12)' : 'none',
        } as React.CSSProperties,
        outgoing: { opacity: 0 } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'slide-push') {
      const slideInX = interpolate(tIn, [0, 1], [34, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const slideOutX = interpolate(tIn, [0, 1], [0, -34], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const inScale = interpolate(tIn, [0, 1], [0.96, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const outScale = interpolate(tIn, [0, 1], [1, 0.94], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const inOp = interpolate(tIn, [0, 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const inShutterBlur = computeShutterBlurPx(Math.abs(slideInX) * 0.45, motionBlurShutterAngle, 8);
      const outShutterBlur = computeShutterBlurPx(Math.abs(slideOutX) * 0.45, motionBlurShutterAngle, 8);
      return {
        incoming: { opacity: inOp * outroFade, transform: `translateX(${slideInX}%) scale(${inScale})`, filter: inShutterBlur > 0 ? `blur(${inShutterBlur}px)` : 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `translateX(${slideOutX}%) scale(${outScale})`, filter: outShutterBlur > 0 ? `blur(${outShutterBlur}px)` : 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'whip-pan') {
      const whipInX = interpolate(tIn, [0, 1], [65, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const whipOutX = interpolate(tIn, [0, 1], [0, -65], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const inBlur = interpolate(tIn, [0, 0.5, 1], [14, 5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const outBlur = interpolate(tIn, [0, 0.6, 1], [0, 10, 16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const inOp = interpolate(tIn, [0, 0.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      return {
        incoming: { opacity: inOp * outroFade, transform: `translateX(${whipInX}%)`, filter: inBlur > 0.2 ? `blur(${inBlur}px)` : 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `translateX(${whipOutX}%)`, filter: outBlur > 0.2 ? `blur(${outBlur}px)` : 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'zoom-whip' || transitionType === 'zoom-through') {
      const isThrough = transitionType === 'zoom-through';
      const inScale = interpolate(tIn, [0, 1], [isThrough ? 0.80 : 1.18, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const outScale = interpolate(tIn, [0, 1], [1.0, isThrough ? 1.24 : 0.88], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const inBlur = interpolate(tIn, [0, 0.65, 1], [10, 3, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      const outBlur = interpolate(tIn, [0, 1], [0, 10], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad });
      const inOp = interpolate(tIn, [0, 0.65], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      return {
        incoming: { opacity: inOp * outroFade, transform: `scale(${inScale})`, filter: inBlur > 0.2 ? `blur(${inBlur}px)` : 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `scale(${outScale})`, filter: outBlur > 0.2 ? `blur(${outBlur}px)` : 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'blur-dissolve') {
      const inBlur = interpolate(tIn, [0, 1], [16, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
      const outBlur = interpolate(tIn, [0, 1], [0, 16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
      const inOp = interpolate(tIn, [0, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      return {
        incoming: { opacity: inOp * outroFade, transform: 'none', filter: inBlur > 0.2 ? `blur(${inBlur}px)` : 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: 'none', filter: outBlur > 0.2 ? `blur(${outBlur}px)` : 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'glitch-cut') {
      const sliceOffset = currentFramesSinceSceneStart < 4 ? (currentFramesSinceSceneStart % 2 === 0 ? 18 : -18) : 0;
      return {
        incoming: { opacity: (currentFramesSinceSceneStart < 2 ? 0 : 1) * outroFade, transform: sliceOffset ? `translateX(${sliceOffset}px)` : 'none', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: currentFramesSinceSceneStart < 4 ? 1 - tIn : 0, transform: sliceOffset ? `translateX(${-sliceOffset}px)` : 'none', filter: 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'flash-cut') {
      return {
        incoming: { opacity: interpolate(tIn, [0.25, 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo }) * outroFade, transform: 'none', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: interpolate(tIn, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad }), transform: 'none', filter: 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'iris-circle') {
      const radiusPct = interpolate(tIn, [0, 1], [0, 150], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
      return {
        incoming: { opacity: outroFade, clipPath: `circle(${radiusPct}% at 50% 50%)`, transform: 'none', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: 1 - tIn * 0.25, transform: 'none', filter: 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'fade_to_black') {
      const blackOpacity = interpolate(tIn, [0, 0.45, 1], [0.85, 0.95, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
      const op = interpolate(tIn, [0.35, 0.95], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
      return {
        incoming: { opacity: op * outroFade, transform: 'none', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: interpolate(tIn, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInQuad }), transform: 'none', filter: 'none' } as React.CSSProperties,
        isFadeToBlack: true,
        blackOverlayOpacity: blackOpacity,
      };
    }

    // Default: Smooth Crossfade with subtle cinema depth
    const dissolveOp = interpolate(tIn, [0, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeOutExpo });
    const dissolveInScale = interpolate(tIn, [0, 1], [1.03, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
    const dissolveOutScale = interpolate(tIn, [0, 1], [1.0, 0.985], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.easeInOutQuart });
    return {
      incoming: { opacity: dissolveOp * outroFade, transform: `scale(${dissolveInScale})`, filter: 'none' } as React.CSSProperties,
      outgoing: { opacity: outOpacityHold, transform: `scale(${dissolveOutScale})`, filter: 'none' } as React.CSSProperties,
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }, [transitionType, currentFramesSinceSceneStart, framesUntilSceneEnd, currentSceneIdx, sceneBlueprint.length, pacingMult, transitionOverlapFrames, motionBlurShutterAngle]);

  const resolvedTransitionEvents = React.useMemo<DynamicTransitionEvent[]>(() => {
    if (transitionEvents && transitionEvents.length > 0) return transitionEvents;
    if (transitionType === 'cut' || sceneBlueprint.length <= 1) return [];
    const overlayKind: DynamicTransitionEvent['type'] | null =
      transitionType === 'whip-pan'
        ? 'whip-pan-left'
        : transitionType === 'zoom-whip' || transitionType === 'zoom-through'
          ? 'zoom-snap'
          : transitionType === 'glitch-cut'
            ? 'glitch-cut'
            : transitionType === 'flash-cut'
              ? 'white-flash'
              : null;
    if (!overlayKind) return [];
    return sceneBlueprint.slice(1).map((sc, idx) => {
      const timing = getSceneTiming(sc, idx + 1);
      const alternatedType: DynamicTransitionEvent['type'] =
        overlayKind === 'whip-pan-left' && idx % 2 === 1 ? 'whip-pan-right' : overlayKind;
      return {
        id: `auto-tr-${idx + 1}`,
        type: alternatedType,
        triggerSeconds: timing.startSec,
        durationSeconds: 0.34,
      };
    });
  }, [transitionEvents, transitionType, sceneBlueprint, fps]);

  // Render Vox/Johnny Harris Style Modular Scene Layout
  const SceneGenerator = (
    rawScene: SceneBlueprintItem,
    framesSinceSceneStart = currentFramesSinceSceneStart,
    sceneBrollUrl = matchedBrollUrl
  ) => {
    const scene: SceneBlueprintItem = {
      ...rawScene,
      heading: toDisplayText(rawScene.heading),
      supportingText: toDisplayText(rawScene.supportingText),
      ...(rawScene.bodyText !== undefined ? { bodyText: toDisplayText(rawScene.bodyText) } : {}),
      ...(rawScene.statValue !== undefined ? { statValue: toDisplayText(rawScene.statValue) } : {}),
      ...(rawScene.statLabel !== undefined ? { statLabel: toDisplayText(rawScene.statLabel) } : {}),
      ...(rawScene.timelineSteps ? { timelineSteps: rawScene.timelineSteps.map(stripLeadingStepLabel).filter(Boolean) } : {}),
      ...(rawScene.listItems ? { listItems: rawScene.listItems.map(stripLeadingStepLabel).filter(Boolean) } : {}),
      ...(rawScene.checklistItems ? { checklistItems: rawScene.checklistItems.map(stripLeadingStepLabel).filter(Boolean) } : {}),
      ...(rawScene.chartItems
        ? { chartItems: rawScene.chartItems.map((ci) => ({ ...ci, label: toDisplayText(ci.label) })) }
        : {}),
      ...(rawScene.comparisonItems
        ? {
            comparisonItems: {
              left: toDisplayText(rawScene.comparisonItems.left),
              right: toDisplayText(rawScene.comparisonItems.right),
              ...(rawScene.comparisonItems.leftPoints
                ? { leftPoints: toDisplayTextArray(rawScene.comparisonItems.leftPoints) }
                : {}),
              ...(rawScene.comparisonItems.rightPoints
                ? { rightPoints: toDisplayTextArray(rawScene.comparisonItems.rightPoints) }
                : {}),
            },
          }
        : {}),
    };
    const rawLayout: string = typeof scene.layoutType === 'string' && scene.layoutType ? scene.layoutType : 'card_concept';
    const norm = rawLayout.toLowerCase().replace(/[^a-z0-9]/g, '');

    // Exact O(1) Layout Dictionary (no fragile substring guessing)
    const LAYOUT_ALIAS_MAP: Record<string, string> = {
      curvedroadmap: 'curved_roadmap',
      curvedroad: 'curved_roadmap',
      orgchart: 'circular_org_chart',
      circularorg: 'circular_org_chart',
      circularorgchart: 'circular_org_chart',
      radialorbit: 'circular_org_chart',
      horizontalshelves: 'horizontal_shelves',
      shelves: 'horizontal_shelves',
      tierstack: 'horizontal_shelves',
      scorecard: 'scorecard_dashboard',
      scorecarddashboard: 'scorecard_dashboard',
      kpidashboard: 'scorecard_dashboard',
      tableofcontent: 'table_of_contents',
      tableofcontents: 'table_of_contents',
      agenda: 'table_of_contents',
      toc: 'table_of_contents',
      missionvision: 'mission_vision',
      visionmission: 'mission_vision',
      medical: 'medical_infographic',
      medicalinfographic: 'medical_infographic',
      clinical: 'medical_infographic',
      vitalsmonitor: 'medical_infographic',
      roughnotation: 'rough_notation',
      handdrawn: 'rough_notation',
      rough: 'rough_notation',
      lottiemotion: 'lottie_motion',
      lottie: 'lottie_motion',
      codediff: 'code_diff',
      codeupgrade: 'code_diff',
      diff: 'code_diff',
      threeglobe: 'three_globe',
      globe3d: 'three_globe',
      globe: 'three_globe',
      mapflyover: 'map_flyover',
      routemap: 'map_flyover',
      flyover: 'map_flyover',
      kinetickit: 'kinetic_kit',
      kineticword: 'kinetic_kit',
      kinetic: 'kinetic_kit',
      statscene: 'stat_card',
      stat: 'stat_card',
      statcard: 'stat_card',
      metricpill: 'stat_card',
      comparisonscene: 'comparison',
      comparison: 'comparison',
      vsbattle: 'comparison',
      battlecard: 'comparison',
      horizontalprocess: 'horizontal_process',
      processsteps: 'horizontal_process',
      '5stepprocess': 'horizontal_process',
      numberedsteps: 'horizontal_process',
      workflowscene: 'workflow',
      workflow: 'workflow',
      pipeline: 'workflow',
      automation: 'workflow',
      roadmapscene: 'roadmap',
      roadmap: 'roadmap',
      timeline: 'roadmap',
      cardconceptscene: 'card_concept',
      cardconcept: 'card_concept',
      splitimage: 'card_concept',
      splitscreen: 'card_concept',
      listscene: 'checklist',
      checklist: 'checklist',
      iconlist: 'checklist',
      chartscene: 'data_visualization',
      datavisualization: 'data_visualization',
      chart: 'data_visualization',
      hooktypographyscene: 'hook',
      hookscene: 'hook',
      hook: 'hook',
      quotescene: 'quote',
      quote: 'quote',
      chaptertitlescene: 'chapter_title',
      chaptertitle: 'chapter_title',
      drawingstoryscene: 'drawing_story',
      drawingstory: 'drawing_story',
      typographyscene: 'big_typography',
      bigtypography: 'big_typography',
      beforeafter: 'before_after_transformation',
      beforeaftertransformation: 'before_after_transformation',
      creatorcelebration: 'creator_celebration',
      outro: 'creator_celebration',
    };
    const layout = LAYOUT_ALIAS_MAP[norm] || rawLayout;

    const stype = scene.sceneType || 'main_point';
    const aspectKey = isVertical ? '9:16' : '16:9';
    const resolvedAssetUrl = sceneBrollUrl ? safeResolveMediaSrc(sceneBrollUrl, aspectKey) : undefined;
    const sceneKey = `scene-${scene.sceneNumber || 0}`;

    // ── Autonomous Motion Graphic Library Component Overlay (1,282 Components) ──
    if (scene.overlayComponent?.componentId || layout === 'library_overlay') {
      const compId = scene.overlayComponent?.componentId;
      if (compId) {
        return (
          <DynamicLibraryHost
            key={sceneKey}
            componentId={compId}
            props={scene.overlayComponent?.props || {}}
            cinematic={scene.overlayComponent?.cinematic ?? true}
            sceneFrame={framesSinceSceneStart}
            sceneDurationFrames={Math.round((scene.duration || 5) * fps)}
            palette={palette}
            scale={scene.overlayComponent?.scale || 1.0}
            placement={scene.overlayComponent?.placement || 'center'}
          />
        );
      }
    }

    // ── High-Impact 16:9 Widescreen Narrative Archetypes (Priority Dispatch) ──
    if (layout === 'story_character_desk' || layout === 'creator_desk' || layout === 'character_desk') {
      return (
        <StoryCharacterDeskScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'horizontal_process' || layout === 'process_steps' || layout === '5_step_process') {
      return (
        <HorizontalProcessStepsScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'product_mockup_flow' || layout === 'interface_mockup' || layout === 'workflow_flow') {
      return (
        <ProductMockupFlowScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'before_after_transformation' || layout === 'transformation' || layout === 'before_after') {
      return (
        <BeforeAfterTransformationScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'outro' || layout === 'conclusion_celebration' || layout === 'creator_celebration') {
      return (
        <OutroScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
          creatorHandle={creatorHandle}
        />
      );
    }

    // ── Modern PowerPoint/Keynote-Grade Infographic Presentation Suites ──
    if (
      layout === 'curved_roadmap' ||
      layout === 'circular_org_chart' ||
      layout === 'horizontal_shelves' ||
      layout === 'scorecard_dashboard' ||
      layout === 'table_of_contents' ||
      layout === 'mission_vision' ||
      layout === 'medical_infographic' ||
      layout === 'infographic'
    ) {
      return (
        <InfographicScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    const isGenericHookLayout = !layout || layout === 'card_concept' || layout === 'vector_concept';
    if ((layout === 'hook' || (stype === 'hook' && isGenericHookLayout)) && scene.sceneNumber <= 1) {
      return (
        <HookScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    const gsapPalette: 'blue' | 'emerald' | 'sunset' | 'mono' = (() => {
      const cs = String((props as { creatorStyle?: string }).creatorStyle || props.creatorHandle || '').toLowerCase();
      if (cs.includes('ali') || cs.includes('abdaal')) return 'sunset';
      if (cs.includes('hormozi')) return 'mono';
      if (cs.includes('sara') || cs.includes('magnates')) return 'blue';
      return palette.isDark ? 'blue' : 'blue';
    })();

    if (layout === 'chapter_title' || (layout as string) === 'chapterTitle' || (stype === 'hook' && isGenericHookLayout && scene.sceneNumber > 1)) {
      if (scene.numberBadge !== undefined || scene.heading) {
        const lines = [scene.heading, scene.supportingText]
          .map((s) => String(s || '').trim())
          .filter(Boolean)
          .slice(0, 2);
        return (
          <NumberedTitle
            number={scene.numberBadge ?? scene.sceneNumber ?? 1}
            lines={lines.length > 0 ? lines : ['Chapter']}
            palette={gsapPalette}
            seed={scene.sceneNumber || 7}
            durationSec={scene.duration || 4.2}
            timeSec={framesSinceSceneStart / fps}
          />
        );
      }
      return (
        <ChapterTitleScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // Explicit drawing_story layout from Scene-by-Scene JSON
    if (
      (layout === 'drawing_story' ||
        layout === 'sketch_story' ||
        (scene as Record<string, unknown>).explanationMode === 'drawing_story' ||
        Boolean((scene as Record<string, unknown>).drawingKeyword)) &&
      !resolvedAssetUrl
    ) {
      return (
        <DrawingStoryScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // Use FacelessGraphicScene strictly for multi-point allocation / time-series growth plans
    if (
      scene.graphicPlan &&
      (scene.graphicPlan.kind === 'allocation' || scene.graphicPlan.kind === 'growth') &&
      scene.graphicPlan.items.length >= 2
    ) {
      return (
        <FacelessGraphicScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // ── Dynamic Modular Layouts (Card Concept, Split Screen, Mockups, Stats, Charts) ──
    if (layout === 'card_concept') {
      return (
        <CardConceptScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          backgroundTheme={backgroundTheme}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'vs_battle' || layout === 'comparison_battle' || layout === 'battle_card') {
      const leftTitle = scene.comparisonItems?.left || scene.heading || 'Traditional Method';
      const rightTitle = scene.comparisonItems?.right || scene.supportingText || 'AI Advantage';
      const battleAccent = (scene as any).accentColor || palette.accent || '#EA580C';
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '50px 80px', zIndex: 12, gap: '36px' }}>
          {scene.heading && (
            <div style={{ textAlign: 'center', maxWidth: '1400px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                <span style={{ width: '28px', height: '3px', backgroundColor: battleAccent, borderRadius: '2px' }} />
                <span style={{ fontFamily: headingFont, fontSize: '14px', fontWeight: 900, letterSpacing: '0.22em', textTransform: 'uppercase', color: battleAccent }}>
                  HEAD TO HEAD
                </span>
                <span style={{ width: '28px', height: '3px', backgroundColor: battleAccent, borderRadius: '2px' }} />
              </div>
              <h2 style={{ fontFamily: headingFont, fontSize: '48px', fontWeight: 900, color: palette?.isDark ? '#FFFFFF' : '#0F172A', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.15 }}>
                {scene.heading}
              </h2>
              {scene.supportingText && (
                <p style={{ fontFamily: typographyFont, fontSize: '20px', color: palette?.isDark ? '#94A3B8' : '#64748B', margin: '8px 0 0', fontWeight: 500 }}>
                  {scene.supportingText}
                </p>
              )}
            </div>
          )}
          <VsBattleCard
            leftTitle={leftTitle}
            leftSubtitle={scene.comparisonItems?.left ? scene.supportingText : undefined}
            leftStatus="loser"
            rightTitle={rightTitle}
            rightSubtitle={scene.comparisonItems?.right ? scene.narrationSegment?.text : undefined}
            rightStatus="winner"
            theme={palette?.isDark ? 'dark' : 'light'}
            orientation="horizontal"
            width={1120}
          />
        </div>
      );
    }

    if (layout === 'metric_pill' || layout === 'growth_stat' || layout === 'metric_stat') {
      const val = scene.statValue || (scene.chartValuePercent ? `+${scene.chartValuePercent}%` : '+340%');
      const lbl = scene.statLabel || scene.heading || 'Key Performance Growth';
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <MetricGrowthPill
            value={val}
            label={lbl}
            growthDelta={scene.chartValuePercent ? `+${scene.chartValuePercent}%` : '+142%'}
            isPositive={true}
            theme={palette?.isDark ? 'dark' : 'light'}
          />
        </div>
      );
    }

    if (layout === 'notification' || layout === 'iphone_alert' || layout === 'ios_notification') {
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <IPhoneNotificationCard
            title={scene.heading || 'Important Alert'}
            message={scene.supportingText || scene.narrationSegment?.text || ''}
            appName="Alert"
            appIcon="bell"
            theme={palette?.isDark ? 'dark' : 'light'}
            width={640}
          />
        </div>
      );
    }

    if (layout === 'newspaper_headline' || layout === 'breaking_news') {
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <div style={{ transform: 'scale(1.42)', transformOrigin: 'center center' }}>
            <NewspaperHeadlineCard
              headline={scene.heading || 'BREAKING INDUSTRY REPORT'}
              highlightWords={scene.highlightedWords || []}
              theme={palette?.isDark ? 'dark' : 'light'}
              width={880}
            />
          </div>
        </div>
      );
    }

    if (layout === 'stamp_badge' || layout === 'verified_badge') {
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <div style={{ fontFamily: headingFont, fontSize: '52px', fontWeight: 900, color: palette?.isDark ? '#FFFFFF' : '#0F172A', marginBottom: '32px', textAlign: 'center', maxWidth: '1000px', lineHeight: 1.2 }}>
            {scene.heading}
          </div>
          <StampBadge text={scene.supportingText || 'VERIFIED FACT'} color="#EF4444" />
        </div>
      );
    }

    if (layout === 'supporting_note' || layout === 'note_card' || layout === 'editorial_note') {
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <div style={{ transform: 'scale(1.42)', transformOrigin: 'center center' }}>
            <SupportingNoteCard
              tag={scene.categoryPill || 'CORE CONCEPT'}
              title={scene.heading}
              content={scene.supportingText || scene.narrationSegment?.text || ''}
              bullets={scene.listItems}
              author={scene.quoteAuthor}
              colorHue={scene.sceneNumber % 2 === 0 ? 'yellow' : 'cyan'}
              width={820}
            />
          </div>
        </div>
      );
    }

    if (layout === 'data_visualization') {
      if (scene.chartItems && scene.chartItems.length >= 2 && scene.chartItems.every(c => c.value > 0)) {
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '50px 80px', zIndex: 12, gap: '32px' }}>
            {scene.heading && (
              <div style={{ textAlign: 'center', maxWidth: '1400px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                  <span style={{ width: '28px', height: '3px', backgroundColor: palette.accent, borderRadius: '2px' }} />
                  <span style={{ fontFamily: headingFont, fontSize: '14px', fontWeight: 900, letterSpacing: '0.22em', textTransform: 'uppercase', color: palette.accent }}>
                    DATA INTELLIGENCE
                  </span>
                  <span style={{ width: '28px', height: '3px', backgroundColor: palette.accent, borderRadius: '2px' }} />
                </div>
                <h2 style={{ fontFamily: headingFont, fontSize: '46px', fontWeight: 900, color: palette?.isDark ? '#FFFFFF' : '#0F172A', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.15 }}>
                  {scene.heading}
                </h2>
                {scene.supportingText && (
                  <p style={{ fontFamily: typographyFont, fontSize: '20px', color: palette?.isDark ? '#94A3B8' : '#64748B', margin: '8px 0 0', fontWeight: 500 }}>
                    {scene.supportingText}
                  </p>
                )}
              </div>
            )}
            <div style={{ transform: 'scale(1.38)', transformOrigin: 'top center' }}>
              <AdaptiveCard theme={palette?.isDark ? 'dark' : 'light'} style={{ width: 840, padding: '32px 40px' }}>
                <AnimatedBarChart
                  title=""
                  items={scene.chartItems}
                  theme={palette?.isDark ? 'dark' : 'light'}
                />
              </AdaptiveCard>
            </div>
          </div>
        );
      }
      // Context-preserving fallback: Preserve text & concept via SplitScreenLayout (never full-screen stock footage)
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'donut_breakdown') {
      if (scene.donutSlices && scene.donutSlices.length >= 2 && scene.donutSlices.every(s => s.value > 0)) {
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
            <div style={{ transform: 'scale(1.75)', transformOrigin: 'center center' }}>
              <AdaptiveCard theme={palette?.isDark ? 'dark' : 'light'} style={{ width: 580 }}>
                <DonutBreakdown
                  slices={scene.donutSlices}
                  centerValue={scene.statValue || (scene.donutSlices[0] ? `${scene.donutSlices[0].value}%` : undefined)}
                  centerLabel={scene.heading}
                  theme={palette?.isDark ? 'dark' : 'light'}
                />
              </AdaptiveCard>
            </div>
          </div>
        );
      }
      // Context-preserving fallback: Preserve text & concept via SplitScreenLayout (never full-screen stock footage)
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'sticky_note') {
      const noteText = scene.supportingText || scene.narrationSegment?.text || '';
      if (!noteText.trim()) {
        return (
          <SplitScreenLayout
            scene={scene}
            mediaUrl={resolvedAssetUrl}
            headingFont={headingFont}
            bodyFont={typographyFont}
            sceneFrame={framesSinceSceneStart}
            palette={palette}
          />
        );
      }
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <div style={{ transform: 'scale(1.85)', transformOrigin: 'center center' }}>
            <StickyNoteCard
              title={scene.heading}
              text={noteText}
              colorHue="yellow"
              width={480}
            />
          </div>
        </div>
      );
    }

    if (layout === 'numbered_steps') {
      if (scene.listItems && scene.listItems.length >= 2) {
        const stepItems = scene.listItems.map((item) => ({ title: item, description: undefined }));
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 120px', zIndex: 12 }}>
            <div style={{ transform: 'scale(1.6)', transformOrigin: 'center center' }}>
              <AdaptiveCard theme={palette?.isDark ? 'dark' : 'light'} style={{ width: 680 }}>
                <NumberedStepsCard
                  title={scene.heading}
                  steps={stepItems}
                  theme={palette?.isDark ? 'dark' : 'light'}
                />
              </AdaptiveCard>
            </div>
          </div>
        );
      }
      // Fallback: If no distinct sequential steps exist, render standard ListScene or SplitScreenLayout
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'social_post') {
      const postContent = scene.supportingText || scene.narrationSegment?.text || '';
      if (!postContent.trim()) {
        return (
          <SplitScreenLayout
            scene={scene}
            mediaUrl={resolvedAssetUrl}
            headingFont={headingFont}
            bodyFont={typographyFont}
            sceneFrame={framesSinceSceneStart}
            palette={palette}
          />
        );
      }
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <div style={{ transform: 'scale(1.75)', transformOrigin: 'center center' }}>
            <SocialPostMockup
              postText={postContent}
              authorName={scene.quoteAuthor}
              theme={palette?.isDark ? 'dark' : 'light'}
              width={580}
            />
          </div>
        </div>
      );
    }

    if (layout === 'chat_dialogue') {
      if (scene.chatMessages && scene.chatMessages.length >= 2) {
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
            <div style={{ transform: 'scale(1.75)', transformOrigin: 'center center' }}>
              <ChatConversation
                messages={scene.chatMessages}
                theme={palette?.isDark ? 'dark' : 'light'}
                width={520}
              />
            </div>
          </div>
        );
      }
      // Fallback: Single message bubble or SplitScreenLayout (never fabricated dialogue)
      return (
        <ScriptBubbleScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'vector_concept') {
      return (
        <DrawingStoryScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'search_discovery') {
      const query = scene.searchQuery || scene.heading;
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', gap: '48px', zIndex: 12 }}>
          {scene.heading && (
            <h2 style={{ fontFamily: headingFont, fontSize: '52px', fontWeight: 900, color: palette?.isDark ? '#FFFFFF' : '#0F172A', margin: 0, textAlign: 'center', letterSpacing: '-0.02em' }}>
              {scene.heading}
            </h2>
          )}
          <div style={{ transform: 'scale(1.85)', transformOrigin: 'center center' }}>
            <TypingSearchBar
              title={query}
              theme={palette?.isDark ? 'dark' : 'light'}
            />
          </div>
        </div>
      );
    }

    if (layout === 'rough_notation') {
      return (
        <RoughNotationScene
          heading={scene.heading || (scene as any).title || 'Key Principle'}
          keyPhrase={(scene as any).keyTakeaway || scene.heading || (scene as any).title}
          supportingText={scene.supportingText || scene.narrationSegment?.text}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }
    if (layout === 'lottie_motion') {
      return (
        <LottieScene
          heading={scene.heading || (scene as any).title || 'Animated Concept'}
          supportingText={scene.supportingText || (scene as any).keyTakeaway || scene.narrationSegment?.text}
          lottieUrl={(scene as any).lottieUrl}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }
    if (layout === 'code_diff') {
      return (
        <AnimatedCodeDiffScene
          heading={scene.heading || (scene as any).title || 'Code Comparison'}
          filename={(scene as any).filename}
          language={(scene as any).language}
          lines={(scene as any).diffLines}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }
    if (layout === 'three_globe') {
      // Rendered via persistent WebGL host below so the GL context stays alive across scenes
      return null;
    }
    if (layout === 'hello_zoom') {
      const headingWords = String(scene.heading || 'Watch This Now').split(/\s+/).filter(Boolean);
      const leadWord = headingWords[0] || 'Hello';
      const restLine = headingWords.slice(1).join(' ') || 'world.';
      const flickerWords =
        Array.isArray(scene.highlightedWords) && scene.highlightedWords.length > 0
          ? scene.highlightedWords
          : headingWords;
      return (
        <HelloZoom
          words={flickerWords}
          lead={leadWord}
          rest={restLine}
          nextWord={scene.categoryPill || 'Next'}
          fontFamily={headingFont}
          inkColor={palette.isDark ? '#0F172A' : palette.textPrimary}
          paperColor={palette.isDark ? '#F8FAFC' : palette.bg}
        />
      );
    }

    const snapMode = palette.isDark ? 'dark' : 'light';
    const snapTheme = {
      primary: palette.accent || '#EA580C',
      background: palette.bg,
      foreground: palette.textPrimary,
    };

    if (layout === 'snap_text_reveal') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <TextReveal
            text={scene.heading || scene.narrationSegment?.text || ''}
            mode={snapMode}
            theme={snapTheme}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_text_highlight') {
      const hlTarget = (scene.highlightedWords && scene.highlightedWords[0]) || '';
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <TextHighlight
            {...({
              text: scene.heading || scene.narrationSegment?.text || '',
              highlight: hlTarget,
              mode: snapMode,
              theme: snapTheme,
            } as React.ComponentProps<typeof TextHighlight>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_text_swap') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <TextSwap
            {...({
              from: scene.heading || 'Old Way',
              to: scene.supportingText || 'New System',
              mode: snapMode,
              theme: snapTheme,
            } as unknown as React.ComponentProps<typeof TextSwap>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_punch_lines') {
      const script = [scene.heading, scene.supportingText].filter(Boolean).join('\n') || 'Key Insight';
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <PunchLines script={script} mode={snapMode} theme={snapTheme} />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_announce_title') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <AnnounceTitle
            {...({
              title: scene.heading || 'Announcement',
              subtitle: scene.supportingText,
              paperColor: palette.bg,
              titleColor: palette.textPrimary,
              voidColor: palette.accent || '#EA580C',
            } as React.ComponentProps<typeof AnnounceTitle>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_spec_sweep') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <SpecSweep
            {...({
              text: scene.heading || scene.supportingText || 'Core Specification',
              mode: snapMode,
              theme: snapTheme,
            } as React.ComponentProps<typeof SpecSweep>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_answer_highlight') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <AnswerHighlight
            {...({
              answer: scene.supportingText || scene.narrationSegment?.text || scene.heading || '',
              highlight: scene.highlightedWords?.[0] || '',
              mode: snapMode,
              theme: snapTheme,
            } as React.ComponentProps<typeof AnswerHighlight>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_agent_steps') {
      const stepsStr = Array.isArray(scene.listItems) && scene.listItems.length > 0
        ? scene.listItems.map((it) => (typeof it === 'string' ? it : String((it as { title?: string })?.title || ''))).join('\n')
        : scene.heading || 'Step 1\nStep 2\nStep 3';
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <AgentSteps steps={stepsStr} mode={snapMode} theme={snapTheme} />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_count_grid') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <CountGrid
            noun={scene.statLabel || scene.heading || 'Items'}
            to={String(Number(String(scene.statValue || '100').replace(/[^0-9]/g, '')) || 100)}
            mode={snapMode}
            theme={snapTheme}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'terminal_simulator') {
      const cmds = Array.isArray(scene.listItems) && scene.listItems.length > 0
        ? scene.listItems.map((it) => (typeof it === 'string' ? it : String((it as { title?: string })?.title || '')))
        : [scene.heading || 'echo "Ready"', scene.supportingText || '✓ Pipeline verified'].filter(Boolean);
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <TerminalSimulator commands={cmds} accentColor={palette.accent || '#10B981'} sceneFrame={framesSinceSceneStart} />
        </div>
      );
    }

    if (layout === 'browser_window') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <BrowserWindowFrame
            headline={scene.heading || 'Key Highlight'}
            subtext={scene.supportingText}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'line_chart_animated') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <AnimatedLineChart
            label={scene.heading || 'Trend'}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'progress_ring_kpi') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ProgressRingKPI
            percent={Number(scene.chartValuePercent ?? 84)}
            label={scene.heading || scene.statLabel || 'Score'}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'soft_blur_reveal') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <SoftBlurReveal
            text={scene.heading || scene.narrationSegment?.text || ''}
            fontFamily={headingFont}
            color={palette.textPrimary}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'spinning_text_wheel') {
      const wheelItems =
        Array.isArray(scene.listItems) && scene.listItems.length >= 2
          ? scene.listItems.map((it) => (typeof it === 'string' ? it : String((it as { title?: string })?.title || '')))
          : [scene.heading || 'Focus', ...(scene.highlightedWords || []), 'Clarity', 'Speed', 'Craft'].filter(Boolean);
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '20px',
          }}
        >
          <SpinningTextWheel
            items={wheelItems}
            accentColor={palette.accent || '#EA580C'}
            textColor={palette.textPrimary}
            fontFamily={headingFont}
            fontSize={isVertical ? 54 : 68}
            width={isVertical ? 760 : 960}
            height={240}
            sceneFrame={framesSinceSceneStart}
          />
          {scene.supportingText && (
            <div
              style={{
                fontFamily: typographyFont,
                fontSize: isVertical ? '26px' : '28px',
                color: palette.textSecondary,
                textAlign: 'center',
                maxWidth: '72%',
              }}
            >
              {scene.supportingText}
            </div>
          )}
        </div>
      );
    }

    if (layout === 'news_article_highlight') {
      return (
        <NewsArticleHighlight
          category={scene.categoryPill || 'EDITORIAL BRIEF'}
          headline={scene.heading || scene.narrationSegment?.text || 'Key Story'}
          summary={scene.supportingText}
          highlightedWords={scene.highlightedWords}
          accentColor={palette.accent || '#A0432D'}
          highlightColor={palette.highlightBg || 'rgba(255, 224, 76, 0.62)'}
          headingFont={headingFont}
          isDark={palette.isDark}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'watercolor_map') {
      const mapCfg = (scene as {
        mapFlyover?: {
          origin?: [number, number];
          destination?: [number, number];
          originLabel?: string;
          destinationLabel?: string;
        };
      })?.mapFlyover;
      return (
        <WatercolorMap
          origin={mapCfg?.origin}
          destination={mapCfg?.destination}
          originLabel={mapCfg?.originLabel || scene.heading || 'Origin'}
          destinationLabel={mapCfg?.destinationLabel || scene.supportingText || 'Destination'}
          routeColor={palette.accent || '#EA580C'}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'rotating_globe') {
      const globeCfg = (scene as {
        globeConfig?: { speed?: number; initialLongitude?: number; shadingIntensity?: number };
      })?.globeConfig;
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '24px',
          }}
        >
          <RotatingGlobe
            speed={globeCfg?.speed ?? 1}
            initialLongitude={globeCfg?.initialLongitude ?? -20}
            shadingIntensity={globeCfg?.shadingIntensity ?? 0.75}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            size={isVertical ? 460 : 520}
            sceneFrame={framesSinceSceneStart}
          />
          {scene.heading && (
            <div
              style={{
                fontFamily: headingFont,
                fontSize: isVertical ? '48px' : '54px',
                fontWeight: 800,
                color: palette.textPrimary,
                textAlign: 'center',
                maxWidth: '80%',
              }}
            >
              {scene.heading}
            </div>
          )}
        </div>
      );
    }

    if (layout === 'map_flyover') {
      return (
        <MapFlyoverScene
          heading={scene.heading || (scene as any).title || 'Route Flyover'}
          originLabel={(scene as any).originLabel || 'Origin'}
          destinationLabel={(scene as any).destinationLabel || 'Destination'}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }
    if (layout === 'kinetic_kit') {
      return (
        <KineticKitScene
          heading={scene.heading || (scene as any).title || 'Key Takeaway'}
          supportingText={scene.supportingText || scene.narrationSegment?.text}
          badgeText={(scene as any).keyTakeaway ? 'KEY INSIGHT' : 'HIGHLIGHT'}
          metricValue={(scene as any).statValue || '94%'}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }

    if (layout === 'card_concept' || (layout as string) === 'cardIconKeyword') {
      return (
        <CardConceptScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          backgroundTheme={palette?.isDark ? 'purple-vignette' : 'studio-white'}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }
    if (layout === 'split_screen' || (layout as string) === 'side_by_side' || (layout as string) === 'splitImageText') {
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (layout === 'image_text' || (layout === 'full_bleed_visual' && Boolean(resolvedAssetUrl))) {
      return (
        <FullBleedVisualScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (layout === 'stat_card' || (layout as string) === 'stat' || stype === 'example_stat') {
      const statVal =
        scene.statValue ||
        (scene.numberBadge !== undefined ? String(scene.numberBadge) : '') ||
        (scene.chartValuePercent !== undefined ? `${scene.chartValuePercent}%` : '');
      if (statVal) {
        const extra = scene as { delta?: string; statTrend?: 'up' | 'down' | 'none' };
        return (
          <StatCounter
            value={statVal}
            label={scene.statLabel || scene.heading || 'Key Metric'}
            delta={extra.delta || ''}
            trend={extra.statTrend || 'up'}
            palette={gsapPalette}
            seed={scene.sceneNumber || 7}
            durationSec={scene.duration || 4.5}
            timeSec={framesSinceSceneStart / fps}
          />
        );
      }
      return (
        <StatScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (layout === 'data_visualization' || (layout as string) === 'chart' || (layout as string) === 'diagram') {
      return <ChartScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    if (layout === 'screenshot_highlight' || (layout as string) === 'web_mockup') {
      return (
        <FullBleedVisualScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (layout === 'comparison') {
      if (scene.comparisonItems?.left || scene.comparisonItems?.right) {
        return (
          <Comparison
            comparisonItems={scene.comparisonItems}
            winner={(scene.comparisonItems as { winner?: 'left' | 'right' | 'none' })?.winner || 'right'}
            palette={gsapPalette}
            seed={scene.sceneNumber || 7}
            durationSec={scene.duration || 7}
            timeSec={framesSinceSceneStart / fps}
          />
        );
      }
      return <ComparisonScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }

    if (layout === 'terminal_simulator') {
      const cmds = Array.isArray(scene.listItems) && scene.listItems.length > 0
        ? scene.listItems.map((it) => (typeof it === 'string' ? it : String((it as { title?: string })?.title || '')))
        : [scene.heading || 'echo "Ready"', scene.supportingText || '✓ Pipeline verified'].filter(Boolean);
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <TerminalSimulator commands={cmds} accentColor={palette.accent || '#10B981'} sceneFrame={framesSinceSceneStart} />
        </div>
      );
    }

    if (layout === 'browser_window') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <BrowserWindowFrame
            headline={scene.heading || 'Key Highlight'}
            subtext={scene.supportingText}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'line_chart_animated') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <AnimatedLineChart
            label={scene.heading || 'Trend'}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'progress_ring_kpi') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ProgressRingKPI
            percent={Number(scene.chartValuePercent ?? 84)}
            label={scene.heading || scene.statLabel || 'Score'}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'soft_blur_reveal') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <SoftBlurReveal
            text={scene.heading || scene.narrationSegment?.text || ''}
            fontFamily={headingFont}
            color={palette.textPrimary}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'spinning_text_wheel') {
      const wheelItems =
        Array.isArray(scene.listItems) && scene.listItems.length >= 2
          ? scene.listItems.map((it) => (typeof it === 'string' ? it : String((it as { title?: string })?.title || '')))
          : [scene.heading || 'Focus', ...(scene.highlightedWords || []), 'Clarity', 'Speed', 'Craft'].filter(Boolean);
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '20px',
          }}
        >
          <SpinningTextWheel
            items={wheelItems}
            accentColor={palette.accent || '#EA580C'}
            textColor={palette.textPrimary}
            fontFamily={headingFont}
            fontSize={isVertical ? 54 : 68}
            width={isVertical ? 760 : 960}
            height={240}
            sceneFrame={framesSinceSceneStart}
          />
          {scene.supportingText && (
            <div
              style={{
                fontFamily: typographyFont,
                fontSize: isVertical ? '26px' : '28px',
                color: palette.textSecondary,
                textAlign: 'center',
                maxWidth: '72%',
              }}
            >
              {scene.supportingText}
            </div>
          )}
        </div>
      );
    }

    if (layout === 'news_article_highlight') {
      return (
        <NewsArticleHighlight
          category={scene.categoryPill || 'EDITORIAL BRIEF'}
          headline={scene.heading || scene.narrationSegment?.text || 'Key Story'}
          summary={scene.supportingText}
          highlightedWords={scene.highlightedWords}
          accentColor={palette.accent || '#A0432D'}
          highlightColor={palette.highlightBg || 'rgba(255, 224, 76, 0.62)'}
          headingFont={headingFont}
          isDark={palette.isDark}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'watercolor_map') {
      const mapCfg = (scene as {
        mapFlyover?: {
          origin?: [number, number];
          destination?: [number, number];
          originLabel?: string;
          destinationLabel?: string;
        };
      })?.mapFlyover;
      return (
        <WatercolorMap
          origin={mapCfg?.origin}
          destination={mapCfg?.destination}
          originLabel={mapCfg?.originLabel || scene.heading || 'Origin'}
          destinationLabel={mapCfg?.destinationLabel || scene.supportingText || 'Destination'}
          routeColor={palette.accent || '#EA580C'}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'rotating_globe') {
      const globeCfg = (scene as {
        globeConfig?: { speed?: number; initialLongitude?: number; shadingIntensity?: number };
      })?.globeConfig;
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '24px',
          }}
        >
          <RotatingGlobe
            speed={globeCfg?.speed ?? 1}
            initialLongitude={globeCfg?.initialLongitude ?? -20}
            shadingIntensity={globeCfg?.shadingIntensity ?? 0.75}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            size={isVertical ? 460 : 520}
            sceneFrame={framesSinceSceneStart}
          />
          {scene.heading && (
            <div
              style={{
                fontFamily: headingFont,
                fontSize: isVertical ? '48px' : '54px',
                fontWeight: 800,
                color: palette.textPrimary,
                textAlign: 'center',
                maxWidth: '80%',
              }}
            >
              {scene.heading}
            </div>
          )}
        </div>
      );
    }

    if (layout === 'map_flyover') {
      const mapCfg = (scene as {
        mapFlyover?: {
          origin?: [number, number];
          destination?: [number, number];
          originLabel?: string;
          destinationLabel?: string;
        };
      })?.mapFlyover;
      return (
        <MapFlyover
          origin={mapCfg?.origin}
          destination={mapCfg?.destination}
          originLabel={mapCfg?.originLabel || scene.heading || 'Origin'}
          destinationLabel={mapCfg?.destinationLabel || scene.supportingText || 'Destination'}
          routeColor={palette.accent || '#EA580C'}
          isDark={palette.isDark}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'quote') {
      const quoteStr = String(scene.heading || scene.narrationSegment?.text || '').trim();
      if (quoteStr) {
        return (
          <QuoteCard
            quote={quoteStr}
            author={scene.quoteAuthor || props.creatorHandle || ''}
            highlight={scene.highlightedWords}
            palette={palette.isDark ? (gsapPalette === 'mono' ? 'blue' : gsapPalette) : 'paper'}
            seed={scene.sceneNumber || 7}
            durationSec={scene.duration || 6}
            timeSec={framesSinceSceneStart / fps}
          />
        );
      }
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <QuoteScene
            scene={scene}
            headingFont={headingFont}
            bodyFont={typographyFont}
            sceneFrame={framesSinceSceneStart}
            palette={palette}
          />
        </div>
      );
    }
    if (layout === 'ecosystem' || layout === 'framework' || (layout === 'checklist' && scene.sceneNumber % 3 === 0 && (scene.listItems?.length || 0) >= 3)) {
      return <EcosystemScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    const isProcessStepsContext =
      layout === 'horizontal_process' ||
      layout === 'process_steps' ||
      layout === '5_step_process' ||
      layout === 'roadmap' ||
      layout === 'numbered_steps' ||
      /5 step|5-step|five step|process|step 1|steps to|roadmap|strategy steps|simple steps|how to start|turn your idea/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isProcessStepsContext) {
      if (Array.isArray(scene.listItems) && scene.listItems.length >= 2) {
        return (
          <StepList
            title={scene.heading || 'How it works'}
            steps={scene.listItems}
            palette={gsapPalette}
            seed={scene.sceneNumber || 7}
            durationSec={scene.duration || 6}
            timeSec={framesSinceSceneStart / fps}
          />
        );
      }
      return (
        <HorizontalProcessStepsScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    const isRoadmapContext =
      layout === 'roadmap' ||
      layout === 'timeline' ||
      /roadmap|milestone|step by step|stage|timeline|fastest way|progression|career path/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isRoadmapContext) {
      return <RoadmapScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    const isWorkflowContext =
      layout === 'workflow' ||
      /workflow|ai employee|voice agent|automation|pipeline|inbound|call agent|phone agent|booking agent/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isWorkflowContext) {
      return <WorkflowScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    const isGoalTargetContext =
      layout === 'goal_target' ||
      /salary|emergency fund|lakh|crore|50\/30\/20|allocation|sip|savings rate|target fund|monthly expenses/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isGoalTargetContext) {
      return <GoalTargetScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    const isCalendarContext =
      layout === 'calendar_grid' ||
      layout === 'calendar' ||
      layout === 'time_block' ||
      /calendar|schedule|time block|time-block|weekly plan|daily plan/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isCalendarContext) {
      return (
        <CalendarGridScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }
    const isPromptContext =
      layout === 'prompt_window' ||
      layout === 'code_prompt' ||
      layout === 'ai_prompt' ||
      /prompt|chatgpt|claude|llm|socratic tutor|terminal|query template/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isPromptContext) {
      return (
        <PromptWindowScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }
    const isMilestoneLadderContext =
      layout === 'milestone_ladder' ||
      layout === 'milestone' ||
      /ladder|milestone|staircase|progression|mission 1|mission 2|mission 3|1k ladder/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isMilestoneLadderContext) {
      return (
        <MilestoneLadderScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }
    const isScriptBubbleContext =
      layout === 'script_bubble' ||
      /outreach script|text message|script template|message bubble|dm script/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isScriptBubbleContext) {
      return (
        <ScriptBubbleScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }
    if (layout === 'checklist' || (layout as string) === 'iconList' || scene.typographyTreatment === 'list' || (scene.listItems && scene.listItems.length >= 2)) {
      return (
        <ListScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (stype === 'next_point') {
      return (
        <ConclusionScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'big_typography' || layout === 'bold_headline' || layout === 'headline' || layout === 'fullscreen_statement') {
      return (
        <TypographyScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (resolvedAssetUrl) {
      return (
        <FullBleedVisualScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // Default Flagship 16:9 Explanatory Visual Fallback (2026 Engine):
    // Prioritize high-end CardConceptScene or ListScene (never default to stickman drawing!)
    if (scene.listItems && scene.listItems.length >= 2) {
      return (
        <ListScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    return (
      <CardConceptScene
        scene={scene}
        mediaUrl={resolvedAssetUrl}
        headingFont={headingFont}
        bodyFont={typographyFont}
        backgroundTheme={backgroundTheme}
        sceneFrame={framesSinceSceneStart}
      />
    );
  };

  const isModularCardScene =
    currentScene?.layoutType === 'split_screen';

  const resolvedSceneBroll = (matchedBrollUrl && isValidMediaUrl(matchedBrollUrl)) ? safeResolveMediaSrc(matchedBrollUrl, isVertical ? '9:16' : '16:9') : '';

  // ── Auto-generate Rich Beat-Matched Sound Effects with Anti-Repetition Rotation ──
  const resolvedSfxEvents = React.useMemo(() => {
    if (enableSfx === false || facelessEnableSfx === false) return [];
    const validBackendSfx = Array.isArray(sfxEvents)
      ? sfxEvents
          .filter(
            (ev) =>
              Boolean(ev?.sfxUrl) &&
              Number.isFinite(ev.startFrame) &&
              ev.startFrame >= 0 &&
              Number.isFinite(ev.volume) &&
              ev.volume > 0 &&
              ev.volume <= 1
          )
          .map((ev) => ({
            ...ev,
            sfxUrl: /^https?:\/\//i.test(String(ev.sfxUrl))
              ? String(ev.sfxUrl)
              : safeResolveMediaSrc(String(ev.sfxUrl), isVertical ? '9:16' : '16:9'),
          }))
      : [];
    if (validBackendSfx.length > 0) return validBackendSfx;

    const SFX_CLOUD_BASE = 'https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com';

    const HOOK_SFX = [
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/cinematic-boom.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/bass-drop-light.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/transition-sweep.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/hit-strong.wav`,
    ];

    const TRANSITION_SWEEPS = [
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/whoosh-fast.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/transition-sweep.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/whoosh-short.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/air-rush.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/swipe-left.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/swipe-right.wav`,
    ];

    const POPS_AND_CLICKS = [
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/pop-medium.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/bubble-pop.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/pop-soft.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/ui-click-pop.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/pop-strong.wav`,
    ];

    const SUCCESS_ACHIEVEMENT = [
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/success-bell.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/trophy-sound.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/achievement-unlock.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/success-chime.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/score-reveal.wav`,
    ];

    const WEALTH_MONEY = [
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/cash-register.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/coin-drop.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/coin-stack.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/cash-count.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/payment-success.wav`,
    ];

    const WARNING_DANGER = [
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/warning-beep.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/negative-buzz.wav`,
      `${SFX_CLOUD_BASE}/assets/reusable/sound-effects/error-sound.wav`,
    ];

    const EVENTS: Array<{ id: string; startFrame: number; sfxUrl: string; volume: number }> = [];
    let lastSfxFrame = -90; // Minimum 3.5s spacing between sound effects

    sceneBlueprint.forEach((scene, i) => {
      const startSec = Number(scene.narrationSegment?.startSeconds ?? (scene.narrationSegment as any)?.start ?? 0);
      const startFrame = Math.round(startSec * fps);

      // Enforce professional spacing: at least 2.6s apart to avoid repetitive barrage
      if (startFrame - lastSfxFrame < Math.round(2.6 * fps)) {
        return;
      }

      const fullText = `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`.toLowerCase();
      let chosenPool = TRANSITION_SWEEPS;

      if (i === 0) {
        chosenPool = HOOK_SFX;
      } else if (/\b(warning|danger|mistake|risk|trap|avoid|loss|bad|lose|broke|debt|nuksan|problem|wrong|quit|quitting)\b/.test(fullText)) {
        chosenPool = WARNING_DANGER;
      } else if (/\b(invest|investing|money|cash|dollar|wealth|rich|profit|revenue|salary|crore|lakh)\b/.test(fullText)) {
        chosenPool = WEALTH_MONEY;
      } else if (/\b(win|winner|success|achieve|champion|growth|trophy|compound|victory|milestone)\b/.test(fullText)) {
        chosenPool = SUCCESS_ACHIEVEMENT;
      } else if (i % 2 === 0) {
        chosenPool = TRANSITION_SWEEPS;
      } else {
        chosenPool = POPS_AND_CLICKS;
      }

      // Pick rotating variant based on scene index so it NEVER repeats the same file
      const sfxPath = chosenPool[i % chosenPool.length];

      EVENTS.push({
        id: `sfx-scene-${i}`,
        startFrame,
        sfxUrl: sfxPath,
        volume: 0.42,
      });

      lastSfxFrame = startFrame;
    });

    return EVENTS;
  }, [sfxEvents, sceneBlueprint, fps, enableSfx, facelessEnableSfx]);

  // ── Faceless Video Stickers: Strictly clean creator graphics (NO cheesy cartoon avatar man) ──
  const resolvedStickerEvents = React.useMemo(() => {
    if (templateConfig.stickerPackId === '3d-presenter-man' || templateConfig.stickerPackId === 'none') {
      return [];
    }
    return stickerEvents && stickerEvents.length > 0 ? stickerEvents : [];
  }, [stickerEvents, templateConfig.stickerPackId]);

  // Dynamic Caption Safe Zone: adjusts automatically based on whether captions are enabled and their position
  const hasVisibleCaptions = showCaptions !== false && activeCaptions.length > 0;
  const captionSafeZoneStyle: React.CSSProperties = React.useMemo(() => {
    const sidePad = isVertical ? 0 : 24;
    if (!hasVisibleCaptions) {
      return { paddingTop: isVertical ? 0 : 20, paddingBottom: isVertical ? 0 : 24, paddingLeft: sidePad, paddingRight: sidePad };
    }
    if (props.captionPosition === 'top') {
      return { paddingTop: 120, paddingBottom: isVertical ? 0 : 24, paddingLeft: sidePad, paddingRight: sidePad };
    }
    if (props.captionPosition === 'center') {
      return { paddingTop: isVertical ? 0 : 20, paddingBottom: 80, paddingLeft: sidePad, paddingRight: sidePad };
    }
    return { paddingTop: isVertical ? 0 : 20, paddingBottom: 140, paddingLeft: sidePad, paddingRight: sidePad };
  }, [hasVisibleCaptions, props.captionPosition, isVertical]);

  return (
    <VideoVisualThemeProvider theme={visualTheme}>
      <AbsoluteFill
        style={{
          fontFamily: typographyFont,
          background: palette.bg,
          color: palette.textPrimary,
          ['--font-heading' as any]: headingFont,
          ['--font-body' as any]: typographyFont,
          ['--font-accent' as any]: resolvedAccentFont,
          ['--heading-tracking' as any]: headingKerning,
          ['--body-tracking' as any]: bodyKerning,
          letterSpacing: bodyKerning,
          ['--color-60-bg' as any]: palette.bg,
          ['--color-30-surface' as any]: palette.cardBg,
          ['--color-30-secondary' as any]: palette.accentSecondary || palette.textSecondary,
          ['--color-10-accent' as any]: palette.accent,
          ['--scene-accent' as any]: palette.accent,
          ['--scene-secondary' as any]: palette.accentSecondary || palette.textSecondary,
        }}
      >
        {/* ── GLOBAL VISUAL LAYER 1: Background + Texture Overlay ── */}
        {hasBackgroundVideo && resolvedMediaSrc ? (
          <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
            <Loop durationInFrames={150}>
              <OffthreadVideo
                src={resolvedMediaSrc}
                startFrom={Math.round(mediaTrimStartSeconds * fps)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(3px)' }}
                volume={audioSrc ? 0 : sourceAudioVolume}
              />
            </Loop>
            <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(2, 6, 23, 0.6)' }} />
          </div>
        ) : hasCustomBgImage && resolvedCustomBgUrl ? (
          <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
            <Img
              src={resolvedCustomBgUrl}
              style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(2px)' }}
            />
            <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(2, 6, 23, 0.58)' }} />
          </div>
        ) : (
          <MultiLayerBackgroundOverlay
            layers={resolvedBackgroundLayers}
            fallbackTheme={activeBackgroundTheme}
            aspectRatio="16:9"
          />
        )}
        {!hasBackgroundVideo && !hasCustomBgImage && canvasTexture === 'dot-grid' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              pointerEvents: 'none',
              backgroundImage: `radial-gradient(${palette.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)'} 1.5px, transparent 1.5px)`,
              backgroundSize: '28px 28px',
            }}
          />
        )}
        {!hasBackgroundVideo && !hasCustomBgImage && canvasTexture === 'square-grid' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              pointerEvents: 'none',
              backgroundImage: `linear-gradient(0deg, ${palette.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)'} 1px, transparent 1px), linear-gradient(90deg, ${palette.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)'} 1px, transparent 1px)`,
              backgroundSize: '48px 48px',
            }}
          />
        )}
        {!hasBackgroundVideo && !hasCustomBgImage && canvasTexture === 'vignette' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              pointerEvents: 'none',
              background: palette.isDark
                ? 'radial-gradient(circle at center, transparent 48%, rgba(0,0,0,0.48) 100%)'
                : 'radial-gradient(circle at center, transparent 52%, rgba(15,23,42,0.12) 100%)',
            }}
          />
        )}
        {!isDraftMode && !hasBackgroundVideo && !hasCustomBgImage && canvasTexture === 'paper' && (
          <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
            <PaperTextureOverlay intensity={0.35} />
          </div>
        )}

        {/* ── LAYER 2: Deep Ambient Media Underlay (For Dark/Atmospheric Card & Split Scenes) ── */}
        {isModularCardScene &&
          resolvedSceneBroll &&
          palette.isDark &&
          typeof activeBackgroundTheme === 'string' &&
          !activeBackgroundTheme.startsWith('solid-') &&
          activeBackgroundTheme !== 'studio-white' &&
          activeBackgroundTheme !== 'solid-cream' &&
          activeBackgroundTheme !== 'minimal-gray' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 3,
                overflow: 'hidden',
                pointerEvents: 'none',
                opacity: 0.55,
              }}
            >
              {isVideoFile(resolvedSceneBroll) ? (
                <Loop durationInFrames={180}>
                  <OffthreadVideo
                    src={resolvedSceneBroll}
                    volume={0}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transform: 'scale(1.2)',
                      filter: 'blur(38px) brightness(0.32) saturate(1.4)',
                    }}
                  />
                </Loop>
              ) : (
                <Img
                  src={resolvedSceneBroll}
                  alt="Ambient underlay"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transform: 'scale(1.2)',
                    filter: 'blur(38px) brightness(0.32) saturate(1.4)',
                  }}
                />
              )}
            </div>
          )}

        {/* ── LAYER 2.5: Ambient Canvas Motion Graphics (Particles & Kinetic Visual Energy) ── */}
        <CanvasGraphicsLayer
          width={1920}
          height={1080}
          zIndex={6}
          effects={[
            {
              type: 'particles',
              startFrame: 0,
              endFrame: durationInFrames,
              config: {
                count: palette.isDark ? 28 : 16,
                color: palette.isDark ? 'rgba(255, 160, 0, 0.40)' : 'rgba(234, 88, 12, 0.16)',
                speed: 0.35,
                maxRadius: 2.5,
              },
            },
          ]}
        />

        {/* ── LAYER 3 (MIDDLE): Independent Scene Pipeline with Dynamic Caption Safe Zone & Keynote Callouts ── */}
        {(() => {
          const sceneAccent = palette.accent || '#EA580C';
          const arrowDrawProgress = interpolate(currentFramesSinceSceneStart, [4, 22], [120, 0], {
            extrapolateRight: 'clamp',
            easing: MOTION_CURVES.easeOutExpo,
          });
          // Selective subtle overshoot on focal icon/sticker only (damping 12 settles gently past 1.0)
          const stickerScale = spring({
            frame: Math.max(0, currentFramesSinceSceneStart - 4),
            fps,
            config: { damping: 12, mass: 0.7, stiffness: 190 },
          });
          const iconKeywordMap: Record<string, string> = {
            lightbulb: 'idea lightbulb',
            idea: 'idea lightbulb',
            rocket: 'rocket growth',
            growth: 'trending growth',
            check: 'check verified',
            trending: 'trending chart',
            warning: 'warning alert',
            decline: 'warning alert',
            money: 'money bank',
            time: 'clock time',
            people: 'people team',
          };

          const buildSceneNode = (
            targetScene: SceneBlueprintItem | undefined,
            targetIdx: number,
            localFrame: number,
            _targetDurationFrames: number,
            showAnnotations: boolean,
            _isIncomingTransition = false
          ) => {
            if (!targetScene) return null;
            const allowFloatingStickers =
              (targetScene as { graphicZonePlan?: { allowFloatingStickers?: boolean } })
                ?.graphicZonePlan?.allowFloatingStickers !== false;
            const targetStickerId = allowFloatingStickers
              ? ((targetScene as any)?.conceptSticker as string | undefined)
              : undefined;
            const targetHasArrow = allowFloatingStickers && Boolean((targetScene as any)?.highlightArrow);
            const targetIconKeyword =
              targetStickerId && targetStickerId !== 'none'
                ? (iconKeywordMap[targetStickerId] || targetStickerId)
                : undefined;
            const targetBroll = getSceneBrollUrl(targetScene, targetIdx);

            const variantSeed =
              typeof targetScene.variant === 'number'
                ? Math.abs(Math.floor(targetScene.variant))
                : Number(targetScene.sceneNumber || 1) + String(targetScene.heading || '').length;
            const variantIdx = variantSeed % 3;
            const effectiveScene =
              !targetScene.imagePlacement && variantIdx === 1
                ? { ...targetScene, imagePlacement: 'left-half' as const }
                : targetScene;

            return (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                  }}
                >
                  {SceneGenerator(effectiveScene, localFrame, targetBroll)}
                </div>
                {showAnnotations && targetHasArrow && (
                  <svg
                    width="110"
                    height="90"
                    viewBox="0 0 110 90"
                    fill="none"
                    style={{
                      position: 'absolute',
                      top: isVertical ? '120px' : '112px',
                      right: isVertical ? '56px' : '128px',
                      zIndex: 24,
                      pointerEvents: 'none',
                    }}
                  >
                    <path
                      d="M12 14 C 48 12, 76 34, 84 72"
                      stroke={sceneAccent}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray="120"
                      strokeDashoffset={arrowDrawProgress}
                    />
                    <path
                      d="M68 62 L84 74 L94 56"
                      stroke={sceneAccent}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={currentFramesSinceSceneStart > 16 ? 1 : 0}
                    />
                  </svg>
                )}
                {showAnnotations && targetIconKeyword && (
                  <div
                    style={{
                      position: 'absolute',
                      top: isVertical ? '120px' : '84px',
                      right: isVertical ? '56px' : '128px',
                      zIndex: 24,
                      width: isVertical ? '76px' : '84px',
                      height: isVertical ? '76px' : '84px',
                      borderRadius: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: palette.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)',
                      border: `2px solid ${sceneAccent}`,
                      boxShadow: '0 10px 28px rgba(0, 0, 0, 0.14)',
                      transform: `scale(${stickerScale})`,
                      pointerEvents: 'none',
                    }}
                  >
                    <VectorDrawingIcon
                      keyword={targetIconKeyword}
                      size={isVertical ? 42 : 46}
                      color={sceneAccent}
                      strokeWidth={2.2}
                      animated={true}
                      drawDurationFrames={15}
                      frameOverride={localFrame}
                      theme={palette.isDark ? 'dark' : 'light'}
                    />
                  </div>
                )}
              </div>
            );
          };

          const incomingNode = buildSceneNode(
            currentScene,
            currentSceneIdx,
            currentFramesSinceSceneStart,
            sceneTotalFrames,
            true,
            currentSceneIdx > 0
          );

          const prevTiming = previousScene && prevSceneIdx >= 0 ? getSceneTiming(previousScene, prevSceneIdx) : null;
          const outgoingLocalFrame = prevTiming ? Math.max(0, frame - prevTiming.startFrame) : 0;
          const outgoingNode =
            showOutgoingTransition && previousScene && prevTiming
              ? buildSceneNode(previousScene, prevSceneIdx, outgoingLocalFrame, prevTiming.totalFrames, false)
              : null;

          const sceneStage = (
            <>
              {outgoingNode && prevTiming && (
                <Sequence
                  key={`seq-out-${previousScene?.sceneNumber || prevSceneIdx}`}
                  from={prevTiming.startFrame}
                  durationInFrames={Math.max(1, (activeTiming.startFrame + transitionOverlapFrames) - prevTiming.startFrame)}
                  layout="none"
                >
                  <div
                    key={`scene-outgoing-${previousScene?.sceneNumber || prevSceneIdx}`}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: 14,
                      pointerEvents: 'none',
                      boxSizing: 'border-box',
                      ...captionSafeZoneStyle,
                      ...transitionPair.outgoing,
                    }}
                  >
                    {outgoingNode}
                  </div>
                </Sequence>
              )}
              <Sequence
                key={`seq-in-${currentScene?.sceneNumber || currentSceneIdx}`}
                from={activeTiming.startFrame}
                durationInFrames={Math.max(sceneTotalFrames, currentFramesSinceSceneStart + 1)}
                layout="none"
              >
                <div
                  key={`scene-wrap-${currentScene?.sceneNumber || currentSceneIdx}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 15,
                    boxSizing: 'border-box',
                    ...captionSafeZoneStyle,
                    ...transitionPair.incoming,
                  }}
                >
                  {incomingNode}
                </div>
              </Sequence>
            </>
          );

          return cameraConfig ? <VirtualCameraLayer config={cameraConfig}>{sceneStage}</VirtualCameraLayer> : sceneStage;
        })()}

        {/* ── LAYER 3.0: Reusable Dynamic Pattern & Texture Engine (Halftone, Noise, Hatch, Waves, Mesh) ── */}
        {!isDraftMode && pacingStyle === 'dynamic' && patternLayers && patternLayers.length > 0 ? (
          <MultiLayerPatternOverlay patterns={patternLayers} />
        ) : null}

        {/* ── LAYER 3.2: Reusable Dynamic Multi-Layer Media Engine (Unlimited Image & Video Clips) ── */}
        {resolvedMediaLayers && resolvedMediaLayers.length > 0 ? (
          <MultiLayerImageOverlay layers={resolvedMediaLayers} />
        ) : null}

        {/* ── LAYER 3.3: Reusable Dynamic Multi-Layer SVG Engine (Unlimited Vector Archetypes) ── */}
        {resolvedSvgLayers && resolvedSvgLayers.length > 0 ? (
          <MultiLayerSvgOverlay layers={resolvedSvgLayers} />
        ) : null}

        {/* ── LAYER 3.3B: Reusable 2.5D Isometric Engine (Cubes, Platforms, 3D Mockups) ── */}
        {isometricLayers && isometricLayers.length > 0 ? (
          <IsometricPerspectiveOverlay layers={isometricLayers} />
        ) : null}

        {/* ── LAYER 3.3C: Reusable Gauge & Progress Engine (Rings, Speedometers, Counters) ── */}
        {gaugeLayers && gaugeLayers.length > 0 ? (
          <MultiLayerGaugeOverlay gauges={gaugeLayers} />
        ) : null}

        {/* ── LAYER 3.3D: Reusable Audio Visualizer Engine (Equalizer Bars, Waves, Audiograms) ── */}
        {audioVisualizerLayers && audioVisualizerLayers.length > 0 ? (
          <MultiLayerAudioVisualizerOverlay visualizers={audioVisualizerLayers} audioSrc={resolvedAudioSrc} />
        ) : null}

        {/* ── LAYER 3.4: Reusable Dynamic Multi-Layer Mask Engine (Scrims & Cutouts) ── */}
        {maskLayers && maskLayers.length > 0 ? (
          <MultiLayerMaskOverlay masks={maskLayers} />
        ) : null}

        {/* ── LAYER 3.5: Reusable Dynamic Adjustment Layer (Color Grading & LUTs) ── */}
        {adjustmentLayers && adjustmentLayers.length > 0 ? (
          <MultiLayerAdjustmentOverlay layers={adjustmentLayers} />
        ) : null}

        {/* ── LAYER 3.6: Reusable Dynamic Effects Engine (Grain, Leaks, Vignette) ── */}
        {!isDraftMode && effectsLayers && effectsLayers.length > 0 ? (
          <MultiLayerEffectsOverlay effects={pacingStyle === 'dynamic' ? effectsLayers : effectsLayers.slice(0, 1)} />
        ) : null}

        {/* ── LAYER 3.7: Reusable Dynamic Transitions Engine (Whips, Snaps, Glitches, Flashes) ── */}
        {resolvedTransitionEvents.length > 0 ? (
          <MultiLayerTransitionOverlay transitions={resolvedTransitionEvents} />
        ) : null}

        {/* Fade to Black Transition Overlay */}
        {transitionPair.isFadeToBlack && (transitionPair.blackOverlayOpacity || 0) > 0 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 25,
              backgroundColor: '#000000',
              opacity: transitionPair.blackOverlayOpacity,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* ── Persistent Three.js WebGL Host (kept mounted so GL context never recreates per scene) ── */}
        {(() => {
          const isGlobe = (s: { layoutType?: string } | undefined) =>
            String(s?.layoutType || '').toLowerCase().replace(/[^a-z0-9_]/g, '') === 'three_globe';
          const globeScene = isGlobe(currentScene)
            ? currentScene
            : sceneBlueprint.find((s) => isGlobe(s));
          if (!globeScene) return null;
          const isGlobeActive = isGlobe(currentScene);
          return (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: isGlobeActive ? 12 : -1,
                opacity: isGlobeActive ? 1 : 0,
                visibility: isGlobeActive ? 'visible' : 'hidden',
                pointerEvents: 'none',
              }}
            >
              <ThreeGlobeScene
                heading={globeScene.heading || (globeScene as any).title || 'Global Scale'}
                supportingText={globeScene.supportingText || globeScene.narrationSegment?.text}
                statLabel={(globeScene as any).statLabel || 'Key Metric'}
                statValue={(globeScene as any).statValue || (globeScene as any).keyTakeaway || '100%'}
                accentColor={(globeScene as any).accentColor || palette.accent}
                headingFont={headingFont}
                typographyFont={typographyFont}
                palette={palette}
              />
            </div>
          );
        })()}

        {/* ── LAYER 4: Subject Cutout Mask & Floating Stickers ── */}
        {hasSubjectCutout && (
          <div style={{ position: 'absolute', inset: 0, zIndex: 30, pointerEvents: 'none' }}>
            <OffthreadVideo
              src={resolvedCutoutSrc}
              startFrom={Math.round(mediaTrimStartSeconds * fps)}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              volume={0}
            />
          </div>
        )}

        {/* ── Multi-Track Audio Engine (Background Music & Audio Layers) ── */}
        {resolvedAudioLayers && resolvedAudioLayers.length > 0 ? (
          <MultiLayerAudioOverlay
            layers={resolvedAudioLayers}
            speechActiveIntervals={speechActiveIntervals}
          />
        ) : null}
        {resolvedMusicSrc &&
          !resolvedAudioLayers.some((l: any) => l?.role === 'bgm' || l?.type === 'bgm' || String(l?.id || '').toLowerCase().includes('bgm')) && (
          <Audio
            src={resolvedMusicSrc}
            volume={dynamicMusicVolume}
            loop
            loopVolumeCurveBehavior="extend"
          />
        )}

        {/* Voiceover Audio Stream (Always active when not handled by audioLayers) */}
        {resolvedAudioSrc && (!resolvedAudioLayers || resolvedAudioLayers.length === 0) && (
          <Audio
            src={resolvedAudioSrc}
            startFrom={Math.round(mediaTrimStartSeconds * fps)}
            volume={sourceAudioVolume}
          />
        )}

        {/* ── Timed Sound Effects Layer (Beat-synced impacts, whooshes, chimes, pops) ── */}
        {resolvedSfxEvents
          .filter((sfx) => Boolean(sfx?.sfxUrl) && sfx.startFrame >= 0 && sfx.startFrame < durationInFrames)
          .map((sfx) => (
            <Sequence
              key={sfx.id}
              from={sfx.startFrame}
              durationInFrames={Math.min(Math.round(2.5 * fps), Math.max(1, durationInFrames - sfx.startFrame))}
            >
              <Audio src={safeResolveMediaSrc(sfx.sfxUrl, isVertical ? '9:16' : '16:9')} volume={sfx.volume} />
            </Sequence>
          ))}

        {/* Sticker Layer */}
        {templateConfig.stickerPackId && templateConfig.stickerPackId !== 'none' && resolvedStickerEvents.length > 0 ? (
          <UniversalStickerLayer stickerEvents={resolvedStickerEvents} stickerPackId={templateConfig.stickerPackId} />
        ) : null}

        {/* ── Dynamic Kinetic Emoji / Sticker Engine (MrBeast & Hormozi Contextual Pops) ── */}
        {enableKineticEmojis && props.aspectRatio !== '16:9' && (
          <KineticEmojiLayer
            events={emojiEvents}
            words={allCaptionWords}
            enabled={enableKineticEmojis}
            position="above-caption"
          />
        )}

        {/* ── LAYER 4.5: Reusable Dynamic Multi-Layer Text Engine (Unlimited Independent Text Layers) ── */}
        {resolvedTextLayers && resolvedTextLayers.length > 0 ? (
          <MultiLayerTextOverlay layers={resolvedTextLayers} defaultHeadingFont={headingFont} />
        ) : null}

        {/* ── LAYER 4.6: Reusable Dynamic Callout & Label Engine (Speech Bubbles, Infocards, Pointers) ── */}
        {calloutLayers && calloutLayers.length > 0 ? (
          <MultiLayerCalloutOverlay callouts={calloutLayers} />
        ) : null}

        {/* ── Creator LowerThird Overlay (Intro Scene when creatorHandle is set) ── */}
        {props.creatorHandle && currentSceneIdx === 0 && currentTimeSec <= 4.2 ? (
          <LowerThird
            name={props.creatorHandle.replace(/^@/, '')}
            title={props.title || 'Creator'}
            tag="CREATOR"
            align="left"
            palette={palette.isDark ? 'blue' : 'light'}
            durationSec={4}
            timeSec={currentTimeSec}
          />
        ) : null}

        {/* ── LAYER 5: Broadcast HUD & Chapter Progress Bar ── */}
        {/* Top Edge Flame Orange Progress Indicator */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${Math.min(100, Math.max(0, (currentTimeSec / Math.max(1, durationSeconds)) * 100))}%`,
            height: '6px',
            background: 'linear-gradient(90deg, #FF5722, #FF7043, #FFA000)',
            zIndex: 40,
            boxShadow: '0 0 12px rgba(255, 87, 34, 0.85)',
            pointerEvents: 'none',
          }}
        />

        {/* Floating Creator Handle / Brand Watermark Badge */}
        {creatorHandle && (
          <div
            style={{
              position: 'absolute',
              top: 28,
              right: 48,
              zIndex: 42,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: palette.isDark ? 'rgba(7, 11, 20, 0.75)' : 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(16px)',
              border: `1px solid ${palette.cardBorder}`,
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)',
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                fontFamily: headingFont,
                fontSize: '12px',
                fontWeight: 800,
                color: palette.accent,
                letterSpacing: '0.04em',
              }}
            >
              {typeof creatorHandle === 'string' && creatorHandle.startsWith('@') ? creatorHandle : `@${creatorHandle || ''}`}
            </span>
          </div>
        )}

        {/* Chapter Lower Third Cards */}
        <UniversalLowerThird chapterEvents={chapterEvents} lowerThirdId={templateConfig.lowerThirdId} />

        {/* ── LAYER 6: Clean Broadcast Captions (VideoCaptions) ── */}
        {(() => {
          if (showCaptions === false || activeCaptions.length === 0) return null;

          const resolvedThemeId =
            props.subtitleStyle && props.subtitleStyle !== 'bold_yellow' && props.subtitleStyle !== 'netflix-yellow'
              ? props.subtitleStyle
              : 'classic-clean';

          if (isGithubRemotionCaptionStyle(props.subtitleStyle)) {
            return (
              <GithubRemotionCaption
                captions={activeCaptions.map((c) => ({
                  text: c.text,
                  start: c.start,
                  end: c.end,
                }))}
                styleName={props.subtitleStyle!}
                position={props.captionPosition || 'bottom'}
              />
            );
          }

          return (
            <VideoCaptions
              captions={activeCaptions}
              styleId={resolvedThemeId}
              position={props.captionPosition || 'bottom'}
              fontFamily={`${typographyFont}, "Noto Sans Devanagari", sans-serif`}
              isLightCanvas={isLightBackground}
              enabled={Boolean(showCaptions)}
            />
          );
        })()}

        {/* ── LAYER 7: Subtle Architectural Frame (Zero Dark Vignette) ── */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 55,
            pointerEvents: 'none',
          }}
        />
        {!isDraftMode && (
          <div style={{ position: 'absolute', inset: 0, zIndex: 56, pointerEvents: 'none' }}>
            <FilmGrainEffect intensity={0.32} />
          </div>
        )}
        <BrandWatermark watermark={watermark} isLandscape />
      </AbsoluteFill>
    </VideoVisualThemeProvider>
  );
}

export { FacelessLongVideoTemplate as FacelessLongVideo };

export const FacelessLongVideoComposition = () => (
  <Composition
    id="FACELESS-LONG-VIDEO"
    component={FacelessLongVideoTemplate}
    durationInFrames={secondsToFrames(60, DEFAULT_FPS)}
    fps={DEFAULT_FPS}
    width={1920}
    height={1080}
    defaultProps={{
      durationSeconds: 60,
      title: 'FACELESS LONG VIDEO',
      backgroundTheme: 'solid-white',
      musicVolume: 0.12,
    }}
    calculateMetadata={({ props }) => {
      const p = props as FacelessLongVideoProps;
      const durationSeconds = Math.max(5, Math.min(300, Number(p.durationSeconds) || 60));
      return {
        durationInFrames: secondsToFrames(durationSeconds, DEFAULT_FPS),
        fps: DEFAULT_FPS,
        width: 1920,
        height: 1080,
      };
    }}
  />
);
