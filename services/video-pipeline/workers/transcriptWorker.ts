import { buildDeterministicSentenceTimeline } from '@/services/ai/sentenceTimelineBuilder';
import type { VideoPlanRequest, VideoTranscriptSegment, VideoWord } from '../types';

export interface TranscriptSegmentPlan {
  sceneIndex: number;
  chapterNumber: number;
  isChapterStart: boolean;
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  text: string;
  words: VideoWord[];
}

/**
 * Transcript Employee — Owns word alignment and natural sentence-boundary segmentation.
 * Deterministic code only: AI never chooses timestamps.
 */
export function runTranscriptEmployee(
  request: VideoPlanRequest,
  aspectRatio: '16:9' | '9:16',
  maxDurationSeconds: number
): TranscriptSegmentPlan[] {
  const isShorts = aspectRatio === '9:16';

  let rawSegments: VideoTranscriptSegment[] = [];
  if (request.segments && request.segments.length > 0) {
    rawSegments = request.segments;
  } else if (request.words && request.words.length > 0) {
    const firstStart = request.words[0].start;
    const lastEnd = request.words[request.words.length - 1].end;
    rawSegments = [
      {
        start: firstStart,
        end: lastEnd,
        text: request.words.map((w) => w.word).join(' '),
        words: request.words,
      },
    ];
  } else if (request.transcript && request.transcript.trim().length > 0) {
    const totalDur = Math.min(maxDurationSeconds, Math.max(5, request.durationSeconds || 30));
    const sentences = request.transcript
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const perSeg = totalDur / Math.max(1, sentences.length);
    rawSegments = sentences.map((text, idx) => ({
      start: Number((idx * perSeg).toFixed(2)),
      end: Number(((idx + 1) * perSeg).toFixed(2)),
      text,
    }));
  }

  if (rawSegments.length === 0) return [];

  const timeline = buildDeterministicSentenceTimeline(
    rawSegments.map((s) => ({
      text: s.text,
      start: s.start,
      end: s.end,
      words: s.words,
    })),
    {
      minDurationSeconds: isShorts ? 2.0 : 2.5,
      maxDurationSeconds: isShorts ? 10.0 : 18.0,
      chapterDurationSeconds: isShorts ? 45.0 : 70.0,
      totalDurationSeconds: request.durationSeconds,
    }
  );

  return timeline
    .filter((seg) => seg.start < maxDurationSeconds)
    .map((seg, idx) => {
      const clampedEnd = Math.min(maxDurationSeconds, seg.end);
      return {
        sceneIndex: idx,
        chapterNumber: seg.chapterNumber,
        isChapterStart: seg.isChapterStart,
        startSeconds: Number(seg.start.toFixed(2)),
        endSeconds: Number(clampedEnd.toFixed(2)),
        durationSeconds: Number(Math.max(0.5, clampedEnd - seg.start).toFixed(2)),
        text: seg.text.trim(),
        words: seg.words || [],
      };
    });
}
