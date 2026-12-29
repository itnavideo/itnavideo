import React from 'react';
import {Audio, Sequence, staticFile, useVideoConfig} from '@/services/engine/runtime';

export type PremiumSoundCueType =
  | 'soft-click'
  | 'soft-pop'
  | 'pop-medium'
  | 'pop-strong'
  | 'whoosh'
  | 'air-rush'
  | 'swipe'
  | 'ding'
  | 'cash'
  | 'coin-drop'
  | 'typing'
  | 'paper'
  | 'page-flip'
  | 'warning'
  | 'rise'
  | 'hit-soft'
  | 'hit-medium'
  | 'hit-strong'
  | 'bass-drop'
  | 'cinematic-boom'
  | 'data-pulse'
  | 'data-scan'
  | 'digital-beep'
  | 'chime';

export type PremiumSoundCue = {
  time?: number;
  type?: PremiumSoundCueType;
  volume?: number;
  durationSeconds?: number;
  ducking?: boolean;
  pan?: -1 | -0.5 | 0 | 0.5 | 1;
};

export type PremiumStyleLock = {
  styleId?: string;
  audioMix?: {
    ducking?: boolean;
    duckToVolume?: number;
    spatialPan?: boolean;
    duckAttackMs?: number;
    duckReleaseMs?: number;
  };
  ambience?: {
    src?: string;
    volume?: number;
  };
};

type PremiumAudioLayerProps = {
  soundCues?: PremiumSoundCue[];
  styleLock?: PremiumStyleLock;
  enabled?: boolean;
};

const LOCAL_SFX_BASE = `/assets/sound-effects`;

const SFX_PATHS: Record<PremiumSoundCueType, string> = {
  'soft-click': `${LOCAL_SFX_BASE}/alert-mmfx-clicks-electro-07.mp3`,
  'soft-pop': `${LOCAL_SFX_BASE}/chime-single-04.mp3`,
  'pop-medium': `${LOCAL_SFX_BASE}/chime-single-05.mp3`,
  'pop-strong': `${LOCAL_SFX_BASE}/notification-chime-musical-07.mp3`,
  whoosh: `${LOCAL_SFX_BASE}/whoosh-camera-whoosh-10.mp3`,
  'air-rush': `${LOCAL_SFX_BASE}/whoosh-buildup-swoosh-08.mp3`,
  swipe: `${LOCAL_SFX_BASE}/whoosh-camera-whoosh-14.mp3`,
  ding: `${LOCAL_SFX_BASE}/success-chime-musical-p2-09.mp3`,
  cash: `${LOCAL_SFX_BASE}/money-coin-cup-insert-02.mp3`,
  'coin-drop': `${LOCAL_SFX_BASE}/money-coin-cup-insert-02.mp3`,
  typing: `${LOCAL_SFX_BASE}/typing-mechanical-keyboard-click-05.wav`,
  paper: `${LOCAL_SFX_BASE}/typing-electric-typewriter-01.mp3`,
  'page-flip': `${LOCAL_SFX_BASE}/typing-electric-typewriter-10.mp3`,
  warning: `${LOCAL_SFX_BASE}/alert-error-tone-chime-03.mp3`,
  rise: `${LOCAL_SFX_BASE}/riser-01.wav`,
  'hit-soft': `${LOCAL_SFX_BASE}/bell-tubular-bell-hit-01.mp3`,
  'hit-medium': `${LOCAL_SFX_BASE}/bell-tubular-bell-hit-01.mp3`,
  'hit-strong': `${LOCAL_SFX_BASE}/bell-tubular-bell-hit-01.mp3`,
  'bass-drop': `${LOCAL_SFX_BASE}/riser-sharp-riser-05.wav`,
  'cinematic-boom': `${LOCAL_SFX_BASE}/bell-tubular-bell-hit-01.mp3`,
  'data-pulse': `${LOCAL_SFX_BASE}/chime-single-04.mp3`,
  'data-scan': `${LOCAL_SFX_BASE}/alert-mmfx-clicks-electro-07.mp3`,
  'digital-beep': `${LOCAL_SFX_BASE}/alert-error-tone-chime-03.mp3`,
  chime: `${LOCAL_SFX_BASE}/success-chime-musical-p2-09.mp3`,
};

