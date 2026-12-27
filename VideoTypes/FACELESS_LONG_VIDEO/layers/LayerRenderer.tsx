import React from 'react';
import { NativeImg, FrameLoop, NativeVideo } from '../engine/nativePrimitives';
import { VideoCaptions, type CaptionChunk } from '../_vendor/video-components/captions/videocaptions';
import { FilmGrainEffect, PaperTextureOverlay } from '../_vendor/video-components/animations/videoeffects';
import { UniversalLowerThird, type ChapterCardEvent } from '../_vendor/video-components/shared/overlays/UniversalLowerThird';
import { UniversalStickerLayer, type StickerEvent } from '../_vendor/video-components/shared/overlays/UniversalStickerLayer';
import { KineticEmojiLayer, type KineticEmojiEvent } from '../_vendor/video-components/shared/overlays/KineticEmojiLayer';
import { MultiLayerTextOverlay, type DynamicTextLayer } from '../_vendor/video-components/shared/overlays/MultiLayerTextOverlay';
import { MultiLayerImageOverlay, type DynamicImageLayer } from '../_vendor/video-components/shared/overlays/MultiLayerImageOverlay';
import { MultiLayerSvgOverlay, type DynamicSvgLayer } from '../_vendor/video-components/shared/overlays/MultiLayerSvgOverlay';
import { MultiLayerEffectsOverlay, type DynamicEffectLayer } from '../_vendor/video-components/shared/overlays/MultiLayerEffectsOverlay';
import { MultiLayerAdjustmentOverlay, type DynamicAdjustmentLayer } from '../_vendor/video-components/shared/overlays/MultiLayerAdjustmentOverlay';
import { MultiLayerTransitionOverlay, type DynamicTransitionEvent } from '../_vendor/video-components/shared/overlays/MultiLayerTransitionOverlay';
import { MultiLayerMaskOverlay, type DynamicMaskLayer } from '../_vendor/video-components/shared/overlays/MultiLayerMaskOverlay';
import { MultiLayerPatternOverlay, type DynamicPatternLayer } from '../_vendor/video-components/shared/overlays/MultiLayerPatternOverlay';
import { MultiLayerCalloutOverlay, type DynamicCalloutLayer } from '../_vendor/video-components/shared/overlays/MultiLayerCalloutOverlay';
import { IsometricPerspectiveOverlay, type DynamicIsometricLayer } from '../_vendor/video-components/shared/overlays/IsometricPerspectiveOverlay';
import { MultiLayerGaugeOverlay, type DynamicGaugeLayer } from '../_vendor/video-components/shared/overlays/MultiLayerGaugeOverlay';
import { MultiLayerAudioVisualizerOverlay, type DynamicAudioVisualizerLayer } from '../_vendor/video-components/shared/overlays/MultiLayerAudioVisualizerOverlay';
import { MultiLayerBackgroundOverlay, type DynamicBackgroundLayer } from '../_vendor/video-components/shared/overlays/MultiLayerBackgroundOverlay';
import { CanvasGraphicsLayer } from '../_vendor/video-components/shared/layers/CanvasGraphicsLayer';
import type { BackgroundColorPalette } from '../_vendor/video-components/backgrounds/BackgroundCatalog';
import { BrandWatermark } from '../../components/BrandWatermark';
import { GithubRemotionCaption, isGithubRemotionCaptionStyle } from '../../captions/github-remotion-styles/GithubRemotionCaption';
import { isVideoMedia as isVideoFile } from '../../utils/safeMedia';
import type { TransitionPairResult } from '../utils/transitionEngine';
import type { DynamicMediaLayer, TimedLayer } from '../config/videoConfig';

