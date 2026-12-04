export type AudioMistakeType = "filler" | "stutter" | "retake";

export interface DetectedAudioMistake {
  id: string;
  type: AudioMistakeType;
  label: string;
  cutText: string;
  contextSnippet: string;
  start: number;
  end: number;
  decision: "keep" | "remove";
}

export interface TimedWord {
  word: string;
  start: number;
  end: number;
}

const FILLER_WORDS = new Set([
  "um",
  "umm",
  "uh",
  "uhh",
  "uhm",
  "erm",
  "er",
  "ah",
  "ahh",
  "hmm",
  "hmmm",
]);

function normalizeWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^[^a-z0-9\u0900-\u097f]+|[^a-z0-9\u0900-\u097f]+$/gi, "");
}

/**
 * Detects fillers ("um", "uh"), repeated words ("the the"), and short phrase retakes
 * from word-level timestamps so creators can listen and choose Keep or Remove.
 */
export function detectAudioMistakes(words: TimedWord[] = []): DetectedAudioMistake[] {
  if (!Array.isArray(words) || words.length === 0) return [];

  const mistakes: DetectedAudioMistake[] = [];
  const usedIndices = new Set<number>();

  const buildContext = (fromIdx: number, toIdx: number): string => {
    const startCtx = Math.max(0, fromIdx - 2);
    const endCtx = Math.min(words.length - 1, toIdx + 2);
    return words
      .slice(startCtx, endCtx + 1)
      .map((w) => w.word)
      .join(" ");
  };

  // 1. Detect phrase retakes (2 to 5 word sequences repeated shortly after)
  for (let i = 0; i < words.length - 3; i++) {
    if (usedIndices.has(i)) continue;
    for (let len = 5; len >= 2; len--) {
      if (i + len * 2 > words.length) continue;

      const firstPhrase = words
        .slice(i, i + len)
        .map((w) => normalizeWord(w.word))
        .join(" ");
      if (!firstPhrase || firstPhrase.replace(/\s/g, "").length < 3) continue;

      // Look ahead up to 4 words after firstPhrase for the retake
      let matchedAt = -1;
      for (let offset = 0; offset <= 4; offset++) {
        const candidateStart = i + len + offset;
        if (candidateStart + len > words.length) break;
        const candidatePhrase = words
          .slice(candidateStart, candidateStart + len)
          .map((w) => normalizeWord(w.word))
          .join(" ");
        if (candidatePhrase === firstPhrase) {
          matchedAt = candidateStart;
          break;
        }
      }

      if (matchedAt !== -1) {
        const cutEndIdx = matchedAt - 1;
        const startSec = Math.max(0, words[i].start - 0.04);
        const endSec = words[cutEndIdx].end + 0.04;
        if (endSec > startSec) {
          mistakes.push({
            id: `retake-${i}-${cutEndIdx}`,
            type: "retake",
            label: "Repeated Phrase / Retake",
            cutText: words
              .slice(i, cutEndIdx + 1)
              .map((w) => w.word)
              .join(" "),
            contextSnippet: buildContext(i, matchedAt + len - 1),
            start: Number(startSec.toFixed(3)),
            end: Number(endSec.toFixed(3)),
            decision: "keep",
          });
          for (let k = i; k <= cutEndIdx; k++) usedIndices.add(k);
        }
        break;
      }
    }
  }

  // 2. Detect back-to-back stutters ("the the", "I I")
  for (let i = 0; i < words.length - 1; i++) {
    if (usedIndices.has(i)) continue;
    const w1 = normalizeWord(words[i].word);
    const w2 = normalizeWord(words[i + 1].word);
    if (w1 && w1 === w2 && w1.length >= 1) {
      const startSec = Math.max(0, words[i].start - 0.03);
      const endSec = words[i].end + 0.03;
      if (endSec > startSec) {
        mistakes.push({
          id: `stutter-${i}`,
          type: "stutter",
          label: "Repeated Word",
          cutText: words[i].word,
          contextSnippet: buildContext(i, i + 1),
          start: Number(startSec.toFixed(3)),
          end: Number(endSec.toFixed(3)),
          decision: "keep",
        });
        usedIndices.add(i);
      }
    }
  }

  // 3. Detect hesitation fillers ("um", "uh", "erm", etc.)
  for (let i = 0; i < words.length; i++) {
    if (usedIndices.has(i)) continue;
    const norm = normalizeWord(words[i].word);
    if (FILLER_WORDS.has(norm)) {
      const startSec = Math.max(0, words[i].start - 0.04);
      const endSec = words[i].end + 0.04;
      if (endSec > startSec) {
        mistakes.push({
          id: `filler-${i}`,
          type: "filler",
          label: `Hesitation ("${norm}")`,
          cutText: words[i].word,
          contextSnippet: buildContext(i, i),
          start: Number(startSec.toFixed(3)),
          end: Number(endSec.toFixed(3)),
          decision: "keep",
        });
        usedIndices.add(i);
      }
    }
  }

  return mistakes.sort((a, b) => a.start - b.start);
}

