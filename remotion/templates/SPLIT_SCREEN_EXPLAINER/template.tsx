import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { DEFAULT_FPS, secondsToFrames } from '../../constants';
import { BrandWatermark } from '../../components/BrandWatermark';
import { createBgmFadeVolume } from '@/Visual Library/engine/shared/audioFade';
import { VideoCaptions, type CaptionChunk } from '@/Visual Library/engine/captions/videocaptions';
import { MultiLayerTextOverlay, type DynamicTextLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerTextOverlay';
import { MultiLayerImageOverlay, type DynamicImageLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerImageOverlay';
import { MultiLayerSvgOverlay, type DynamicSvgLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerSvgOverlay';
import { MultiLayerEffectsOverlay, type DynamicEffectLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerEffectsOverlay';
import { MultiLayerAdjustmentOverlay, type DynamicAdjustmentLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerAdjustmentOverlay';
import { MultiLayerTransitionOverlay, type DynamicTransitionEvent } from '@/Visual Library/engine/shared/overlays/MultiLayerTransitionOverlay';
import { MultiLayerMaskOverlay, type DynamicMaskLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerMaskOverlay';
import { MultiLayerPatternOverlay, type DynamicPatternLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerPatternOverlay';
import { MultiLayerCalloutOverlay, type DynamicCalloutLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerCalloutOverlay';
import { IsometricPerspectiveOverlay, type DynamicIsometricLayer } from '@/Visual Library/engine/shared/overlays/IsometricPerspectiveOverlay';
import { MultiLayerGaugeOverlay, type DynamicGaugeLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerGaugeOverlay';
import { MultiLayerAudioVisualizerOverlay, type DynamicAudioVisualizerLayer } from '@/Visual Library/engine/shared/overlays/MultiLayerAudioVisualizerOverlay';
import { VirtualCameraLayer, type VirtualCameraConfig } from '@/Visual Library/engine/shared/overlays/VirtualCameraLayer';
import { VideoVisualThemeProvider, useVideoVisualTheme, type VideoVisualTheme } from '../../theme/VideoVisualTheme';

export interface SplitScreenExplainerProps {
  mediaSrc?: string;
  creatorVideoUrl?: string;
  watermark?: boolean;
  removeAiWatermark?: boolean;
  audioSrc?: string;
  audioUrl?: string;
  bgmUrl?: string;
  bgmVolume?: number;
  explanationMediaUrls?: string[];
  explanationImages?: string[];
  explanationVideos?: string[];
  captions?: CaptionChunk[];
  subtitleChunks?: CaptionChunk[];
  captionThemeId?: string;
  subtitleStyle?: string;
  durationSeconds?: number;
  title?: string;
  topicTitle?: string;
  aspectRatio?: '9:16';
  visualTheme?: string | Partial<VideoVisualTheme>;
  textLayers?: DynamicTextLayer[];
  imageLayers?: DynamicImageLayer[];
  svgLayers?: DynamicSvgLayer[];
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
  [key: string]: any;
}

const resolveUrl = (src?: string) => {
  if (!src || typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (!trimmed || trimmed === '[object Object]' || trimmed.includes('[object')) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }
  const cleanPath = trimmed.replace(/^\/+/, '');
  try {
    return staticFile(cleanPath);
  } catch {
    return cleanPath;
  }
};

const isVideoUrl = (url?: string): boolean => {
  if (!url || typeof url !== 'string') return false;
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url) || url.includes('/video/');
};

/**
 * Clean White Ambient Background for Split Screen Explainer
 */
const SubtleAmbientBackground: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const t = frame / fps;
  const pulseOpacity = interpolate(Math.sin(t * 0.8), [-1, 1], [0.03, 0.07]);
  const gradientAngle = (t * 8) % 360;

  return (
    <AbsoluteFill style={{ backgroundColor: '#FAFAFA', overflow: 'hidden' }}>
      {/* Delicate Dot Grid Pattern */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(rgba(0, 0, 0, 0.06) 1.5px, transparent 1.5px)',
          backgroundSize: '28px 28px',
          opacity: 0.85,
        }}
      />

      {/* Soft Warm Flame Orange Ambient Bloom (Top-Left) */}
      <div
        style={{
          position: 'absolute',
          top: '-10%',
          left: '5%',
          width: '60%',
          height: '40%',
          borderRadius: '50%',
          background: `radial-gradient(circle, rgba(255, 87, 34, ${pulseOpacity}) 0%, rgba(255, 160, 0, 0.02) 60%, transparent 80%)`,
          filter: 'blur(90px)',
          transform: `rotate(${gradientAngle}deg)`,
        }}
      />

      {/* Soft Slate Ambient Glow (Bottom-Right) */}
      <div
        style={{
          position: 'absolute',
          bottom: '-10%',
          right: '5%',
          width: '55%',
          height: '40%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255, 143, 0, 0.04) 0%, rgba(241, 245, 249, 0.6) 50%, transparent 80%)',
          filter: 'blur(80px)',
        }}
      />
    </AbsoluteFill>
  );
};

export const SplitScreenExplainerTemplate: React.FC<SplitScreenExplainerProps> = ({
  mediaSrc = '',
  creatorVideoUrl = '',
  removeAiWatermark = false,
  audioSrc = '',
  audioUrl = '',
  bgmUrl = '',
  bgmVolume = 0.12,
  explanationMediaUrls = [],
  explanationImages = [],
  explanationVideos = [],
  captions = [],
  subtitleChunks = [],
  captionThemeId = 'glow-viral',
  subtitleStyle,
  durationSeconds = 60,
  title = '',
  topicTitle = '',
  visualTheme = 'modern-saas',
  textLayers = [],
  imageLayers = [],
  svgLayers = [],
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
  watermark = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const bgmVolumeCurve = React.useMemo(
    () =>
      createBgmFadeVolume(
        typeof bgmVolume === 'number' ? bgmVolume : 0.12,
        fps,
        durationInFrames
      ),
    [bgmVolume, fps, durationInFrames]
  );

  // Active Spoken Media & Creator Facecam Video
  const rawCreatorMedia = resolveUrl(creatorVideoUrl || mediaSrc);
  const isAudioOnlySrc = /\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(rawCreatorMedia || '');
  const finalCreatorVideo = isAudioOnlySrc ? '' : rawCreatorMedia;
  const finalAudioUrl = resolveUrl(audioUrl || audioSrc || creatorVideoUrl || mediaSrc);
  const finalBgmUrl = resolveUrl(bgmUrl);
  const activeCaptions = captions.length > 0 ? captions : subtitleChunks;
  const activeCaptionTheme = captionThemeId || subtitleStyle || 'glow-viral';
  const effectiveTitle = title || topicTitle || 'Split Screen Explainer';

  // Combine and normalize explanation visuals for top 50%
  const allVisuals = React.useMemo(() => {
    const list = [
      ...explanationMediaUrls,
      ...explanationImages,
      ...explanationVideos,
    ].filter(Boolean);
    return list.length > 0
      ? list
      : ['https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1080&q=80'];
  }, [explanationMediaUrls, explanationImages, explanationVideos]);

  // Duration per explanation visual item
  const totalDuration = Math.max(5, durationSeconds);
  const totalFrames = Math.max(150, Math.round(totalDuration * fps));
  const visualDurationFrames = Math.max(90, Math.floor(totalFrames / Math.max(1, allVisuals.length)));

  // Current visual index for top 50%
  const activeVisualIdx = Math.min(
    allVisuals.length - 1,
    Math.floor(frame / visualDurationFrames)
  );
  const currentVisualUrl = resolveUrl(allVisuals[activeVisualIdx]);
  const isVisualVideo = isVideoUrl(currentVisualUrl);

  // Dynamic Camera Punch-In (+8% Zoom) for Bottom Creator Video (Every 4.5s)
  const creatorZoomCycle = 135;
  const isCreatorPunchedIn = (Math.floor(frame / creatorZoomCycle) % 2 === 1);
  const creatorZoomScale = isCreatorPunchedIn ? 1.08 : 1.0;

  // Subtle Ken Burns Camera Motion for Top Visual
  const localVisualFrame = frame % visualDurationFrames;
  const kenBurnsScale = interpolate(localVisualFrame, [0, visualDurationFrames], [1.02, 1.12], {
    extrapolateRight: 'clamp',
  });
  const kenBurnsPanX = interpolate(localVisualFrame, [0, visualDurationFrames], [0, -15], {
    extrapolateRight: 'clamp',
  });

  return (
    <VideoVisualThemeProvider theme={visualTheme}>
      <AbsoluteFill style={{ backgroundColor: '#FAFAFA' }}>
        {/* 1. CLEAN WHITE AMBIENT BACKGROUND */}
        <SubtleAmbientBackground frame={frame} fps={fps} />

        {/* 2. TOP 50%: EXPLANATION MEDIA ZONE (Images / Video Clips / Infographics) */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '50%',
            overflow: 'hidden',
            backgroundColor: '#0F172A',
            borderBottom: '3px solid #FF5722',
          }}
        >
          {isVisualVideo ? (
            <OffthreadVideo
              src={currentVisualUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: removeAiWatermark ? 'scale(1.07)' : undefined,
              }}
            />
          ) : (
            <Img
              src={currentVisualUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${kenBurnsScale}) translateX(${kenBurnsPanX}px)`,
                transformOrigin: 'center center',
              }}
            />
          )}

          {/* Top Gradient Overlay */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, transparent 35%, rgba(0,0,0,0.65) 100%)',
              pointerEvents: 'none',
            }}
          />

          {/* Top Topic Badge */}
          <div
            style={{
              position: 'absolute',
              top: 40,
              left: 36,
              right: 36,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              zIndex: 10,
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 18px',
                borderRadius: 9999,
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(12px)',
                border: '1.5px solid rgba(255, 87, 34, 0.4)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: '#FF5722',
                  boxShadow: '0 0 8px #FF5722',
                }}
              />
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 900,
                  color: '#0F172A',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  fontFamily: 'Inter, system-ui, sans-serif',
                }}
              >
                {effectiveTitle}
              </span>
            </div>

            <div
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                backgroundColor: 'rgba(0, 0, 0, 0.65)',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 800,
                fontFamily: 'Inter, system-ui, sans-serif',
              }}
            >
              Explanation Visual #{activeVisualIdx + 1}
            </div>
          </div>

          {/* ── TOP 50% DYNAMIC EXPLANATION LAYER STACK ── */}
          {patternLayers && patternLayers.length > 0 ? (
            <MultiLayerPatternOverlay patterns={patternLayers} />
          ) : null}

          {imageLayers && imageLayers.length > 0 ? (
            <MultiLayerImageOverlay layers={imageLayers} />
          ) : null}

          {svgLayers && svgLayers.length > 0 ? (
            <MultiLayerSvgOverlay layers={svgLayers} />
          ) : null}

          {isometricLayers && isometricLayers.length > 0 ? (
            <IsometricPerspectiveOverlay layers={isometricLayers} />
          ) : null}

          {gaugeLayers && gaugeLayers.length > 0 ? (
            <MultiLayerGaugeOverlay gauges={gaugeLayers} />
          ) : null}

          {audioVisualizerLayers && audioVisualizerLayers.length > 0 ? (
            <MultiLayerAudioVisualizerOverlay visualizers={audioVisualizerLayers} />
          ) : null}

          {textLayers && textLayers.length > 0 ? (
            <MultiLayerTextOverlay layers={textLayers} defaultHeadingFont="Montserrat, sans-serif" />
          ) : null}

          {calloutLayers && calloutLayers.length > 0 ? (
            <MultiLayerCalloutOverlay callouts={calloutLayers} />
          ) : null}

          {effectsLayers && effectsLayers.length > 0 ? (
            <MultiLayerEffectsOverlay effects={effectsLayers} />
          ) : null}
        </div>

        {/* 3. CENTER SPLIT DIVIDER BAR */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            right: 0,
            height: 6,
            backgroundColor: '#FF5722',
            zIndex: 30,
            boxShadow: '0 0 16px rgba(255, 87, 34, 0.8)',
          }}
        />

        {/* 4. BOTTOM 50%: CREATOR VIDEO ZONE (Facecam / Talking Head) */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            width: '100%',
            height: '50%',
            overflow: 'hidden',
            backgroundColor: '#1E293B',
          }}
        >
          {finalCreatorVideo && isVideoUrl(finalCreatorVideo) ? (
            <OffthreadVideo
              src={finalCreatorVideo}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${creatorZoomScale})`,
                transformOrigin: 'center center',
                transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
          ) : finalCreatorVideo ? (
            <Img
              src={finalCreatorVideo}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 24,
                padding: '0 48px',
                background: 'radial-gradient(ellipse at 50% 40%, #1E293B 0%, #0F172A 65%, #020617 100%)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 52 }}>
                {Array.from({ length: 18 }).map((_, idx) => {
                  const h = 14 + Math.round(Math.abs(Math.sin(frame * 0.22 + idx * 0.65)) * 38);
                  return (
                    <div
                      key={idx}
                      style={{
                        width: 7,
                        height: h,
                        borderRadius: 999,
                        background: idx % 2 === 0 ? '#FF5722' : '#38BDF8',
                        opacity: 0.9,
                      }}
                    />
                  );
                })}
              </div>
              <p style={{ fontSize: 32, fontWeight: 800, color: '#FFFFFF', margin: 0, textAlign: 'center', lineHeight: 1.25 }}>
                {effectiveTitle}
              </p>
            </div>
          )}

          {/* Creator Label Badge */}
          <div
            style={{
              position: 'absolute',
              bottom: 36,
              left: 36,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 9999,
              backgroundColor: 'rgba(0, 0, 0, 0.72)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 800,
              zIndex: 10,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#22C55E' }} />
            <span>Creator Reaction / Narration</span>
          </div>
        </div>

        {/* 5. SCENE TRANSITION SFX EVENTS */}
        {allVisuals.map((_, idx) => {
          const startFrame = idx * visualDurationFrames;
          const sfxFile = idx === 0 ? 'assets/reusable/sfx/pop.mp3' : 'assets/reusable/sfx/whoosh.wav';
          return (
            <Sequence key={`sfx-${idx}`} from={startFrame} durationInFrames={Math.round(fps * 1.5)}>
              <Audio src={resolveUrl(sfxFile)} volume={0.22} />
            </Sequence>
          );
        })}

        {/* 6. CREATIVE ASSETS CAPTIONS (Positioned in Center Safe-Zone) */}
        {activeCaptions.length > 0 && (
          <VideoCaptions
            captions={activeCaptions}
            styleId={activeCaptionTheme}
            position="center"
            isLightCanvas
          />
        )}

        {/* 7. ORIGINAL CREATOR AUDIO */}
        {finalAudioUrl && (
          <Audio
            src={finalAudioUrl}
            volume={1.0}
          />
        )}

        {/* 8. BACKGROUND MUSIC (12% Default Volume, smooth 1s in / 2s out fade) */}
        {finalBgmUrl && finalBgmUrl !== 'none' && (
          <Audio
            src={finalBgmUrl}
            volume={bgmVolumeCurve}
            loop
          />
        )}
        {!finalBgmUrl && bgmUrl !== 'none' && (
          <Audio
            src={resolveUrl('assets/reusable/music/parasail-silent-partner.mp3')}
            volume={bgmVolumeCurve}
            loop
          />
        )}
        <BrandWatermark watermark={watermark} isLandscape={false} />
      </AbsoluteFill>
    </VideoVisualThemeProvider>
  );
};

export const SplitScreenExplainerComposition: React.FC = () => (
  <Composition
    id="SPLIT-SCREEN-EXPLAINER"
    component={SplitScreenExplainerTemplate}
    durationInFrames={secondsToFrames(60, DEFAULT_FPS)}
    fps={DEFAULT_FPS}
    width={1080}
    height={1920}
    defaultProps={{
      durationSeconds: 60,
      title: 'Split Screen Explainer',
      explanationMediaUrls: [],
    }}
    calculateMetadata={({ props }) => {
      const p = props as SplitScreenExplainerProps;
      const durationSeconds = Math.max(5, Math.min(90, Number(p.durationSeconds) || 60));
      return {
        durationInFrames: secondsToFrames(durationSeconds, DEFAULT_FPS),
        fps: DEFAULT_FPS,
        width: 1080,
        height: 1920,
      };
    }}
  />
);

