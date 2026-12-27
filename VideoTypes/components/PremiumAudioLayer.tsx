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

import { ASSET_BASE_URL } from '../../lib/assets/assetBaseUrl';

const S3_SFX_BASE = `${ASSET_BASE_URL}/assets/reusable/sound-effects`;

const SFX_PATHS: Record<PremiumSoundCueType, string> = {
  'soft-click': `${S3_SFX_BASE}/soft-click.wav`,
  'soft-pop': `${S3_SFX_BASE}/pop-soft.wav`,
  'pop-medium': `${S3_SFX_BASE}/pop-medium.wav`,
  'pop-strong': `${S3_SFX_BASE}/pop-strong.wav`,
  whoosh: `${S3_SFX_BASE}/whoosh-short.wav`,
  'air-rush': `${S3_SFX_BASE}/air-rush.wav`,
  swipe: `${S3_SFX_BASE}/swipe-right.wav`,
  ding: `${S3_SFX_BASE}/success-chime.wav`,
  cash: `${S3_SFX_BASE}/cash-register.wav`,
  'coin-drop': `${S3_SFX_BASE}/coin-drop.wav`,
  typing: `${S3_SFX_BASE}/typing-fast.wav`,
  paper: `${S3_SFX_BASE}/page-flip.wav`,
  'page-flip': `${S3_SFX_BASE}/page-flip.wav`,
  warning: `${S3_SFX_BASE}/warning-beep.wav`,
  rise: `${S3_SFX_BASE}/transition-sweep.wav`,
  'hit-soft': `${S3_SFX_BASE}/hit-soft.wav`,
  'hit-medium': `${S3_SFX_BASE}/hit-medium.wav`,
  'hit-strong': `${S3_SFX_BASE}/hit-strong.wav`,
  'bass-drop': `${S3_SFX_BASE}/bass-drop.wav`,
  'cinematic-boom': `${S3_SFX_BASE}/cinematic-boom.wav`,
  'data-pulse': `${S3_SFX_BASE}/pop-soft.wav`,
  'data-scan': `${S3_SFX_BASE}/soft-click.wav`,
  'digital-beep': `${S3_SFX_BASE}/warning-beep.wav`,
  chime: `${S3_SFX_BASE}/success-chime.wav`,
};

const resolveAudioSrc = (src?: string) => {
  if (!src) return '';
  if (src.includes('storage.googleapis.com/itnavideo-media-assets')) {
    const filename = src.split('/').pop()?.split('?')[0] || '';
    const cleanName = filename.replace(/_[a-z0-9]+\.(wav|mp3)$/i, '.$1');
    return `${S3_SFX_BASE}/${cleanName}`;
  }
  if (/^(https?:|data:|blob:)/i.test(src)) return src;
  return '';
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
