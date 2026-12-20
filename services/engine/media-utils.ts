import { useEffect, useState } from 'react';

export interface EngineAudioData {
  channelWaveforms: Float32Array[];
  sampleRate: number;
  durationInSeconds: number;
  numberOfChannels: number;
}

export function useAudioData(src?: string | null): EngineAudioData | null {
  const [loaded, setLoaded] = useState<{ src: string; data: EngineAudioData } | null>(null);

  useEffect(() => {
    if (!src || typeof window === 'undefined') {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(src);
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(arr);
        const channels: Float32Array[] = [];
        for (let c = 0; c < decoded.numberOfChannels; c++) {
          channels.push(decoded.getChannelData(c));
        }
        if (!cancelled) {
          setLoaded({
            src,
            data: {
              channelWaveforms: channels,
              sampleRate: decoded.sampleRate,
              durationInSeconds: decoded.duration,
              numberOfChannels: decoded.numberOfChannels,
            },
          });
        }
        await ctx.close().catch(() => {});
      } catch {
        // Non-fatal fallback: components handle null audioData gracefully
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [src]);

  return src && loaded?.src === src ? loaded.data : null;
}

export function useWindowedAudioData({
  src,
}: {
  src?: string | null;
  frame?: number;
  fps?: number;
  windowInSeconds?: number;
}): { audioData: EngineAudioData | null; dataOffsetInSeconds: number } {
  const audioData = useAudioData(src);
  return { audioData, dataOffsetInSeconds: 0 };
}

export function getWaveformPortion({
  audioData,
  startTimeInSeconds,
  durationInSeconds,
  numberOfSamples,
}: {
  audioData: EngineAudioData;
  startTimeInSeconds: number;
  durationInSeconds: number;
  numberOfSamples: number;
  dataOffsetInSeconds?: number;
}): Array<{ index: number; amplitude: number }> {
  const samples = Math.max(1, Math.round(numberOfSamples));
  const channel = audioData.channelWaveforms[0];
  if (!channel || channel.length === 0) {
    return Array.from({ length: samples }, (_, index) => ({ index, amplitude: 0 }));
  }
  const startIdx = Math.max(0, Math.floor(startTimeInSeconds * audioData.sampleRate));
  const endIdx = Math.min(channel.length, Math.floor((startTimeInSeconds + durationInSeconds) * audioData.sampleRate));
  const span = Math.max(1, endIdx - startIdx);
  const step = Math.max(1, Math.floor(span / samples));

  const out: Array<{ index: number; amplitude: number }> = [];
  for (let i = 0; i < samples; i++) {
    const s = startIdx + Math.min(span - 1, i * step);
    let peak = 0;
    for (let j = 0; j < step && s + j < endIdx; j++) {
      const abs = Math.abs(channel[s + j]);
      if (abs > peak) peak = abs;
    }
    out.push({ index: i, amplitude: peak });
  }
  return out;
}

export function visualizeAudio({
  fps,
  frame,
  audioData,
  numberOfSamples = 32,
}: {
  fps: number;
  frame: number;
  audioData: EngineAudioData;
  numberOfSamples?: number;
  optimizeFor?: 'accuracy' | 'speed';
}): number[] {
  const count = Math.max(1, numberOfSamples);
  const channel = audioData.channelWaveforms[0];
  if (!channel || channel.length === 0) {
    return new Array(count).fill(0);
  }
  const centerSample = Math.floor((frame / Math.max(1, fps)) * audioData.sampleRate);
  const windowSize = Math.max(count, Math.floor(audioData.sampleRate / Math.max(1, fps)));
  const start = Math.max(0, centerSample - Math.floor(windowSize / 2));
  const step = Math.max(1, Math.floor(windowSize / count));
  const bins: number[] = [];
  for (let i = 0; i < count; i++) {
    let sum = 0;
    for (let j = 0; j < step; j++) {
      const idx = start + i * step + j;
      if (idx < channel.length) sum += Math.abs(channel[idx]);
    }
    bins.push(Math.min(1, sum / step));
  }
  return bins;
}