function hexToRgba(hex: string | undefined, alpha: number, fallbackRgba: string): string {
  if (!hex || typeof hex !== 'string') return fallbackRgba;
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallbackRgba;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface BackgroundLayerGroupProps {
  fps: number;
  durationInFrames: number;
  isDraftMode: boolean;
  hasBackgroundVideo: boolean;
  hasSourceAudio?: boolean;
  sourceDurationSeconds?: number;
  resolvedMediaSrc: string;
  resolvedAudioSrc: string;
  mediaTrimStartSeconds: number;
  sourceAudioVolume: number;
  hasCustomBgImage: boolean;
  resolvedCustomBgUrl: string;
  resolvedBackgroundLayers: DynamicBackgroundLayer[];
  activeBackgroundTheme: string;
  canvasTexture: string;
  palette: BackgroundColorPalette;
  isModularCardScene: boolean;
  resolvedSceneBroll: string;
  enableParticles?: boolean;
}

export const BackgroundLayerGroup: React.FC<BackgroundLayerGroupProps> = ({
  fps,
  durationInFrames,
  isDraftMode,
  hasBackgroundVideo,
  hasSourceAudio,
  sourceDurationSeconds,
  resolvedMediaSrc,
  resolvedAudioSrc,
  mediaTrimStartSeconds,
  sourceAudioVolume,
  hasCustomBgImage,
  resolvedCustomBgUrl,
  resolvedBackgroundLayers,
  activeBackgroundTheme,
  canvasTexture,
  palette,
  isModularCardScene,
  resolvedSceneBroll,
  enableParticles,
}) => {
  const isAtmosphericTheme =
    !hasBackgroundVideo &&
    !hasCustomBgImage &&
    canvasTexture !== 'paper' &&
    typeof activeBackgroundTheme === 'string' &&
    /particles|aurora|cosmic|nebula|midnight|cyber|space/i.test(activeBackgroundTheme);

  const shouldRenderParticles =
    enableParticles === true || (enableParticles !== false && !isDraftMode && isAtmosphericTheme);
  const particleColor = palette.isDark
    ? hexToRgba(palette.accent, 0.36, 'rgba(248, 250, 252, 0.32)')
    : hexToRgba(palette.accent, 0.16, 'rgba(15, 23, 42, 0.14)');

  return (
    <>
      {hasBackgroundVideo && resolvedMediaSrc ? (
        (() => {
          // Only treat background video as carrying narration/audio when explicitly verified via hasSourceAudio
          const videoHasVoice = hasSourceAudio === true && !resolvedAudioSrc;
          const safeVol = Number.isFinite(Number(sourceAudioVolume))
            ? Math.min(1, Math.max(0, Number(sourceAudioVolume)))
            : 1;
          const loopDurationFrames =
            Number.isFinite(Number(sourceDurationSeconds)) && Number(sourceDurationSeconds) > 0
              ? Math.max(1, Math.round(Number(sourceDurationSeconds) * fps))
              : Math.max(1, durationInFrames);
          const bgVideo = (
            <NativeVideo
              src={resolvedMediaSrc}
              startFrom={Math.round(mediaTrimStartSeconds * fps)}
              volume={videoHasVoice ? safeVol : 0}
              style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(3px)' }}
            />
          );
          return (
            <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
              {videoHasVoice ? bgVideo : <FrameLoop durationInFrames={loopDurationFrames}>{bgVideo}</FrameLoop>}
              <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(2, 6, 23, 0.6)' }} />
            </div>
          );
        })()
      ) : hasCustomBgImage && resolvedCustomBgUrl ? (
        <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
          <NativeImg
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

      {!isDraftMode &&
        !hasBackgroundVideo &&
        !hasCustomBgImage &&
        isModularCardScene &&
        resolvedSceneBroll &&
        resolvedSceneBroll !== resolvedMediaSrc &&
        palette.isDark &&
        typeof activeBackgroundTheme === 'string' &&
        !activeBackgroundTheme.startsWith('solid-') &&
        !activeBackgroundTheme.startsWith('#') &&
        !activeBackgroundTheme.startsWith('hex-') &&
        !activeBackgroundTheme.startsWith('grad-') &&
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
              <FrameLoop durationInFrames={Math.max(1, durationInFrames)}>
                <NativeVideo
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
              </FrameLoop>
            ) : (
              <NativeImg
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

      {shouldRenderParticles && (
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
                color: particleColor,
                speed: 0.35,
                maxRadius: 2.5,
              },
            },
          ]}
        />
      )}
    </>
  );
};

