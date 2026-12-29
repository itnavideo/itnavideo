/**
 * Universal Audio-Driven Pacing (Librosa Beats, Energy Peaks & Auto-Ducking)
 *
 * Works across Wedding Videos, Explainers, and Reels:
 *   - Snaps scene cuts to nearest Librosa beat within ±0.35s
 *   - Triggers 112% zoom punch-in & dynamic transitions on vocal/music energy peaks
 *   - Preserves Librosa speech/pause intervals for BGM auto-ducking
 */

import type { LibrosaAudioInsights } from './librosaAudioAnalyzer';

export interface AudioDrivenScene {
  sceneNumber?: number;
  duration?: number;
  transition?: string;
  cutZoomScale?: number;
  beatSnapped?: boolean;
  narrationSegment?: { startSeconds?: number; endSeconds?: number; text?: string };
}

function snapToBeat(sec: number, beats: number[], maxDelta = 0.35): { snapped: number; changed: boolean } {
  if (!beats || beats.length === 0) return { snapped: sec, changed: false };
  let best = sec;
  let bestDist = Infinity;
  for (const b of beats) {
    const d = Math.abs(b - sec);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return bestDist <= maxDelta
    ? { snapped: Number(best.toFixed(3)), changed: true }
    : { snapped: sec, changed: false };
}

export function applyAudioDrivenPacing<T extends AudioDrivenScene>(
  scenes: T[],
  insights: LibrosaAudioInsights | null | undefined
): T[] {
  if (!scenes || scenes.length === 0 || !insights) return scenes;

  const beats = insights.beatTimesSec || [];
  const peaks = insights.energyPeaksSec || [];

  return scenes.map((sc, idx) => {
    const startSec = Number(sc.narrationSegment?.startSeconds ?? 0);
    const { snapped, changed } = idx > 0 ? snapToBeat(startSec, beats) : { snapped: startSec, changed: false };
    const isNearPeak = peaks.some((p) => Math.abs(p - snapped) <= 0.85);
    const nextNarration = sc.narrationSegment && changed
      ? { ...sc.narrationSegment, startSeconds: snapped }
      : sc.narrationSegment;

    return {
      ...sc,
      ...(nextNarration ? { narrationSegment: nextNarration } : {}),
      ...(changed ? { visualStartFrame: Math.max(0, Math.round(snapped * 30)) } : {}),
      beatSnapped: changed,
      ...(isNearPeak
        ? {
            cutZoomScale: Math.max(Number(sc.cutZoomScale || 1.0), 1.12),
            transition: sc.transition || (idx % 2 === 0 ? 'action-cut' : 'zoom-whip'),
          }
        : {}),
    };
  });
}

