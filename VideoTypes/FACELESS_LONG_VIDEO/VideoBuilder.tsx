import React from 'react';
import {
  StageFill,
  VideoComposition,
  useVideoFrame,
  useVideoSettings,
} from './engine/nativePrimitives';
import { VideoVisualThemeProvider } from '../theme/VideoVisualTheme';
import { DEFAULT_SHUTTER_ANGLE_DEGREES } from './config/designSystem';
import { DEFAULT_FPS, MAX_FACELESS_VIDEO_SECONDS, secondsToFrames } from '../constants';
import { isValidMediaUrl, safeResolveMediaSrc } from '../utils/safeMedia';
import { resolveCreativeFontStack } from './fonts/fontCatalog';
import {
  EMPTY_LAYER_ARRAY,
  resolveFacelessPalette,
  type FacelessLongVideoProps,
} from './config/videoConfig';
import { useFontLoader } from './hooks/useFontLoader';
import { useMediaResolver } from './hooks/useMediaResolver';
import { useCaptionProcessor } from './hooks/useCaptionProcessor';
import { resolveSceneBrollUrl } from './helpers/mediaResolver';
import {
  buildResolvedTransitionEvents,
  computeTransitionPair,
  getSceneTiming,
  normalizeTransitionKey,
} from './helpers/transitionEngine';
import { SceneRenderer } from './scenes/SceneRenderer';
import { AudioRenderer } from './audio/AudioRenderer';
import { BackgroundLayerGroup, ForegroundLayerGroup } from './layers/LayerRenderer';

export type { FacelessLongVideoProps };

const resolveDurationSeconds = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0
    ? Math.max(5, Math.min(MAX_FACELESS_VIDEO_SECONDS, n))
    : 60;
};

