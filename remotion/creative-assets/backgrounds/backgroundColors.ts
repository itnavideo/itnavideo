/**
 * CREATIVE ASSETS — Unified Video Background Colors, Swatches, Presets & Textures
 * Single source of truth for background colors across ALL video types (16:9 & 9:16).
 */

import type { AssetPaletteInput } from '../engine/types';

export type CreativeBackgroundCategory = 'light' | 'dark' | 'luxury' | 'vibrant';

export type CanvasTexture = 'solid' | 'dot-grid' | 'square-grid' | 'vignette' | 'paper';

export interface CreativeBackgroundColor {
  id: string;
  name: string;
  category: CreativeBackgroundCategory;
  hex: string;
  contrastColor: string;
  mutedTextColor: string;
  accentColor: string;
  previewBg: string;
  isDark: boolean;
  cloudinaryUrl?: string;
}

export interface CanvaColorSwatch {
  id: string;
  name: string;
  hex: string;
  isDark: boolean;
  row: 1 | 2 | 3 | 4;
}

export interface RecommendedBackgroundPreset {
  id: string;
  name: string;
  color: string;
  text: string;
  desc: string;
}

export const CREATIVE_BACKGROUND_COLORS: CreativeBackgroundColor[] = [
  {
    id: 'studio-white',
    name: 'Studio White',
    category: 'light',
    hex: '#F9F9FB',
    contrastColor: '#0F172A',
    mutedTextColor: '#475569',
    accentColor: '#EA580C',
    previewBg: 'linear-gradient(135deg, #FFFFFF 0%, #F1F3F7 100%)',
    isDark: false,
    cloudinaryUrl: 'https://storage.googleapis.com/itnavideo-media-assets/warm-off-white-cream-texture-f4f4f9_isou0y.png',
  },
  {
    id: 'warm-cream',
    name: 'Warm Cream',
    category: 'light',
    hex: '#F5F3EF',
    contrastColor: '#1C1917',
    mutedTextColor: '#57534E',
    accentColor: '#D97706',
    previewBg: 'linear-gradient(135deg, #FAF7F2 0%, #ECE6DC 100%)',
    isDark: false,
  },
  {
    id: 'soft-slate',
    name: 'Soft Slate',
    category: 'light',
    hex: '#E2E8F0',
    contrastColor: '#0F172A',
    mutedTextColor: '#334155',
    accentColor: '#0284C7',
    previewBg: 'linear-gradient(135deg, #EEF2F6 0%, #D8E0EB 100%)',
    isDark: false,
  },
  {
    id: 'midnight-obsidian',
    name: 'Midnight Obsidian',
    category: 'dark',
    hex: '#0A0D14',
    contrastColor: '#F8FAFC',
    mutedTextColor: '#94A3B8',
    accentColor: '#F97316',
    previewBg: 'linear-gradient(135deg, #0F131D 0%, #06080C 100%)',
    isDark: true,
  },
  {
    id: 'charcoal-slate',
    name: 'Charcoal Slate',
    category: 'dark',
    hex: '#1E293B',
    contrastColor: '#F8FAFC',
    mutedTextColor: '#CBD5E1',
    accentColor: '#38BDF8',
    previewBg: 'linear-gradient(135deg, #243044 0%, #171F2C 100%)',
    isDark: true,
  },
  {
    id: 'emerald-studio',
    name: 'Emerald Studio',
    category: 'luxury',
    hex: '#064E3B',
    contrastColor: '#ECFDF5',
    mutedTextColor: '#A7F3D0',
    accentColor: '#34D399',
    previewBg: 'linear-gradient(135deg, #065F46 0%, #022C22 100%)',
    isDark: true,
  },
  {
    id: 'royal-navy',
    name: 'Royal Navy',
    category: 'luxury',
    hex: '#0F172A',
    contrastColor: '#F1F5F9',
    mutedTextColor: '#94A3B8',
    accentColor: '#60A5FA',
    previewBg: 'linear-gradient(135deg, #1E293B 0%, #0B1120 100%)',
    isDark: true,
  },
  {
    id: 'sunset-amber',
    name: 'Sunset Amber',
    category: 'vibrant',
    hex: '#451A03',
    contrastColor: '#FEF3C7',
    mutedTextColor: '#FDE68A',
    accentColor: '#F59E0B',
    previewBg: 'linear-gradient(135deg, #572004 0%, #290E02 100%)',
    isDark: true,
  },
  {
    id: 'velvet-wine',
    name: 'Velvet Wine',
    category: 'luxury',
    hex: '#3B0764',
    contrastColor: '#FAF5FF',
    mutedTextColor: '#E9D5FF',
    accentColor: '#C084FC',
    previewBg: 'linear-gradient(135deg, #4C0B82 0%, #200438 100%)',
    isDark: true,
  },
];

