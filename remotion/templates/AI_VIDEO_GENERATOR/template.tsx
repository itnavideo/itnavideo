import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { DEFAULT_FPS, secondsToFrames } from '../../constants';
import { BrandWatermark } from '../../components/BrandWatermark';
import { safeResolveMediaSrc } from '../../utils/safeMedia';
import { VideoCaptions, type CaptionChunk } from '@/Visual Library/engine/captions/videocaptions';
import { MOTION_CURVES } from '@/Visual Library/engine/16x9/designSystem';
import {
  DEFAULT_16X9_AI_VIDEO_SAMPLE_IMAGES,
  DEFAULT_16X9_BGM_PATH,
  DEFAULT_16X9_SFX,
} from '@/Media/defaults16x9';

export interface AiVideoGeneratorSceneProp {
  id: string;
  startSeconds: number;
  endSeconds: number;
  duration?: number;
  title?: string;
  narration?: string;
  visualDescription?: string;
  cameraMotion?: 'ken-burns-in' | 'ken-burns-out' | 'pan-left' | 'pan-right' | 'static';
  transition?: 'cut' | 'dissolve' | 'wipe-left';
  mediaUrl: string;
  mediaType?: 'image' | 'video';
  isLocked?: boolean;
}

export interface AiVideoGeneratorTemplateProps {
  scenes?: AiVideoGeneratorSceneProp[];
  captions?: CaptionChunk[];
  watermark?: boolean;
  audioUrl?: string;
  bgmUrl?: string;
  bgmVolume?: number;
  durationSeconds?: number;
  captionThemeId?: string;
  title?: string;
  aspectRatio?: '16:9';
  enableSfx?: boolean;
}

const DEFAULT_SAMPLE_SCENES: AiVideoGeneratorSceneProp[] = [
  {
    id: 's1',
    startSeconds: 0,
    endSeconds: 5,
    title: 'The AI Revolution',
    narration: 'Artificial intelligence is reshaping video storytelling faster than ever before.',
    cameraMotion: 'ken-burns-in',
    mediaUrl: DEFAULT_16X9_AI_VIDEO_SAMPLE_IMAGES.podcaster,
  },
  {
    id: 's2',
    startSeconds: 5,
    endSeconds: 10,
    title: 'Dynamic Production',
    narration: 'From automated script beats to kinetic subtitles and scene pacing in seconds.',
    cameraMotion: 'pan-right',
    mediaUrl: DEFAULT_16X9_AI_VIDEO_SAMPLE_IMAGES.videoProducer,
  },
  {
    id: 's3',
    startSeconds: 10,
    endSeconds: 15,
    title: 'Creator Empowerment',
    narration: 'Produce broadcast-grade 1080p content straight from your browser with zero hassle.',
    cameraMotion: 'ken-burns-out',
    mediaUrl: DEFAULT_16X9_AI_VIDEO_SAMPLE_IMAGES.youtubeCreator,
  },
];

const DEFAULT_SAMPLE_CAPTIONS: CaptionChunk[] = [
  {
    text: 'Artificial intelligence is reshaping video storytelling faster than ever before.',
    start: 0,
    end: 5,
  },
  {
    text: 'From automated script beats to kinetic subtitles and scene pacing in seconds.',
    start: 5,
    end: 10,
  },
  {
    text: 'Produce broadcast-grade 1080p content straight from your browser with zero hassle.',
    start: 10,
    end: 15,
  },
];

