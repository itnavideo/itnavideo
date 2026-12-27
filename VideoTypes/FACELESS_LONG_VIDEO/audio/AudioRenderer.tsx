import React from 'react';
import { FrameSequence, NativeAudio } from '../engine/nativePrimitives';
import {
  MultiLayerAudioOverlay,
  type DynamicAudioLayer,
} from '../_vendor/video-components/shared/overlays/MultiLayerAudioOverlay';
import { detectIntentionalSilenceWindows } from '../../../services/ai/sfxEngine';
import { safeResolveMediaSrc } from '../../utils/safeMedia';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';
import type { FacelessLongVideoProps } from '../config/videoConfig';

export interface AudioRendererProps {
  frame: number;
  fps: number;
  durationInFrames: number;
  currentTimeSec: number;
  isMusicEnabled: boolean;
  resolvedMusicSrc: string;
  resolvedAudioSrc: string;
  mediaTrimStartSeconds: number;
  sourceAudioVolume: number;
  musicVolume?: number;
  bgmVolume?: number;
  autoDucking?: boolean;
  duckingDb?: number;
  enableSfx?: boolean;
  facelessEnableSfx?: boolean;
  sfxEvents?: FacelessLongVideoProps['sfxEvents'];
  resolvedAudioLayers: DynamicAudioLayer[];
  speechActiveIntervals: Array<{ start: number; end: number }>;
  mergedSpeechIntervals: Array<{ start: number; end: number }>;
  sceneBlueprint: SceneBlueprintItem[];
}

export function normalizeAudioVolume(rawVolume: unknown, fallback = 1): number {
  const safeFallback = Number.isFinite(Number(fallback))
    ? Math.min(1, Math.max(0, Number(fallback)))
    : 1;
  if (rawVolume === undefined || rawVolume === null) return safeFallback;
  const num = Number(rawVolume);
  if (!Number.isFinite(num)) return safeFallback;
  return Math.min(1, Math.max(0, num));
}

export function computeMusicFadeEnvelope(
  frame: number,
  fps: number,
  durationInFrames: number,
  fadeInSec = 1,
  fadeOutSec = 2
): number {
  const safeFps = Math.max(1, fps);
  const safeTotal = Math.max(1, durationInFrames);
  const rawFadeInFrames = Math.max(1, Math.round(fadeInSec * safeFps));
  const rawFadeOutFrames = Math.max(1, Math.round(fadeOutSec * safeFps));
  const scale = safeTotal < rawFadeInFrames + rawFadeOutFrames
    ? safeTotal / (rawFadeInFrames + rawFadeOutFrames)
    : 1;
  const fadeInFrames = Math.max(1, rawFadeInFrames * scale);
  const fadeOutFrames = Math.max(1, rawFadeOutFrames * scale);
  const inGain = Math.min(1, Math.max(0, frame) / fadeInFrames);
  const outGain = Math.min(1, Math.max(0, safeTotal - 1 - frame) / fadeOutFrames);
  return Math.max(0, Math.min(1, inGain, outGain));
}

