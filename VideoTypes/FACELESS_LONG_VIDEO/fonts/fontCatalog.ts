import { createGoogleFontLoader } from '@/services/engine/google-fonts';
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
 * CREATIVE ASSETS — Unified Google Fonts Listing & Loader
 * Single source of truth for all Display, Editorial, Body, Monospace, and Handwriting fonts
 * across every Itnavideo studio (16:9 & 9:16).
 */


// Pre-load core Creative Assets & Accent Google Fonts for Remotion Lambda & Studio rendering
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
}

export const CREATIVE_FONT_STACKS: Record<CreativeFontRole, string> = {
  display: `"${loadedPlusJakarta.fontFamily}", "${loadedMontserrat.fontFamily}", "${loadedInter.fontFamily}", sans-serif`,
  editorial: `"${loadedLora.fontFamily}", "${loadedPlayfairDisplay.fontFamily}", Georgia, serif`,
  body: `"${loadedInter.fontFamily}", "${loadedDMSans.fontFamily}", "${loadedPlusJakarta.fontFamily}", system-ui, sans-serif`,
  mono: `"${loadedJetBrainsMono.fontFamily}", "Fira Code", Menlo, Consolas, monospace`,
  handwriting: `"${loadedCaveat.fontFamily}", "${loadedKalam.fontFamily}", "${loadedPatrickHand.fontFamily}", cursive`,
};

/**
 * Primary Studio Google Fonts Listing (20 curated fonts with live headline + body samples).
 * Used by VideoFontPicker across 16:9 & 9:16 studios.
 */
export const POPULAR_STUDIO_FONTS: StudioFontOption[] = [
  { id: 'Montserrat', name: 'Montserrat', role: 'display', sample: 'YOUTUBE IMPACT', bodySample: 'Bold geometric headings paired with crisp supporting copy.', category: 'Geometric Sans', desc: 'YouTube, Creators & SaaS', recommended: true },
  { id: 'Inter', name: 'Inter', role: 'body', sample: 'Clarity & Focus', bodySample: 'Clean UI legibility across titles, cards, and subtitles.', category: 'Clean UI Sans', desc: 'Tech, Explainers & Neutral', recommended: true },
  { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', role: 'display', sample: 'Modern Thinking', bodySample: 'Every breakthrough starts with a quiet insight.', category: 'Modern Sans', desc: 'Business & Global Content', recommended: true },
  { id: 'Poppins', name: 'Poppins', role: 'display', sample: 'Smart Strategy', bodySample: 'Rounded contemporary rhythm that feels inviting.', category: 'Rounded Sans', desc: 'Education & Lifestyle', recommended: true },
  { id: 'DM Sans', name: 'DM Sans', role: 'body', sample: 'CRISP & MINIMAL', bodySample: 'Friendly geometric letters engineered for widescreen.', category: 'Geometric', desc: 'Minimal & Crisp', recommended: true },
  { id: 'Lora', name: 'Lora', role: 'editorial', sample: 'Mastery & Vision', bodySample: 'Refined editorial storytelling from hook to takeaway.', category: 'Editorial Serif', desc: 'Documentary, Essays & Vox', recommended: true },
  { id: 'Space Grotesk', name: 'Space Grotesk', role: 'display', sample: 'Future of AI', bodySample: 'Sharp technical personality for AI and coding videos.', category: 'Tech Display', desc: 'AI, Coding & Startups' },
  { id: 'Outfit', name: 'Outfit', role: 'display', sample: 'Clean Growth', bodySample: 'Sleek modern proportions built for SaaS explainers.', category: 'Geometric', desc: 'Sleek SaaS & Startups' },
  { id: 'Playfair Display', name: 'Playfair Display', role: 'editorial', sample: 'Timeless Luxury', bodySample: 'High-contrast authority for finance and mindset.', category: 'Luxury Serif', desc: 'Finance, Mindset & Luxury' },
  { id: 'Merriweather', name: 'Merriweather', role: 'editorial', sample: 'Deep Research', bodySample: 'Thoughtful, pleasant reading pace for book summaries.', category: 'Classic Serif', desc: 'History, Books & Research' },
  { id: 'Nunito', name: 'Nunito', role: 'body', sample: 'Warm & Natural', bodySample: 'Balanced human warmth that makes narration effortless.', category: 'Warm Sans', desc: 'Friendly & Courses' },
  { id: 'Raleway', name: 'Raleway', role: 'display', sample: 'MINIMAL DESIGN', bodySample: 'Elegant light-to-black weight range for lifestyle.', category: 'Elegant Sans', desc: 'Minimalist & Lifestyle' },
  { id: 'Work Sans', name: 'Work Sans', role: 'body', sample: 'Editorial Focus', bodySample: 'Optimized for crisp on-screen headings and paragraphs.', category: 'Editorial Sans', desc: 'Modern Article Look' },
  { id: 'Manrope', name: 'Manrope', role: 'body', sample: 'Fintech Clarity', bodySample: 'Precision geometry built for data and dashboards.', category: 'Precision', desc: 'Fintech & Data Clarity' },
  { id: 'Bricolage Grotesque', name: 'Bricolage Grotesque', role: 'display', sample: 'Creator Studio', bodySample: 'Expressive modern storytelling with bold character.', category: 'Expressive', desc: 'Trendy Storytelling' },
  { id: 'Rubik', name: 'Rubik', role: 'display', sample: 'Learn Faster', bodySample: 'Soft, approachable geometry for tech and education.', category: 'Soft Bold', desc: 'Tech & Education' },
  { id: 'Source Sans 3', name: 'Source Sans 3', role: 'body', sample: 'Long-Form Flow', bodySample: 'Effortless long-form readability without fatigue.', category: 'Doc Sans', desc: 'Long-Form Explanations' },
  { id: 'Lato', name: 'Lato', role: 'body', sample: 'Business Ready', bodySample: 'Balanced warmth and professionalism in every line.', category: 'Balanced', desc: 'Business & Explainers' },
  { id: 'Roboto', name: 'Roboto', role: 'body', sample: 'Universal Clarity', bodySample: 'Trusted clarity across mobile and widescreen.', category: 'Standard Sans', desc: 'Classic YouTube Clarity' },
  { id: 'Open Sans', name: 'Open Sans', role: 'body', sample: 'Clear Lessons', bodySample: 'Comfortable reading pace for educational videos.', category: 'Humanist', desc: 'Educational Copy' },
];

/**
 * Handwritten Accent & Annotation Fonts Listing (6 curated Google Fonts).
 * Selective annotations & margin callouts only (never regular headings/captions).
 */
export const POPULAR_ACCENT_FONTS: StudioFontOption[] = [
  { id: 'Caveat', name: 'Caveat', role: 'handwriting', sample: 'Key insight right here!', bodySample: '', category: 'Handwritten', desc: 'Natural Marker Callouts', recommended: true },
  { id: 'Patrick Hand', name: 'Patrick Hand', role: 'handwriting', sample: 'Remember this step', bodySample: '', category: 'Clean Script', desc: 'Neat Whiteboard Notes', recommended: true },
  { id: 'Kalam', name: 'Kalam', role: 'handwriting', sample: 'Why this matters ->', bodySample: '', category: 'Pen Note', desc: 'Bold Expressive Ink', recommended: true },
  { id: 'Shadows Into Light', name: 'Shadows Into Light', role: 'handwriting', sample: 'Quick takeaway!', bodySample: '', category: 'Marker', desc: 'Friendly Margin Notes' },
  { id: 'Architects Daughter', name: 'Architects Daughter', role: 'handwriting', sample: 'Step 1: Start small', bodySample: '', category: 'Sketch', desc: 'Crisp Diagram Labels' },
  { id: 'Indie Flower', name: 'Indie Flower', role: 'handwriting', sample: 'Big difference here', bodySample: '', category: 'Casual Ink', desc: 'Warm Creator Annotations' },
];

export const NATIVE_RENDER_GOOGLE_FONT_FAMILIES: readonly string[] = [
  'Montserrat:wght@500;600;700;800;900',
  'Inter:wght@400;500;600;700;800',
  'Plus+Jakarta+Sans:wght@400;500;600;700;800',
  'Poppins:wght@400;500;600;700;800',
  'DM+Sans:wght@400;500;600;700',
  'Lora:wght@400;500;600;700',
  'Space+Grotesk:wght@500;600;700',
  'Outfit:wght@400;500;600;700;800',
  'Playfair+Display:wght@500;600;700;800',
  'Merriweather:wght@400;700',
  'Nunito:wght@400;600;700;800',
  'Raleway:wght@500;600;700;800',
  'Work+Sans:wght@400;500;600;700',
  'Manrope:wght@400;500;600;700;800',
  'Bricolage+Grotesque:wght@500;600;700;800',
  'Rubik:wght@400;500;600;700',
  'Source+Sans+3:wght@400;600;700',
  'Lato:wght@400;700',
  'Roboto:wght@400;500;700',
  'Open+Sans:wght@400;600;700',
  'Oswald:wght@600;700',
  'Bebas+Neue',
  'JetBrains+Mono:wght@400;600;700',
  'Caveat:wght@600;700',
  'Patrick+Hand',
  'Kalam:wght@400;700',
  'Shadows+Into+Light',
  'Architects+Daughter',
  'Indie+Flower',
  'Noto+Sans+Devanagari:wght@400;600;700',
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
    notes: 'Selective whiteboard & creator-style side notes',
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
    'Bebas Neue',
    'Anton',
    'Oswald',
    'Newsreader',
    'JetBrains Mono',
    'Fira Code',
    'Syne',
    ...POPULAR_ACCENT_FONTS.map((f) => f.id),
  ]),
];