export const AiVideoGeneratorTemplate: React.FC<AiVideoGeneratorTemplateProps> = ({
  scenes = DEFAULT_SAMPLE_SCENES,
  captions = DEFAULT_SAMPLE_CAPTIONS,
  watermark = false,
  audioUrl,
  bgmUrl = DEFAULT_16X9_BGM_PATH,
  bgmVolume = 0.35,
  durationSeconds = 15,
  captionThemeId = 'pop-word',
  enableSfx = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalFrames = Math.max(1, Math.round(durationSeconds * fps));
  const resolvedBgmUrl = bgmUrl && bgmUrl !== 'none' ? safeResolveMediaSrc(bgmUrl, '16:9') : '';

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
      {/* 1. Scenes Sequence with Smooth Cinematography */}
      {scenes.map((scene, idx) => {
        const fromFrame = Math.round(scene.startSeconds * fps);
        const toFrame = Math.round(scene.endSeconds * fps);
        const durationInFrames = Math.max(1, toFrame - fromFrame);

        return (
          <Sequence
            key={scene.id || `scene-${idx}`}
            from={fromFrame}
            durationInFrames={durationInFrames}
          >
            <SceneRenderer
              scene={scene}
              sceneIndex={idx}
              totalScenes={scenes.length}
              durationInFrames={durationInFrames}
            />
          </Sequence>
        );
      })}

      {/* 2. Kinetic Caption Layer */}
      {captions && captions.length > 0 && (
        <VideoCaptions
          captions={captions}
          styleId={captionThemeId}
          position="bottom"
        />
      )}

      {/* 3. Spoken Voiceover Narration Track */}
      {audioUrl && <Audio src={audioUrl} />}

      {/* 4. Scene Transition Sound Effects (16:9 GCS) */}
      {enableSfx && scenes.map((scene, idx) => {
        const sfxStartFrame = Math.max(0, Math.round((scene.startSeconds || 0) * fps));
        if (sfxStartFrame >= totalFrames) return null;
        const sfxPath =
          idx === 0
            ? DEFAULT_16X9_SFX.cinematicBoom
            : idx % 2 === 1
              ? DEFAULT_16X9_SFX.whooshFast
              : DEFAULT_16X9_SFX.popMedium;
        return (
          <Sequence
            key={`aivid-sfx-${scene.id || idx}-${sfxStartFrame}`}
            from={sfxStartFrame}
            durationInFrames={Math.min(Math.round(fps * 1.5), Math.max(1, totalFrames - sfxStartFrame))}
          >
            <Audio src={safeResolveMediaSrc(sfxPath, '16:9')} volume={0.4} />
          </Sequence>
        );
      })}

      {/* 5. Background Music Track */}
      {resolvedBgmUrl && (
        <Audio
          src={resolvedBgmUrl}
          loop
          volume={(f) => {
            // Gentle fade-in over 1s and fade-out over 2s
            const fadeIn = interpolate(f, [0, fps], [0, bgmVolume], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const fadeOut = interpolate(f, [totalFrames - fps * 2, totalFrames], [bgmVolume, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return Math.min(fadeIn, fadeOut);
          }}
        />
      )}
      <BrandWatermark watermark={watermark} isLandscape />
    </AbsoluteFill>
  );
};

interface SceneRendererProps {
  scene: AiVideoGeneratorSceneProp;
  sceneIndex: number;
  totalScenes: number;
  durationInFrames: number;
}

const SceneRenderer: React.FC<SceneRendererProps> = ({
  scene,
  sceneIndex,
  totalScenes,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();

  // Smooth Camera Motion Interpolations (aligned with Faceless Video easing curves)
  let scale = 1;
  let translateX = 0;
  const translateY = 0;

  switch (scene.cameraMotion) {
    case 'ken-burns-in':
      scale = interpolate(frame, [0, durationInFrames], [1.0, 1.13], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      break;
    case 'ken-burns-out':
      scale = interpolate(frame, [0, durationInFrames], [1.13, 1.0], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      break;
    case 'pan-left':
      scale = 1.09;
      translateX = interpolate(frame, [0, durationInFrames], [28, -28], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      break;
    case 'pan-right':
      scale = 1.09;
      translateX = interpolate(frame, [0, durationInFrames], [-28, 28], {
        easing: MOTION_CURVES.easeInOutQuart,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      break;
    case 'static':
    default:
      scale = 1.02;
      break;
  }

  // Smooth crossfade entrance (and subtle exit settle between scenes)
  const enterOpacity = interpolate(frame, [0, 12], [0.5, 1], {
    easing: MOTION_CURVES.easeOutExpo,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitOpacity =
    sceneIndex < totalScenes - 1 && durationInFrames > 20
      ? interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0.85], {
          easing: MOTION_CURVES.easeInQuad,
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
  const opacity = Math.min(enterOpacity, exitOpacity);

  // Subtle editorial scene-title entrance (clears out gently before scene end)
  const cleanTitle = (scene.title || '').trim();
  const titleIn = interpolate(frame, [4, 22], [0, 1], {
    easing: MOTION_CURVES.easeOutExpo,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const titleOut =
    durationInFrames > 40
      ? interpolate(frame, [durationInFrames - 14, durationInFrames - 2], [1, 0], {
          easing: MOTION_CURVES.easeInQuad,
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
  const titleOpacity = titleIn * titleOut;
  const titleY = interpolate(titleIn, [0, 1], [14, 0]);
  const chapterNumber = String(sceneIndex + 1).padStart(2, '0');

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#0B0E17' }}>
      <Img
        src={scene.mediaUrl}
        alt={cleanTitle || 'Scene Visual'}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${scale}) translate(${translateX}px, ${translateY}px)`,
          opacity,
        }}
      />

      {/* Multi-stop cinema scrim for top framing & bottom caption legibility */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(11,14,23,0.42) 0%, rgba(11,14,23,0) 22%, rgba(11,14,23,0.12) 55%, rgba(11,14,23,0.82) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle top-left editorial hairline & scene title (no pill badge clutter) */}
      {cleanTitle && (
        <div
          style={{
            position: 'absolute',
            top: '56px',
            left: '68px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: '4px',
              height: '38px',
              borderRadius: '2px',
              backgroundColor: '#EA580C',
              boxShadow: '0 0 18px rgba(234,88,12,0.45)',
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span
              style={{
                fontFamily: 'Inter, "Plus Jakarta Sans", system-ui, sans-serif',
                fontSize: '14px',
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.72)',
              }}
            >
              Chapter {chapterNumber}
            </span>
            <span
              style={{
                fontFamily: 'Lora, "Playfair Display", Georgia, serif',
                fontSize: '30px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                lineHeight: 1.12,
                color: '#FFFFFF',
                textShadow: '0 4px 20px rgba(0,0,0,0.45)',
              }}
            >
              {cleanTitle}
            </span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const AiVideoGeneratorComposition: React.FC = () => {
  return (
    <Composition
      id="AI-VIDEO-GENERATOR"
      component={AiVideoGeneratorTemplate}
      durationInFrames={secondsToFrames(15, DEFAULT_FPS)}
      fps={DEFAULT_FPS}
      width={1920}
      height={1080}
      defaultProps={{
        scenes: DEFAULT_SAMPLE_SCENES,
        captions: DEFAULT_SAMPLE_CAPTIONS,
        durationSeconds: 15,
        watermark: false,
      }}
      calculateMetadata={({ props }) => {
        const p = props as AiVideoGeneratorTemplateProps;
        // RM2 Fix: dynamic duration — clamp to 300s (5 min) max so 2-min videos render fully
        const rawDuration = Number(p.durationSeconds) || 15;
        const durationSeconds = Math.max(5, Math.min(300, rawDuration));
        return {
          durationInFrames: secondsToFrames(durationSeconds, DEFAULT_FPS),
          fps: DEFAULT_FPS,
          width: 1920,
          height: 1080,
        };
      }}
    />
  );
};
