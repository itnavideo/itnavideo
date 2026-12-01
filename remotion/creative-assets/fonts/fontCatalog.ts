/**
 * CREATIVE ASSETS — Unified Font Catalog
 * Single source of truth for all Display, Editorial, Body, Monospace, and Handwriting fonts.
 */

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
  display: '"Plus Jakarta Sans", "Montserrat", Inter, sans-serif',
  editorial: '"Lora", "Newsreader", "Playfair Display", Georgia, serif',
  body: '"Inter", "DM Sans", "Plus Jakarta Sans", system-ui, sans-serif',
  mono: '"JetBrains Mono", "Fira Code", Menlo, Consolas, monospace',
  handwriting: '"Caveat", "Patrick Hand", "Kalam", "Segoe Script", cursive',
};

export const CREATIVE_FONT_CATALOG: CreativeFontDefinition[] = [
  {
    id: 'plus-jakarta-sans',
    label: 'Plus Jakarta Sans',
    role: 'display',
    stack: '"Plus Jakarta Sans", "Inter", sans-serif',
    notes: 'Default modern SaaS & explainer headings',
  },
  {
    id: 'montserrat',
    label: 'Montserrat',
    role: 'display',
    stack: '"Montserrat", "Plus Jakarta Sans", sans-serif',
    notes: 'High-impact kinetic hooks & bold callouts',
  },
  {
    id: 'bebas-neue',
    label: 'Bebas Neue',
    role: 'display',
    stack: '"Bebas Neue", "Anton", sans-serif',
    notes: 'Condensed poster & shorts headlines',
  },
  {
    id: 'lora',
    label: 'Lora',
    role: 'editorial',
    stack: '"Lora", Georgia, serif',
    notes: 'Editorial storytelling & documentary headings',
  },
  {
    id: 'playfair-display',
    label: 'Playfair Display',
    role: 'editorial',
    stack: '"Playfair Display", Georgia, serif',
    notes: 'Luxury, history & book summary titles',
  },
  {
    id: 'inter',
    label: 'Inter',
    role: 'body',
    stack: '"Inter", "DM Sans", system-ui, sans-serif',
    notes: 'Clean body copy, bullets, charts & labels',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    role: 'body',
    stack: '"DM Sans", "Inter", system-ui, sans-serif',
    notes: 'Warm geometric body & comparison cards',
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    role: 'mono',
    stack: '"JetBrains Mono", "Fira Code", monospace',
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
    stack: '"Kalam", "Caveat", cursive',
    notes: 'Selective whiteboard & creator-style side notes',
  },
];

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
