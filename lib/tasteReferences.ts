/**
 * Taste & Reference Moodboard Store
 *
 * Helps creators build visual taste through observation: save admired edits,
 * animations, and designs from Instagram, Pinterest, Behance, and Dribbble,
 * study *why* they work, and mix-and-match specific traits (colors from one,
 * pacing/transitions from another, typography/texture from another).
 */

import type { CanvasTexture } from "@/remotion/creative-assets/backgrounds/backgroundColors";

export type ReferencePlatform =
  | "instagram"
  | "pinterest"
  | "behance"
  | "dribbble"
  | "youtube"
  | "other";

export type ReferencePacingStyle = "clean" | "cinematic" | "documentary" | "dynamic";

export interface TasteReferenceItem {
  id: string;
  title: string;
  platform: ReferencePlatform;
  url?: string;
  whyItWorks: string;
  paletteThemeId?: string;
  fontFamily?: string;
  pacingStyle?: ReferencePacingStyle;
  transitionStyle?: string;
  canvasTexture?: CanvasTexture;
  createdAt: string;
  isStarter?: boolean;
}

const STORAGE_KEY = "itnavideo_taste_references_v1";

export const PLATFORM_LABELS: Record<ReferencePlatform, string> = {
  instagram: "Instagram",
  pinterest: "Pinterest",
  behance: "Behance",
  dribbble: "Dribbble",
  youtube: "YouTube",
  other: "Reference",
};

export const STARTER_TASTE_REFERENCES: TasteReferenceItem[] = [
  {
    id: "ref-starter-editorial-paper",
    title: "Warm Editorial Documentary",
    platform: "behance",
    whyItWorks:
      "Generous negative space on warm cream + serif headlines slows eye fatigue; 35% paper grain makes digital cards feel physical.",
    paletteThemeId: "solid-cream",
    fontFamily: "Lora",
    pacingStyle: "cinematic",
    transitionStyle: "crossfade",
    canvasTexture: "paper",
    createdAt: "2026-01-01T00:00:00.000Z",
    isStarter: true,
  },
  {
    id: "ref-starter-saas-motion",
    title: "High-Contrast SaaS Motion Reel",
    platform: "dribbble",
    whyItWorks:
      "Dark obsidian canvas with sharp 10% orange accent directs attention immediately; snappy ease-out slides keep 3s visual rhythm.",
    paletteThemeId: "obsidian",
    fontFamily: "Inter",
    pacingStyle: "dynamic",
    transitionStyle: "slide-push",
    canvasTexture: "dot-grid",
    createdAt: "2026-01-01T00:00:00.000Z",
    isStarter: true,
  },
  {
    id: "ref-starter-ig-retention",
    title: "Kinetic Breakdown Hook",
    platform: "instagram",
    whyItWorks:
      "Fast zoom-whip transitions every 3–4 seconds paired with bold geometric sans typography keep mobile viewers locked past the hook.",
    paletteThemeId: "deep-indigo",
    fontFamily: "Montserrat",
    pacingStyle: "dynamic",
    transitionStyle: "zoom-whip",
    canvasTexture: "vignette",
    createdAt: "2026-01-01T00:00:00.000Z",
    isStarter: true,
  },
  {
    id: "ref-starter-pinterest-minimal",
    title: "Clean Swiss Grid Essay",
    platform: "pinterest",
    whyItWorks:
      "Strict 12-column alignment and calm documentary pacing let stats and quotes breathe without visual clutter.",
    paletteThemeId: "studio-white",
    fontFamily: "Plus Jakarta Sans",
    pacingStyle: "documentary",
    transitionStyle: "blur-dissolve",
    canvasTexture: "solid",
    createdAt: "2026-01-01T00:00:00.000Z",
    isStarter: true,
  },
];

export function loadTasteReferences(): TasteReferenceItem[] {
  if (typeof window === "undefined") return STARTER_TASTE_REFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return STARTER_TASTE_REFERENCES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return STARTER_TASTE_REFERENCES;
    return parsed.filter((item): item is TasteReferenceItem =>
      Boolean(item && typeof item.id === "string" && typeof item.title === "string")
    );
  } catch {
    return STARTER_TASTE_REFERENCES;
  }
}

function persistReferences(items: TasteReferenceItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveTasteReference(
  input: Omit<TasteReferenceItem, "id" | "createdAt">
): TasteReferenceItem[] {
  const current = loadTasteReferences();
  const entry: TasteReferenceItem = {
    ...input,
    id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim() || "Saved Reference",
    whyItWorks: input.whyItWorks.trim() || "Clean visual hierarchy and pacing",
    url: input.url?.trim() || undefined,
    createdAt: new Date().toISOString(),
    isStarter: false,
  };
  const next = [entry, ...current];
  persistReferences(next);
  return next;
}

export function removeTasteReference(id: string): TasteReferenceItem[] {
  const current = loadTasteReferences();
  const next = current.filter((item) => item.id !== id);
  const finalList = next.length > 0 ? next : STARTER_TASTE_REFERENCES;
  persistReferences(finalList);
  return finalList;
}
