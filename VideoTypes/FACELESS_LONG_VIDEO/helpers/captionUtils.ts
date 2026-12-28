import type { CaptionChunk } from '../captions/videocaptions';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';

export interface FlatWordInput {
  word: string;
  start: number;
  end: number;
}

/**
 * Normalizes either CaptionChunk[] or flat Whisper word objects ({ word, start, end })
 * into CaptionChunk[] while preserving exact word-level timestamps.
 */
export function normalizeToCaptionChunks(
  input?: Array<CaptionChunk | FlatWordInput>
): CaptionChunk[] {
  if (!Array.isArray(input) || input.length === 0) return [];

  const hasFlatWords = input.some(
    (item) =>
      item &&
      typeof (item as CaptionChunk).text !== 'string' &&
      typeof (item as FlatWordInput).word === 'string'
  );
  if (!hasFlatWords) {
    return input as CaptionChunk[];
  }

  const chunks: CaptionChunk[] = [];
  let bucket: FlatWordInput[] = [];
  let charCount = 0;

  const flushBucket = () => {
    if (bucket.length === 0) return;
    const text = bucket.map((w) => w.word).join(' ').trim();
    const start = bucket[0].start;
    const end = Math.max(start + 0.05, bucket[bucket.length - 1].end);
    if (text) {
      chunks.push({
        text,
        start,
        end,
        words: bucket.map((w) => ({ word: w.word, start: w.start, end: w.end })),
      });
    }
    bucket = [];
    charCount = 0;
  };

  for (const raw of input) {
    if (!raw) continue;
    // Handle mixed arrays gracefully
    if (typeof (raw as CaptionChunk).text === 'string' && String((raw as CaptionChunk).text).trim()) {
      flushBucket();
      chunks.push(raw as CaptionChunk);
      continue;
    }
    const wordStr = String((raw as FlatWordInput).word || '').trim();
    const wStart = Number((raw as FlatWordInput).start);
    const wEnd = Number((raw as FlatWordInput).end);
    if (!wordStr || !Number.isFinite(wStart) || !Number.isFinite(wEnd)) continue;

    const prev = bucket[bucket.length - 1];
    const gap = prev ? wStart - prev.end : 0;
    if (bucket.length > 0 && (gap > 0.35 || bucket.length >= 7 || charCount + wordStr.length + 1 > 44)) {
      flushBucket();
    }

    bucket.push({ word: wordStr, start: wStart, end: Math.max(wStart + 0.04, wEnd) });
    charCount += wordStr.length + 1;

    if (/[.?!।]$/.test(wordStr) && bucket.length >= 2) {
      flushBucket();
    }
  }
  flushBucket();
  return chunks;
}

export function secondsToFrame(seconds: number, fps = 30): number {
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  return Math.round(seconds * safeFps);
}

export function frameToSeconds(frame: number, fps = 30): number {
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  return frame / safeFps;
}

export function snapSecondsToFrame(seconds: number, fps = 30): number {
  return frameToSeconds(secondsToFrame(seconds, fps), fps);
}

/**
 * 7-Step Caption Validation Pipeline (frame-boundary synchronized):
 * 1. Validate text (non-empty)
 * 2. Validate timestamps (finite numbers)
 * 3. Clamp/reject out-of-range timestamps ([0, durationSeconds]) & snap to frame boundaries
 * 4. Sort captions chronologically
 * 5. Deduplicate identical/near-identical captions
 * 6. Resolve overlapping captions on integer frame boundaries
 * 7. Return final render-ready caption timeline
 */
