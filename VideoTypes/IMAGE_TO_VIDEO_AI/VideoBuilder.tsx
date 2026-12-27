import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from '@/services/engine/runtime';
import { DEFAULT_FPS, secondsToFrames } from '../constants';
import { BrandWatermark } from '../components/BrandWatermark';
import { VideoCaptions, type CaptionChunk } from '@/video-components/captions/videocaptions';
import { MOTION_CURVES } from '@/video-components/16x9/designSystem';
import {
  DEFAULT_16X9_BGM_PATH,
  DEFAULT_16X9_SFX,
} from '@/Media/defaults16x9';

export interface ImageToVideoScene {
  id: string;
  startSeconds: number;
  endSeconds: number;
  parentStartSeconds?: number;
  parentEndSeconds?: number;
  imageUrl?: string;
  text?: string;
  cameraMotion?:
    | 'zoom-in'
    | 'zoom-out'
    | 'pan-left'
    | 'pan-right'
    | 'pan-up'
    | 'pan-down'
    | 'diagonal-tl-br'
    | 'diagonal-br-tl'
    | 'push-in'
    | 'pull-back';
  transition?: 'hard-cut' | 'dissolve' | 'push-left' | 'push-right';
  title?: string;
  fitMode?: 'blur-fill' | 'cover';
  sceneType?: 'image';
  objectPosition?: string;
  storyBeat?: 'hook' | 'buildup' | 'climax' | 'resolution';
  storyBeatTitle?: string;
  speechEnergy?: 'high-energy' | 'steady-story' | 'ambient-pause';
}

export interface ImageToVideoAiProps {
  mediaSrc?: string;
  audioSrc?: string;
  audioUrl?: string;
  watermark?: boolean;
  bgmUrl?: string;
  bgmVolume?: number;
  scenes?: ImageToVideoScene[];
  captions?: CaptionChunk[];
  subtitleChunks?: CaptionChunk[];
  durationSeconds?: number;
  renderWindowSeconds?: number;
  sourceDurationSeconds?: number;
  title?: string;
  fitMode?: 'blur-fill' | 'cover';
  aspectRatio?: '16:9';
  captionThemeId?: string;
  subtitleStyle?: string;
  removeAiWatermark?: boolean;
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

const isValidAudioUrl = (url?: string): boolean => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '[object Object]' || trimmed.includes('[object')) return false;
  return /^(https?:|data:|blob:|\/)/i.test(trimmed);
};

/**
 * Subtle Ken Burns Camera Motion & Scene Renderer
 * Restricted strictly to user-uploaded images.
 */
