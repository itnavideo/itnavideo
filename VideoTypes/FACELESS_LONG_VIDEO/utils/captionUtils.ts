import type { CaptionChunk } from '../_vendor/video-components/captions/videocaptions';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';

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
