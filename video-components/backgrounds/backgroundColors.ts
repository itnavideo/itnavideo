/**
 * CREATIVE ASSETS — Unified Video Background Colors, Swatches, Presets & Textures
 * Single source of truth for background colors across ALL video types (16:9 & 9:16).
 */

import type { AssetPaletteInput } from '@/video-components/core/types';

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

export interface CuratedGradientPreset {
  id: string;
  name: string;
  hex: string;
  cssBackground: string;
  isDark: boolean;
  row: 1 | 2;
}

export interface RecommendedBackgroundPreset {
  id: string;
  name: string;
  color: string;
  text: string;
  desc: string;
}

export const RECOMMENDED_BACKGROUND_PRESETS: readonly RecommendedBackgroundPreset[] = [] as const;

/**
 * Curated Solid Colors (21 essential video colors — 3 rows × 7 columns)
 */
export const CANVA_PALETTE_SWATCHES: CanvaColorSwatch[] = [
  // Row 1: Neutrals & Studio Bases
  { id: 'solid-black', name: 'Pure Black', hex: '#000000', isDark: true, row: 1 },
  { id: 'solid-slate', name: 'Deep Slate', hex: '#1E293B', isDark: true, row: 1 },
  { id: 'solid-charcoal', name: 'Charcoal Gray', hex: '#475569', isDark: true, row: 1 },
  { id: 'solid-gray', name: 'Cool Gray', hex: '#94A3B8', isDark: false, row: 1 },
  { id: 'solid-silver', name: 'Soft Silver', hex: '#E2E8F0', isDark: false, row: 1 },
  { id: 'solid-cream', name: 'Warm Cream', hex: '#FAF6F2', isDark: false, row: 1 },
  { id: 'solid-white', name: 'Pure White', hex: '#FFFFFF', isDark: false, row: 1 },

  // Row 2: Warm, Coral, Purple & Accents
  { id: 'solid-crimson', name: 'Crimson Red', hex: '#EF4444', isDark: true, row: 2 },
  { id: 'solid-coral', name: 'Coral Rose', hex: '#FB7185', isDark: false, row: 2 },
  { id: 'solid-pink', name: 'Vibrant Pink', hex: '#EC4899', isDark: true, row: 2 },
  { id: 'solid-orchid', name: 'Soft Orchid', hex: '#D946EF', isDark: true, row: 2 },
  { id: 'solid-purple', name: 'Royal Purple', hex: '#A855F7', isDark: true, row: 2 },
  { id: 'solid-violet', name: 'Deep Violet', hex: '#7C3AED', isDark: true, row: 2 },
  { id: 'solid-orange', name: 'Flame Orange', hex: '#F97316', isDark: false, row: 2 },

  // Row 3: Teal, Blue, Green & Gold
  { id: 'solid-cyan', name: 'Studio Cyan', hex: '#06B6D4', isDark: false, row: 3 },
  { id: 'solid-sky', name: 'Sky Blue', hex: '#38BDF8', isDark: false, row: 3 },
  { id: 'solid-cobalt', name: 'Cobalt Blue', hex: '#2563EB', isDark: true, row: 3 },
  { id: 'solid-navy', name: 'Midnight Navy', hex: '#0F172A', isDark: true, row: 3 },
  { id: 'solid-emerald', name: 'Emerald Green', hex: '#10B981', isDark: false, row: 3 },
  { id: 'solid-lime', name: 'Fresh Lime', hex: '#84CC16', isDark: false, row: 3 },
  { id: 'solid-gold', name: 'Amber Gold', hex: '#FACC15', isDark: false, row: 3 },
];

/**
 * Curated Gradient Colors (14 essential video gradients — 2 rows × 7 columns)
 */
