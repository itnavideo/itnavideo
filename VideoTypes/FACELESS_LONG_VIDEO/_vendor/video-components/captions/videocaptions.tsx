import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

/**
 * CREATIVE ASSETS — VideoCaptions
 * Single, studio-grade Remotion caption renderer for all 16:9 & 9:16 video types.
 * Designed for crisp readability: clean Google Fonts, subtle contrast (no muddy double shadows),
 * and balanced broadcast typography.
 */

export interface CaptionChunk {
  text: string;
  start: number; // seconds
  end: number;   // seconds
  words?: Array<{ word: string; start: number; end: number }>;
}

export interface SplitCaptionOptions {
  maxWords?: number;
  maxChars?: number;
  minDurationSec?: number;
}

export function splitCaptionChunksToShortPills(
  chunks: CaptionChunk[],
  options: SplitCaptionOptions = {}
): CaptionChunk[] {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];
  const result: CaptionChunk[] = [];
  const MAX_WORDS = options.maxWords ?? 6;
  const MAX_CHARS = options.maxChars ?? 38;
  const MIN_DURATION_SEC = options.minDurationSec ?? 1.05;
  const PAUSE_GAP_SECONDS = 0.55;

  for (const chunk of chunks) {
    const rawText = String(chunk.text || '').trim();
    if (!rawText) continue;

    const wordsList =
      Array.isArray(chunk.words) && chunk.words.length > 0
        ? chunk.words
          .filter((w) => String(w.word || '').trim() && Number.isFinite(w.start) && Number.isFinite(w.end))
          .map((w) => ({
            word: String(w.word).trim(),
            start: Math.max(0, Number(w.start)),
            end: Math.max(Number(w.start) + 0.12, Number(w.end)),
          }))
        : (() => {
          const tokens = rawText.split(/\s+/).filter(Boolean);
          const cStart = Number(chunk.start ?? 0);
          const cEnd = Math.max(cStart + MIN_DURATION_SEC, Number(chunk.end ?? cStart + 2.4));
          const step = (cEnd - cStart) / Math.max(1, tokens.length);
          return tokens.map((word, idx) => ({
            word,
            start: cStart + idx * step,
            end: cStart + (idx + 1) * step,
          }));
        })();

    if (wordsList.length <= MAX_WORDS && rawText.length <= MAX_CHARS) {
      const start = Number(chunk.start);
      const end = Math.max(Number(chunk.end), start + MIN_DURATION_SEC);
      result.push({ start, end, text: rawText, words: wordsList });
      continue;
    }

    let group: typeof wordsList = [];
    const flush = () => {
      if (group.length === 0) return;
      const gStart = group[0].start;
      const gEnd = Math.max(group[group.length - 1].end, gStart + MIN_DURATION_SEC);
      result.push({
        start: Math.round(gStart * 100) / 100,
        end: Math.round(gEnd * 100) / 100,
        text: group.map((w) => w.word).join(' '),
        words: group.map((w) => ({
          word: w.word,
          start: Math.round(w.start * 100) / 100,
          end: Math.round(w.end * 100) / 100,
        })),
      });
      group = [];
    };

    for (const w of wordsList) {
      if (group.length > 0) {
        const last = group[group.length - 1];
        const currentChars = group.reduce((sum, item) => sum + item.word.length + 1, 0);
        const endsSentence = /[.!?]$/.test(last.word);
        const endsClause = /[,;:—–]$/.test(last.word);
        const pause = w.start - last.end;
        const shouldBreak =
          group.length >= MAX_WORDS ||
          currentChars + w.word.length + 1 > MAX_CHARS ||
          (group.length >= 3 && endsSentence) ||
          (group.length >= 4 && (endsClause || pause >= PAUSE_GAP_SECONDS));
        if (shouldBreak) flush();
      }
      group.push(w);
    }
    flush();
  }

  for (let i = 0; i < result.length - 1; i++) {
    const curr = result[i];
    const next = result[i + 1];
    if (curr.end > next.start - 0.02) {
      curr.end = Math.max(curr.start + 0.35, Math.round((next.start - 0.02) * 100) / 100);
    } else if (next.start - curr.end <= 0.35) {
      curr.end = Math.round((next.start - 0.02) * 100) / 100;
    }
  }

  return result;
}