export function buildValidatedCaptionTimeline(
  list?: CaptionChunk[],
  durationSeconds?: number,
  fps = 30
): CaptionChunk[] {
  if (!Array.isArray(list) || list.length === 0) return [];
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const maxFrame =
    Number.isFinite(durationSeconds) && (durationSeconds as number) > 0
      ? secondsToFrame(Number(durationSeconds), safeFps)
      : Infinity;

  // Steps 1, 2 & 3: Validate text, validate timestamps, clamp & snap to frame boundaries
  const valid: CaptionChunk[] = [];
  for (const raw of list) {
    if (!raw) continue;
    const text = String(raw.text || '').trim();
    if (!text) continue;

    const rawStart = Number(raw.start);
    const rawEnd = Number(raw.end);
    if (!Number.isFinite(rawStart) || !Number.isFinite(rawEnd)) continue;

    const startFrame = Math.max(0, secondsToFrame(rawStart, safeFps));
    const endFrame = Math.min(maxFrame, secondsToFrame(rawEnd, safeFps));
    if (endFrame <= 0 || startFrame >= maxFrame || endFrame - startFrame < 2) continue;

    const start = frameToSeconds(startFrame, safeFps);
    const end = frameToSeconds(endFrame, safeFps);

    const cleanWords = Array.isArray(raw.words)
      ? raw.words
          .filter((w) => w && String(w.word || '').trim() && Number.isFinite(Number(w.start)) && Number.isFinite(Number(w.end)))
          .map((w) => {
            const maxWordStart = Math.max(startFrame, endFrame - 1);
            const wsFrame = Math.max(startFrame, Math.min(maxWordStart, secondsToFrame(Number(w.start), safeFps)));
            const weFrame = Math.max(wsFrame + 1, Math.min(endFrame, secondsToFrame(Number(w.end), safeFps)));
            const clampedEnd = Math.min(endFrame, weFrame);
            if (clampedEnd <= wsFrame) return null;
            return {
              ...w,
              word: String(w.word).trim(),
              start: frameToSeconds(wsFrame, safeFps),
              end: frameToSeconds(clampedEnd, safeFps),
            };
          })
          .filter((w): w is NonNullable<typeof w> => w !== null)
      : undefined;

    valid.push({
      ...raw,
      text,
      start,
      end,
      ...(cleanWords ? { words: cleanWords } : {}),
    });
  }

  // Step 4: Sort chronologically
  valid.sort((a, b) => (a.start !== b.start ? a.start - b.start : a.end - b.end));

  // Step 5: Deduplicate same/near-identical captions
  const deduped: CaptionChunk[] = [];
  for (const curr of valid) {
    const normCurr = curr.text.toLowerCase().replace(/\s+/g, ' ').trim();
    const prev = deduped[deduped.length - 1];
    if (prev) {
      const normPrev = prev.text.toLowerCase().replace(/\s+/g, ' ').trim();
      if (
        normCurr === normPrev &&
        Math.abs(curr.start - prev.start) < 0.25 &&
        Math.abs(curr.end - prev.end) < 0.25
      ) {
        if (curr.end - curr.start > prev.end - prev.start) {
          deduped[deduped.length - 1] = curr;
        }
        continue;
      }
    }
    deduped.push(curr);
  }

  // Step 6 & 7: Resolve overlapping captions on integer frame boundaries -> final render-ready timeline
  const timeline: CaptionChunk[] = [];
  for (const curr of deduped) {
    const prev = timeline[timeline.length - 1];
    if (prev) {
      const prevStartFrame = secondsToFrame(prev.start, safeFps);
      const prevEndFrame = secondsToFrame(prev.end, safeFps);
      const currStartFrame = secondsToFrame(curr.start, safeFps);
      const currEndFrame = secondsToFrame(curr.end, safeFps);

      if (currStartFrame < prevEndFrame) {
        if (currStartFrame - prevStartFrame >= 4) {
          prev.end = frameToSeconds(currStartFrame, safeFps);
          if (Array.isArray(prev.words)) {
            prev.words = prev.words
              .map((w) => ({ ...w, end: Math.min(w.end, prev.end) }))
              .filter((w) => w.end > w.start);
          }
        } else {
          if (currEndFrame - prevEndFrame < 2) {
            continue; // Fully eclipsed micro-overlap -> drop
          }
          const newStart = frameToSeconds(prevEndFrame, safeFps);
          const clampedWords = Array.isArray(curr.words)
            ? curr.words
                .map((w) => ({ ...w, start: Math.max(w.start, newStart) }))
                .filter((w) => w.end > w.start)
            : undefined;
          timeline.push({
            ...curr,
            start: newStart,
            ...(clampedWords ? { words: clampedWords } : {}),
          });
          continue;
        }
      }
    }
    timeline.push({ ...curr });
  }

  return timeline;
}

export function filterValidCaptions(list?: CaptionChunk[], durationSeconds?: number): CaptionChunk[] {
  return buildValidatedCaptionTimeline(list, durationSeconds);
}

