/**
 * Reusable B-Roll Library
 *
 * Persists user-saved and labeled B-roll images/clips across projects so creators
 * can build a reusable bank instead of repeatedly searching stock sites.
 */

export interface SavedBrollItem {
  id: string;
  url: string;
  label: string;
  tags: string[];
  mediaType: "image" | "video";
  aspectRatio: "16:9" | "9:16";
  savedAt: string;
}

const STORAGE_KEY = "itnavideo_broll_library_v1";
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

export function isPersistableBrollUrl(url: string): boolean {
  const trimmed = (url || "").trim();
  if (!trimmed) return false;
  if (/^(blob|data):/i.test(trimmed)) return false;
  return /^(https?:\/\/|\/?assets\/)/i.test(trimmed);
}

function extractTagsFromLabel(label: string, extraTags: string[] = []): string[] {
  const words = label
    .toLowerCase()
    .split(/[\s,;|/]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);
  return Array.from(new Set([...words, ...extraTags.map((t) => t.toLowerCase().trim()).filter(Boolean)])).slice(0, 8);
}

export function loadSavedBrollLibrary(): SavedBrollItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedBrollItem =>
        Boolean(item && typeof item.id === "string" && typeof item.url === "string" && isPersistableBrollUrl(item.url))
    );
  } catch {
    return [];
  }
}

function persistLibrary(items: SavedBrollItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 120)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function saveBrollClipToLibrary(input: {
  url: string;
  label: string;
  tags?: string[];
  aspectRatio?: "16:9" | "9:16";
}): { items: SavedBrollItem[]; saved: SavedBrollItem | null; error?: string } {
  const cleanUrl = (input.url || "").trim();
  if (!isPersistableBrollUrl(cleanUrl)) {
    return {
      items: loadSavedBrollLibrary(),
      saved: null,
      error: "Only cloud/library URLs can be saved permanently (upload finishes on render).",
    };
  }

  const cleanLabel = (input.label || "").trim() || "Saved B-Roll Clip";
  const current = loadSavedBrollLibrary();
  const existingIdx = current.findIndex((item) => item.url === cleanUrl);

  const entry: SavedBrollItem = {
    id: existingIdx >= 0 ? current[existingIdx].id : `broll-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    url: cleanUrl,
    label: cleanLabel,
    tags: extractTagsFromLabel(cleanLabel, input.tags),
    mediaType: VIDEO_EXT_RE.test(cleanUrl) ? "video" : "image",
    aspectRatio: input.aspectRatio || "16:9",
    savedAt: new Date().toISOString(),
  };

  const next =
    existingIdx >= 0
      ? [entry, ...current.filter((_, idx) => idx !== existingIdx)]
      : [entry, ...current];

  persistLibrary(next);
  return { items: next, saved: entry };
}

export function removeBrollClipFromLibrary(id: string): SavedBrollItem[] {
  const current = loadSavedBrollLibrary();
  const next = current.filter((item) => item.id !== id);
  persistLibrary(next);
  return next;
}

export function filterSavedBrollLibrary(items: SavedBrollItem[], query: string): SavedBrollItem[] {
  const q = (query || "").trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q))
  );
}