interface CleanCaptionStyleConfig {
  fontFamily: string;
  activeColor: string;
  inactiveColor: string;
  activeBg?: string;
  activeBorderRadius?: string;
  activePadding?: string;
  activeScale?: number;
  underline?: string;
  uppercase?: boolean;
  italic?: boolean;
  isGradient?: boolean;
  isSoloWord?: boolean;
  usePillBackdrop?: boolean;
  fontWeight?: 600 | 700;
}

const SANS_DEFAULT = "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif";
const DISPLAY_SANS = "'Montserrat', 'Plus Jakarta Sans', sans-serif";
const EDITORIAL_SERIF = "'Lora', 'Playfair Display', Georgia, serif";

const CLEAN_STYLE_MAP: Record<string, CleanCaptionStyleConfig> = {
  'classic-clean': {
    fontFamily: SANS_DEFAULT,
    activeColor: '#FDE047',
    inactiveColor: '#FFFFFF',
    activeScale: 1.03,
    usePillBackdrop: true,
    fontWeight: 600,
  },
  'pop-word': {
    fontFamily: DISPLAY_SANS,
    activeColor: '#F97316',
    inactiveColor: '#FFFFFF',
    activeScale: 1.08,
    usePillBackdrop: true,
  },
  'karaoke-line': {
    fontFamily: SANS_DEFAULT,
    activeColor: '#FBBF24',
    inactiveColor: 'rgba(255,255,255,0.72)',
    activeScale: 1.04,
    usePillBackdrop: true,
  },
  'box-highlight': {
    fontFamily: SANS_DEFAULT,
    activeColor: '#FFFFFF',
    inactiveColor: 'rgba(255,255,255,0.88)',
    activeBg: '#0284C7',
    activeBorderRadius: '6px',
    activePadding: '2px 10px',
    activeScale: 1.04,
  },
  'neon-glow': {
    fontFamily: DISPLAY_SANS,
    activeColor: '#22D3EE',
    inactiveColor: '#FFFFFF',
    activeScale: 1.06,
    usePillBackdrop: true,
  },
  'pill-highlight': {
    fontFamily: SANS_DEFAULT,
    activeColor: '#042F2E',
    inactiveColor: '#FFFFFF',
    activeBg: '#2DD4BF',
    activeBorderRadius: '9999px',
    activePadding: '2px 12px',
    activeScale: 1.04,
  },
  'subtitle-classic': {
    fontFamily: SANS_DEFAULT,
    activeColor: '#FEF08A',
    inactiveColor: '#FFFFFF',
    activeScale: 1.02,
    usePillBackdrop: true,
  },
  'highlighter': {
    fontFamily: DISPLAY_SANS,
    activeColor: '#0F172A',
    inactiveColor: '#FFFFFF',
    activeBg: '#FACC15',
    activeBorderRadius: '6px',
    activePadding: '2px 10px',
    activeScale: 1.05,
  },
  'underline-track': {
    fontFamily: SANS_DEFAULT,
    activeColor: '#38BDF8',
    inactiveColor: 'rgba(255,255,255,0.85)',
    activeScale: 1.03,
    underline: '3px solid #38BDF8',
    usePillBackdrop: true,
  },
  'color-fill': {
    fontFamily: DISPLAY_SANS,
    activeColor: '#34D399',
    inactiveColor: '#CBD5E1',
    activeScale: 1.06,
    usePillBackdrop: true,
  },
  'bold-impact': {
    fontFamily: DISPLAY_SANS,
    activeColor: '#4ADE80',
    inactiveColor: '#FFFFFF',
    activeScale: 1.08,
    uppercase: true,
    usePillBackdrop: true,
  },
  'headline-slam': {
    fontFamily: DISPLAY_SANS,
    activeColor: '#000000',
    inactiveColor: '#FFFFFF',
    activeBg: '#FACC15',
    activeBorderRadius: '6px',
    activePadding: '2px 12px',
    activeScale: 1.06,
    uppercase: true,
  },
  'solo-word-pop': {
    fontFamily: DISPLAY_SANS,
    activeColor: '#F59E0B',
    inactiveColor: 'transparent',
    activeScale: 1.08,
    uppercase: true,
    isSoloWord: true,
    usePillBackdrop: true,
  },
  'simple-clean': {
    fontFamily: SANS_DEFAULT,
    activeColor: '#FFFFFF',
    inactiveColor: 'rgba(255,255,255,0.78)',
    activeScale: 1.02,
    underline: '2px solid rgba(255,255,255,0.85)',
    usePillBackdrop: true,
  },
  'clean-minimal-pill': {
    fontFamily: SANS_DEFAULT,
    activeColor: '#38BDF8',
    inactiveColor: 'rgba(255,255,255,0.88)',
    activeScale: 1.04,
    usePillBackdrop: true,
  },
  'editorial-mix': {
    fontFamily: EDITORIAL_SERIF,
    activeColor: '#FDE68A',
    inactiveColor: 'rgba(255,255,255,0.85)',
    activeScale: 1.04,
    italic: true,
    usePillBackdrop: true,
    fontWeight: 600,
  },
  'devane-luxury-serif': {
    fontFamily: EDITORIAL_SERIF,
    activeColor: '#D4AF37',
    inactiveColor: 'rgba(245,245,244,0.85)',
    activeScale: 1.04,
    italic: true,
    usePillBackdrop: true,
    fontWeight: 600,
  },
  'cinema-classic': {
    fontFamily: EDITORIAL_SERIF,
    activeColor: '#EAB308',
    inactiveColor: 'rgba(255,255,255,0.9)',
    activeScale: 1.03,
    usePillBackdrop: true,
  },
  'gradient-word': {
    fontFamily: DISPLAY_SANS,
    activeColor: '#F97316',
    inactiveColor: 'rgba(255,255,255,0.85)',
    activeScale: 1.06,
    isGradient: true,
    uppercase: true,
    usePillBackdrop: true,
  },
};