export interface ForegroundLayerGroupProps {
  fps: number;
  currentTimeSec: number;
  durationSeconds: number;
  isDraftMode: boolean;
  pacingStyle: string;
  aspectRatio?: '16:9';
  palette: BackgroundColorPalette;
  isLightBackground: boolean;
  headingFont: string;
  typographyFont: string;
  creatorHandle: string;
  watermark: boolean;
  hasSubjectCutout: boolean;
  resolvedCutoutSrc: string;
  mediaTrimStartSeconds: number;
  resolvedAudioSrc: string;
  patternLayers: Array<TimedLayer<DynamicPatternLayer>>;
  resolvedMediaLayers: Array<TimedLayer<DynamicMediaLayer | DynamicImageLayer>>;
  resolvedSvgLayers: Array<TimedLayer<DynamicSvgLayer>>;
  isometricLayers: Array<TimedLayer<DynamicIsometricLayer>>;
  gaugeLayers: Array<TimedLayer<DynamicGaugeLayer>>;
  audioVisualizerLayers: Array<TimedLayer<DynamicAudioVisualizerLayer>>;
  maskLayers: Array<TimedLayer<DynamicMaskLayer>>;
  adjustmentLayers: Array<TimedLayer<DynamicAdjustmentLayer>>;
  effectsLayers: Array<TimedLayer<DynamicEffectLayer>>;
  resolvedTransitionEvents: DynamicTransitionEvent[];
  transitionPair: TransitionPairResult;
  resolvedStickerEvents: StickerEvent[];
  stickerPackId?: string;
  enableKineticEmojis: boolean;
  emojiEvents: KineticEmojiEvent[];
  allCaptionWords: Array<{ word: string; start: number; end: number }>;
  resolvedTextLayers: Array<TimedLayer<DynamicTextLayer>>;
  calloutLayers: Array<TimedLayer<DynamicCalloutLayer>>;
  chapterEvents: ChapterCardEvent[];
  lowerThirdId?: string;
  showCaptions: boolean;
  activeCaptions: CaptionChunk[];
  subtitleStyle?: string;
  captionPosition?: 'bottom' | 'center' | 'top';
  enableFilmGrain?: boolean;
  filmGrainIntensity?: number;
}

