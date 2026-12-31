import { createGoogleFontLoader } from '@/services/engine/google-fonts';
import fontStockManifest from '@/lib/fonts/fontStockManifest.json';

const loadPlusJakartaSans = createGoogleFontLoader('PlusJakartaSans');
const loadMontserrat = createGoogleFontLoader('Montserrat');
const loadBebasNeue = createGoogleFontLoader('BebasNeue');
const loadLora = createGoogleFontLoader('Lora');
const loadPlayfairDisplay = createGoogleFontLoader('PlayfairDisplay');
const loadInter = createGoogleFontLoader('Inter');
const loadDMSans = createGoogleFontLoader('DMSans');
const loadJetBrainsMono = createGoogleFontLoader('JetBrainsMono');
const loadCaveat = createGoogleFontLoader('Caveat');
const loadKalam = createGoogleFontLoader('Kalam');
const loadPatrickHand = createGoogleFontLoader('PatrickHand');
const loadShadowsIntoLight = createGoogleFontLoader('ShadowsIntoLight');
const loadArchitectsDaughter = createGoogleFontLoader('ArchitectsDaughter');
const loadIndieFlower = createGoogleFontLoader('IndieFlower');

/**
 * CREATIVE ASSETS — Unified Self-Hosted & Google Fonts Listing & Loader
 * Single source of truth for all Display, Editorial, Body, Monospace, and Handwriting fonts
 * across every Itnavideo studio (16:9 & 9:16).
 */

const loadedPlusJakarta = loadPlusJakartaSans();
const loadedMontserrat = loadMontserrat();
const loadedBebasNeue = loadBebasNeue();
const loadedLora = loadLora();
const loadedPlayfairDisplay = loadPlayfairDisplay();
const loadedInter = loadInter();
const loadedDMSans = loadDMSans();
const loadedJetBrainsMono = loadJetBrainsMono();
const loadedCaveat = loadCaveat();
const loadedKalam = loadKalam();
const loadedPatrickHand = loadPatrickHand();
const loadedShadowsIntoLight = loadShadowsIntoLight();
const loadedArchitectsDaughter = loadArchitectsDaughter();
const loadedIndieFlower = loadIndieFlower();

export type CreativeFontRole =
  | 'display'
  | 'editorial'
  | 'body'
  | 'mono'
  | 'handwriting';

export interface CreativeFontDefinition {
  id: string;
  label: string;
  role: CreativeFontRole;
  stack: string;
  notes?: string;
}

export interface StudioFontOption {
  id: string;
  name: string;
  role?: CreativeFontRole;
  sample: string;
  bodySample: string;
  category: string;
  desc: string;
  recommended?: boolean;
  scripts?: readonly string[];
  weights?: readonly number[];
}

export interface FontStockEntry {
  id: string;
  slug: string;
  role: string;
  weights: number[];
  scripts: string[];
  license: string;
  woff2Count: number;
  cssUrl: string;
  licenseUrl: string;
}

export const FONT_STOCK_MANIFEST: FontStockEntry[] = (fontStockManifest.items || []) as FontStockEntry[];

const FONT_STOCK_BY_ID: Record<string, FontStockEntry> = Object.fromEntries(
  FONT_STOCK_MANIFEST.map((item) => [item.id.toLowerCase(), item])
);