const SceneRenderer: React.FC<{
  scene: ImageToVideoScene;
  fps: number;
  sceneIndex?: number;
  globalFitMode?: 'blur-fill' | 'cover';
  visualStyle?: string;
  removeAiWatermark?: boolean;
}> = ({ scene, fps, sceneIndex = 0, globalFitMode = 'cover', visualStyle, removeAiWatermark = false }) => {
  const frame = useCurrentFrame();

  const parentStart = scene.parentStartSeconds ?? scene.startSeconds;
  const parentEnd = scene.parentEndSeconds ?? scene.endSeconds;
  const globalCurrentTime = scene.startSeconds + frame / fps;
  const parentDurationSeconds = Math.max(0.1, parentEnd - parentStart);
  const progress = Math.min(1, Math.max(0, (globalCurrentTime - parentStart) / parentDurationSeconds));

  const effectiveFitMode = scene.fitMode || globalFitMode || 'cover';

  // Subtle, professional, restrained image-only motion
  const isEvenScene = sceneIndex % 2 === 0;
  const motion = scene.cameraMotion || (isEvenScene ? 'zoom-in' : 'zoom-out');

  let scale = 1.04;
  let translateX = 0;
  let translateY = 0;

  switch (motion) {
    case 'zoom-in':
    case 'push-in':
      if (scene.storyBeat === 'climax' || scene.speechEnergy === 'high-energy') {
        // High energy speech / climax: dramatic dynamic punch-in zoom
        scale = interpolate(progress, [0, 1], [1.02, 1.15], {
          easing: MOTION_CURVES.easeInOutQuart,
          extrapolateRight: 'clamp',
          extrapolateLeft: 'clamp',
        });
      } else {
        scale = interpolate(progress, [0, 1], [1.02, 1.07], {
          easing: MOTION_CURVES.easeInOutQuart,
          extrapolateRight: 'clamp',
          extrapolateLeft: 'clamp',
        });
      }
      break;
    case 'zoom-out':
    case 'pull-back':
      if (scene.storyBeat === 'hook') {
        // Hook: energetic initial presence pulling out to reveal full scene
        scale = interpolate(progress, [0, 1], [1.12, 1.03], {
          easing: MOTION_CURVES.easeInOutQuart,
          extrapolateRight: 'clamp',
          extrapolateLeft: 'clamp',
        });
      } else if (scene.storyBeat === 'resolution' || scene.speechEnergy === 'ambient-pause') {
        // Resolution / ambient pause: gentle settling drift
        scale = interpolate(progress, [0, 1], [1.05, 1.01], {
          easing: MOTION_CURVES.easeInOutQuart,
          extrapolateRight: 'clamp',
          extrapolateLeft: 'clamp',
        });
      } else {
        scale = interpolate(progress, [0, 1], [1.08, 1.02], {
          easing: MOTION_CURVES.easeInOutQuart,
          extrapolateRight: 'clamp',
          extrapolateLeft: 'clamp',
        });
      }
      break;
    case 'pan-left':
      // Gentle, slow panoramic glide during narrative explanation
      scale = scene.speechEnergy === 'high-energy' ? 1.09 : 1.06;
      translateX = interpolate(progress, [0, 1], [1.6, -1.6], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      break;
    case 'pan-right':
      scale = scene.speechEnergy === 'high-energy' ? 1.09 : 1.06;
      translateX = interpolate(progress, [0, 1], [-1.6, 1.6], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      break;
    case 'pan-up':
      scale = 1.08;
      translateY = interpolate(progress, [0, 1], [1.5, -1.5], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      break;
    case 'pan-down':
      scale = 1.08;
      translateY = interpolate(progress, [0, 1], [-1.5, 1.5], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      break;
    case 'diagonal-tl-br':
      scale = interpolate(progress, [0, 1], [1.04, 1.09], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      translateX = interpolate(progress, [0, 1], [-1.2, 1.2], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      translateY = interpolate(progress, [0, 1], [-1.0, 1.0], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      break;
    case 'diagonal-br-tl':
      scale = interpolate(progress, [0, 1], [1.09, 1.04], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      translateX = interpolate(progress, [0, 1], [1.2, -1.2], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      translateY = interpolate(progress, [0, 1], [1.0, -1.0], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      break;
    case 'push-in':
      scale = interpolate(progress, [0, 1], [1.02, 1.10], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      break;
    case 'pull-back':
      scale = interpolate(progress, [0, 1], [1.10, 1.02], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
      break;
    default:
      scale = interpolate(progress, [0, 1], [1.02, 1.08], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateRight: 'clamp',
        extrapolateLeft: 'clamp',
      });
  }

  // Smooth cross-dissolve transition
  if (removeAiWatermark) {
    scale = scale * 1.07;
  }
  const sceneDurationFrames = Math.max(1, Math.round((scene.endSeconds - scene.startSeconds) * fps));
  const transitionFrames = Math.min(12, Math.floor(sceneDurationFrames * 0.2));

  let opacity = 1;
  if (scene.transition !== 'hard-cut' && transitionFrames > 0) {
    opacity = interpolate(frame, [0, transitionFrames], [0, 1], {
      easing: MOTION_CURVES.easeOutExpo,
      extrapolateRight: 'clamp',
    });
  }

  const resolvedImage = resolveUrl(scene.imageUrl);
  if (!resolvedImage) return null;

  const visualStyleFilter = (() => {
    if (!visualStyle) return 'none';
    const v = visualStyle.toLowerCase();
    if (v.includes('film') || v.includes('cinema')) return 'contrast(1.05) saturate(1.06)';
    if (v.includes('dark') || v.includes('mystery')) return 'contrast(1.12) brightness(0.92) saturate(0.88)';
    if (v.includes('3d')) return 'saturate(1.12) contrast(1.03)';
    if (v.includes('anime') || v.includes('storybook')) return 'brightness(1.03) saturate(1.08)';
    return 'none';
  })();

  return (
    <AbsoluteFill
      style={{
        opacity,
        overflow: 'hidden',
        backgroundColor: 'transparent',
        filter: visualStyleFilter,
      }}
    >
      {effectiveFitMode === 'blur-fill' ? (
        <>
          {/* Ambient Blurred Backdrop for Non-16:9 Images */}
          <div
            style={{
              position: 'absolute',
              inset: -20,
              filter: 'blur(28px) brightness(0.7)',
              transform: `scale(${scale * 1.06})`,
              transformOrigin: 'center center',
              pointerEvents: 'none',
            }}
          >
            <Img
              src={resolvedImage}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          </div>
          {/* Centered Contained Subject with clean editorial gallery framing */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              padding: '44px 72px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${scale}) translate(${translateX}%, ${translateY}%)`,
              transformOrigin: 'center center',
            }}
          >
            <Img
              src={resolvedImage}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                borderRadius: '18px',
                boxShadow: '0 28px 64px rgba(15, 23, 42, 0.36)',
                border: '1px solid rgba(255, 255, 255, 0.24)',
              }}
            />
          </div>
        </>
      ) : (
        /* Full Widescreen 16:9 Cover Fit with Responsive Subject-Aware Framing */
        <div
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            transform: `scale(${scale}) translate(${translateX}%, ${translateY}%)`,
            transformOrigin: scene.objectPosition || 'center 35%',
          }}
        >
          <Img
            src={resolvedImage}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: scene.objectPosition || 'center 35%',
            }}
          />
        </div>
      )}

      {/* Subtle bottom scrim for crisp caption legibility on bright/busy user photos */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0) 20%, rgba(15,23,42,0) 64%, rgba(15,23,42,0.48) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle editorial title cue when scene title/beat label is provided */}
      {(scene.storyBeatTitle || scene.title) && (() => {
        const label = String(scene.storyBeatTitle || scene.title || '').trim();
        if (!label) return null;
        const cueIn = interpolate(frame, [4, 20], [0, 1], {
          easing: MOTION_CURVES.easeOutExpo,
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const cueOut =
          sceneDurationFrames > 36
            ? interpolate(frame, [sceneDurationFrames - 12, sceneDurationFrames - 2], [1, 0], {
                easing: MOTION_CURVES.easeInQuad,
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            : 1;
        return (
          <div
            style={{
              position: 'absolute',
              top: '52px',
              left: '64px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              opacity: cueIn * cueOut,
              transform: `translateY(${interpolate(cueIn, [0, 1], [12, 0])}px)`,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                width: '4px',
                height: '30px',
                borderRadius: '2px',
                backgroundColor: '#EA580C',
              }}
            />
            <span
              style={{
                fontFamily: 'Lora, "Playfair Display", Georgia, serif',
                fontSize: '26px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: '#FFFFFF',
                textShadow: '0 3px 16px rgba(15,23,42,0.55)',
              }}
            >
              {label}
            </span>
          </div>
        );
      })()}
    </AbsoluteFill>
  );
};

/**
 * Clean White Editorial Ambient Background for Image to Video AI
 * Pure White (#FFFFFF / #FAFAFA) canvas with delicate grid texture and soft warm ambient blooms.
 */
const SubtleAmbientBackground: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const t = frame / fps;
  const pulseOpacity = interpolate(Math.sin(t * 0.8), [-1, 1], [0.03, 0.07]);
  const gradientAngle = (t * 8) % 360;

  return (
    <AbsoluteFill style={{ backgroundColor: '#FAFAFA', overflow: 'hidden' }}>
      {/* 1. Delicate Light Grey Dot Grid Pattern */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `radial-gradient(rgba(0, 0, 0, 0.05) 1.5px, transparent 1.5px)`,
          backgroundSize: '36px 36px',
          opacity: 0.85,
        }}
      />

      {/* 2. Soft Warm Orange & Amber Ambient Bloom (pure radial gradient, no per-frame blur overhead) */}
      <div
        style={{
          position: 'absolute',
          top: '-18%',
          left: '8%',
          width: '62%',
          height: '62%',
          borderRadius: '50%',
          background: `radial-gradient(circle, rgba(234, 88, 12, ${pulseOpacity}) 0%, rgba(245, 158, 11, 0.025) 48%, transparent 72%)`,
          transform: `rotate(${gradientAngle}deg) scale(${1 + Math.sin(t * 0.4) * 0.04})`,
          pointerEvents: 'none',
        }}
      />

      {/* 3. Soft Subtle Slate Warm Ambient Glow (Bottom-Right) */}
      <div
        style={{
          position: 'absolute',
          bottom: '-18%',
          right: '8%',
          width: '58%',
          height: '58%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.05) 0%, rgba(241, 245, 249, 0.45) 48%, transparent 72%)',
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

export const ImageToVideoAiTemplate: React.FC<ImageToVideoAiProps> = ({
  mediaSrc = '',
  audioSrc = '',
  audioUrl = '',
  bgmUrl = '',
  bgmVolume = 0.12,
  scenes = [],
  captions = [],
  subtitleChunks = [],
  durationSeconds = 60,
  renderWindowSeconds,
  sourceDurationSeconds,
  fitMode = 'cover',
  visualStyle = 'cinematic-film',
  captionThemeId = 'glow-viral',
  subtitleStyle,
  watermark = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const targetBgmVolume = Math.max(0, Math.min(1, typeof bgmVolume === 'number' ? bgmVolume : 0.12));
  const bgmVolumeCurve = (f: number) => {
    const fadeIn = interpolate(f, [0, Math.max(1, fps)], [0, targetBgmVolume], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const fadeOut = interpolate(
      f,
      [Math.max(0, durationInFrames - fps * 2), Math.max(1, durationInFrames)],
      [targetBgmVolume, 0],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }
    );
    return Math.min(fadeIn, fadeOut);
  };

  const finalAudioUrl = resolveUrl(audioUrl || audioSrc || mediaSrc);
  const finalBgmUrl = resolveUrl(bgmUrl);
  const activeCaptions = captions.length > 0 ? captions : subtitleChunks;
  const activeCaptionTheme = captionThemeId || subtitleStyle || 'glow-viral';

  const validScenes = scenes.filter((s) => s && s.imageUrl);

  return (
    <AbsoluteFill style={{ backgroundColor: '#FAFAFA' }}>
      {/* 1. CLEAN WHITE AMBIENT BACKGROUND */}
      <SubtleAmbientBackground frame={frame} fps={fps} />

      {/* 2. SCENE SEQUENCE LAYER (100% User Uploaded Images Only) */}
      {validScenes.map((scene, idx) => {
        const startFrame = Math.max(0, Math.floor(scene.startSeconds * fps));
        const endFrame = Math.max(startFrame + 1, Math.floor(scene.endSeconds * fps));
        const durationInFrames = Math.max(1, endFrame - startFrame) + (idx < validScenes.length - 1 ? 12 : 0);

        return (
          <Sequence
            key={scene.id || `scene-${idx}`}
            from={startFrame}
            durationInFrames={durationInFrames}
          >
            <SceneRenderer
              scene={scene}
              fps={fps}
              sceneIndex={idx}
              globalFitMode={fitMode}
              visualStyle={visualStyle}
            />
          </Sequence>
        );
      })}

      {/* 3. SCENE TRANSITION SFX EVENTS */}
      {validScenes.map((s, idx) => {
        const startFrame = Math.max(0, Math.floor(s.startSeconds * fps));
        const sfxFile = idx === 0 ? DEFAULT_16X9_SFX.chime : DEFAULT_16X9_SFX.pop;
        return (
          <Sequence key={`sfx-${s.id || idx}`} from={startFrame} durationInFrames={Math.round(fps * 1.5)}>
            <Audio src={resolveUrl(sfxFile)} volume={0.22} />
          </Sequence>
        );
      })}

      {/* 4. CREATIVE ASSETS CAPTIONS SYNCHRONIZED WITH AUDIO */}
      {activeCaptions.length > 0 && (
        <VideoCaptions
          captions={activeCaptions}
          styleId={activeCaptionTheme}
          isLightCanvas
        />
      )}

      {/* 5. ORIGINAL USER SPEECH AUDIO */}
      {isValidAudioUrl(finalAudioUrl) && (
        <Audio
          src={finalAudioUrl}
          volume={1.0}
        />
      )}

      {/* 6. BACKGROUND MUSIC (12% Default, smooth fade-in/fade-out) */}
      {isValidAudioUrl(finalBgmUrl) && finalBgmUrl !== 'none' && (
        <Audio
          src={finalBgmUrl}
          volume={bgmVolumeCurve}
          loop
        />
      )}
      {!finalBgmUrl && bgmUrl !== 'none' && (
        <Audio
          src={resolveUrl(DEFAULT_16X9_BGM_PATH)}
          volume={bgmVolumeCurve}
          loop
        />
      )}
      <BrandWatermark watermark={watermark} isLandscape />
    </AbsoluteFill>
  );
};

export const ImageToVideoAiComposition: React.FC = () => (
  <Composition
    id="IMAGE-TO-VIDEO-AI"
    component={ImageToVideoAiTemplate}
    durationInFrames={secondsToFrames(60, DEFAULT_FPS)}
    fps={DEFAULT_FPS}
    width={1920}
    height={1080}
    defaultProps={{
      durationSeconds: 60,
      title: 'Image to Video AI',
      scenes: [],
    }}
    calculateMetadata={({ props }) => {
      const p = props as ImageToVideoAiProps;
      const rawDuration =
        Number(p.durationSeconds) ||
        Number(p.renderWindowSeconds) ||
        Number(p.sourceDurationSeconds) ||
        60;
      // Max 5 minutes (300s)
      const durationSeconds = Math.max(3, Math.min(300, rawDuration));
      return {
        durationInFrames: secondsToFrames(durationSeconds, DEFAULT_FPS),
        fps: DEFAULT_FPS,
        width: 1920,
        height: 1080,
      };
    }}
  />
);