export const ForegroundLayerGroup: React.FC<ForegroundLayerGroupProps> = ({
  fps,
  currentTimeSec,
  durationSeconds,
  isDraftMode,
  pacingStyle,
  aspectRatio,
  palette,
  isLightBackground,
  headingFont,
  typographyFont,
  creatorHandle,
  watermark,
  hasSubjectCutout,
  resolvedCutoutSrc,
  mediaTrimStartSeconds,
  resolvedAudioSrc,
  patternLayers,
  resolvedMediaLayers,
  resolvedSvgLayers,
  isometricLayers,
  gaugeLayers,
  audioVisualizerLayers,
  maskLayers,
  adjustmentLayers,
  effectsLayers,
  resolvedTransitionEvents,
  transitionPair,
  resolvedStickerEvents,
  stickerPackId,
  enableKineticEmojis,
  emojiEvents,
  allCaptionWords,
  resolvedTextLayers,
  calloutLayers,
  chapterEvents,
  lowerThirdId,
  showCaptions,
  activeCaptions,
  subtitleStyle,
  captionPosition,
  enableFilmGrain = false,
  filmGrainIntensity = 0.28,
}) => {
  const resolvedThemeId =
    subtitleStyle && subtitleStyle !== 'bold_yellow' && subtitleStyle !== 'netflix-yellow'
      ? subtitleStyle
      : 'classic-clean';

  return (
    <>
      {!isDraftMode && pacingStyle === 'dynamic' && patternLayers && patternLayers.length > 0 ? (
        <MultiLayerPatternOverlay patterns={patternLayers} />
      ) : null}

      {resolvedMediaLayers && resolvedMediaLayers.length > 0 ? (
        <MultiLayerImageOverlay layers={resolvedMediaLayers as DynamicImageLayer[]} />
      ) : null}

      {resolvedSvgLayers && resolvedSvgLayers.length > 0 ? (
        <MultiLayerSvgOverlay layers={resolvedSvgLayers} />
      ) : null}

      {isometricLayers && isometricLayers.length > 0 ? (
        <IsometricPerspectiveOverlay layers={isometricLayers} />
      ) : null}

      {gaugeLayers && gaugeLayers.length > 0 ? (
        <MultiLayerGaugeOverlay gauges={gaugeLayers} />
      ) : null}

      {audioVisualizerLayers && audioVisualizerLayers.length > 0 ? (
        <MultiLayerAudioVisualizerOverlay visualizers={audioVisualizerLayers} audioSrc={resolvedAudioSrc} />
      ) : null}

      {maskLayers && maskLayers.length > 0 ? (
        <MultiLayerMaskOverlay masks={maskLayers} />
      ) : null}

      {adjustmentLayers && adjustmentLayers.length > 0 ? (
        <MultiLayerAdjustmentOverlay layers={adjustmentLayers} />
      ) : null}

      {effectsLayers && effectsLayers.length > 0 ? (
        <MultiLayerEffectsOverlay
          effects={
            isDraftMode
              ? effectsLayers.slice(0, 1).map((e) => ({
                  ...e,
                  ...(typeof (e as any).intensity === 'number'
                    ? { intensity: Math.min(0.45, (e as any).intensity) }
                    : {}),
                }))
              : pacingStyle === 'dynamic'
                ? effectsLayers
                : effectsLayers.slice(0, 1)
          }
        />
      ) : null}

      {resolvedTransitionEvents.length > 0 ? (
        <MultiLayerTransitionOverlay transitions={resolvedTransitionEvents} />
      ) : null}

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

      {hasSubjectCutout && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 30, pointerEvents: 'none' }}>
          <NativeVideo
            src={resolvedCutoutSrc}
            startFrom={Math.round(mediaTrimStartSeconds * fps)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            volume={0}
          />
        </div>
      )}

      {stickerPackId && stickerPackId !== 'none' && resolvedStickerEvents.length > 0 ? (
        <UniversalStickerLayer stickerEvents={resolvedStickerEvents} stickerPackId={stickerPackId} />
      ) : null}

      {enableKineticEmojis && (
        <KineticEmojiLayer
          events={emojiEvents}
          words={allCaptionWords}
          enabled={enableKineticEmojis}
          position="above-caption"
        />
      )}

      {resolvedTextLayers && resolvedTextLayers.length > 0 ? (
        <MultiLayerTextOverlay layers={resolvedTextLayers} defaultHeadingFont={headingFont} />
      ) : null}

      {calloutLayers && calloutLayers.length > 0 ? (
        <MultiLayerCalloutOverlay callouts={calloutLayers} />
      ) : null}

      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: `${Math.min(100, Math.max(0, (currentTimeSec / Math.max(1, durationSeconds)) * 100))}%`,
          height: '6px',
          background: `linear-gradient(90deg, ${palette.accent || '#38BDF8'}, ${palette.accentSecondary || palette.accent || '#818CF8'})`,
          zIndex: 40,
          boxShadow: `0 0 12px ${hexToRgba(palette.accent, 0.65, 'rgba(56, 189, 248, 0.65)')}`,
          pointerEvents: 'none',
        }}
      />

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

      <UniversalLowerThird chapterEvents={chapterEvents} lowerThirdId={lowerThirdId} />

      {showCaptions !== false && activeCaptions.length > 0 && (
        isGithubRemotionCaptionStyle(subtitleStyle) ? (
          <GithubRemotionCaption
            captions={activeCaptions.map((c) => ({
              text: c.text,
              start: c.start,
              end: c.end,
            }))}
            styleName={subtitleStyle!}
            position={captionPosition || 'bottom'}
          />
        ) : (
          <VideoCaptions
            captions={activeCaptions}
            styleId={resolvedThemeId}
            position={captionPosition || 'bottom'}
            fontFamily={`${typographyFont}, "Noto Sans Devanagari", sans-serif`}
            isLightCanvas={isLightBackground}
            enabled={Boolean(showCaptions)}
          />
        )
      )}

      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 55,
          pointerEvents: 'none',
        }}
      />
      {!isDraftMode && enableFilmGrain === true && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 56, pointerEvents: 'none' }}>
          <FilmGrainEffect
            intensity={
              Number.isFinite(Number(filmGrainIntensity))
                ? Math.min(1, Math.max(0, Number(filmGrainIntensity)))
                : 0.28
            }
          />
        </div>
      )}
      <BrandWatermark watermark={watermark} isLandscape />
    </>
  );
};