export interface VideoCaptionsProps {
  captions: CaptionChunk[];
  styleId?: string;
  position?: 'bottom' | 'center' | 'top';
  /** Optional studio font override — if provided, keeps captions consistent with video typography */
  fontFamily?: string;
  isLightCanvas?: boolean;
  language?: string;
  enabled?: boolean;
}

export const VideoCaptions: React.FC<VideoCaptionsProps> = ({
  captions,
  styleId = 'clean-minimal-pill',
  position = 'bottom',
  fontFamily,
  isLightCanvas = false,
  language = 'en',
  enabled = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  if (!enabled || !Array.isArray(captions) || captions.length === 0) return null;

  const isLandscape = width > height;
  const toFrame = (sec: number) => Math.round(sec * fps);
  const activeChunk = captions.find((c) => {
    const startF = toFrame(c.start);
    const endF = Math.max(startF + 1, toFrame(c.end));
    return frame >= startF && frame < endF;
  });
  if (!activeChunk) return null;

  const normalizedId = String(styleId || 'clean-minimal-pill').trim().toLowerCase();
  const styleConfig = CLEAN_STYLE_MAP[normalizedId] || CLEAN_STYLE_MAP['clean-minimal-pill'];
  const isArabic = language === 'ar' || language === 'ur' || /[\u0600-\u06FF]/.test(activeChunk.text);

  const chunkStartFrame = toFrame(activeChunk.start);
  const enterSpring = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 20, stiffness: 160, mass: 0.7 },
  });

  const translateY = interpolate(enterSpring, [0, 1], [10, 0]);
  const opacity = interpolate(enterSpring, [0, 1], [0, 1]);

  const wordsList =
    Array.isArray(activeChunk.words) && activeChunk.words.length > 0
      ? activeChunk.words
      : activeChunk.text
        .split(/\s+/)
        .filter(Boolean)
        .map((word, idx, arr) => {
          const step = (activeChunk.end - activeChunk.start) / Math.max(1, arr.length);
          return {
            word,
            start: activeChunk.start + idx * step,
            end: activeChunk.start + (idx + 1) * step,
          };
        });

  const posStyle: React.CSSProperties =
    position === 'top'
      ? { top: isLandscape ? '8%' : '12%', bottom: 'auto' }
      : position === 'center'
        ? { top: '50%', transform: `translateY(calc(-50% + ${translateY}px))` }
        : { bottom: isLandscape ? '7%' : '13%', top: 'auto' };

  const resolvedFont = isArabic
    ? "'Amiri', 'Noto Naskh Arabic', 'Cairo', serif"
    : fontFamily?.trim()
      ? `'${fontFamily.trim()}', ${styleConfig.fontFamily}`
      : styleConfig.fontFamily;

  const usePill = styleConfig.usePillBackdrop !== false;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        zIndex: 45,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        padding: isLandscape ? '0 80px' : '0 36px',
        ...posStyle,
        ...(position !== 'center' ? { transform: `translateY(${translateY}px)` } : {}),
      }}
    >
      <div
        dir={isArabic ? 'rtl' : 'ltr'}
        style={{
          opacity,
          fontSize: isArabic ? 40 : isLandscape ? 34 : 38,
          fontFamily: resolvedFont,
          fontWeight: styleConfig.fontWeight ?? 700,
          lineHeight: 1.32,
          textAlign: 'center',
          color: styleConfig.inactiveColor,
          textShadow: usePill || isLightCanvas ? 'none' : '0 1px 4px rgba(0, 0, 0, 0.45)',
          backgroundColor: usePill ? 'rgba(15, 23, 42, 0.84)' : undefined,
          border: usePill ? '1px solid rgba(255, 255, 255, 0.12)' : undefined,
          borderRadius: usePill ? '24px' : undefined,
          padding: usePill ? (isLandscape ? '10px 28px' : '10px 24px') : undefined,
          display: 'inline-flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: isLandscape ? '10px' : '8px',
          letterSpacing: '0.01em',
          maxWidth: '90%',
          whiteSpace: 'normal',
        }}
      >
        {wordsList.map((w, idx) => {
          const wStartFrame = toFrame(w.start);
          const wEndFrame = Math.max(wStartFrame + 1, toFrame(w.end));
          const isActive = frame >= wStartFrame && frame < wEndFrame;
          if (styleConfig.isSoloWord && !isActive) return null;

          let wordScale = 1;
          if (isActive) {
            const wordSpring = spring({
              frame: Math.max(0, frame - wStartFrame),
              fps,
              config: { damping: 20, stiffness: 150 },
            });
            const targetScale = Math.min(styleConfig.activeScale || 1.05, 1.08);
            wordScale = interpolate(wordSpring, [0, 1], [0.98, targetScale]);
          }

          const displayWord = styleConfig.uppercase ? w.word.toUpperCase() : w.word;
          const isGradientActive = isActive && styleConfig.isGradient;

          return (
            <span
              key={idx}
              style={{
                color: isGradientActive
                  ? 'transparent'
                  : isActive
                    ? styleConfig.activeColor
                    : styleConfig.inactiveColor,
                background: isGradientActive
                  ? 'linear-gradient(90deg, #F97316 0%, #EC4899 50%, #8B5CF6 100%)'
                  : isActive
                    ? styleConfig.activeBg
                    : undefined,
                WebkitBackgroundClip: isGradientActive ? 'text' : undefined,
                WebkitTextFillColor: isGradientActive ? 'transparent' : undefined,
                padding: isActive ? styleConfig.activePadding : undefined,
                borderRadius: isActive ? styleConfig.activeBorderRadius : undefined,
                borderBottom: isActive ? styleConfig.underline : undefined,
                fontStyle: styleConfig.italic ? 'italic' : 'normal',
                transform: `scale(${wordScale})`,
                display: 'inline-block',
                margin: 0,
              }}
            >
              {displayWord}
            </span>
          );
        })}
      </div>
    </div>
  );
};
