/**
 * CREATIVE ASSETS — Unified Google Fonts Catalog
 * Single source of truth for all Display, Editorial, Body, Monospace, and Handwriting fonts.
 * All fonts are loaded directly from Google Fonts (@remotion/google-fonts + Google Fonts CSS2).
 */

import { loadFont as loadPlusJakartaSans } from '@remotion/google-fonts/PlusJakartaSans';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { loadFont as loadBebasNeue } from '@remotion/google-fonts/BebasNeue';
import { loadFont as loadLora } from '@remotion/google-fonts/Lora';
import { loadFont as loadPlayfairDisplay } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadDMSans } from '@remotion/google-fonts/DMSans';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';
import { loadFont as loadCaveat } from '@remotion/google-fonts/Caveat';
import { loadFont as loadKalam } from '@remotion/google-fonts/Kalam';

// Pre-load core Creative Assets Google Fonts for Remotion Lambda & Studio rendering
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

export const CREATIVE_FONT_STACKS: Record<CreativeFontRole, string> = {
  display: `"${loadedPlusJakarta.fontFamily}", "${loadedMontserrat.fontFamily}", "${loadedInter.fontFamily}", sans-serif`,
  editorial: `"${loadedLora.fontFamily}", "${loadedPlayfairDisplay.fontFamily}", Georgia, serif`,
  body: `"${loadedInter.fontFamily}", "${loadedDMSans.fontFamily}", "${loadedPlusJakarta.fontFamily}", system-ui, sans-serif`,
  mono: `"${loadedJetBrainsMono.fontFamily}", "Fira Code", Menlo, Consolas, monospace`,
  handwriting: `"${loadedCaveat.fontFamily}", "${loadedKalam.fontFamily}", cursive`,
};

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
    stack: CREATIVE_FONT_STACKS.handwriting,
    notes: 'Selective short annotations & hand-drawn notes only (never regular headings/subtitles)',
  },
  {
    id: 'kalam',
    label: 'Kalam',
    role: 'handwriting',
    stack: `"${loadedKalam.fontFamily}", "${loadedCaveat.fontFamily}", cursive`,
    notes: 'Selective whiteboard & creator-style side notes',
  },
];

export const CREATIVE_GOOGLE_FONT_FAMILIES: readonly string[] = [
  'Plus Jakarta Sans',
  'Montserrat',
  'Inter',
  'DM Sans',
  'Poppins',
  'Outfit',
  'Space Grotesk',
  'Bebas Neue',
  'Anton',
  'Oswald',
  'Lora',
  'Playfair Display',
  'Newsreader',
  'Merriweather',
  'JetBrains Mono',
  'Fira Code',
  'Roboto',
  'Work Sans',
  'Manrope',
  'Syne',
  'Caveat',
  'Kalam',
];

export function getGoogleFontStylesheetUrl(family: string): string {
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family.trim())}:wght@400;500;600;700;800;900&display=swap`;
}

export async function loadGoogleFontStylesheet(family: string, timeoutMs = 2500): Promise<void> {
  if (typeof document === 'undefined' || !family.trim()) return;
  const href = getGoogleFontStylesheetUrl(family);
  const alreadyLinked = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]')).some(
    (el) => (el as HTMLLinkElement).href === href
  );
  if (alreadyLinked) return;

  await new Promise<void>((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    const done = () => resolve();
    link.onload = done;
    link.onerror = done;
    setTimeout(done, timeoutMs);
    document.head.appendChild(link);
  });
}

export function resolveCreativeFontStack(
  fontOrRole?: string,
  fallbackRole: CreativeFontRole = 'display'
): string {
  if (!fontOrRole?.trim()) return CREATIVE_FONT_STACKS[fallbackRole];
  const key = fontOrRole.trim().toLowerCase();
  if (key in CREATIVE_FONT_STACKS) {
    return CREATIVE_FONT_STACKS[key as CreativeFontRole];
  }
  const found = CREATIVE_FONT_CATALOG.find(
    (f) => f.id === key || f.label.toLowerCase() === key
  );
  return found ? found.stack : fontOrRole;
}
