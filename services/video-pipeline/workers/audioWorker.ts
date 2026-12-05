import {
  pickS3BgmForMood,
  pickS3SfxForIntent,
} from '../../../remotion/creative-assets/audio/s3AudioCatalog';
import type {
  DirectorSceneIntent,
  PlacedMusicTrack,
  PlacedSfxCue,
  VideoEmotion,
} from '../types';

function emotionToBgmMood(emotion: VideoEmotion, overrideMood?: string): string {
  if (overrideMood && overrideMood.trim()) return overrideMood.trim().toLowerCase();
  switch (emotion) {
    case 'urgent':
    case 'energetic':
      return 'dynamic';
    case 'inspiring':
      return 'upbeat';
    case 'calm':
      return 'lofi';
    case 'dramatic':
    case 'analytical':
    case 'curious':
    default:
      return 'cinematic';
  }
}

/**
 * Background Music Employee — Chooses one cohesive BGM from Creative Assets
 * and places speech ducking ranges across the video.
 */
export function runMusicEmployee(params: {
  enabled: boolean;
  globalMood: VideoEmotion;
  overrideMood?: string;
  speechWindows: Array<{ startSeconds: number; endSeconds: number }>;
}): PlacedMusicTrack | null {
  if (!params.enabled) return null;
  const targetMood = emotionToBgmMood(params.globalMood, params.overrideMood);
  const bgm = pickS3BgmForMood(targetMood);
  if (!bgm) return null;

  return {
    id: bgm.id,
    title: bgm.title,
    url: bgm.url,
    mood: targetMood,
    baseVolume: 0.22,
    duckVolume: 0.08,
    duckRanges: params.speechWindows,
  };
}

/**
 * SFX Employee — Places frame-accurate sound effects at hooks, transitions,
 * stat hits, and CTAs from Creative Assets.
 */
export function runSfxEmployee(params: {
  enabled: boolean;
  sceneIndex: number;
  startSeconds: number;
  intent: DirectorSceneIntent;
}): PlacedSfxCue[] {
  if (!params.enabled || params.intent.sfxMoment === 'none') return [];

  const asset = pickS3SfxForIntent(params.intent.visualIntent);
  if (!asset) return [];

  const volume =
    params.intent.sfxMoment === 'hook' || params.intent.sfxMoment === 'stat'
      ? 0.45
      : 0.32;

  return [
    {
      id: asset.id,
      title: asset.title,
      url: asset.url,
      atSeconds: Number(params.startSeconds.toFixed(2)),
      volume,
      reason: `${params.intent.sfxMoment} (${params.intent.visualIntent})`,
    },
  ];
}