export const RECOMMENDED_BACKGROUND_PRESETS: readonly RecommendedBackgroundPreset[] = [
  { id: 'solid-white', name: 'Warm Off-White', color: '#FAF6F2', text: '#141414', desc: 'Warm Cream Tone with Subtle #EFE7DF Diagonal Depth & Deep Charcoal Text (Recommended)' },
  { id: 'deep-dark', name: 'Deep Dark', color: '#09090b', text: '#FFFFFF', desc: 'Dark Luxury YouTube Documentary' },
  { id: 'warm-editorial', name: 'Warm Editorial', color: '#FCFBF7', text: '#1C1917', desc: 'Substack & Vox Paper Aesthetic' },
  { id: 'modern-slate', name: 'Modern Slate', color: '#0F172A', text: '#FFFFFF', desc: 'Engineering & Tech Dark Slate' },
  { id: 'midnight-blue', name: 'Midnight Navy', color: '#0B0F19', text: '#FFFFFF', desc: 'Deep Cinematic Midnight' },
] as const;

export const CANVA_PALETTE_SWATCHES: CanvaColorSwatch[] = [
  // Row 1: Neutrals / Grayscale
  { id: 'canva-black', name: 'Pitch Black', hex: '#000000', isDark: true, row: 1 },
  { id: 'canva-dark-charcoal', name: 'Dark Charcoal', hex: '#373737', isDark: true, row: 1 },
  { id: 'canva-slate-gray', name: 'Slate Gray', hex: '#595959', isDark: true, row: 1 },
  { id: 'canva-medium-gray', name: 'Medium Gray', hex: '#808080', isDark: true, row: 1 },
  { id: 'canva-silver-gray', name: 'Silver Gray', hex: '#B3B3B3', isDark: false, row: 1 },
  { id: 'canva-light-gray', name: 'Light Gray', hex: '#D9D9D9', isDark: false, row: 1 },
  { id: 'canva-pure-white', name: 'Pure White', hex: '#FFFFFF', isDark: false, row: 1 },

  // Row 2: Reds, Pinks, Purples
  { id: 'canva-vivid-red', name: 'Vivid Red', hex: '#EF4444', isDark: true, row: 2 },
  { id: 'canva-coral-red', name: 'Coral Red', hex: '#F87171', isDark: false, row: 2 },
  { id: 'canva-hot-pink', name: 'Hot Pink', hex: '#EC4899', isDark: true, row: 2 },
  { id: 'canva-soft-lavender', name: 'Soft Lavender', hex: '#D8B4FE', isDark: false, row: 2 },
  { id: 'canva-orchid-purple', name: 'Orchid Purple', hex: '#A855F7', isDark: true, row: 2 },
  { id: 'canva-royal-violet', name: 'Royal Violet', hex: '#7C3AED', isDark: true, row: 2 },
  { id: 'canva-deep-indigo', name: 'Deep Indigo', hex: '#4F46E5', isDark: true, row: 2 },

  // Row 3: Cyans, Blues, Navies
  { id: 'canva-deep-teal', name: 'Deep Teal', hex: '#0E7490', isDark: true, row: 3 },
  { id: 'canva-bright-cyan', name: 'Bright Cyan', hex: '#06B6D4', isDark: false, row: 3 },
  { id: 'canva-sky-blue', name: 'Sky Blue', hex: '#38BDF8', isDark: false, row: 3 },
  { id: 'canva-electric-blue', name: 'Electric Blue', hex: '#3B82F6', isDark: true, row: 3 },
  { id: 'canva-cobalt-blue', name: 'Cobalt Blue', hex: '#2563EB', isDark: true, row: 3 },
  { id: 'canva-navy-blue', name: 'Navy Blue', hex: '#1D4ED8', isDark: true, row: 3 },
  { id: 'canva-midnight-blue', name: 'Midnight Navy', hex: '#1E1B4B', isDark: true, row: 3 },

  // Row 4: Greens, Yellows, Oranges
  { id: 'canva-emerald-green', name: 'Emerald Green', hex: '#10B981', isDark: true, row: 4 },
  { id: 'canva-leaf-lime', name: 'Leaf Lime', hex: '#84CC16', isDark: false, row: 4 },
  { id: 'canva-chartreuse', name: 'Pale Chartreuse', hex: '#BEF264', isDark: false, row: 4 },
  { id: 'canva-sunshine-yellow', name: 'Sunshine Yellow', hex: '#FACC15', isDark: false, row: 4 },
  { id: 'canva-warm-amber', name: 'Warm Amber', hex: '#F59E0B', isDark: false, row: 4 },
  { id: 'canva-coral-peach', name: 'Coral Peach', hex: '#FB923C', isDark: false, row: 4 },
  { id: 'canva-canva-orange', name: 'Canva Orange', hex: '#F97316', isDark: true, row: 4 },
];