export const CURATED_GRADIENT_PRESETS: CuratedGradientPreset[] = [
  // Row 1
  {
    id: 'grad-obsidian',
    name: 'Obsidian Slate',
    hex: '#0F172A',
    cssBackground: 'linear-gradient(135deg, #0F172A 0%, #334155 100%)',
    isDark: true,
    row: 1,
  },
  {
    id: 'grad-silver-mist',
    name: 'Silver Mist',
    hex: '#E2E8F0',
    cssBackground: 'linear-gradient(135deg, #E2E8F0 0%, #FFFFFF 100%)',
    isDark: false,
    row: 1,
  },
  {
    id: 'grad-sunset-coral',
    name: 'Sunset Coral',
    hex: '#FF512F',
    cssBackground: 'linear-gradient(135deg, #FF512F 0%, #F09819 100%)',
    isDark: true,
    row: 1,
  },
  {
    id: 'grad-berry-violet',
    name: 'Berry Violet',
    hex: '#7C3AED',
    cssBackground: 'linear-gradient(135deg, #EC4899 0%, #7C3AED 100%)',
    isDark: true,
    row: 1,
  },
  {
    id: 'grad-ocean-blue',
    name: 'Ocean Blue',
    hex: '#1D4ED8',
    cssBackground: 'linear-gradient(135deg, #0EA5E9 0%, #1D4ED8 100%)',
    isDark: true,
    row: 1,
  },
  {
    id: 'grad-aurora-teal',
    name: 'Aurora Teal',
    hex: '#10B981',
    cssBackground: 'linear-gradient(135deg, #10B981 0%, #0EA5E9 100%)',
    isDark: true,
    row: 1,
  },
  {
    id: 'grad-midnight-indigo',
    name: 'Midnight Indigo',
    hex: '#020617',
    cssBackground: 'linear-gradient(135deg, #020617 0%, #1E1B4B 100%)',
    isDark: true,
    row: 1,
  },

  // Row 2
  {
    id: 'grad-warm-peach',
    name: 'Warm Peach',
    hex: '#FF9A9E',
    cssBackground: 'linear-gradient(135deg, #FF9A9E 0%, #FECFEF 100%)',
    isDark: false,
    row: 2,
  },
  {
    id: 'grad-emerald-forest',
    name: 'Emerald Forest',
    hex: '#064E3B',
    cssBackground: 'linear-gradient(135deg, #064E3B 0%, #10B981 100%)',
    isDark: true,
    row: 2,
  },
  {
    id: 'grad-amber-gold',
    name: 'Amber Gold',
    hex: '#F59E0B',
    cssBackground: 'linear-gradient(135deg, #F59E0B 0%, #FEF08A 100%)',
    isDark: false,
    row: 2,
  },
  {
    id: 'grad-royal-dusk',
    name: 'Royal Dusk',
    hex: '#3B82F6',
    cssBackground: 'linear-gradient(135deg, #3B82F6 0%, #9333EA 100%)',
    isDark: true,
    row: 2,
  },
  {
    id: 'grad-crimson-night',
    name: 'Crimson Night',
    hex: '#450A0A',
    cssBackground: 'linear-gradient(135deg, #450A0A 0%, #DC2626 100%)',
    isDark: true,
    row: 2,
  },
  {
    id: 'grad-mint-sky',
    name: 'Mint Sky',
    hex: '#A7F3D0',
    cssBackground: 'linear-gradient(135deg, #A7F3D0 0%, #BAE6FD 100%)',
    isDark: false,
    row: 2,
  },
  {
    id: 'grad-deep-bronze',
    name: 'Deep Bronze',
    hex: '#1C1917',
    cssBackground: 'linear-gradient(135deg, #1C1917 0%, #92400E 100%)',
    isDark: true,
    row: 2,
  },
];

