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
import { VideoCaptions, splitCaptionChunksToShortPills, type CaptionChunk } from '../../creative-assets/captions/videocaptions';
import { FilmGrainEffect } from '../../creative-assets/animations/videoeffects';
import { UniversalLowerThird, type ChapterCardEvent } from '../../creative-assets/shared/overlays/UniversalLowerThird';
import { UniversalStickerLayer, type StickerEvent } from '../../creative-assets/shared/overlays/UniversalStickerLayer';
import { VectorDrawingIcon } from '../../creative-assets/shared/graphics/VectorDrawingIcon';
import { KineticEmojiLayer, type KineticEmojiEvent } from '../../creative-assets/shared/overlays/KineticEmojiLayer';
import { MultiLayerTextOverlay, type DynamicTextLayer } from '../../creative-assets/shared/overlays/MultiLayerTextOverlay';
import { MultiLayerImageOverlay, type DynamicImageLayer } from '../../creative-assets/shared/overlays/MultiLayerImageOverlay';
import { MultiLayerSvgOverlay, type DynamicSvgLayer } from '../../creative-assets/shared/overlays/MultiLayerSvgOverlay';
import { MultiLayerEffectsOverlay, type DynamicEffectLayer } from '../../creative-assets/shared/overlays/MultiLayerEffectsOverlay';
import { MultiLayerAdjustmentOverlay, type DynamicAdjustmentLayer } from '../../creative-assets/shared/overlays/MultiLayerAdjustmentOverlay';
import { MultiLayerTransitionOverlay, type DynamicTransitionEvent } from '../../creative-assets/shared/overlays/MultiLayerTransitionOverlay';
import { MultiLayerMaskOverlay, type DynamicMaskLayer } from '../../creative-assets/shared/overlays/MultiLayerMaskOverlay';
import { MultiLayerPatternOverlay, type DynamicPatternLayer } from '../../creative-assets/shared/overlays/MultiLayerPatternOverlay';
import { MultiLayerCalloutOverlay, type DynamicCalloutLayer } from '../../creative-assets/shared/overlays/MultiLayerCalloutOverlay';
import { IsometricPerspectiveOverlay, type DynamicIsometricLayer } from '../../creative-assets/shared/overlays/IsometricPerspectiveOverlay';
import { MultiLayerGaugeOverlay, type DynamicGaugeLayer } from '../../creative-assets/shared/overlays/MultiLayerGaugeOverlay';
import { MultiLayerAudioVisualizerOverlay, type DynamicAudioVisualizerLayer } from '../../creative-assets/shared/overlays/MultiLayerAudioVisualizerOverlay';
import { MultiLayerBackgroundOverlay, type DynamicBackgroundLayer } from '../../creative-assets/shared/overlays/MultiLayerBackgroundOverlay';
import { MultiLayerAudioOverlay, type DynamicAudioLayer } from '../../creative-assets/shared/overlays/MultiLayerAudioOverlay';
import { composeMultiLayerVideoBlueprint } from '../../../services/ai/facelessMultiLayerEngine';
import { VirtualCameraLayer, type VirtualCameraConfig } from '../../creative-assets/shared/overlays/VirtualCameraLayer';
import { VideoVisualThemeProvider, type VideoVisualTheme } from '../../theme/VideoVisualTheme';
import { CanvasGraphicsLayer } from '../../creative-assets/shared/layers/CanvasGraphicsLayer';
import { CreativeSceneRenderer, canRenderCreativePlan } from '../../creative-assets';
import type { CreativeAssetsVideoPlan } from '../../../services/ai/creativeAssetsBridge';
import { DEFAULT_FPS, secondsToFrames } from '../../constants';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';
import { safeResolveMediaSrc, isValidMediaUrl, isVideoMedia as isVideoFile } from '../../utils/safeMedia';

