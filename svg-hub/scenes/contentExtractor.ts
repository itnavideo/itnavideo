import type { MicroTemplateId } from './types';

export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

export interface ExtractMicroTemplateContentInput {
  templateId: MicroTemplateId;
  headline: string;
  sublabel?: string;
  items?: string[];
  itemTimestampsSec?: number[];
  wordTimestamps?: WordTimestamp[];
  beatStartSec?: number;
}

export interface ExtractedMicroTemplateContent {
  title: string;
  items: string[];
  revealTimesSec: number[];
}

/**
 * Splits a user-provided script/sentence into clean visual items without relying on
 * hardcoded preview samples. Supports `|`, newlines, bullets, commas, and comparison cues.
 */
export function extractDynamicItemsFromText(
  rawText: string,
  explicitItems?: string[]
): { title: string; items: string[] } {
  if (explicitItems && explicitItems.length > 0) {
    const cleaned = explicitItems.map((s) => s.trim()).filter(Boolean);
    return { title: rawText.trim(), items: cleaned };
  }

  const trimmed = rawText.trim();
  if (!trimmed) return { title: '', items: [] };

  if (trimmed.includes('|') || trimmed.includes('\n')) {
    const segs = trimmed
      .split(/\||\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (segs.length <= 1) return { title: '', items: segs };
    const firstIsHeader = !segs[0].includes(':') && !/^#?\d+\b/.test(segs[0]);
    return firstIsHeader
      ? { title: segs[0], items: segs.slice(1) }
      : { title: '', items: segs };
  }

  // Split numbered/bulleted inline lists like "1. Hook 2. Story 3. CTA"
  const numberedSplit = trimmed
    .split(/\s*(?:^|\s)(?:\d+[.)]|•|-)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (numberedSplit.length >= 2) {
    return { title: '', items: numberedSplit };
  }

  // Split comma/semicolon lists in natural spoken scripts
  const commaSplit = trimmed
    .split(/\s*[;,]\s+|\s+\band\b\s+/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  if (commaSplit.length >= 2) {
    return { title: '', items: commaSplit };
  }

  return { title: '', items: [trimmed] };
}

/**
 * Resolves per-item reveal times from explicit `itemTimestampsSec` or `wordTimestamps`
 * relative to `beatStartSec`, falling back to smooth deterministic spacing.
 */
export function resolveItemRevealTimes(params: {
  items: string[];
  itemTimestampsSec?: number[];
  wordTimestamps?: WordTimestamp[];
  beatStartSec?: number;
  baseDelaySec?: number;
  stepIntervalSec?: number;
}): number[] {
  const {
    items,
    itemTimestampsSec,
    wordTimestamps,
    beatStartSec = 0,
    baseDelaySec = 0.14,
    stepIntervalSec = 0.18,
  } = params;

  return items.map((item, idx) => {
    if (itemTimestampsSec && typeof itemTimestampsSec[idx] === 'number') {
      return Math.max(0, itemTimestampsSec[idx] - beatStartSec);
    }

    if (wordTimestamps && wordTimestamps.length > 0) {
      const firstWord = item
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .find((w) => w.length >= 2);
      if (firstWord) {
        const match = wordTimestamps.find((wt) =>
          wt.word.toLowerCase().replace(/[^a-z0-9]/g, '').includes(firstWord)
        );
        if (match) {
          return Math.max(0, match.start - beatStartSec);
        }
      }
    }

    return baseDelaySec + idx * stepIntervalSec;
  });
}

/**
 * Returns true if a hex color is perceived as dark (used to adapt text/border contrast
 * when a user selects a light/white or dark background in their dashboard).
 */
export function isMicroTemplateBgDark(hex: string): boolean {
  const clean = hex.trim().replace('#', '');
  if (clean.length !== 3 && clean.length !== 6) return true;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return true;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}