export const CANVAS_TEXTURE_OPTIONS: readonly {
  id: Exclude<CanvasTexture, 'square-grid'>;
  label: string;
  hint: string;
}[] = [
  { id: 'solid', label: 'Clean Solid', hint: 'Flat color' },
  { id: 'dot-grid', label: 'Dot Grid', hint: 'Studio dots' },
  { id: 'vignette', label: 'Vignette', hint: 'Soft edges' },
  { id: 'paper', label: 'Paper Grain', hint: 'Editorial texture' },
];

export function isHexColorDark(hex: string): boolean {
  let c = hex.replace(/^#/, '').trim();
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

export function isVibrantHexColor(hex: string): boolean {
  let c = hex.replace('#', '').trim();
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min > 110 && max > 160;
}

export function resolveCanvasDetails(themeId?: string): {
  hex: string;
  name: string;
  isDark: boolean;
  tag: string;
} {
  const norm = (themeId || 'solid-white').trim();

  if (norm.startsWith('#')) {
    const swatch = CANVA_PALETTE_SWATCHES.find((s) => s.hex.toLowerCase() === norm.toLowerCase());
    const isDark = swatch ? swatch.isDark : isHexColorDark(norm);
    return {
      hex: norm,
      name: swatch?.name || `Custom (${norm.toUpperCase()})`,
      isDark,
      tag: swatch ? 'Canva Palette' : 'Custom Hex',
    };
  }

  const swatch = CANVA_PALETTE_SWATCHES.find((s) => s.id === norm || s.hex.toLowerCase() === norm.toLowerCase());
  if (swatch) {
    return {
      hex: swatch.hex,
      name: swatch.name,
      isDark: swatch.isDark,
      tag: 'Canva Palette',
    };
  }

  const preset = RECOMMENDED_BACKGROUND_PRESETS.find((p) => p.id === norm);
  if (preset) {
    const isDark = preset.color !== '#FAF6F2' && preset.color !== '#FCFBF7';
    return {
      hex: preset.color,
      name: preset.name,
      isDark,
      tag: 'Studio Backdrop',
    };
  }

  const creative = CREATIVE_BACKGROUND_COLORS.find((bg) => bg.id === norm);
  if (creative) {
    return {
      hex: creative.hex,
      name: creative.name,
      isDark: creative.isDark,
      tag: 'Creative Studio',
    };
  }

  return {
    hex: '#FAF6F2',
    name: 'Warm Off-White',
    isDark: false,
    tag: 'Studio Backdrop',
  };
}

export function resolveCreativeBackground(idOrHex?: string | null): CreativeBackgroundColor {
  if (!idOrHex?.trim()) return CREATIVE_BACKGROUND_COLORS[3];
  const needle = idOrHex.trim().toLowerCase();
  const match = CREATIVE_BACKGROUND_COLORS.find(
    (bg) => bg.id === needle || bg.hex.toLowerCase() === needle || bg.name.toLowerCase() === needle
  );
  return match || CREATIVE_BACKGROUND_COLORS[3];
}

export function getCreativeBackgroundsByCategory(
  category?: CreativeBackgroundCategory
): CreativeBackgroundColor[] {
  if (!category) return CREATIVE_BACKGROUND_COLORS;
  return CREATIVE_BACKGROUND_COLORS.filter((bg) => bg.category === category);
}

export function toAssetPaletteInput(bg: CreativeBackgroundColor): AssetPaletteInput {
  return {
    isDark: bg.isDark,
    background: bg.hex,
    text: bg.contrastColor,
    textMuted: bg.mutedTextColor,
    primary: bg.accentColor,
    accent: bg.accentColor,
    surface: bg.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)',
    border: bg.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)',
  };
}