export function getGoogleFontStylesheetUrl(family: string): string {
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family.trim())}:wght@400;500;600;700;800;900&display=swap`;
}

export async function loadGoogleFontStylesheet(family: string, timeoutMs = 8000): Promise<void> {
  if (typeof document === 'undefined' || !family.trim()) return;
  const cleanFamily = family.trim().replace(/^['"]|['"]$/g, '');
  const href = getGoogleFontStylesheetUrl(cleanFamily);
  const alreadyLinked = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]')).some(
    (el) => (el as HTMLLinkElement).href === href
  );

  if (!alreadyLinked) {
    await new Promise<void>((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      const timer = setTimeout(() => {
        reject(new Error(`Timed out loading Google Font stylesheet for "${cleanFamily}" after ${timeoutMs}ms`));
      }, timeoutMs);
      link.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      link.onerror = () => {
        clearTimeout(timer);
        reject(new Error(`Failed to load Google Font stylesheet for "${cleanFamily}"`));
      };
      document.head.appendChild(link);
    });
  }

  if (document.fonts) {
    const weights = [400, 600, 700, 800, 900];
    await Promise.all(
      weights.map((w) => document.fonts.load(`${w} 16px "${cleanFamily}"`).catch(() => []))
    );
    await document.fonts.ready;
    if (!document.fonts.check(`16px "${cleanFamily}"`)) {
      throw new Error(`Selected font "${cleanFamily}" failed to load in document.fonts (no silent fallback allowed).`);
    }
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
  if (found) return found.stack.split(',')[0].trim();
  if (raw.includes(',')) return raw.split(',')[0].trim();

  const quoted = raw.includes(' ') && !raw.startsWith('"') && !raw.startsWith("'") ? `"${raw}"` : raw;
  return quoted;
}