export function FacelessLongVideoTemplate(props: FacelessLongVideoProps) {
  const {
    captions = [],
    subtitleChunks = [],
    durationSeconds = 60,
    mediaTrimStartSeconds = 0,
    sourceAudioVolume = 1.0,
    creatorHandle = '',
    watermark = false,
    backgroundTheme = 'solid-white',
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
    headingFont: rawHeadingFont,
    typographyFont: rawTypographyFont,
    accentFont,
    canvasTexture = 'solid',
    motionBlurShutterAngle: rawMotionBlurShutterAngle = DEFAULT_SHUTTER_ANGLE_DEGREES,
    renderQualityMode = 'final',
    brandColorLock,
    duckingDb = -14,
    sceneTransitionStyle,
    pacingStyle = 'cinematic',
    templateConfig = {
      captionThemeId: 'bold_yellow',
      lowerThirdId: 'tech_modern',
      stickerPackId: 'none',
    },
    brollUrls = [],
    sceneBlueprint = [],
    showCaptions = true,
  } = props;

  const safeDurationSeconds = resolveDurationSeconds(durationSeconds);
  const safeTemplateConfig = templateConfig && typeof templateConfig === 'object' ? templateConfig : {};

  const isDraftMode = renderQualityMode === 'draft';
  const motionBlurShutterAngle = isDraftMode ? 0 : rawMotionBlurShutterAngle;

  const headingFont = resolveCreativeFontStack(fontFamily || rawHeadingFont || 'Montserrat, sans-serif', 'display');
  const typographyFont = resolveCreativeFontStack(rawTypographyFont || fontFamily || 'Montserrat, sans-serif', 'body');
  const subheadingFont = headingFont;
  const resolvedAccentFont = accentFont?.trim()
    ? resolveCreativeFontStack(accentFont, 'handwriting')
    : headingFont;
  const isCinematicMood = pacingStyle === 'cinematic' || pacingStyle === 'documentary';
  const headingKerning = isCinematicMood ? '0.015em' : '-0.03em';
  const bodyKerning = isCinematicMood ? '0.01em' : '-0.01em';

  useFontLoader(headingFont, subheadingFont, typographyFont, resolvedAccentFont);

  const { fps, durationInFrames, width, height } = useVideoSettings();
  const frame = useVideoFrame();
  const currentTimeSec = frame / fps;

  const {
    canonicalMedia,
    canonicalMusic,
    resolvedMediaSrc,
    resolvedAudioSrc,
    resolvedCutoutSrc,
    hasBackgroundVideo,
    hasSubjectCutout,
    resolvedCustomBgUrl,
    hasCustomBgImage,
    isMusicEnabled,
    resolvedMusicSrc,
    allBrollList,
  } = useMediaResolver(props);
  const effectiveTrimStartSeconds = canonicalMedia.trimStartSeconds ?? mediaTrimStartSeconds;

  const safeSceneBlueprint = React.useMemo(() => {
    const list = Array.isArray(sceneBlueprint) ? sceneBlueprint : EMPTY_LAYER_ARRAY;
    const starts = list.map((sc, i) =>
      i === 0 ? 0 : getSceneTiming(sc, i, fps, list.length, safeDurationSeconds).startFrame
    );
    return list.map((sc, i) => ({
      ...sc,
      visualStartFrame: starts[i],
      visualEndFrame: starts[i + 1] ?? Math.round(safeDurationSeconds * fps),
    }));
  }, [sceneBlueprint, fps, safeDurationSeconds]);

  const {
    activeCaptions,
    mergedSpeechIntervals,
    allCaptionWords,
    speechActiveIntervals,
  } = useCaptionProcessor(captions, subtitleChunks, showCaptions, safeSceneBlueprint, safeDurationSeconds, fps);

  let activeSceneIdx = 0;
  safeSceneBlueprint.forEach((scene, idx) => {
    if (frame >= getSceneTiming(scene, idx, fps, safeSceneBlueprint.length, safeDurationSeconds).startFrame) {
      activeSceneIdx = idx;
    }
  });
  const currentScene = safeSceneBlueprint[activeSceneIdx] || safeSceneBlueprint[0];
  const prevSceneIdx = activeSceneIdx > 0 ? activeSceneIdx - 1 : -1;
  const previousScene = prevSceneIdx >= 0 ? safeSceneBlueprint[prevSceneIdx] : undefined;
  const currentSceneIdx = activeSceneIdx;

  const resolvedTextLayers = Array.isArray(textLayers) && textLayers.length > 0 ? textLayers : EMPTY_LAYER_ARRAY;
  const resolvedBackgroundLayers = Array.isArray(backgroundLayers) && backgroundLayers.length > 0 ? backgroundLayers : EMPTY_LAYER_ARRAY;
  const resolvedAudioLayers = Array.isArray(audioLayers) && audioLayers.length > 0 ? audioLayers : EMPTY_LAYER_ARRAY;
  const resolvedSvgLayers = Array.isArray(svgLayers) && svgLayers.length > 0 ? svgLayers : EMPTY_LAYER_ARRAY;
  const resolvedMediaLayers =
    Array.isArray(mediaLayers) && mediaLayers.length > 0
      ? mediaLayers
      : Array.isArray(imageLayers) && imageLayers.length > 0
        ? imageLayers
        : EMPTY_LAYER_ARRAY;

  const matchedBrollUrl = resolveSceneBrollUrl(brollUrls, currentScene, currentSceneIdx);
  const activeBackgroundTheme =
    hasBackgroundVideo || hasCustomBgImage ? 'solid-black' : backgroundTheme || 'solid-white';

  const palette = React.useMemo(
    () => resolveFacelessPalette(activeBackgroundTheme, brandColorLock),
    [activeBackgroundTheme, brandColorLock]
  );
  const isLightBackground = !palette.isDark;

  const activeTiming = getSceneTiming(currentScene, currentSceneIdx, fps, safeSceneBlueprint.length, safeDurationSeconds);
  const sceneStartFrame = activeTiming.startFrame;
  const sceneEndFrame = activeTiming.endFrame;
  const sceneTotalFrames = activeTiming.totalFrames;
  const currentFramesSinceSceneStart = Math.max(0, frame - sceneStartFrame);
  const framesUntilSceneEnd = Math.max(0, sceneEndFrame - frame);

  const TRANSITION_CYCLE = ['crossfade', 'slide-push', 'zoom-whip', 'blur-dissolve'] as const;
  const cycleTransition = TRANSITION_CYCLE[currentSceneIdx % TRANSITION_CYCLE.length];
  const normalizedStudioStyle = normalizeTransitionKey(sceneTransitionStyle);
  const rawTransitionType =
    currentSceneIdx === 0
      ? 'intro-zoom'
      : normalizeTransitionKey(currentScene?.transition || (currentScene as { transitionType?: string } | undefined)?.transitionType) ||
        normalizedStudioStyle ||
        cycleTransition;
  const transitionType =
    pacingStyle !== 'dynamic' && (rawTransitionType === 'glitch-cut' || rawTransitionType === 'flash-cut')
      ? 'crossfade'
      : rawTransitionType;

  const pacingMult =
    pacingStyle === 'dynamic' ? 0.75 : pacingStyle === 'clean' ? 1.1 : pacingStyle === 'documentary' ? 1.05 : 1.0;

  const rawOverlapDuration =
    transitionType === 'cut'
      ? 0
      : transitionType === 'glitch-cut' || transitionType === 'flash-cut'
        ? Math.max(6, Math.round(9 * pacingMult))
        : Math.max(8, Math.round(14 * pacingMult));
  const prevTotalFrames =
    previousScene && prevSceneIdx >= 0
      ? getSceneTiming(previousScene, prevSceneIdx, fps, safeSceneBlueprint.length, safeDurationSeconds).totalFrames
      : 0;
  const maxSafeOverlap = Math.min(
    rawOverlapDuration,
    Math.floor(sceneTotalFrames * 0.4),
    Math.floor(prevTotalFrames * 0.4)
  );
  const transitionOverlapFrames =
    currentSceneIdx > 0 && previousScene && transitionType !== 'cut' && maxSafeOverlap >= 4 ? maxSafeOverlap : 0;
  const showOutgoingTransition =
    transitionOverlapFrames > 0 && currentFramesSinceSceneStart < transitionOverlapFrames;

  const transitionPair = React.useMemo(
    () =>
      computeTransitionPair({
        transitionType,
        currentFramesSinceSceneStart,
        framesUntilSceneEnd,
        currentSceneIdx,
        sceneCount: safeSceneBlueprint.length,
        pacingMult,
        transitionOverlapFrames,
        motionBlurShutterAngle,
      }),
    [
      transitionType,
      currentFramesSinceSceneStart,
      framesUntilSceneEnd,
      currentSceneIdx,
      safeSceneBlueprint.length,
      pacingMult,
      transitionOverlapFrames,
      motionBlurShutterAngle,
    ]
  );

  const resolvedTransitionEvents = React.useMemo(
    () => buildResolvedTransitionEvents(transitionEvents, transitionType, safeSceneBlueprint, fps, safeDurationSeconds),
    [transitionEvents, transitionType, safeSceneBlueprint, fps, safeDurationSeconds]
  );

  const isModularCardScene = currentScene?.layoutType === 'split_screen';
  const resolvedSceneBroll =
    matchedBrollUrl && isValidMediaUrl(matchedBrollUrl)
      ? safeResolveMediaSrc(matchedBrollUrl, '16:9')
      : '';

  const resolvedStickerEvents = React.useMemo(() => {
    if (safeTemplateConfig.stickerPackId === '3d-presenter-man' || safeTemplateConfig.stickerPackId === 'none') {
      return [];
    }
    return Array.isArray(stickerEvents) && stickerEvents.length > 0 ? stickerEvents : [];
  }, [stickerEvents, safeTemplateConfig.stickerPackId]);

  const sfxOn = enableSfx && facelessEnableSfx;
  const hasVisibleCaptions = showCaptions !== false && activeCaptions.length > 0;
  const captionSafeZoneStyle: React.CSSProperties = React.useMemo(() => {
    const sidePad = 24;
    if (!hasVisibleCaptions) {
      return {
        paddingTop: 20,
        paddingBottom: 24,
        paddingLeft: sidePad,
        paddingRight: sidePad,
      };
    }
    if (props.captionPosition === 'top') {
      return { paddingTop: 120, paddingBottom: 24, paddingLeft: sidePad, paddingRight: sidePad };
    }
    if (props.captionPosition === 'center') {
      return { paddingTop: 20, paddingBottom: 80, paddingLeft: sidePad, paddingRight: sidePad };
    }
    return { paddingTop: 20, paddingBottom: 140, paddingLeft: sidePad, paddingRight: sidePad };
  }, [hasVisibleCaptions, props.captionPosition]);

  return (
    <VideoVisualThemeProvider theme={visualTheme}>
      <StageFill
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
        <BackgroundLayerGroup
          fps={fps}
          durationInFrames={durationInFrames}
          isDraftMode={isDraftMode}
          hasBackgroundVideo={hasBackgroundVideo}
          hasSourceAudio={canonicalMedia.hasSourceAudio ?? props.hasSourceAudio}
          sourceDurationSeconds={canonicalMedia.sourceDurationSeconds ?? props.sourceDurationSeconds}
          resolvedMediaSrc={resolvedMediaSrc}
          resolvedAudioSrc={resolvedAudioSrc}
          mediaTrimStartSeconds={effectiveTrimStartSeconds}
          sourceAudioVolume={sourceAudioVolume}
          hasCustomBgImage={hasCustomBgImage}
          resolvedCustomBgUrl={resolvedCustomBgUrl}
          resolvedBackgroundLayers={resolvedBackgroundLayers}
          activeBackgroundTheme={activeBackgroundTheme}
          canvasTexture={canvasTexture}
          palette={palette}
          isModularCardScene={isModularCardScene}
          resolvedSceneBroll={resolvedSceneBroll}
          enableParticles={props.enableAmbientParticles}
        />

        <SceneRenderer
          frame={frame}
          fps={fps}
          width={width}
          height={height}
          durationSeconds={safeDurationSeconds}
          creatorHandle={creatorHandle}
          backgroundTheme={activeBackgroundTheme}
          palette={palette}
          headingFont={headingFont}
          subheadingFont={subheadingFont}
          typographyFont={typographyFont}
          resolvedAccentFont={resolvedAccentFont}
          headingKerning={headingKerning}
          bodyKerning={bodyKerning}
          sceneBlueprint={safeSceneBlueprint}
          currentScene={currentScene}
          currentSceneIdx={currentSceneIdx}
          previousScene={previousScene}
          prevSceneIdx={prevSceneIdx}
          currentFramesSinceSceneStart={currentFramesSinceSceneStart}
          sceneTotalFrames={sceneTotalFrames}
          activeTiming={activeTiming}
          showOutgoingTransition={showOutgoingTransition}
          transitionOverlapFrames={transitionOverlapFrames}
          transitionPair={transitionPair}
          captionSafeZoneStyle={captionSafeZoneStyle}
          cameraConfig={cameraConfig}
          brollUrls={brollUrls}
          allBrollList={allBrollList}
          matchedBrollUrl={matchedBrollUrl}
        />

        <AudioRenderer
          frame={frame}
          fps={fps}
          durationInFrames={durationInFrames}
          currentTimeSec={currentTimeSec}
          isMusicEnabled={isMusicEnabled}
          resolvedMusicSrc={resolvedMusicSrc}
          resolvedAudioSrc={resolvedAudioSrc}
          mediaTrimStartSeconds={effectiveTrimStartSeconds}
          sourceAudioVolume={sourceAudioVolume}
          musicVolume={canonicalMusic.volume ?? props.musicVolume}
          bgmVolume={canonicalMusic.volume ?? props.bgmVolume}
          autoDucking={props.autoDucking}
          duckingDb={duckingDb}
          enableSfx={sfxOn}
          facelessEnableSfx={sfxOn}
          sfxEvents={sfxEvents}
          resolvedAudioLayers={resolvedAudioLayers}
          speechActiveIntervals={speechActiveIntervals}
          mergedSpeechIntervals={mergedSpeechIntervals}
          sceneBlueprint={safeSceneBlueprint}
        />

        <ForegroundLayerGroup
          fps={fps}
          currentTimeSec={currentTimeSec}
          durationSeconds={safeDurationSeconds}
          isDraftMode={isDraftMode}
          pacingStyle={pacingStyle}
          aspectRatio={props.aspectRatio}
          palette={palette}
          isLightBackground={isLightBackground}
          headingFont={headingFont}
          typographyFont={typographyFont}
          creatorHandle={creatorHandle}
          watermark={watermark}
          hasSubjectCutout={hasSubjectCutout}
          resolvedCutoutSrc={resolvedCutoutSrc}
          mediaTrimStartSeconds={effectiveTrimStartSeconds}
          resolvedAudioSrc={resolvedAudioSrc}
          patternLayers={patternLayers}
          resolvedMediaLayers={resolvedMediaLayers}
          resolvedSvgLayers={resolvedSvgLayers}
          isometricLayers={isometricLayers}
          gaugeLayers={gaugeLayers}
          audioVisualizerLayers={audioVisualizerLayers}
          maskLayers={maskLayers}
          adjustmentLayers={adjustmentLayers}
          effectsLayers={effectsLayers}
          resolvedTransitionEvents={resolvedTransitionEvents}
          transitionPair={transitionPair}
          resolvedStickerEvents={resolvedStickerEvents}
          stickerPackId={safeTemplateConfig.stickerPackId}
          enableKineticEmojis={enableKineticEmojis}
          emojiEvents={emojiEvents}
          allCaptionWords={allCaptionWords}
          resolvedTextLayers={resolvedTextLayers}
          calloutLayers={calloutLayers}
          chapterEvents={chapterEvents}
          lowerThirdId={safeTemplateConfig.lowerThirdId}
          showCaptions={showCaptions}
          activeCaptions={activeCaptions}
          subtitleStyle={props.subtitleStyle}
          captionPosition={props.captionPosition}
          enableFilmGrain={props.enableFilmGrain}
          filmGrainIntensity={props.filmGrainIntensity}
        />
      </StageFill>
    </VideoVisualThemeProvider>
  );
}

export { FacelessLongVideoTemplate as FacelessLongVideo };

export const FacelessLongVideoComposition = () => (
  <VideoComposition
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
      const p = (props || {}) as FacelessLongVideoProps;
      const durationSeconds = resolveDurationSeconds(p.durationSeconds);
      return {
        durationInFrames: secondsToFrames(durationSeconds, DEFAULT_FPS),
        fps: DEFAULT_FPS,
        width: 1920,
        height: 1080,
      };
    }}
  />
);
