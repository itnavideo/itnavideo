/**
 * Saved Hex Color Codes Bank
 *
 * Lets creators save exact 60-30-10 hex color codes (Primary, Secondary, Accent)
 * so they never have to re-pick or guess brand hex values across projects.
 */

export interface SavedHexSwatch {
  id: string;
  name: string;
  hex: string;
  role: "60-primary" | "30-secondary" | "10-accent";
  createdAt: string;
}

const STORAGE_KEY = "itnavideo_saved_hex_swatches_v1";

export const STARTER_HEX_SWATCHES: SavedHexSwatch[] = [
  { id: "hex-cream", name: "Editorial Cream", hex: "#FAF6F2", role: "60-primary", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "hex-obsidian", name: "Obsidian Dark", hex: "#090D16", role: "60-primary", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "hex-slate-card", name: "Slate Surface", hex: "#1E293B", role: "30-secondary", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "hex-orange-cta", name: "Signature Orange", hex: "#EA580C", role: "10-accent", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "hex-sky-accent", name: "Crisp Sky", hex: "#0284C7", role: "10-accent", createdAt: "2026-01-01T00:00:00.000Z" },
];

export function normalizeHexCode(raw: string): string | null {
  const cleaned = (raw || "").trim().replace(/^#?/, "#").toUpperCase();
  return /^#[0-9A-F]{6}$/.test(cleaned) ? cleaned : null;
}

export function loadSavedHexSwatches(): SavedHexSwatch[] {
  if (typeof window === "undefined") return STARTER_HEX_SWATCHES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return STARTER_HEX_SWATCHES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return STARTER_HEX_SWATCHES;
    return parsed.filter((s): s is SavedHexSwatch =>
      Boolean(s && typeof s.id === "string" && normalizeHexCode(s.hex))
    );
  } catch {
    return STARTER_HEX_SWATCHES;
  }
}

export function saveHexSwatch(input: {
  name: string;
  hex: string;
  role: SavedHexSwatch["role"];
}): SavedHexSwatch[] {
  const validHex = normalizeHexCode(input.hex);
  const current = loadSavedHexSwatches();
  if (!validHex) return current;
  const entry: SavedHexSwatch = {
    id: `hex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: input.name.trim() || validHex,
    hex: validHex,
    role: input.role,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...current.filter((item) => item.hex !== validHex)].slice(0, 32);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function deleteHexSwatch(id: string): SavedHexSwatch[] {
  const next = loadSavedHexSwatches().filter((item) => item.id !== id);
  const finalList = next.length > 0 ? next : STARTER_HEX_SWATCHES;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(finalList));
    } catch {
      // Ignore storage quota errors
    }
  }
  return finalList;
}