const resolveAudioSrc = (src?: string) => {
  if (!src) return '';
  if (src.startsWith('/assets/sound-effects/')) {
    return staticFile(src.replace(/^\/+/, ''));
  }
  if (src.includes('storage.googleapis.com/itnavideo-media-assets')) {
    return staticFile(SFX_PATHS['soft-click'].replace(/^\/+/, ''));
  }
  if (/^(https?:|data:|blob:)/i.test(src)) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

const cueSrc = (type?: PremiumSoundCueType) => SFX_PATHS[type || 'soft-click'] || SFX_PATHS['soft-click'];

export const PremiumAudioLayer: React.FC<PremiumAudioLayerProps> = ({
  soundCues = [],
  styleLock,
  enabled = true,
}) => {
  const {fps, durationInFrames} = useVideoConfig();
  if (!enabled) return null;

  const ambience = styleLock?.ambience;
  const ambienceSrc = resolveAudioSrc(ambience?.src);
  const duckToVolume = Math.max(0.45, Math.min(1, Number(styleLock?.audioMix?.duckToVolume) || 0.72));
  const duckAttackFrames = Math.max(1, Math.round((Math.max(1, Number(styleLock?.audioMix?.duckAttackMs) || 5) / 1000) * fps));
  const duckReleaseFrames = Math.max(2, Math.round((Math.max(40, Number(styleLock?.audioMix?.duckReleaseMs) || 200) / 1000) * fps));

  return (
    <>
      {ambienceSrc ? (
        <Audio
          src={ambienceSrc}
          volume={(frame) => {
            const base = Math.max(0, Math.min(0.04, Number(ambience?.volume) || 0.02));
            const duckFactor = soundCues.reduce((lowest, cue) => {
              const cueFrame = Math.round(Number(cue.time || 0) * fps);
              const delta = frame - cueFrame;
              if (delta < -duckAttackFrames || delta > duckReleaseFrames) return lowest;
              const localDuck = delta < 0
                ? 1 - (1 - duckToVolume) * ((duckAttackFrames + delta) / duckAttackFrames)
                : duckToVolume + (1 - duckToVolume) * (delta / duckReleaseFrames);
              return Math.min(lowest, localDuck);
            }, 1);
            return base * duckFactor;
          }}
        />
      ) : null}

      {soundCues.slice(0, 24).map((cue, index) => {
        const from = Math.max(0, Math.round(Number(cue.time || 0) * fps));
        if (from >= durationInFrames) return null;
        const durationInFramesForCue = Math.max(3, Math.round(Number(cue.durationSeconds || 1.2) * fps));
        const src = resolveAudioSrc(cueSrc(cue.type));
        if (!src) return null;
        return (
          <Sequence
            key={`${cue.type || 'cue'}-${from}-${index}`}
            from={from}
            durationInFrames={Math.min(durationInFramesForCue, durationInFrames - from)}
          >
            <Audio
              src={src}
              volume={(frame) => {
                const local = frame - from;
                const fadeFrames = Math.max(2, Math.round(fps * 0.08));
                const fadeIn = Math.min(1, Math.max(0, local / fadeFrames));
                const fadeOut = Math.min(1, Math.max(0, (durationInFramesForCue - local) / fadeFrames));
                const duck = cue.ducking === false ? 1 : Math.min(1, duckToVolume + 0.16);
                return Math.max(0, Math.min(0.2, Number(cue.volume) || 0.1)) * Math.min(fadeIn, fadeOut) * duck;
              }}
            />
          </Sequence>
        );
      })}
    </>
  );
};
