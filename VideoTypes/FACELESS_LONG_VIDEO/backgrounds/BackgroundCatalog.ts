import {
  CANVA_PALETTE_SWATCHES,
  CREATIVE_BACKGROUND_COLORS,
  CURATED_GRADIENT_PRESETS,
  RECOMMENDED_BACKGROUND_PRESETS,
} from './backgroundColors';

export type BackgroundCategory =
  | 'all'
  | 'gradient'
  | 'minimal'
  | 'tech'
  | 'cinematic'
  | 'nature'
  | 'particles'
  | 'custom';

export type BackgroundMoodTag =
  | 'Dark'
  | 'Warm'
  | 'Tech'
  | 'Vibrant'
  | 'Subtle'
  | 'Minimal'
  | 'Cinema'
  | 'Cosmic';

export interface BackgroundItem {
  id: string;
  name: string;
  category: 'gradient' | 'minimal' | 'tech' | 'cinematic' | 'nature' | 'particles' | 'custom';
  tag: BackgroundMoodTag;
  description: string;
  isDark: boolean;
  accentColor: string;
}

export const BACKGROUND_CATEGORIES: Array<{ id: BackgroundCategory; label: string; icon?: string }> = [
  { id: 'all', label: 'All Styles' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'minimal', label: 'Minimal / Colors' },
  { id: 'tech', label: 'Tech' },
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'nature', label: 'Nature / Calm' },
  { id: 'particles', label: 'Particles' },
  { id: 'custom', label: 'Custom Upload' },
];

export interface CreatorCoreColor {
  id: string;
  name: string;
  shortName: string;
  hex: string;
  textColor: string;
  isDark: boolean;
  description: string;
  group: 'core' | 'pastel' | 'vibrant' | 'earth' | 'deep';
}

export const CREATOR_CORE_COLORS: CreatorCoreColor[] = [];

export const BACKGROUND_CATALOG: BackgroundItem[] = [];

export interface BackgroundColorPalette {
  id: string;
  name: string;
  bg: string;             // Canvas surface color or base gradient tone
  textPrimary: string;    // Main headlines & titles (100% contrast)
  textSecondary: string;  // Timestamps, subtitles, meta text, muted labels
  cardBg: string;         // Foreground cards, stat boxes, diagram nodes
  cardBorder: string;     // Border around cards (with appropriate opacity)
  accent: string;         // Primary action / key metric pop (Flame orange, cyan, gold)
  accentSecondary: string;// Secondary badge, tag, or progress bar fill
  highlightBg: string;    // Kinetic marker box behind key spoken words
  highlightText: string;  // Text color inside the kinetic marker box
  isDark: boolean;        // Whether the canvas is dark or light
}

export const DEFAULT_BACKGROUND_PALETTE: BackgroundColorPalette = {
  id: 'midnight-mesh',
  name: 'Studio Midnight Mesh',
  bg: '#070B14',
  textPrimary: '#FFFFFF',
  textSecondary: '#94A3B8',
  cardBg: '#0E1526',
  cardBorder: 'rgba(255, 255, 255, 0.12)',
  accent: '#FF5722',
  accentSecondary: '#FFA000',
  highlightBg: '#FFE600',
  highlightText: '#070B14',
  isDark: true,
};

export const BACKGROUND_PALETTES: Record<string, BackgroundColorPalette> = {};

