/**
 * Shared Librosa Audio Intelligence Client
 *
 * Calls the Python `librosa` Cloud Run worker (`LIBROSA_WORKER_URL` or `WEDDING_WORKER_URL`)
 * to extract BPM, beat timestamps, vocal energy peaks, silence/breath pauses,
 * and spectral noise floor for any video type. Fails open cleanly if offline.
 */

export interface LibrosaAudioInsights {
  bpm: number;
  durationSec: number;
  beatTimesSec: number[];
  onsetTimesSec: number[];
  energyPeaksSec: number[];
  energyDropsSec: number[];
  speechIntervalsSec?: Array<{ startSec: number; endSec: number }>;
  silenceIntervalsSec?: Array<{ startSec: number; endSec: number }>;
  spectralFlatness?: number;
  isNoisyAudio?: boolean;
}

export async function analyzeAudioWithLibrosa(
  audioUrl?: string
): Promise<LibrosaAudioInsights | null> {
  const cleanUrl = (audioUrl || '').trim();
  const workerBase = (process.env.LIBROSA_WORKER_URL || process.env.WEDDING_WORKER_URL || '')
    .trim()
    .replace(/\/+$/, '');

  if (!workerBase || !cleanUrl || /^(blob|data):/i.test(cleanUrl)) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`${workerBase}/analyze-audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioUrl: cleanUrl }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as LibrosaAudioInsights & { ok?: boolean };
    if (!Array.isArray(data.beatTimesSec)) return null;
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