export interface TimeInterval {
  start: number;
  end: number;
}

function mergeSortedIntervals(intervals: TimeInterval[]): TimeInterval[] {
  const valid = intervals
    .filter((i) => Number.isFinite(i.start) && Number.isFinite(i.end) && i.end > i.start)
    .map((i) => ({ start: Math.max(0, i.start), end: i.end }))
    .sort((a, b) => a.start - b.start);

  const merged: TimeInterval[] = [];
  for (const item of valid) {
    const last = merged[merged.length - 1];
    if (last && item.start <= last.end + 0.005) {
      last.end = Math.max(last.end, item.end);
    } else {
      merged.push({ ...item });
    }
  }
  return merged;
}

/**
 * Maps a timestamp from the Original audio to the exact matching spoken word
 * timestamp in the Cleaned audio by subtracting removed silence/mistake cuts.
 */
export function mapOriginalToCleanedTime(
  origTime: number,
  cuts: TimeInterval[],
  origDuration: number,
  cleanDuration: number
): number {
  const mergedCuts = mergeSortedIntervals(cuts);
  if (mergedCuts.length === 0) {
    return origDuration > 0
      ? Math.min(cleanDuration, Math.max(0, (origTime / origDuration) * cleanDuration))
      : 0;
  }

  let removedBefore = 0;
  for (const cut of mergedCuts) {
    if (origTime >= cut.end) {
      removedBefore += cut.end - cut.start;
    } else if (origTime > cut.start) {
      removedBefore += origTime - cut.start;
      break;
    } else {
      break;
    }
  }

  return Math.min(cleanDuration, Math.max(0, origTime - removedBefore));
}

/**
 * Maps a timestamp from the Cleaned audio back to the exact matching spoken word
 * timestamp in the Original audio by walking kept speech segments.
 */
export function mapCleanedToOriginalTime(
  cleanTime: number,
  cuts: TimeInterval[],
  origDuration: number,
  cleanDuration: number
): number {
  const mergedCuts = mergeSortedIntervals(cuts);
  if (mergedCuts.length === 0) {
    return cleanDuration > 0
      ? Math.min(origDuration, Math.max(0, (cleanTime / cleanDuration) * origDuration))
      : 0;
  }

  let origCursor = 0;
  let cleanCursor = 0;

  for (const cut of mergedCuts) {
    const keptLen = Math.max(0, cut.start - origCursor);
    if (cleanTime <= cleanCursor + keptLen) {
      const target = origCursor + Math.max(0, cleanTime - cleanCursor);
      return Math.min(origDuration, Math.max(0, target));
    }
    cleanCursor += keptLen;
    origCursor = cut.end;
  }

  // Remaining tail after last cut
  const tailTarget = origCursor + Math.max(0, cleanTime - cleanCursor);
  return Math.min(origDuration, Math.max(0, tailTarget));
}
