/**
 * Wedding Beat-Sync Timeline Planner (Zero Remotion)
 *
 * Aligns raw wedding video clips to `librosa` beat timestamps,
 * energy peaks (chorus swells), and energy drops (romantic slow-mo).
 */

export type WeddingPacePreset = 'romantic' | 'balanced' | 'energetic';

export interface SongBeatAnalysis {
  bpm: number;
  durationSec: number;
  beatTimesSec: number[];
  onsetTimesSec?: number[];
  energyPeaksSec?: number[];
  energyDropsSec?: number[];
}

export interface RawWeddingClipInput {
  id: string;
  label: string;
  clipUrl: string;
  trimStartSec?: number;
  sourceDurationSec?: number;
}

export interface PlannedWeddingClip {
  id: string;
  label: string;
  clipUrl: string;
  trimStartSec: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  speedMultiplier: number;
  transition: 'fade' | 'dissolve' | 'wipeleft' | 'smoothleft' | 'circleopen';
  transitionDurationSec: number;
  beatAligned: boolean;
}

function snapToNearestBeat(targetSec: number, beats: number[], maxSnapDeltaSec = 0.45): number {
  if (!beats || beats.length === 0) return Number(targetSec.toFixed(2));
  let best = targetSec;
  let bestDist = Infinity;
  for (const b of beats) {
    const d = Math.abs(b - targetSec);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return bestDist <= maxSnapDeltaSec ? Number(best.toFixed(3)) : Number(targetSec.toFixed(2));
}

export function planWeddingBeatTimeline(
  clips: RawWeddingClipInput[],
  analysis: SongBeatAnalysis,
  pace: WeddingPacePreset = 'balanced'
): PlannedWeddingClip[] {
  if (!clips || clips.length === 0) return [];

  const beatsPerClip = pace === 'romantic' ? 8 : pace === 'energetic' ? 4 : 6;
  const secPerBeat = 60 / Math.max(60, Math.min(180, analysis.bpm || 110));
  const targetClipDur = Math.max(1.8, Math.min(7.5, beatsPerClip * secPerBeat));
  const peaks = analysis.energyPeaksSec || [];
  const drops = analysis.energyDropsSec || [];

  const planned: PlannedWeddingClip[] = [];
  let cursorSec = 0;

  for (let i = 0; i < clips.length; i++) {
    const raw = clips[i];
    const idealEnd = cursorSec + targetClipDur;
    const snappedEnd = snapToNearestBeat(idealEnd, analysis.beatTimesSec);
    const durationSec = Math.max(1.5, Number((snappedEnd - cursorSec).toFixed(2)));

    const nearDrop = drops.some((d) => Math.abs(d - cursorSec) < 2.2);
    const nearPeak = peaks.some((p) => Math.abs(p - cursorSec) < 2.2);

    const speedMultiplier = nearDrop
      ? 0.75 // Romantic slow-motion on quiet song drops
      : nearPeak && pace !== 'romantic'
        ? 1.15 // Slight energetic ramp on chorus peaks
        : 1.0;

    const transition: PlannedWeddingClip['transition'] = nearPeak
      ? i % 2 === 0
        ? 'smoothleft'
        : 'circleopen'
      : pace === 'romantic'
        ? 'dissolve'
        : 'fade';

    planned.push({
      id: raw.id,
      label: raw.label,
      clipUrl: raw.clipUrl,
      trimStartSec: Math.max(0, Number(raw.trimStartSec || 0)),
      startSec: Number(cursorSec.toFixed(2)),
      endSec: Number((cursorSec + durationSec).toFixed(2)),
      durationSec,
      speedMultiplier,
      transition,
      transitionDurationSec: nearPeak ? 0.25 : 0.4,
      beatAligned: snappedEnd !== idealEnd,
    });

    cursorSec += durationSec;
  }

  return planned;
}

/**
 * Fallback beat grid generator when WEDDING_WORKER_URL is offline during local dev.
 */
export function buildFallbackBeatAnalysis(durationSec = 60, bpm = 112): SongBeatAnalysis {
  const step = 60 / bpm;
  const beatTimesSec: number[] = [];
  for (let t = 0; t <= durationSec; t += step) {
    beatTimesSec.push(Number(t.toFixed(3)));
  }
  return {
    bpm,
    durationSec,
    beatTimesSec,
    onsetTimesSec: beatTimesSec.filter((_, i) => i % 2 === 0),
    energyPeaksSec: [Math.round(durationSec * 0.35), Math.round(durationSec * 0.72)],
    energyDropsSec: [Math.round(durationSec * 0.18), Math.round(durationSec * 0.55)],
  };
}