export function buildMergedSpeechIntervals(
  usableCaptions: CaptionChunk[],
  usableSubtitleChunks: CaptionChunk[],
  sceneBlueprint: SceneBlueprintItem[]
): Array<{ start: number; end: number }> {
  const safeCaptions = Array.isArray(usableCaptions) ? usableCaptions : [];
  const safeSubChunks = Array.isArray(usableSubtitleChunks) ? usableSubtitleChunks : [];
  const safeScenes = Array.isArray(sceneBlueprint) ? sceneBlueprint : [];

  const rawSource =
    safeCaptions.length > 0
      ? safeCaptions
      : safeSubChunks.length > 0
        ? safeSubChunks
        : safeScenes
            .filter(Boolean)
            .map((sc) => ({
              start: Number((sc as any).originalNarrationStartSeconds ?? sc.narrationSegment?.startSeconds ?? 0),
              end: Number((sc as any).originalNarrationEndSeconds ?? sc.narrationSegment?.endSeconds ?? 0),
            }));
  const sorted = rawSource
    .filter(Boolean)
    .map((c) => ({ start: Number(c.start), end: Number(c.end) }))
    .filter((c) => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end > c.start)
    .sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  for (const seg of sorted) {
    const prev = merged[merged.length - 1];
    if (prev && seg.start - prev.end < 0.8) {
      prev.end = Math.max(prev.end, seg.end);
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}

export function collectCaptionWords(
  activeCaptions: CaptionChunk[],
  sceneBlueprint: SceneBlueprintItem[]
): Array<{ word: string; start: number; end: number }> {
  const safeCaptions = Array.isArray(activeCaptions) ? activeCaptions : [];
  const safeScenes = Array.isArray(sceneBlueprint) ? sceneBlueprint : [];
  const list: Array<{ word: string; start: number; end: number }> = [];
  safeCaptions.forEach((chunk) => {
    if (chunk && Array.isArray(chunk.words) && chunk.words.length > 0) {
      list.push(...chunk.words.filter((w) => w && w.end > w.start));
    }
  });
  if (list.length === 0 && safeScenes.length > 0) {
    safeScenes.forEach((sc) => {
      if (!sc) return;
      const seg = sc.narrationSegment;
      const sStart = Number(seg?.startSeconds ?? (seg as any)?.start ?? NaN);
      const sEnd = Number(seg?.endSeconds ?? (seg as any)?.end ?? NaN);
      if (!Number.isFinite(sStart) || !Number.isFinite(sEnd) || sEnd <= sStart) return;
      const text = seg?.text || sc.heading || '';
      const tokens = text.split(/\s+/).filter(Boolean);
      if (tokens.length === 0) return;
      const dur = sEnd - sStart;
      tokens.forEach((t, i) => {
        list.push({
          word: t,
          start: sStart + (i / tokens.length) * dur,
          end: sStart + ((i + 1) / tokens.length) * dur,
        });
      });
    });
  }
  return list;
}

export interface CaptionReadabilityReport {
  score: number;
  warnings: string[];
  overflowCount: number;
  tooFastCount: number;
}

export function evaluateCaptionReadability(
  chunks: CaptionChunk[],
  options: { maxWords?: number; maxChars?: number; maxCharsPerSec?: number; minDurationSec?: number; maxDurationSec?: number } = {}
): CaptionReadabilityReport {
  const maxWords = options.maxWords ?? 7;
  const maxChars = options.maxChars ?? 44;
  const maxCps = options.maxCharsPerSec ?? 24;
  const minDur = options.minDurationSec ?? 0.65;
  const maxDur = options.maxDurationSec ?? 6.5;

  const safeChunks = Array.isArray(chunks) ? chunks : [];
  if (safeChunks.length === 0) {
    return { score: 100, warnings: [], overflowCount: 0, tooFastCount: 0 };
  }

  let overflowCount = 0;
  let tooFastCount = 0;
  const warnings: string[] = [];

  for (let i = 0; i < safeChunks.length; i++) {
    const c = safeChunks[i];
    const text = String(c?.text || '').trim();
    const dur = Math.max(0.05, Number(c?.end ?? 0) - Number(c?.start ?? 0));
    const wordsCount = text ? text.split(/\s+/).length : 0;
    const cps = text.length / dur;

    if (wordsCount > maxWords || text.length > maxChars) {
      overflowCount++;
    }
    if (dur < minDur || cps > maxCps || dur > maxDur) {
      tooFastCount++;
    }
  }

  if (overflowCount > 0) {
    warnings.push(`${overflowCount} caption pill(s) exceed ${maxWords} words / ${maxChars} chars.`);
  }
  if (tooFastCount > 0) {
    warnings.push(`${tooFastCount} caption pill(s) fall outside optimal reading speed (${minDur}s–${maxDur}s, <=${maxCps} cps).`);
  }

  const penalty = Math.min(60, overflowCount * 8 + tooFastCount * 5);
  return {
    score: Math.max(0, 100 - penalty),
    warnings,
    overflowCount,
    tooFastCount,
  };
}