function parseHexToRgb(hex: string): { r: number; g: number; b: number } | null {
  let c = hex.replace(/^#/, '').replace(/^hex-/, '').trim();
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  if (c.length !== 6) return null;
  const num = parseInt(c, 16);
  if (isNaN(num)) return null;
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

/**
 * Returns the exact matching color tokens for any background theme ID or custom hex code.
 * Supports all 44 Canva-style presets plus arbitrary custom hex colors dynamically.
 */
function relativeLuminance(hex: string): number | null {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return null;
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  if (lumA === null || lumB === null) return 21;
  return (Math.max(lumA, lumB) + 0.05) / (Math.min(lumA, lumB) + 0.05);
}

function ensureReadablePalette(p: BackgroundColorPalette): BackgroundColorPalette {
  if (!parseHexToRgb(p.bg)) return p;
  const whiteContrast = contrastRatio('#FFFFFF', p.bg);
  const darkContrast = contrastRatio('#0F172A', p.bg);
  const readablePrimary = whiteContrast >= darkContrast ? '#FFFFFF' : '#0F172A';
  const isDark = readablePrimary === '#FFFFFF';
  const pick = (candidates: string[], minRatio = 4.5): string =>
    candidates.find((c) => contrastRatio(c, p.bg) >= minRatio) ?? readablePrimary;

  const safeHighlightBg =
    contrastRatio(p.highlightBg, p.bg) >= 1.6
      ? p.highlightBg
      : (isDark ? '#FACC15' : '#0F172A');
  const safeHighlightText =
    contrastRatio('#0F172A', safeHighlightBg) >= contrastRatio('#FFFFFF', safeHighlightBg)
      ? '#0F172A'
      : '#FFFFFF';

  return {
    ...p,
    isDark,
    textPrimary: contrastRatio(p.textPrimary, p.bg) >= 4.5 ? p.textPrimary : readablePrimary,
    textSecondary: pick([p.textSecondary, isDark ? '#E2E8F0' : '#334155'], 4.5),
    accent: pick([p.accent, isDark ? '#FDBA74' : '#9A3412', '#EA580C'], 3.2),
    accentSecondary: pick([p.accentSecondary, isDark ? '#7DD3FC' : '#1D4ED8'], 3.2),
    highlightBg: safeHighlightBg,
    highlightText: safeHighlightText,
    cardBg: isDark ? 'rgba(15, 23, 42, 0.88)' : '#FFFFFF',
    cardBorder: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.12)',
  };
}

export function getBackgroundPalette(themeId?: string): BackgroundColorPalette {
  return ensureReadablePalette(resolveRawBackgroundPalette(themeId));
}

const THEME_ID_ALIASES: Record<string, string> = {
  'studio-white': 'solid-white',
  'studio-black': 'solid-black',
  'light': 'solid-white',
  'dark': 'solid-black',
};

function resolveRawBackgroundPalette(themeId?: string): BackgroundColorPalette {
  if (!themeId) return DEFAULT_BACKGROUND_PALETTE;
  const rawKey = themeId.toLowerCase().trim();
  const key = THEME_ID_ALIASES[rawKey] || rawKey;

  // 1. Explicit entry in predefined catalog
  if (BACKGROUND_PALETTES[key]) {
    return BACKGROUND_PALETTES[key];
  }

  // 2. Check 44 Canva Creator Core Colors
  const coreMatch = CREATOR_CORE_COLORS.find((c) => c.id === key);
  if (coreMatch) {
    return {
      id: coreMatch.id,
      name: coreMatch.name,
      bg: coreMatch.hex,
      textPrimary: coreMatch.textColor,
      textSecondary: coreMatch.isDark ? '#94A3B8' : '#475569',
      cardBg: coreMatch.isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF',
      cardBorder: coreMatch.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.12)',
      accent: '#FF5722',
      accentSecondary: coreMatch.isDark ? '#38BDF8' : '#2563EB',
      highlightBg: '#FFE600',
      highlightText: '#0F172A',
      isDark: coreMatch.isDark,
    };
  }

  // 3. Check Shared Preset / Swatch / Creative Background Color IDs
  const presetMatch = RECOMMENDED_BACKGROUND_PRESETS.find((p) => p.id.toLowerCase() === key);
  if (presetMatch) {
    const rgbPreset = parseHexToRgb(presetMatch.color);
    const isLight = rgbPreset ? 0.299 * rgbPreset.r + 0.587 * rgbPreset.g + 0.114 * rgbPreset.b > 160 : false;
    return {
      id: presetMatch.id,
      name: presetMatch.name,
      bg: presetMatch.color,
      textPrimary: presetMatch.text,
      textSecondary: isLight ? '#475569' : '#94A3B8',
      cardBg: isLight ? '#FFFFFF' : 'rgba(15, 23, 42, 0.88)',
      cardBorder: isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.15)',
      accent: '#EA580C',
      accentSecondary: isLight ? '#2563EB' : '#38BDF8',
      highlightBg: '#FFE600',
      highlightText: '#0F172A',
      isDark: !isLight,
    };
  }

  const canvaSwatch = CANVA_PALETTE_SWATCHES.find((s) => s.id.toLowerCase() === key);
  if (canvaSwatch) {
    return {
      id: canvaSwatch.id,
      name: canvaSwatch.name,
      bg: canvaSwatch.hex,
      textPrimary: canvaSwatch.isDark ? '#FFFFFF' : '#0F172A',
      textSecondary: canvaSwatch.isDark ? '#E2E8F0' : '#475569',
      cardBg: canvaSwatch.isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF',
      cardBorder: canvaSwatch.isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(15, 23, 42, 0.12)',
      accent: '#FF5722',
      accentSecondary: canvaSwatch.isDark ? '#38BDF8' : '#2563EB',
      highlightBg: '#FFE600',
      highlightText: '#0F172A',
      isDark: canvaSwatch.isDark,
    };
  }

  const gradPreset = CURATED_GRADIENT_PRESETS.find((g) => g.id.toLowerCase() === key);
  if (gradPreset) {
    return {
      id: gradPreset.id,
      name: gradPreset.name,
      bg: gradPreset.hex,
      textPrimary: gradPreset.isDark ? '#FFFFFF' : '#0F172A',
      textSecondary: gradPreset.isDark ? '#E2E8F0' : '#475569',
      cardBg: gradPreset.isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF',
      cardBorder: gradPreset.isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(15, 23, 42, 0.12)',
      accent: '#FF5722',
      accentSecondary: gradPreset.isDark ? '#38BDF8' : '#2563EB',
      highlightBg: '#FFE600',
      highlightText: '#0F172A',
      isDark: gradPreset.isDark,
    };
  }

  const creativeBg = CREATIVE_BACKGROUND_COLORS.find((bg) => bg.id.toLowerCase() === key);
  if (creativeBg) {
    return {
      id: creativeBg.id,
      name: creativeBg.name,
      bg: creativeBg.hex,
      textPrimary: creativeBg.contrastColor,
      textSecondary: creativeBg.mutedTextColor,
      cardBg: creativeBg.isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF',
      cardBorder: creativeBg.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.12)',
      accent: creativeBg.accentColor,
      accentSecondary: creativeBg.isDark ? '#38BDF8' : '#2563EB',
      highlightBg: '#FFE600',
      highlightText: '#0F172A',
      isDark: creativeBg.isDark,
    };
  }

  // 4. Dynamic Hex Color Resolver (like Canva custom color picker)
  const rgb = parseHexToRgb(key);
  if (rgb) {
    const luminance = 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
    const isLight = luminance > 160;
    const hex = '#' + key.replace(/^#/, '').replace(/^hex-/, '');
    return {
      id: key,
      name: `Custom Hex (${hex})`,
      bg: hex,
      textPrimary: isLight ? '#0F172A' : '#FFFFFF',
      textSecondary: isLight ? '#475569' : '#94A3B8',
      cardBg: isLight ? '#FFFFFF' : 'rgba(15, 23, 42, 0.88)',
      cardBorder: isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.15)',
      accent: '#FF5722',
      accentSecondary: isLight ? '#2563EB' : '#38BDF8',
      highlightBg: '#FFE600',
      highlightText: '#0F172A',
      isDark: !isLight,
    };
  }

  return DEFAULT_BACKGROUND_PALETTE;
}