export const CREATIVE_BACKGROUND_COLORS: CreativeBackgroundColor[] = [
  ...CANVA_PALETTE_SWATCHES.map((s) => ({
    id: s.id,
    name: s.name,
    category: (s.isDark ? 'dark' : 'light') as CreativeBackgroundCategory,
    hex: s.hex,
    contrastColor: s.isDark ? '#FFFFFF' : '#0F172A',
    mutedTextColor: s.isDark ? '#CBD5E1' : '#475569',
    accentColor: '#F97316',
    previewBg: s.hex,
    isDark: s.isDark,
  })),
  ...CURATED_GRADIENT_PRESETS.map((g) => ({
    id: g.id,
    name: g.name,
    category: (g.isDark ? 'luxury' : 'vibrant') as CreativeBackgroundCategory,
    hex: g.hex,
    contrastColor: g.isDark ? '#FFFFFF' : '#0F172A',
    mutedTextColor: g.isDark ? '#CBD5E1' : '#475569',
    accentColor: '#F97316',
    previewBg: g.cssBackground,
    isDark: g.isDark,
  })),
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
  cssBackground: string;
  name: string;
  isDark: boolean;
  isGradient: boolean;
  tag: string;
} {
  const norm = (themeId || 'solid-cream').trim();

  if (norm.startsWith('#')) {
    const swatch = CANVA_PALETTE_SWATCHES.find((s) => s.hex.toLowerCase() === norm.toLowerCase());
    const isDark = swatch ? swatch.isDark : isHexColorDark(norm);
    return {
      hex: norm,
      cssBackground: norm,
      name: swatch?.name || `Custom (${norm.toUpperCase()})`,
      isDark,
      isGradient: false,
      tag: swatch ? 'Solid Color' : 'Custom Color',
    };
  }

  const grad = CURATED_GRADIENT_PRESETS.find((g) => g.id.toLowerCase() === norm.toLowerCase());
  if (grad) {
    return {
      hex: grad.hex,
      cssBackground: grad.cssBackground,
      name: grad.name,
      isDark: grad.isDark,
      isGradient: true,
      tag: 'Gradient',
    };
  }

  const swatch = CANVA_PALETTE_SWATCHES.find((s) => s.id === norm || s.hex.toLowerCase() === norm.toLowerCase());
  if (swatch) {
    return {
      hex: swatch.hex,
      cssBackground: swatch.hex,
      name: swatch.name,
      isDark: swatch.isDark,
      isGradient: false,
      tag: 'Solid Color',
    };
  }

  const preset = RECOMMENDED_BACKGROUND_PRESETS.find((p) => p.id === norm);
  if (preset) {
    const isDark = preset.color !== '#FAF6F2' && preset.color !== '#FCFBF7';
    return {
      hex: preset.color,
      cssBackground: preset.color,
      name: preset.name,
      isDark,
      isGradient: false,
      tag: 'Studio Backdrop',
    };
  }

  const creative = CREATIVE_BACKGROUND_COLORS.find((bg) => bg.id === norm);
  if (creative) {
    return {
      hex: creative.hex,
      cssBackground: creative.previewBg || creative.hex,
      name: creative.name,
      isDark: creative.isDark,
      isGradient: creative.previewBg.includes('gradient('),
      tag: 'Creative Studio',
    };
  }

  return {
    hex: '#FAF6F2',
    cssBackground: '#FAF6F2',
    name: 'Warm Cream',
    isDark: false,
    isGradient: false,
    tag: 'Solid Color',
  };
}

const DEFAULT_CREATIVE_BACKGROUND: CreativeBackgroundColor = {
  id: 'midnight-obsidian',
  name: 'Default Dark',
  category: 'dark',
  hex: '#070B14',
  contrastColor: '#FFFFFF',
  mutedTextColor: '#94A3B8',
  accentColor: '#FF5722',
  previewBg: 'linear-gradient(135deg, #070B14 0%, #0E1526 100%)',
  isDark: true,
};

export function resolveCreativeBackground(idOrHex?: string | null): CreativeBackgroundColor {
  if (!idOrHex?.trim()) return DEFAULT_CREATIVE_BACKGROUND;
  const needle = idOrHex.trim().toLowerCase();
  const match = CREATIVE_BACKGROUND_COLORS.find(
    (bg) => bg.id === needle || bg.hex.toLowerCase() === needle || bg.name.toLowerCase() === needle
  );
  return match || DEFAULT_CREATIVE_BACKGROUND;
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
    bg: bg.hex,
    text: bg.contrastColor,
    muted: bg.mutedTextColor,
    primary: bg.accentColor,
    accent: bg.accentColor,
  };
}
