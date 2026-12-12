/**
 * Reusable Brand & Motion Presets
 *
 * Persists brand colors (60-30-10), typography/layout constraints,
 * canvas textures, and motion rules (pacing, transitions, 180° shutter blur)
 * across projects so creators never have to re-specify them per generation.
 */

import type { CanvasTexture } from "@/remotion/creative-assets/backgrounds/backgroundColors";
import type { SceneTransitionStyle } from "@/components/creative-assets/videoscenes";
import type { ReferencePacingStyle } from "@/lib/tasteReferences";

export interface BrandMotionPreset {
  id: string;
  name: string;
  description: string;
  // Brand Colors & Texture
  backgroundTheme: string;
  canvasTexture: CanvasTexture;
  // Typography & Layout Constraints
  headingFont: string;
  accentFont: string;
  subtitleStyle: string;
  // Motion Rules
  pacingStyle: ReferencePacingStyle;
  transitionStyle: SceneTransitionStyle;
  motionBlurShutterAngle: number;
  enableSfx: boolean;
  isBuiltIn?: boolean;
  createdAt: string;
}

const PRESETS_KEY = "itnavideo_brand_motion_presets_v1";
const ACTIVE_PRESET_KEY = "itnavideo_active_brand_preset_v1";

export const BUILT_IN_BRAND_PRESETS: BrandMotionPreset[] = [
  {
    id: "preset-editorial-paper",
    name: "Editorial Paper 180°",
    description: "Warm cream 60-30-10 palette, Lora serif, 35% paper texture, crossfade & 180° shutter blur.",
    backgroundTheme: "solid-cream",
    canvasTexture: "paper",
    headingFont: "Lora",
    accentFont: "Caveat",
    subtitleStyle: "classic-clean",
    pacingStyle: "cinematic",
    transitionStyle: "crossfade",
    motionBlurShutterAngle: 180,
    enableSfx: true,
    isBuiltIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "preset-saas-motion",
    name: "SaaS Motion Grid 180°",
    description: "Obsidian dark canvas, Inter sans, dot-grid surface, slide-push cuts & 180° motion blur.",
    backgroundTheme: "obsidian",
    canvasTexture: "dot-grid",
    headingFont: "Inter",
    accentFont: "JetBrains Mono",
    subtitleStyle: "bold_yellow",
    pacingStyle: "dynamic",
    transitionStyle: "slide-push",
    motionBlurShutterAngle: 180,
    enableSfx: true,
    isBuiltIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "preset-cinema-doc",
    name: "Cinema Documentary",
    description: "Clean studio slate, Plus Jakarta Sans, subtle vignette, blur-dissolve & documentary pacing.",
    backgroundTheme: "studio-white",
    canvasTexture: "vignette",
    headingFont: "Plus Jakarta Sans",
    accentFont: "Caveat",
    subtitleStyle: "classic-clean",
    pacingStyle: "documentary",
    transitionStyle: "blur-dissolve",
    motionBlurShutterAngle: 180,
    enableSfx: true,
    isBuiltIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export function loadBrandMotionPresets(): BrandMotionPreset[] {
  if (typeof window === "undefined") return BUILT_IN_BRAND_PRESETS;
  try {
    const raw = window.localStorage.getItem(PRESETS_KEY);
    if (!raw) return BUILT_IN_BRAND_PRESETS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return BUILT_IN_BRAND_PRESETS;
    return parsed.filter((item): item is BrandMotionPreset =>
      Boolean(item && typeof item.id === "string" && typeof item.name === "string")
    );
  } catch {
    return BUILT_IN_BRAND_PRESETS;
  }
}

function persistPresets(items: BrandMotionPreset[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PRESETS_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveBrandMotionPreset(
  input: Omit<BrandMotionPreset, "id" | "createdAt" | "isBuiltIn">
): { items: BrandMotionPreset[]; saved: BrandMotionPreset } {
  const current = loadBrandMotionPresets();
  const saved: BrandMotionPreset = {
    ...input,
    id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: input.name.trim() || "Custom Brand Preset",
    description: input.description.trim() || `${input.backgroundTheme} · ${input.headingFont} · ${input.pacingStyle}`,
    isBuiltIn: false,
    createdAt: new Date().toISOString(),
  };
  const next = [saved, ...current];
  persistPresets(next);
  return { items: next, saved };
}

export function deleteBrandMotionPreset(id: string): BrandMotionPreset[] {
  const current = loadBrandMotionPresets();
  const next = current.filter((item) => item.id !== id);
  const finalList = next.length > 0 ? next : BUILT_IN_BRAND_PRESETS;
  persistPresets(finalList);
  return finalList;
}

export function getActiveBrandPresetId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_PRESET_KEY);
  } catch {
    return null;
  }
}

export function setActiveBrandPresetId(id: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!id) {
      window.localStorage.removeItem(ACTIVE_PRESET_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_PRESET_KEY, id);
    }
  } catch {
    // Ignore storage quota errors
  }
}
