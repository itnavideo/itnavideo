import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { AssetPaletteInput, CreativeAssetIntent } from '@/video-components/core/types';

export type QuoteCardStyleId =
  | 'minimal-serif'
  | 'glass-quote'
  | 'magazine-pullquote'
  | 'dark-spotlight'
  | 'social-quote';

export interface QuoteCardsProps {
  quote: string;
  author?: string;
  role?: string;
  variant?: QuoteCardStyleId;
  headingFont?: string;
  bodyFont?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  fontSize?: number;
  maxWidth?: number;
}

export function QuoteCards({
  quote,
  author,
  role,
  variant = 'minimal-serif',
  headingFont = "'Lora', Georgia, serif",
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  palette,
  sceneFrame,
  fontSize = 38,
  maxWidth = 980,
}: QuoteCardsProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, mass: 0.8, stiffness: 145 } });
  const isDark = palette?.isDark !== false;
  const accent = palette?.accent || '#EA580C';
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#475569';
  const ty = interpolate(p, [0, 1], [18, 0]);

  if (!quote) return null;

  if (variant === 'dark-spotlight') {
    return (
      <div
        style={{
          opacity: p,
          transform: `translateY(${ty.toFixed(1)}px)`,
          maxWidth,
          width: '100%',
          padding: '36px 42px',
          borderRadius: 24,
          background: 'linear-gradient(145deg, #0F172A 0%, #1E293B 100%)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ fontSize: 52, lineHeight: 0.8, color: accent, fontFamily: headingFont, fontWeight: 800 }}>“</div>
        <p style={{ margin: '10px 0 0', fontFamily: headingFont, fontSize, fontWeight: 600, color: '#F8FAFC', lineHeight: 1.32, fontStyle: 'italic' }}>
          {quote}
        </p>
        {author && (
          <div style={{ marginTop: 20, fontFamily: bodyFont, fontSize: 18, fontWeight: 700, color: '#CBD5E1' }}>
            — {author}{role ? ` · ${role}` : ''}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'magazine-pullquote') {
    return (
      <div
        style={{
          opacity: p,
          transform: `translateY(${ty.toFixed(1)}px)`,
          maxWidth,
          width: '100%',
          paddingLeft: 28,
          borderLeft: `6px solid ${accent}`,
        }}
      >
        <p style={{ margin: 0, fontFamily: headingFont, fontSize: fontSize * 1.05, fontWeight: 700, color: textColor, lineHeight: 1.28 }}>
          “{quote}”
        </p>
        {author && (
          <div style={{ marginTop: 14, fontFamily: bodyFont, fontSize: 18, fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {author}{role ? ` — ${role}` : ''}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'glass-quote' || variant === 'social-quote') {
    return (
      <div
        style={{
          opacity: p,
          transform: `translateY(${ty.toFixed(1)}px)`,
          maxWidth,
          width: '100%',
          padding: '28px 34px',
          borderRadius: 22,
          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.92)',
          border: `1.5px solid ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.1)'}`,
          boxShadow: isDark ? '0 18px 40px rgba(0,0,0,0.28)' : '0 16px 36px rgba(15,23,42,0.08)',
        }}
      >
        <p style={{ margin: 0, fontFamily: variant === 'social-quote' ? bodyFont : headingFont, fontSize: fontSize * 0.92, fontWeight: 600, color: textColor, lineHeight: 1.36 }}>
          “{quote}”
        </p>
        {author && (
          <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: accent }} />
            <span style={{ fontFamily: bodyFont, fontSize: 17, fontWeight: 700, color: mutedColor }}>
              {author}{role ? ` · ${role}` : ''}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Default: minimal-serif
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${ty.toFixed(1)}px)`,
        maxWidth,
        width: '100%',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 56, lineHeight: 0.7, color: accent, fontFamily: headingFont }}>“</div>
      <p style={{ margin: '10px 0 0', fontFamily: headingFont, fontSize, fontWeight: 600, color: textColor, lineHeight: 1.35, fontStyle: 'italic' }}>
        {quote}
      </p>
      {author && (
        <div style={{ marginTop: 18, fontFamily: bodyFont, fontSize: 18, fontWeight: 700, color: mutedColor }}>
          — {author}{role ? `, ${role}` : ''}
        </div>
      )}
    </div>
  );
}

export const QUOTE_CARD_CATALOG: Array<{
  id: string;
  variant: QuoteCardStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'quote:minimal-serif', variant: 'minimal-serif', label: 'Minimal Editorial Quote', description: 'Centered serif pull-quote with accent mark', intents: ['quote', 'editorial'] },
  { id: 'quote:glass-quote', variant: 'glass-quote', label: 'Glass Quote Card', description: 'Clean bordered card for quotes & takeaways', intents: ['quote', 'concept'] },
  { id: 'quote:magazine-pullquote', variant: 'magazine-pullquote', label: 'Magazine Pull-Quote', description: 'Left accent bar editorial pull-quote', intents: ['editorial', 'story'] },
  { id: 'quote:dark-spotlight', variant: 'dark-spotlight', label: 'Dark Spotlight Quote', description: 'High-contrast dark slate quote card', intents: ['quote', 'hook'] },
  { id: 'quote:social-quote', variant: 'social-quote', label: 'Social Testimonial Quote', description: 'Modern sans-serif social quote block', intents: ['quote', 'cta'] },
];

let registered = false;

export function registerUnifiedQuoteCards(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<QuoteCardsProps>[] =>
    QUOTE_CARD_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'card',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'medium',
      adaptProps: (req) => ({
        quote: req.headingText || req.bodyText || '',
        author: req.runtime?.attribution,
        variant: entry.variant,
        headingFont: req.runtime?.headingFont,
        bodyFont: req.runtime?.bodyFont,
        palette: req.runtime?.palette,
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: QuoteCards,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<QuoteCardsProps>[]);
}

registerUnifiedQuoteCards();