export const AudioRenderer: React.FC<AudioRendererProps> = ({
  frame,
  fps,
  durationInFrames,
  currentTimeSec,
  isMusicEnabled,
  resolvedMusicSrc,
  resolvedAudioSrc,
  mediaTrimStartSeconds,
  sourceAudioVolume,
  musicVolume,
  bgmVolume,
  autoDucking,
  duckingDb = -14,
  enableSfx = true,
  facelessEnableSfx = true,
  sfxEvents = [],
  resolvedAudioLayers = [],
  speechActiveIntervals = [],
  mergedSpeechIntervals = [],
  sceneBlueprint = [],
}) => {
  const safeAudioLayers = Array.isArray(resolvedAudioLayers) ? resolvedAudioLayers : [];
  const safeSpeechActiveIntervals = Array.isArray(speechActiveIntervals) ? speechActiveIntervals : [];
  const safeMergedSpeechIntervals = Array.isArray(mergedSpeechIntervals) ? mergedSpeechIntervals : [];
  const safeSceneBlueprint = Array.isArray(sceneBlueprint) ? sceneBlueprint : [];

  const silenceDropWindows = React.useMemo(
    () => detectIntentionalSilenceWindows(safeSceneBlueprint),
    [safeSceneBlueprint]
  );

  const dynamicMusicVolume = React.useMemo(() => {
    const configuredVol =
      typeof bgmVolume === 'number'
        ? bgmVolume
        : typeof musicVolume === 'number'
          ? musicVolume
          : 0.12;

    const baseVolume = normalizeAudioVolume(configuredVol, 0.12);
    if (!isMusicEnabled || baseVolume <= 0 || !resolvedMusicSrc) return 0;

    // 1. Independent music fade-in (1s) / fade-out (2s) envelope — always active regardless of speech/ducking
    const fadeEnvelope = computeMusicFadeEnvelope(frame, fps, durationInFrames, 1, 2);

    // 2. Speech ducking envelope (smooth 0.4s ramp) & active-speech check
    let speechDuckDb = 0;
    let isSpeechActiveNow = false;
    if (safeMergedSpeechIntervals.length > 0) {
      let minDist = Infinity;
      for (const s of safeMergedSpeechIntervals) {
        if (!s) continue;
        if (currentTimeSec >= s.start && currentTimeSec <= s.end) {
          isSpeechActiveNow = true;
          minDist = 0;
          break;
        }
        const d = Math.max(s.start - currentTimeSec, currentTimeSec - s.end, 0);
        if (d < minDist) minDist = d;
      }
      if (autoDucking !== false) {
        const clampedDuckDb = Math.min(-3, Math.max(-24, Number(duckingDb) || -8));
        const duckFactor = 1 - Math.min(1, minDist / 0.4);
        speechDuckDb = clampedDuckDb * duckFactor;
      }
    }

    // 3. Intentional silence / dramatic pause drop envelope (-28 dB over 0.25s ramp)
    // Only apply deep -28 dB drop when narration is actually paused (not during active speech)
    let silenceDropFactor = 0;
    if (!isSpeechActiveNow) {
      for (const w of silenceDropWindows) {
        const dist = Math.max(w.startSec - currentTimeSec, currentTimeSec - w.endSec, 0);
        const factor = 1 - Math.min(1, dist / 0.25);
        if (factor > silenceDropFactor) silenceDropFactor = factor;
      }
    }
    const silenceDropDb = -28 * silenceDropFactor;

    // Combine independent envelopes
    const effectiveDuckDb = Math.min(speechDuckDb, silenceDropDb);
    return fadeEnvelope * Math.max(0, baseVolume * Math.pow(10, effectiveDuckDb / 20));
  }, [
    safeMergedSpeechIntervals,
    silenceDropWindows,
    currentTimeSec,
    frame,
    fps,
    durationInFrames,
    musicVolume,
    bgmVolume,
    autoDucking,
    duckingDb,
    isMusicEnabled,
    resolvedMusicSrc,
  ]);

  /**
   * Approved local SFX resolver:
   * - Never uses external/AI-generated or deleted reusable SFX URLs.
   * - Only permits local approved sound-effects paths (e.g. /assets/sound-effects/...).
   * - Missing/unavailable SFX returns '' so the event is skipped silently.
   */
  const resolveApprovedLocalSfxUrl = React.useCallback((rawUrl?: string): string => {
    const clean = String(rawUrl || '').trim().replace(/\\/g, '/');
    if (!clean) return '';
    if (/^https?:\/\//i.test(clean) || clean.includes('reusable/sound-effects')) {
      return '';
    }
    const normalized = clean.replace(/^\/+/, '');
    if (!normalized.startsWith('assets/sound-effects/')) {
      return '';
    }
    return `/${normalized}`;
  }, []);

  // Local-only SFX timeline: uses only validated approved local SFX events; otherwise silent.
  const resolvedSfxEvents = React.useMemo(() => {
    if (enableSfx === false || facelessEnableSfx === false) return [];
    if (!Array.isArray(sfxEvents) || sfxEvents.length === 0) return [];

    const normalized = sfxEvents
      .map((ev, idx) => {
        if (!ev || !Number.isFinite(Number(ev.startFrame)) || !Number.isFinite(Number(ev.volume))) {
          return null;
        }
        const startFrame = Math.round(Number(ev.startFrame));
        if (startFrame < 0 || startFrame >= durationInFrames) return null;

        const volume = normalizeAudioVolume(ev.volume, 0);
        if (volume <= 0) return null;

        const localSfxUrl = resolveApprovedLocalSfxUrl(ev.sfxUrl);
        if (!localSfxUrl) return null;

        const remainingFrames = Math.max(1, durationInFrames - startFrame);
        const requestedFrames = Number.isFinite(Number(ev.durationFrames))
          ? Math.round(Number(ev.durationFrames))
          : Number.isFinite(Number(ev.durationSeconds))
            ? Math.round(Number(ev.durationSeconds) * fps)
            : Math.round(2.5 * fps);
        const clampedDurationFrames = Math.min(
          remainingFrames,
          Math.max(1, Math.min(Math.round(5 * fps), requestedFrames))
        );

        return {
          ...ev,
          id: ev.id || `sfx-${startFrame}-${idx}`,
          startFrame,
          durationFrames: clampedDurationFrames,
          volume,
          sfxUrl: localSfxUrl,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.startFrame - b.startFrame);

    // Deduplicate identical/near-simultaneous SFX URLs within 6 frames
    const deduped: typeof normalized = [];
    for (const item of normalized) {
      const key = item.sfxUrl.toLowerCase();
      const duplicate = deduped.find(
        (prev) =>
          prev.sfxUrl.toLowerCase() === key &&
          Math.abs(item.startFrame - prev.startFrame) <= 6
      );
      if (!duplicate) {
        deduped.push(item);
      }
    }
    return deduped;
  }, [sfxEvents, fps, durationInFrames, enableSfx, facelessEnableSfx, resolveApprovedLocalSfxUrl]);

  const normalizeAudioSourceKey = React.useCallback(
    (src?: string): string => {
      if (!src) return '';
      const resolved = /^https?:\/\//i.test(src)
        ? src
        : safeResolveMediaSrc(src, '16:9');
      return resolved.split('#')[0].split('?')[0].trim().toLowerCase();
    },
    []
  );

  const audioLayerSourceKeys = React.useMemo(() => {
    const keys = new Set<string>();
    for (const layer of safeAudioLayers) {
      if (!layer) continue;
      const rec = layer as unknown as Record<string, unknown>;
      const rawSrc = String(rec?.src || rec?.url || rec?.audioUrl || '');
      const key = normalizeAudioSourceKey(rawSrc);
      if (key) keys.add(key);
    }
    return keys;
  }, [safeAudioLayers, normalizeAudioSourceKey]);

  const musicSourceKey = normalizeAudioSourceKey(resolvedMusicSrc);
  const voiceSourceKey = normalizeAudioSourceKey(resolvedAudioSrc);

  const hasAudioLayerBgm =
    (Boolean(musicSourceKey) && audioLayerSourceKeys.has(musicSourceKey)) ||
    (Boolean(musicSourceKey) && musicSourceKey === voiceSourceKey) ||
    safeAudioLayers.some(
      (l: any) => l?.role === 'bgm' || l?.type === 'bgm' || String(l?.id || '').toLowerCase().includes('bgm')
    );

  const hasAudioLayerVoice =
    (Boolean(voiceSourceKey) && audioLayerSourceKeys.has(voiceSourceKey)) ||
    safeAudioLayers.some((l: any) => {
      const role = String(l?.role || l?.type || '').toLowerCase();
      const id = String(l?.id || '').toLowerCase();
      return role === 'voice' || role === 'voiceover' || role === 'narration' || id.includes('voice') || id.includes('narration');
    });

  const normalizedSourceVolume = normalizeAudioVolume(sourceAudioVolume, 1.0);

  return (
    <>
      {safeAudioLayers.length > 0 ? (
        <MultiLayerAudioOverlay
          layers={safeAudioLayers}
          speechActiveIntervals={safeSpeechActiveIntervals}
        />
      ) : null}

      {resolvedMusicSrc && !hasAudioLayerBgm && (
        <NativeAudio
          src={resolvedMusicSrc}
          volume={dynamicMusicVolume}
          loop
          loopVolumeCurveBehavior="extend"
        />
      )}

      {resolvedAudioSrc && !hasAudioLayerVoice && normalizedSourceVolume > 0 && (
        <NativeAudio
          src={resolvedAudioSrc}
          startFrom={Math.round(mediaTrimStartSeconds * fps)}
          volume={normalizedSourceVolume}
        />
      )}

      {resolvedSfxEvents.map((sfx) => (
        <FrameSequence
          key={sfx.id}
          from={sfx.startFrame}
          durationInFrames={sfx.durationFrames}
        >
          <NativeAudio src={sfx.sfxUrl} volume={sfx.volume} />
        </FrameSequence>
      ))}
    </>
  );
};

