import manifest from '@/lib/whiteboard/whiteboard2dManifest.json';

export interface Whiteboard2dEntry {
  id: string;
  file: string;
  url: string;
  title: string;
  category: string;
  keywords: string[];
  description: string;
}

export const WHITEBOARD_2D_CATALOG: Whiteboard2dEntry[] = (manifest.items || []) as Whiteboard2dEntry[];

export const WHITEBOARD_2D_BY_ID: Record<string, Whiteboard2dEntry> = Object.fromEntries(
  WHITEBOARD_2D_CATALOG.map((entry) => [entry.id, entry])
);

/**
 * Semantic resolver for matching narration text to one of the 183+ transparent 2D whiteboard illustrations.
 */
export function resolveBestWhiteboard2dAsset(
  query: string,
  excludeIds?: Set<string>,
  minScore: number = 10
): { entry: Whiteboard2dEntry; score: number } | null {
  const lower = (query || '').toLowerCase();
  if (!lower.trim()) return null;

  const tokens = new Set(
    lower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2)
  );

  let best: Whiteboard2dEntry | null = null;
  let bestScore = 0;

  for (const entry of WHITEBOARD_2D_CATALOG) {
    if (excludeIds?.has(entry.id)) continue;

    let score = 0;
    const idPhrase = entry.id.replace(/-/g, ' ');
    if (lower.includes(idPhrase)) {
      score += 30;
    }

    for (const kw of entry.keywords) {
      const kwLower = kw.toLowerCase();
      if (kwLower.includes(' ')) {
        if (lower.includes(kwLower)) score += 16;
      } else if (tokens.has(kwLower)) {
        score += 12;
      } else if (kwLower.length >= 4 && lower.includes(kwLower)) {
        score += 6;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (!best || bestScore < minScore) return null;
  return { entry: best, score: bestScore };
}

/**
 * Compact categorized 2D illustration index for the Whiteboard AI Director prompt.
 */
export function formatWhiteboard2dPromptList(): string {
  const grouped = new Map<string, string[]>();
  for (const entry of WHITEBOARD_2D_CATALOG) {
    const list = grouped.get(entry.category) || [];
    list.push(entry.id);
    grouped.set(entry.category, list);
  }
  const lines: string[] = [];
  for (const [cat, ids] of grouped.entries()) {
    lines.push(`   [${cat.toUpperCase()}]: ${ids.join(', ')}`);
  }
  return lines.join('\n');
}

