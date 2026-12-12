import type { AccentTokenSet, AccentTone } from '@/Visual Library/engine/16x9/designSystem';

export interface TextSegment {
  text: string;
  isHighlighted: boolean;
}

/**
 * Splits a heading string into ordered segments, marking the first matching
 * highlight keyword (or optionally the last impactful word if none provided).
 */
export function splitHeadingByHighlight(
  text: string,
  highlightWords?: string[],
  fallbackToLastWord = false
): TextSegment[] {
  const clean = text.trim();
  if (!clean) return [];

  const target = (highlightWords || [])
    .map((w) => (typeof w === 'string' ? w.trim() : ''))
    .find((w) => w.length >= 2);

  if (target) {
    const idx = clean.toLowerCase().indexOf(target.toLowerCase());
    if (idx !== -1) {
      const before = clean.slice(0, idx);
      const match = clean.slice(idx, idx + target.length);
      const after = clean.slice(idx + target.length);
      const segments: TextSegment[] = [];
      if (before) segments.push({ text: before, isHighlighted: false });
      segments.push({ text: match, isHighlighted: true });
      if (after) segments.push({ text: after, isHighlighted: false });
      return segments;
    }
  }

  if (fallbackToLastWord) {
    const words = clean.split(/\s+/);
    if (words.length >= 2) {
      const last = words.pop()!;
      return [
        { text: `${words.join(' ')} `, isHighlighted: false },
        { text: last, isHighlighted: true },
      ];
    }
  }

  return [{ text: clean, isHighlighted: false }];
}

/**
 * Resolves the active AccentTokenSet from designSystem accents + optional user hex override.
 */
export function resolveHeadingAccent(
  accents: Record<AccentTone, AccentTokenSet>,
  accentTone: AccentTone = 'coral',
  paletteAccent?: string
): AccentTokenSet {
  const base = accents[accentTone] || accents.coral;
  if (!paletteAccent || !paletteAccent.startsWith('#')) {
    return base;
  }
  return {
    ...base,
    solid: paletteAccent,
    textOnSoft: paletteAccent,
  };
}

/**
 * Formats an index number as a clean 2-digit string ("01", "02", ...).
 */
export function formatIndexBadge(indexNumber?: number | string): string {
  if (indexNumber === undefined || indexNumber === null || indexNumber === '') {
    return '01';
  }
  const num = Number(indexNumber);
  if (!Number.isNaN(num) && num >= 0 && num < 100) {
    return String(Math.floor(num)).padStart(2, '0');
  }
  return String(indexNumber);
}

/**
 * Splits text into balanced lines (max N words per line) for mask-reveal & multi-line headings.
 */
export function splitIntoBalancedLines(text: string, maxWordsPerLine = 4): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWordsPerLine) {
    return words.length ? [words.join(' ')] : [];
  }
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += maxWordsPerLine) {
    lines.push(words.slice(i, i + maxWordsPerLine).join(' '));
  }
  return lines;
}

/**
 * Computes responsive font size based on word/character count so long headings
 * never overflow the 16:9 safe zone.
 */
export function computeAdaptiveHeadingSize(text: string, baseSize = 76): number {
  const len = text.trim().length;
  if (len <= 18) return baseSize;
  if (len <= 32) return Math.round(baseSize * 0.88);
  if (len <= 48) return Math.round(baseSize * 0.74);
  return Math.round(baseSize * 0.62);
}
