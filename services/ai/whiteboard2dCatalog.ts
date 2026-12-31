import manifest from '@/lib/whiteboard/whiteboard2dManifest.json';
import { toAssetUrl } from '@/lib/assets/assetBaseUrl';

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

export const SCHOOL_EDUCATION_IDS = new Set([
  'student-education',
  'open-book',
  'reading',
  'taking-notes',
  'daily-planning',
  'time-management',
  'time-management-clock-checklist',
  'ideas-innovation',
  'research-discovery',
  'achievement',
  'climbing-success',
  'thinking-person',
  'asking-question',
  'explaining-character',
  'friendship',
  'teamwork',
  'deep-work',
  'target-goals',
  'task-completion',
  'laptop',
]);

export function inferPreferredCategories(contextText: string): string[] {
  const lower = (contextText || '').toLowerCase();
  const cats: string[] = [];
  if (/\b(school|college|student|study|studying|exam|homework|teacher|classroom|university|degree|book|notes|lecture)\b/.test(lower)) {
    cats.push('emotions-people', 'lifestyle-habits');
  }
  if (/\b(money|save|saving|bank|invest|compound|debt|tax|salary|business|office|company|startup|profit|market|wealth)\b/.test(lower)) {
    cats.push('business-finance');
  }
  if (/\b(gym|workout|fitness|muscle|protein|run|running|health|sleep|water|diet|doctor|heart|lungs|meditation|stress)\b/.test(lower)) {
    cats.push('fitness-health');
  }
  if (/\b(youtube|video|podcast|camera|creator|thumbnail|editing|social media|influencer|stream|mic|microphone)\b/.test(lower)) {
    cats.push('creator-media');
  }
  if (/\b(ai|robot|code|software|cloud|server|cyber|automation|tech|laptop|digital|internet|database)\b/.test(lower)) {
    cats.push('technology-ai');
  }
  if (/\b(science|atom|dna|space|planet|earth|water cycle|plant|nature|solar|wind|microscope|biology|physics)\b/.test(lower)) {
    cats.push('science-nature');
  }
  return cats;
}

/**
 * Semantic resolver for matching narration text to one of the 183+ transparent 2D whiteboard illustrations.
 */
export function resolveBestWhiteboard2dAsset(
  query: string,
  excludeIds?: Set<string>,
  minScore: number = 10,
  preferredCategories?: string[],
  storyContext?: string
): { entry: Whiteboard2dEntry; score: number } | null {
  const lower = (query || '').toLowerCase();
  if (!lower.trim()) return null;

  const isSchoolStory = Boolean(
    storyContext &&
      /\b(school|college|student|study|studying|exam|homework|teacher|classroom|university)\b/i.test(storyContext)
  );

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

    if (score > 0 && preferredCategories && preferredCategories.includes(entry.category)) {
      score += 6;
    }
    if (score > 0 && isSchoolStory) {
      if (SCHOOL_EDUCATION_IDS.has(entry.id)) {
        score += 10;
      } else if (entry.category === 'fitness-health' || entry.category === 'business-finance') {
        score -= 8;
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
 * Search transparent 2D PNGs across all studios (16:9 & 9:16),
 * excluding already-used IDs to prevent repetition in a single video.
 */
export function searchTransparentPngCatalog(
  queryText: string,
  options?: {
    excludeIds?: Set<string>;
    limit?: number;
    minScore?: number;
  }
): Array<Whiteboard2dEntry & { absoluteUrl: string; score: number }> {
  const lower = String(queryText || '').toLowerCase();
  const excludeIds = options?.excludeIds;
  const limit = Math.max(1, Math.min(20, options?.limit ?? 8));
  const minScore = options?.minScore ?? 10;

  const tokens = new Set(
    lower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2)
  );
  if (tokens.size === 0) return [];

  const scored: Array<Whiteboard2dEntry & { absoluteUrl: string; score: number }> = [];
  for (const entry of WHITEBOARD_2D_CATALOG) {
    if (excludeIds?.has(entry.id)) continue;
    let score = 0;
    const idPhrase = entry.id.replace(/-/g, ' ');
    if (lower.includes(idPhrase)) score += 30;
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
    if (score >= minScore) {
      scored.push({
        ...entry,
        absoluteUrl: toAssetUrl(entry.url),
        score,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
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