import { Background } from './components/Background';
import { getBackgroundPalette, type BackgroundColorPalette } from '../../creative-assets/backgrounds/BackgroundCatalog';
import { HookScene } from './scenes/HookScene';
import { HookTypographyScene } from './scenes/HookTypographyScene';
import { OutroScene } from './scenes/OutroScene';
import { TypographyScene } from './scenes/TypographyScene';
import { SplitScreenLayout } from './components/SplitScreenLayout';
import { StatScene } from './scenes/StatScene';
import { ImageTextScene } from './scenes/ImageTextScene';
import { ComparisonScene } from './scenes/ComparisonScene';
import { QuoteScene } from './scenes/QuoteScene';
import { ScreenshotScene } from './scenes/ScreenshotScene';
import { ConclusionScene } from './scenes/ConclusionScene';
import { ListScene } from './scenes/ListScene';
import { ChartScene } from './scenes/ChartScene';
import { FullBleedVisualScene } from './scenes/FullBleedVisualScene';
import { FacelessGraphicScene } from './scenes/FacelessGraphicScene';
import { ChapterTitleScene } from './scenes/ChapterTitleScene';
import { CardConceptScene } from './scenes/CardConceptScene';
import { EcosystemScene } from './scenes/EcosystemScene';
import { RoadmapScene } from './scenes/RoadmapScene';
import { WorkflowScene } from './scenes/WorkflowScene';
import { GoalTargetScene } from './scenes/GoalTargetScene';
import { PromptWindowScene } from './scenes/PromptWindowScene';
import { CalendarGridScene } from './scenes/CalendarGridScene';
import { MilestoneLadderScene } from './scenes/MilestoneLadderScene';
import { ScriptBubbleScene } from './scenes/ScriptBubbleScene';
import { DrawingStoryScene } from './scenes/DrawingStoryScene';
import { HorizontalProcessStepsScene } from './scenes/HorizontalProcessStepsScene';
import { StoryCharacterDeskScene } from './scenes/StoryCharacterDeskScene';
import { ProductMockupFlowScene } from './scenes/ProductMockupFlowScene';
import { BeforeAfterTransformationScene } from './scenes/BeforeAfterTransformationScene';
import { CreatorCelebrationScene } from './scenes/CreatorCelebrationScene';
import { InfographicScene } from './scenes/InfographicScene';
import { RoughNotationScene } from './scenes/RoughNotationScene';
import { LottieScene } from './scenes/LottieScene';
import { AnimatedCodeDiffScene } from './scenes/AnimatedCodeDiffScene';
import { ThreeGlobeScene } from './scenes/ThreeGlobeScene';
import { MapFlyoverScene } from './scenes/MapFlyoverScene';
import { KineticKitScene } from './scenes/KineticKitScene';
import { FACELESS_DESIGN_TOKENS } from './facelessTokens';
import { BrandWatermark } from '../../components/BrandWatermark';
import { loadGoogleFontStylesheet, resolveCreativeFontStack } from '../../creative-assets/fonts/fontCatalog';
import { DynamicLibraryHost } from '../../components/DynamicLibraryHost';
import {
  GithubRemotionCaption,
  isGithubRemotionCaptionStyle,
} from '../../captions/github-remotion-styles/GithubRemotionCaption';
// These components are used inside renderModularScene (fallback path only).
// Primary rendering goes through Creative Assets — these remain for backward compatibility.
import { AdaptiveCard } from '../../creative-assets/shared/graphics/AdaptiveCard';
import { TypingSearchBar } from '../../creative-assets/shared/graphics/MockupFrames';
import { AnimatedBarChart, DonutBreakdown } from '../../creative-assets/shared/graphics/DataCharts';
import { StickyNoteCard, NumberedStepsCard } from '../../creative-assets/shared/graphics/EditorialCards';
import { SocialPostMockup, ChatConversation } from '../../creative-assets/shared/graphics/StorytellingFrames';
import {
  IPhoneNotificationCard,
  VsBattleCard,
  MetricGrowthPill,
  NewspaperHeadlineCard,
  StampBadge,
  VerticalRoadmapDiagram,
  SupportingNoteCard,
} from '../../creative-assets/shared/graphics/ViralMotionCards';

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
  duckingDb?: number;
  sceneTransitionStyle?:
    | 'crossfade'
    | 'slide-push'
    | 'zoom-whip'
    | 'hard-cut'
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
  'kinetic_kit',
  'curved_roadmap',
  'scorecard_dashboard',
  'table_of_contents',
  'mission_vision',
  'circular_org_chart',
  'horizontal_shelves',
  'medical_infographic',
]);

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

  const headingFont = resolveCreativeFontStack(fontFamily || rawHeadingFont, 'display');
  const subheadingFont = resolveCreativeFontStack(fontFamily || rawSubheadingFont, 'display');
  const typographyFont = resolveCreativeFontStack(fontFamily || rawTypographyFont, 'body');
  const resolvedAccentFont = resolveCreativeFontStack(accentFont, 'accent');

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

  const dynamicMusicVolume = React.useMemo(() => {
    // User configured volume level (e.g. 0.12 for 12%, 0.20 for 20%, 0.35 for 35%)
    const configuredVol = typeof props.bgmVolume === 'number'
      ? props.bgmVolume
      : (typeof props.musicVolume === 'number' ? props.musicVolume : 0.12);

    if (!isMusicEnabled || configuredVol <= 0 || !resolvedMusicSrc) return 0;
    const baseVolume = Math.min(1.0, Math.max(0.0, configuredVol));
    if (props.autoDucking === false || mergedSpeechIntervals.length === 0) return baseVolume;

    let minDist = Infinity;
    for (const s of mergedSpeechIntervals) {
      const d = Math.max(s.start - currentTimeSec, currentTimeSec - s.end, 0);
      if (d < minDist) minDist = d;
      if (minDist === 0) break;
    }

    const clampedDuckDb = Math.min(-3, Math.max(-24, Number(duckingDb) || -14));
    const duckFactor = 1 - Math.min(1, minDist / 0.4); // 0.4s smooth ramp
    const fadeEnvelope = Math.max(
      0,
      Math.min(1, frame / Math.max(1, fps), (durationInFrames - 1 - frame) / Math.max(1, 2 * fps))
    );
    return fadeEnvelope * Math.max(0.01, baseVolume * Math.pow(10, (clampedDuckDb * duckFactor) / 20));
  }, [mergedSpeechIntervals, currentTimeSec, frame, fps, durationInFrames, props.musicVolume, props.bgmVolume, props.autoDucking, duckingDb, isMusicEnabled, resolvedMusicSrc]);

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

  // Automated Master Multi-Layer Timeline Composition (Unlimited Tracks)
  const autoComposedBlueprint = React.useMemo(() => {
    return composeMultiLayerVideoBlueprint(
      sceneBlueprint,
      '16:9',
      allBrollList,
      resolvedMusicSrc,
      props.bgmVolume ?? props.musicVolume ?? 0.12
    );
  }, [sceneBlueprint, allBrollList, resolvedMusicSrc, props.bgmVolume, props.musicVolume]);

  const resolvedTextLayers = textLayers && textLayers.length > 0
    ? textLayers
    : [];

  const resolvedBackgroundLayers = backgroundLayers && backgroundLayers.length > 0
    ? backgroundLayers
    : [];

  const resolvedAudioLayers = audioLayers && audioLayers.length > 0
    ? audioLayers
    : [];

  const resolvedSvgLayers = svgLayers && svgLayers.length > 0
    ? svgLayers
    : [];

  const resolvedMediaLayers = (mediaLayers && mediaLayers.length > 0
    ? mediaLayers
    : (imageLayers && imageLayers.length > 0 ? imageLayers : []));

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
  const palette = React.useMemo(() => getBackgroundPalette(activeBackgroundTheme), [activeBackgroundTheme]);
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
    if (norm === 'hard-cut' || norm === 'cut') return 'cut';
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
  const transitionType =
    currentSceneIdx === 0
      ? 'intro-zoom'
      : normalizedStudioStyle || normalizeTransitionKey(currentScene?.transition) || cycleTransition;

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
    const outOpacityHold = interpolate(tIn, [0, 0.35, 1], [1, 0.85, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

    if (transitionType === 'intro-zoom') {
      const scaleVal = interpolate(currentFramesSinceSceneStart, [0, f(12)], [1.08, 1.0], { extrapolateRight: 'clamp' });
      const op = interpolate(currentFramesSinceSceneStart, [0, f(8)], [0, 1], { extrapolateRight: 'clamp' });
      return {
        incoming: { opacity: op * outroFade, transform: `scale(${scaleVal})`, filter: 'none' } as React.CSSProperties,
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

    if (transitionType === 'slide-push') {
      const slideInX = interpolate(tIn, [0, 1], [34, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const slideOutX = interpolate(tIn, [0, 1], [0, -34], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const inScale = interpolate(tIn, [0, 1], [0.96, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const outScale = interpolate(tIn, [0, 1], [1, 0.94], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const inOp = interpolate(tIn, [0, 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      return {
        incoming: { opacity: inOp * outroFade, transform: `translateX(${slideInX}%) scale(${inScale})`, filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `translateX(${slideOutX}%) scale(${outScale})`, filter: 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'whip-pan') {
      const whipInX = interpolate(tIn, [0, 1], [65, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const whipOutX = interpolate(tIn, [0, 1], [0, -65], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const inBlur = interpolate(tIn, [0, 0.5, 1], [14, 5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const outBlur = interpolate(tIn, [0, 0.6, 1], [0, 10, 16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const inOp = interpolate(tIn, [0, 0.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      return {
        incoming: { opacity: inOp * outroFade, transform: `translateX(${whipInX}%)`, filter: inBlur > 0.2 ? `blur(${inBlur}px)` : 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `translateX(${whipOutX}%)`, filter: outBlur > 0.2 ? `blur(${outBlur}px)` : 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'zoom-whip' || transitionType === 'zoom-through') {
      const isThrough = transitionType === 'zoom-through';
      const inScale = interpolate(tIn, [0, 1], [isThrough ? 0.80 : 1.18, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const outScale = interpolate(tIn, [0, 1], [1.0, isThrough ? 1.24 : 0.88], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const inBlur = interpolate(tIn, [0, 0.65, 1], [10, 3, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const outBlur = interpolate(tIn, [0, 1], [0, 10], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const inOp = interpolate(tIn, [0, 0.65], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      return {
        incoming: { opacity: inOp * outroFade, transform: `scale(${inScale})`, filter: inBlur > 0.2 ? `blur(${inBlur}px)` : 'none' } as React.CSSProperties,
        outgoing: { opacity: outOpacityHold, transform: `scale(${outScale})`, filter: outBlur > 0.2 ? `blur(${outBlur}px)` : 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'blur-dissolve') {
      const inBlur = interpolate(tIn, [0, 1], [16, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const outBlur = interpolate(tIn, [0, 1], [0, 16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const inOp = interpolate(tIn, [0, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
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
        incoming: { opacity: interpolate(tIn, [0.25, 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) * outroFade, transform: 'none', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: interpolate(tIn, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), transform: 'none', filter: 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'iris-circle') {
      const radiusPct = interpolate(tIn, [0, 1], [0, 150], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      return {
        incoming: { opacity: outroFade, clipPath: `circle(${radiusPct}% at 50% 50%)`, transform: 'none', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: 1 - tIn * 0.25, transform: 'none', filter: 'none' } as React.CSSProperties,
        isFadeToBlack: false,
        blackOverlayOpacity: 0,
      };
    }

    if (transitionType === 'fade_to_black') {
      const blackOpacity = interpolate(tIn, [0, 0.45, 1], [0.85, 0.95, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const op = interpolate(tIn, [0.35, 0.95], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      return {
        incoming: { opacity: op * outroFade, transform: 'none', filter: 'none' } as React.CSSProperties,
        outgoing: { opacity: interpolate(tIn, [0, 0.45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), transform: 'none', filter: 'none' } as React.CSSProperties,
        isFadeToBlack: true,
        blackOverlayOpacity: blackOpacity,
      };
    }

    // Default: Smooth Crossfade with subtle cinema depth
    const dissolveOp = interpolate(tIn, [0, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const dissolveInScale = interpolate(tIn, [0, 1], [1.03, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const dissolveOutScale = interpolate(tIn, [0, 1], [1.0, 0.985], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    return {
      incoming: { opacity: dissolveOp * outroFade, transform: `scale(${dissolveInScale})`, filter: 'none' } as React.CSSProperties,
      outgoing: { opacity: outOpacityHold, transform: `scale(${dissolveOutScale})`, filter: 'none' } as React.CSSProperties,
      isFadeToBlack: false,
      blackOverlayOpacity: 0,
    };
  }, [transitionType, currentFramesSinceSceneStart, framesUntilSceneEnd, currentSceneIdx, sceneBlueprint.length, pacingMult, transitionOverlapFrames]);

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
  const renderModularScene = (
    scene: SceneBlueprintItem,
    framesSinceSceneStart = currentFramesSinceSceneStart,
    sceneBrollUrl = matchedBrollUrl
  ) => {
    const rawLayout: string = typeof scene.layoutType === 'string' && scene.layoutType ? scene.layoutType : 'card_concept';
    const norm = rawLayout.toLowerCase().replace(/[^a-z0-9]/g, '');

    // Canonical Layout Normalizer (2026 Engine - maps PascalCase & snake_case)
    let layout = rawLayout;
    if (norm.includes('curvedroadmap') || norm.includes('curvedroad')) layout = 'curved_roadmap';
    else if (norm.includes('orgchart') || norm.includes('circularorg') || norm.includes('radialorbit')) layout = 'circular_org_chart';
    else if (norm.includes('horizontalshelves') || norm.includes('shelves') || norm.includes('tierstack')) layout = 'horizontal_shelves';
    else if (norm.includes('scorecard') || norm.includes('kpidashboard')) layout = 'scorecard_dashboard';
    else if (norm.includes('tableofcontent') || norm.includes('agenda') || norm === 'toc') layout = 'table_of_contents';
    else if (norm.includes('missionvision') || norm.includes('visionmission')) layout = 'mission_vision';
    else if (norm.includes('medical') || norm.includes('clinical') || norm.includes('vitalsmonitor')) layout = 'medical_infographic';
    else if (norm.includes('roughnotation') || norm.includes('handdrawn') || norm === 'rough') layout = 'rough_notation';
    else if (norm.includes('lottiemotion') || norm === 'lottie') layout = 'lottie_motion';
    else if (norm.includes('codediff') || norm.includes('codeupgrade') || norm === 'diff') layout = 'code_diff';
    else if (norm.includes('threeglobe') || norm.includes('globe3d') || norm === 'globe') layout = 'three_globe';
    else if (norm.includes('mapflyover') || norm.includes('routemap') || norm === 'flyover') layout = 'map_flyover';
    else if (norm.includes('kinetickit') || norm.includes('kineticword') || norm === 'kinetic') layout = 'kinetic_kit';
    else if (norm.includes('statscene') || norm === 'stat' || norm === 'statcard' || norm === 'metricpill') layout = 'stat_card';
    else if (norm.includes('comparisonscene') || norm === 'comparison' || norm === 'vsbattle' || norm === 'battlecard') layout = 'comparison';
    else if (norm.includes('horizontalprocess') || norm.includes('processsteps') || norm === '5stepprocess') layout = 'horizontal_process';
    else if (norm.includes('workflowscene') || norm === 'workflow' || norm === 'pipeline' || norm === 'automation') layout = 'workflow';
    else if (norm.includes('roadmapscene') || norm === 'roadmap' || norm === 'timeline') layout = 'roadmap';
    else if (norm.includes('cardconceptscene') || norm === 'cardconcept' || norm === 'splitimage' || norm === 'splitscreen') layout = 'card_concept';
    else if (norm.includes('listscene') || norm === 'checklist' || norm === 'iconlist') layout = 'checklist';
    else if (norm.includes('chartscene') || norm === 'datavisualization' || norm === 'chart') layout = 'data_visualization';
    else if (norm.includes('hooktypographyscene') || norm === 'hookscene' || norm === 'hook') layout = 'hook';
    else if (norm.includes('quotescene')) layout = 'quote';
    else if (norm.includes('chaptertitlescene')) layout = 'chapter_title';
    else if (norm.includes('drawingstoryscene')) layout = 'drawing_story';
    else if (norm.includes('typographyscene')) layout = 'big_typography';
    else if (norm.includes('beforeafter')) layout = 'before_after_transformation';
    else if (norm.includes('creatorcelebration') || norm === 'outro') layout = 'creator_celebration';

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

    if ((layout === 'hook' || stype === 'hook') && scene.sceneNumber <= 1) {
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
    if (layout === 'chapter_title' || (layout as string) === 'chapterTitle' || (stype === 'hook' && scene.sceneNumber > 1)) {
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
          <NewspaperHeadlineCard
            headline={scene.heading || 'BREAKING INDUSTRY REPORT'}
            highlightWords={scene.highlightedWords || []}
            theme={palette?.isDark ? 'dark' : 'light'}
            width={880}
          />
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
      );
    }

    if (layout === 'data_visualization') {
      if (scene.chartItems && scene.chartItems.length >= 2 && scene.chartItems.every(c => c.value > 0)) {
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '50px 80px', zIndex: 12, gap: '32px' }}>
            {scene.heading && (
              <div style={{ textAlign: 'center', maxWidth: '1400px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                  <span style={{ width: '28px', height: '3px', backgroundColor: '#FF5722', borderRadius: '2px' }} />
                  <span style={{ fontFamily: headingFont, fontSize: '14px', fontWeight: 900, letterSpacing: '0.22em', textTransform: 'uppercase', color: '#FF5722' }}>
                    DATA INTELLIGENCE
                  </span>
                  <span style={{ width: '28px', height: '3px', backgroundColor: '#FF5722', borderRadius: '2px' }} />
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
            <AdaptiveCard theme={palette?.isDark ? 'dark' : 'light'} style={{ width: 840, padding: '32px 40px' }}>
              <AnimatedBarChart
                title=""
                items={scene.chartItems}
                theme={palette?.isDark ? 'dark' : 'light'}
              />
            </AdaptiveCard>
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
            <AdaptiveCard theme={palette?.isDark ? 'dark' : 'light'} style={{ width: 580 }}>
              <DonutBreakdown
                slices={scene.donutSlices}
                centerValue={scene.statValue || (scene.donutSlices[0] ? `${scene.donutSlices[0].value}%` : undefined)}
                centerLabel={scene.heading}
                theme={palette?.isDark ? 'dark' : 'light'}
              />
            </AdaptiveCard>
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
          <StickyNoteCard
            title={scene.heading}
            text={noteText}
            colorHue="yellow"
            width={480}
          />
        </div>
      );
    }

    if (layout === 'numbered_steps') {
      if (scene.listItems && scene.listItems.length >= 2) {
        const stepItems = scene.listItems.map((item) => ({ title: item, description: undefined }));
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 120px', zIndex: 12 }}>
            <AdaptiveCard theme={palette?.isDark ? 'dark' : 'light'} style={{ width: 680 }}>
              <NumberedStepsCard
                title={scene.heading}
                steps={stepItems}
                theme={palette?.isDark ? 'dark' : 'light'}
              />
            </AdaptiveCard>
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
          <SocialPostMockup
            postText={postContent}
            authorName={scene.quoteAuthor}
            theme={palette?.isDark ? 'dark' : 'light'}
            width={580}
          />
        </div>
      );
    }

    if (layout === 'chat_dialogue') {
      if (scene.chatMessages && scene.chatMessages.length >= 2) {
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
            <ChatConversation
              messages={scene.chatMessages}
              theme={palette?.isDark ? 'dark' : 'light'}
              width={520}
            />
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
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <TypingSearchBar
            title={query}
            theme={palette?.isDark ? 'dark' : 'light'}
          />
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
      return (
        <ThreeGlobeScene
          heading={scene.heading || (scene as any).title || 'Global Scale'}
          supportingText={scene.supportingText || scene.narrationSegment?.text}
          statLabel={(scene as any).statLabel || 'Key Metric'}
          statValue={(scene as any).statValue || (scene as any).keyTakeaway || '100%'}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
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
      return <ComparisonScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    if (layout === 'quote') {
      return (
        <QuoteScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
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
      ? sfxEvents.filter(
          (ev) =>
            Boolean(ev?.sfxUrl) &&
            Number.isFinite(ev.startFrame) &&
            ev.startFrame >= 0 &&
            Number.isFinite(ev.volume) &&
            ev.volume > 0 &&
            ev.volume <= 1
        )
      : [];
    if (validBackendSfx.length > 0) return validBackendSfx;

    const HOOK_SFX = [
      '/assets/reusable/sound-effects/cinematic-boom.wav',
      '/assets/reusable/sound-effects/bass-drop-light.wav',
      '/assets/reusable/sound-effects/transition-sweep.wav',
      '/assets/reusable/sound-effects/hit-strong.wav',
    ];

    const TRANSITION_SWEEPS = [
      '/assets/reusable/sound-effects/whoosh-fast.wav',
      '/assets/reusable/sound-effects/transition-sweep.wav',
      '/assets/reusable/sound-effects/whoosh-short.wav',
      '/assets/reusable/sound-effects/air-rush.wav',
      '/assets/reusable/sound-effects/swipe-left.wav',
      '/assets/reusable/sound-effects/swipe-right.wav',
    ];

    const POPS_AND_CLICKS = [
      '/assets/reusable/sound-effects/pop-medium.wav',
      '/assets/reusable/sound-effects/bubble-pop.wav',
      '/assets/reusable/sound-effects/pop-soft.wav',
      '/assets/reusable/sound-effects/ui-click-pop.wav',
      '/assets/reusable/sound-effects/pop-strong.wav',
    ];

    const SUCCESS_ACHIEVEMENT = [
      '/assets/reusable/sound-effects/success-bell.wav',
      '/assets/reusable/sound-effects/trophy-sound.wav',
      '/assets/reusable/sound-effects/achievement-unlock.wav',
      '/assets/reusable/sound-effects/success-chime.wav',
      '/assets/reusable/sound-effects/score-reveal.wav',
    ];

    const WEALTH_MONEY = [
      '/assets/reusable/sound-effects/cash-register.wav',
      '/assets/reusable/sound-effects/coin-drop.wav',
      '/assets/reusable/sound-effects/coin-stack.wav',
      '/assets/reusable/sound-effects/cash-count.wav',
      '/assets/reusable/sound-effects/payment-success.wav',
    ];

    const WARNING_DANGER = [
      '/assets/reusable/sound-effects/warning-beep.wav',
      '/assets/reusable/sound-effects/negative-buzz.wav',
      '/assets/reusable/sound-effects/error-sound.wav',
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
    if (!hasVisibleCaptions) {
      return { paddingTop: 0, paddingBottom: 0 };
    }
    if (props.captionPosition === 'top') {
      return { paddingTop: 112, paddingBottom: 0 };
    }
    if (props.captionPosition === 'center') {
      return { paddingTop: 0, paddingBottom: 72 };
    }
    return { paddingTop: 0, paddingBottom: 120 };
  }, [hasVisibleCaptions, props.captionPosition]);

  return (
    <VideoVisualThemeProvider theme={visualTheme}>
      <AbsoluteFill
        style={{
          fontFamily: typographyFont,
          background: palette.bg,
          color: palette.textPrimary,
          ['--font-heading' as any]: headingFont,
          ['--font-body' as any]: typographyFont,
          ['--font-accent' as any]: accentFont,
          ['--scene-accent' as any]: (currentScene as any)?.accentColor || palette.accent,
          ['--scene-secondary' as any]: (currentScene as any)?.secondaryColor || palette.accentSecondary || palette.accent,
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
        {!hasBackgroundVideo && !hasCustomBgImage && canvasTexture === 'paper' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              pointerEvents: 'none',
              opacity: 0.45,
              backgroundImage: `repeating-linear-gradient(0deg, ${palette.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)'} 0px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, ${palette.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(15,23,42,0.02)'} 0px, transparent 1px, transparent 5px)`,
            }}
          />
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
          const sceneAccent = (currentScene as any)?.accentColor || palette.accent || '#EA580C';
          const arrowDrawProgress = interpolate(currentFramesSinceSceneStart, [4, 22], [120, 0], { extrapolateRight: 'clamp' });
          const stickerScale = spring({ frame: Math.max(0, currentFramesSinceSceneStart - 4), fps, config: { damping: 14, stiffness: 180 } });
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
            targetDurationFrames: number,
            showAnnotations: boolean,
            isIncomingTransition = false
          ) => {
            if (!targetScene) return null;
            const planForScene =
              targetScene.sceneNumber !== undefined
                ? creativeAssetsPlan?.scenes?.find(
                    (s: any) => s?.sceneNumber !== undefined && Number(s.sceneNumber) === Number(targetScene.sceneNumber)
                  )?.plan
                : creativeAssetsPlan?.scenes?.[targetIdx]?.plan;
            const rawExplicitLayout = String(targetScene.layoutType || '').toLowerCase().trim();
            const preferModularLayout = MODULAR_EXPLICIT_LAYOUTS.has(rawExplicitLayout);
            const usesCreative = !preferModularLayout && Boolean(planForScene && canRenderCreativePlan(planForScene));
            const targetStickerId = (targetScene as any)?.conceptSticker as string | undefined;
            const targetHasArrow = Boolean((targetScene as any)?.highlightArrow);
            const targetIconKeyword =
              targetStickerId && targetStickerId !== 'none'
                ? (iconKeywordMap[targetStickerId] || targetStickerId)
                : undefined;
            const targetBroll = getSceneBrollUrl(targetScene, targetIdx);
            const creativeSceneFrame =
              isIncomingTransition && transitionType !== 'cut' && localFrame < 9
                ? Math.max(localFrame, Math.round(5 + localFrame * 0.45))
                : localFrame;

            return (
              <>
                {usesCreative && planForScene ? (
                  <CreativeSceneRenderer
                    plan={planForScene}
                    sceneFrame={creativeSceneFrame}
                    sceneDurationFrames={targetDurationFrames}
                  />
                ) : (
                  renderModularScene(targetScene, localFrame, targetBroll)
                )}
                {showAnnotations && targetHasArrow && (
                  <svg
                    width="110"
                    height="90"
                    viewBox="0 0 110 90"
                    fill="none"
                    style={{
                      position: 'absolute',
                      top: '14%',
                      right: '8%',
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
                      top: isVertical ? '64px' : '56px',
                      right: isVertical ? '48px' : '72px',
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
              </>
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
        {patternLayers && patternLayers.length > 0 ? (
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
        {effectsLayers && effectsLayers.length > 0 ? (
          <MultiLayerEffectsOverlay effects={effectsLayers} />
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
              enabled={showCaptions !== false}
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
        <div style={{ position: 'absolute', inset: 0, zIndex: 56, pointerEvents: 'none' }}>
          <FilmGrainEffect intensity={0.045} />
        </div>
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