export function getFontStockEntry(family: string): FontStockEntry | undefined {
  const key = String(family || '').split(',')[0].trim().replace(/^['"]|['"]$/g, '').toLowerCase();
  return FONT_STOCK_BY_ID[key];
}

export function detectRequiredFallbackFonts(text: string): string[] {
  const s = String(text || '');
  const fallbacks: string[] = [];
  if (/[\u0900-\u097F]/.test(s)) fallbacks.push('Noto Sans Devanagari');
  if (/[\u0980-\u09FF]/.test(s)) fallbacks.push('Noto Sans Bengali');
  if (/[\u0B80-\u0BFF]/.test(s)) fallbacks.push('Noto Sans Tamil');
  if (/[\u0C00-\u0C7F]/.test(s)) fallbacks.push('Noto Sans Telugu');
  if (/[\u0600-\u06FF]/.test(s)) fallbacks.push('Noto Naskh Arabic');
  if (/[\u3040-\u30FF]/.test(s)) fallbacks.push('Noto Sans JP');
  if (/[\uAC00-\uD7AF]/.test(s)) fallbacks.push('Noto Sans KR');
  if (/[\u4E00-\u9FFF]/.test(s) && !/[\u3040-\u30FF]/.test(s)) fallbacks.push('Noto Sans SC');
  return fallbacks;
}

export function checkScriptFontSupport(
  text: string,
  primaryFont: string,
  accentFont?: string
): { supported: boolean; warning?: string; fallbackFont?: string } {
  const s = String(text || '');
  const hasDevanagari = /[\u0900-\u097F]/.test(s);
  const hasArabic = /[\u0600-\u06FF]/.test(s);

  const primaryEntry = getFontStockEntry(primaryFont);
  if (hasDevanagari && primaryEntry && !primaryEntry.scripts.includes('devanagari')) {
    return {
      supported: false,
      warning: `"${primaryEntry.id}" Hindi/Devanagari script support nahi karta — Poppins, Mukta, Noto Sans Devanagari, ya Kalam use karein (fallback auto-load hoga).`,
      fallbackFont: 'Noto Sans Devanagari',
    };
  }
  if (hasArabic && primaryEntry && !primaryEntry.scripts.includes('arabic')) {
    return {
      supported: false,
      warning: `"${primaryEntry.id}" Arabic script support nahi karta — Noto Naskh Arabic fallback auto-load hoga.`,
      fallbackFont: 'Noto Naskh Arabic',
    };
  }
  if (hasDevanagari && accentFont) {
    const accentEntry = getFontStockEntry(accentFont);
    if (accentEntry && !accentEntry.scripts.includes('devanagari')) {
      return {
        supported: false,
        warning: `Handwriting font "${accentEntry.id}" Hindi support nahi karta — Hindi notes ke liye "Kalam" select karein.`,
        fallbackFont: 'Kalam',
      };
    }
  }
  return { supported: true };
}

export const CREATIVE_FONT_STACKS: Record<CreativeFontRole, string> = {
  display: `"${loadedPlusJakarta.fontFamily}", "${loadedMontserrat.fontFamily}", "${loadedInter.fontFamily}", sans-serif`,
  editorial: `"${loadedLora.fontFamily}", "${loadedPlayfairDisplay.fontFamily}", Georgia, serif`,
  body: `"${loadedInter.fontFamily}", "${loadedDMSans.fontFamily}", "${loadedPlusJakarta.fontFamily}", system-ui, sans-serif`,
  mono: `"${loadedJetBrainsMono.fontFamily}", "Fira Code", Menlo, Consolas, monospace`,
  handwriting: `"${loadedCaveat.fontFamily}", "${loadedKalam.fontFamily}", "${loadedPatrickHand.fontFamily}", cursive`,
};

/**
 * Primary Studio Fonts Listing (15 curated self-hosted fonts).
 * Used by VideoFontPicker across 16:9 & 9:16 studios.
 */
export const POPULAR_STUDIO_FONTS: StudioFontOption[] = [
  { id: 'Inter', name: 'Inter', role: 'body', sample: 'Clarity & Focus', bodySample: 'Clean UI legibility across titles, cards, and subtitles.', category: 'Clean UI Sans', desc: 'Clean Default (English)', recommended: true, scripts: ['latin'], weights: [400, 500, 600, 700, 800, 900] },
  { id: 'Poppins', name: 'Poppins', role: 'display', sample: 'Smart Strategy', bodySample: 'Rounded rhythm supporting both Hindi & English.', category: 'Hindi + English', desc: 'Hindi & English (Devanagari)', recommended: true, scripts: ['latin', 'devanagari'], weights: [400, 500, 600, 700, 800, 900] },
  { id: 'Mukta', name: 'Mukta', role: 'body', sample: 'सरल और स्पष्ट', bodySample: 'Balanced Hindi + English copy without clipping.', category: 'Hindi + English', desc: 'Hindi & English (Devanagari)', recommended: true, scripts: ['latin', 'devanagari'], weights: [400, 500, 600, 700, 800] },
  { id: 'Noto Sans Devanagari', name: 'Noto Sans Devanagari', role: 'body', sample: 'स्पष्ट हिंदी टेक्स्ट', bodySample: 'Complete Devanagari glyph & matra coverage.', category: 'Hindi + English', desc: 'Full Hindi / Devanagari', recommended: true, scripts: ['devanagari', 'latin'], weights: [400, 500, 600, 700, 800, 900] },
  { id: 'Montserrat', name: 'Montserrat', role: 'display', sample: 'YOUTUBE IMPACT', bodySample: 'Bold geometric headings paired with crisp copy.', category: 'Bold Headline', desc: 'YouTube, Creators & SaaS', recommended: true, scripts: ['latin'], weights: [400, 500, 600, 700, 800, 900] },
  { id: 'Anton', name: 'Anton', role: 'display', sample: 'BIG HOOKS', bodySample: 'Ultra-bold display impact for high-retention hooks.', category: 'Bold Headline', desc: 'Punchy Shorts & Hooks', scripts: ['latin'], weights: [400] },
  { id: 'Bebas Neue', name: 'Bebas Neue', role: 'display', sample: 'CINEMA TITLE', bodySample: 'Tall condensed headlines for dramatic openers.', category: 'Bold Headline', desc: 'Condensed Posters & Titles', scripts: ['latin'], weights: [400] },
  { id: 'Lora', name: 'Lora', role: 'editorial', sample: 'Mastery & Vision', bodySample: 'Refined editorial storytelling from hook to takeaway.', category: 'Story & Premium', desc: 'Documentary, Essays & Vox', recommended: true, scripts: ['latin'], weights: [400, 500, 600, 700] },
  { id: 'Playfair Display', name: 'Playfair Display', role: 'editorial', sample: 'Timeless Luxury', bodySample: 'High-contrast authority for finance and mindset.', category: 'Story & Premium', desc: 'Luxury, Mindset & Books', scripts: ['latin'], weights: [400, 500, 600, 700, 800, 900] },
  { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', role: 'display', sample: 'Modern Thinking', bodySample: 'Every breakthrough starts with a quiet insight.', category: 'Modern Sans', desc: 'Business & SaaS Explainers', recommended: true, scripts: ['latin'], weights: [400, 500, 600, 700, 800] },
  { id: 'DM Sans', name: 'DM Sans', role: 'body', sample: 'CRISP & MINIMAL', bodySample: 'Friendly geometric letters engineered for widescreen.', category: 'Geometric', desc: 'Minimal & Crisp', scripts: ['latin'], weights: [400, 500, 600, 700, 800, 900] },
  { id: 'Oswald', name: 'Oswald', role: 'display', sample: 'SHARP STATS', bodySample: 'Compact vertical presence for stat callouts.', category: 'Bold Headline', desc: 'Stats & News Explainers', scripts: ['latin'], weights: [400, 500, 600, 700] },
  { id: 'Space Grotesk', name: 'Space Grotesk', role: 'display', sample: 'Future of AI', bodySample: 'Sharp technical personality for AI and coding videos.', category: 'Tech Display', desc: 'AI, Coding & Startups', scripts: ['latin'], weights: [400, 500, 600, 700] },
  { id: 'Outfit', name: 'Outfit', role: 'display', sample: 'Clean Growth', bodySample: 'Sleek modern proportions built for SaaS explainers.', category: 'Geometric', desc: 'Sleek SaaS & Startups', scripts: ['latin'], weights: [400, 500, 600, 700, 800, 900] },
  { id: 'Roboto', name: 'Roboto', role: 'body', sample: 'Universal Clarity', bodySample: 'Trusted clarity across mobile and widescreen.', category: 'Standard Sans', desc: 'Classic YouTube Clarity', scripts: ['latin'], weights: [400, 500, 700, 900] },
];

/**
 * Handwritten Accent & Annotation Fonts Listing (6 curated self-hosted fonts).
 * Selective annotations & margin callouts only (never regular headings/captions).
 */
export const POPULAR_ACCENT_FONTS: StudioFontOption[] = [
  { id: 'Kalam', name: 'Kalam', role: 'handwriting', sample: 'Why this matters ->', bodySample: '', category: 'Hindi + English', desc: 'Hindi & English Handwriting', recommended: true, scripts: ['latin', 'devanagari'], weights: [400, 700] },
  { id: 'Caveat', name: 'Caveat', role: 'handwriting', sample: 'Key insight right here!', bodySample: '', category: 'Handwritten', desc: 'English Marker Callouts', recommended: true, scripts: ['latin'], weights: [400, 500, 600, 700] },
  { id: 'Patrick Hand', name: 'Patrick Hand', role: 'handwriting', sample: 'Remember this step', bodySample: '', category: 'Clean Script', desc: 'Neat Whiteboard Notes', recommended: true, scripts: ['latin'], weights: [400] },
  { id: 'Shadows Into Light', name: 'Shadows Into Light', role: 'handwriting', sample: 'Quick takeaway!', bodySample: '', category: 'Marker', desc: 'Friendly Margin Notes', scripts: ['latin'], weights: [400] },
  { id: 'Architects Daughter', name: 'Architects Daughter', role: 'handwriting', sample: 'Step 1: Start small', bodySample: '', category: 'Sketch', desc: 'Crisp Diagram Labels', scripts: ['latin'], weights: [400] },
  { id: 'Indie Flower', name: 'Indie Flower', role: 'handwriting', sample: 'Big difference here', bodySample: '', category: 'Casual Ink', desc: 'Warm Creator Annotations', scripts: ['latin'], weights: [400] },
];

export const CREATIVE_FONT_CATALOG: CreativeFontDefinition[] = [
  {
    id: 'plus-jakarta-sans',
    label: 'Plus Jakarta Sans',
    role: 'display',
    stack: `"${loadedPlusJakarta.fontFamily}", "${loadedInter.fontFamily}", sans-serif`,
    notes: 'Default modern SaaS & explainer headings',
  },
  {
    id: 'montserrat',
    label: 'Montserrat',
    role: 'display',
    stack: `"${loadedMontserrat.fontFamily}", "${loadedPlusJakarta.fontFamily}", sans-serif`,
    notes: 'High-impact kinetic hooks & bold callouts',
  },
  {
    id: 'bebas-neue',
    label: 'Bebas Neue',
    role: 'display',
    stack: `"${loadedBebasNeue.fontFamily}", "Anton", sans-serif`,
    notes: 'Condensed poster & shorts headlines',
  },
  {
    id: 'lora',
    label: 'Lora',
    role: 'editorial',
    stack: `"${loadedLora.fontFamily}", Georgia, serif`,
    notes: 'Editorial storytelling & documentary headings',
  },
  {
    id: 'playfair-display',
    label: 'Playfair Display',
    role: 'editorial',
    stack: `"${loadedPlayfairDisplay.fontFamily}", Georgia, serif`,
    notes: 'Luxury, history & book summary titles',
  },
  {
    id: 'inter',
    label: 'Inter',
    role: 'body',
    stack: `"${loadedInter.fontFamily}", "${loadedDMSans.fontFamily}", system-ui, sans-serif`,
    notes: 'Clean body copy, bullets, charts & labels',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    role: 'body',
    stack: `"${loadedDMSans.fontFamily}", "${loadedInter.fontFamily}", system-ui, sans-serif`,
    notes: 'Warm geometric body & comparison cards',
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    role: 'mono',
    stack: `"${loadedJetBrainsMono.fontFamily}", "Fira Code", monospace`,
    notes: 'Coding tutorials, terminals & numbered tags',
  },
  {
    id: 'caveat',
    label: 'Caveat',
    role: 'handwriting',
    stack: `"${loadedCaveat.fontFamily}", cursive`,
    notes: 'Selective short annotations & hand-drawn notes only (never regular headings/subtitles)',
  },
  {
    id: 'kalam',
    label: 'Kalam',
    role: 'handwriting',
    stack: `"${loadedKalam.fontFamily}", "${loadedCaveat.fontFamily}", cursive`,
    notes: 'Selective whiteboard & creator-style side notes (supports Hindi + English)',
  },
  {
    id: 'patrick-hand',
    label: 'Patrick Hand',
    role: 'handwriting',
    stack: `"${loadedPatrickHand.fontFamily}", "${loadedCaveat.fontFamily}", cursive`,
    notes: 'Neat whiteboard & study annotations',
  },
  {
    id: 'shadows-into-light',
    label: 'Shadows Into Light',
    role: 'handwriting',
    stack: `"${loadedShadowsIntoLight.fontFamily}", cursive`,
    notes: 'Friendly margin notes',
  },
  {
    id: 'architects-daughter',
    label: 'Architects Daughter',
    role: 'handwriting',
    stack: `"${loadedArchitectsDaughter.fontFamily}", cursive`,
    notes: 'Crisp diagram labels',
  },
  {
    id: 'indie-flower',
    label: 'Indie Flower',
    role: 'handwriting',
    stack: `"${loadedIndieFlower.fontFamily}", cursive`,
    notes: 'Warm creator annotations',
  },
];

export const CREATIVE_GOOGLE_FONT_FAMILIES: readonly string[] = [
  ...new Set([
    ...POPULAR_STUDIO_FONTS.map((f) => f.id),
    ...POPULAR_ACCENT_FONTS.map((f) => f.id),
  ]),
];

export function getGoogleFontStylesheetUrl(family: string): string {
  const stock = getFontStockEntry(family);
  if (stock?.cssUrl) return stock.cssUrl;
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family.trim())}:wght@400;500;600;700;800;900&display=swap`;
}

export async function loadGoogleFontStylesheet(family: string, timeoutMs = 4000): Promise<void> {
  if (typeof document === 'undefined' || !family.trim()) return;
  const href = getGoogleFontStylesheetUrl(family);
  const alreadyLinked = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]')).some(
    (el) => (el as HTMLLinkElement).href === href
  );
  if (!alreadyLinked) {
    await new Promise<void>((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      if (href.includes('media.itnavideo.com')) {
        link.crossOrigin = 'anonymous';
      }
      const done = () => resolve();
      link.onload = done;
      link.onerror = done;
      setTimeout(done, timeoutMs);
      document.head.appendChild(link);
    });
  }

  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.then(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  }
}

export function resolveCreativeFontStack(
  fontOrRole?: string,
  fallbackRole: CreativeFontRole = 'display'
): string {
  if (!fontOrRole?.trim()) return CREATIVE_FONT_STACKS[fallbackRole];
  const raw = fontOrRole.trim();
  const key = raw.toLowerCase();
  if (key in CREATIVE_FONT_STACKS) {
    return CREATIVE_FONT_STACKS[key as CreativeFontRole];
  }
  const found = CREATIVE_FONT_CATALOG.find(
    (f) => f.id === key || f.label.toLowerCase() === key
  );
  if (found) return found.stack;
  if (raw.includes(',')) return raw;

  const studioMatch =
    POPULAR_STUDIO_FONTS.find((f) => f.id.toLowerCase() === key || f.name.toLowerCase() === key) ||
    POPULAR_ACCENT_FONTS.find((f) => f.id.toLowerCase() === key || f.name.toLowerCase() === key);
  const role: CreativeFontRole = studioMatch?.role || fallbackRole;
  const quoted = raw.includes(' ') && !raw.startsWith('"') && !raw.startsWith("'") ? `"${raw}"` : raw;
  return `${quoted}, ${CREATIVE_FONT_STACKS[role]}`;
}
