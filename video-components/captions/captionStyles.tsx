import React from 'react';

/**
 * CREATIVE ASSETS — Unified Kinetic Caption Styles Catalog & Preview Renderer
 * Single source of truth for all 38 caption styles across every Itnavideo studio (16:9 & 9:16).
 */

export interface CaptionStyleItem {
  id: string;
  name: string;
  color: string;
  fontFamily: string;
  category?: string;
  badge?: string;
  desc?: string;
}

export const CURATED_CAPTION_STYLES: CaptionStyleItem[] = [
  { id: 'clean-minimal-pill', name: 'Clean Minimal Pill', color: '#38BDF8', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif", category: 'Modern', badge: 'Recommended', desc: 'Crisp dark pill with sky-blue active word highlight' },
  { id: 'subtitle-classic', name: 'Subtitle Classic', color: '#FEF08A', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif", category: 'Cinema', badge: 'Classic', desc: 'Timeless clean broadcast subtitles with warm highlight' },
  { id: 'pop-word', name: 'Pop Word', color: '#F97316', fontFamily: "'Montserrat', 'Plus Jakarta Sans', sans-serif", category: 'Kinetic', badge: 'Popular', desc: 'Punchy active word highlight in flame orange' },
  { id: 'karaoke-line', name: 'Karaoke Line', color: '#FBBF24', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif", category: 'Modern', badge: 'Smooth', desc: 'Smooth golden word tracking with clean contrast' },
  { id: 'box-highlight', name: 'Box Highlight', color: '#0284C7', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif", category: 'Modern', badge: 'Box', desc: 'Solid accent badge behind the active spoken word' },
  { id: 'pill-highlight', name: 'Teal Pill', color: '#14B8A6', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif", category: 'Modern', badge: 'Pill', desc: 'Rounded teal pill highlight for explainers & courses' },
  { id: 'highlighter', name: 'Marker Highlight', color: '#FACC15', fontFamily: "'Montserrat', 'Plus Jakarta Sans', sans-serif", category: 'Viral', badge: 'Marker', desc: 'High-contrast yellow marker highlight for key beats' },
  { id: 'underline-track', name: 'Underline Track', color: '#38BDF8', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif", category: 'Minimal', badge: 'Clean', desc: 'Minimalist underline tracking each spoken word' },
  { id: 'color-fill', name: 'Emerald Fill', color: '#10B981', fontFamily: "'Montserrat', 'Plus Jakarta Sans', sans-serif", category: 'Viral', badge: 'Fill', desc: 'Clean emerald color fill on active words' },
  { id: 'headline-slam', name: 'Bold Creator', color: '#FACC15', fontFamily: "'Montserrat', 'Plus Jakarta Sans', sans-serif", category: 'Viral', badge: 'Creator', desc: 'Uppercase creator style with crisp yellow badge' },
  { id: 'editorial-mix', name: 'Editorial Serif', color: '#FDE68A', fontFamily: "'Lora', 'Playfair Display', Georgia, serif", category: 'Cinema', badge: 'Editorial', desc: 'Refined editorial serif for documentaries & essays' },
  { id: 'simple-clean', name: 'Simple Clean', color: '#F8FAFC', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif", category: 'Minimal', badge: 'Minimal', desc: 'Distraction-free minimal subtitle with subtle underline' },
];

export const THIRTY_TWO_CAPTION_STYLES: CaptionStyleItem[] = CURATED_CAPTION_STYLES;

export const GITHUB_REMOTION_CAPTION_STYLES: CaptionStyleItem[] = [];

export const ALL_VIDEO_CAPTION_STYLES: CaptionStyleItem[] = CURATED_CAPTION_STYLES;

export const TWENTY_CAPTION_STYLES = CURATED_CAPTION_STYLES;

export const STYLE_PREVIEW_WORDS: Record<string, [string, string, string]> = {
  // Row 1
  'pop-word': ['GROW', 'YOUR', 'REACH'],
  'karaoke-line': ['Sing', 'Along', 'Smooth'],
  'box-highlight': ['STOP', 'SCROLLING', 'NOW'],
  'neon-glow': ['FUTURE', 'OF', 'AI'],

  // Row 2
  'typewriter': ['Story', 'Begins', 'Here'],
  'slam-headline': ['10X', 'YOUR', 'GROWTH'],
  'word-stack': ['THINK', 'BIGGER', 'ALWAYS'],
  'editorial-mix': ['Refined', 'Cinema', 'Vision'],

  // Row 3
  'pill-highlight': ['Tested', '&', 'Proven'],
  'subtitle-classic': ['Timeless', 'True', 'Cinema'],
  'highlighter': ['Secret', 'Formula', 'Unlocked'],
  'underline-track': ['Keep', 'Moving', 'Forward'],

  // Row 4
  'color-fill': ['Master', 'Your', 'Craft'],
  'hormozi-viral-pop': ['$100M', 'SECRETS', 'REVEALED'],
  'mrbeast-shorts-impact': ['DO', 'NOT', 'BLINK!'],
  'solo-word-pop': ['UNSTOPPABLE', 'FOCUS', 'NOW'],

  // Row 5
  'crazy-kinetic': ['HYPER', 'SPEED', 'ENERGY'],
  'submagic-glow': ['Magic', 'Visual', 'Aura'],
  'simple-clean': ['Clarity', 'In', 'Design'],
  'ali-abdaal-modern': ['Deep', 'Work', 'Flow'],

  // Row 6
  'doctor-pill': ['Proven', 'Health', 'Science'],
  'devane-luxury-serif': ['The', 'Gold', 'Standard'],
  'cinema-classic': ['Golden', 'Age', 'Stories'],
  'podcast-studio-master': ['Deep', 'Studio', 'Talks'],

  // Row 7
  'deep-discussion': ['Ponder', 'Big', 'Questions'],
  'discipline-bold': ['STAY', 'HARD', 'DISCIPLINE'],
  'red-wipe-highlight': ['Swipe', 'Past', 'Limits'],
  'spark-yellow': ['IGNITE', 'THE', 'SPARK'],

  // Row 8
  'scribble-handwritten': ['Doodle', 'Your', 'Dreams'],
  'editorial-dark-gold': ['Royal', 'Dark', 'Gold'],
  'gradient-word': ['Sunset', 'Sky', 'Vibes'],
  'zoom-punch': ['SNAP', 'INTO', 'FOCUS'],
};

export function renderPreviewCaptionWords(
  styleId: string,
  styleColor: string = '#f59e0b',
  styleFont: string = 'Inter, sans-serif',
  activeWordIdx: number = 1,
  customWords?: string[]
) {
  const words =
    customWords && customWords.length >= 2
      ? customWords
      : STYLE_PREVIEW_WORDS[styleId] || ['CINEMA', 'MOTION', 'CAPTIONS'];

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-1.5 flex-wrap px-2 text-center select-none w-full">
      {words.map((word, idx) => {
        const isActive = idx === activeWordIdx;

        switch (styleId) {
          case 'pop-word':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black tracking-wide ${
                  isActive
                    ? 'text-orange-500 scale-125 drop-shadow-[0_2px_10px_rgba(234,88,12,0.9)]'
                    : 'text-white/80 scale-100 drop-shadow-xs'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'karaoke-line':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-bold tracking-wide ${
                  isActive
                    ? 'text-amber-400 scale-110 underline decoration-amber-400 decoration-2 underline-offset-4 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                    : 'text-white/60 scale-100'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'box-highlight':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black tracking-wide px-1.5 py-0.5 rounded ${
                  isActive
                    ? 'bg-sky-500 text-white shadow-md scale-110 drop-shadow-xs'
                    : 'text-white/80 scale-100'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'neon-glow':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black tracking-wide ${
                  isActive
                    ? 'text-cyan-300 scale-115 drop-shadow-[0_0_12px_#06B6D4]'
                    : 'text-white/70 scale-100 drop-shadow-xs'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'typewriter':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-mono tracking-widest ${
                  isActive
                    ? 'text-yellow-400 font-bold scale-110 bg-black/60 px-1 rounded border-r-2 border-yellow-400'
                    : 'text-yellow-100/70 font-medium'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'slam-headline':
            return (
              <span
                key={word}
                className={`transition-all duration-150 text-xs sm:text-sm uppercase tracking-tighter ${
                  isActive
                    ? 'text-red-500 scale-125 font-black drop-shadow-[0_4px_8px_rgba(0,0,0,1)]'
                    : 'text-white/80 font-bold'
                }`}
                style={{ fontFamily: 'Impact, sans-serif' }}
              >
                {word}
              </span>
            );

          case 'word-stack':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm uppercase font-black ${
                  isActive
                    ? 'text-purple-400 scale-115 drop-shadow-[0_2px_10px_rgba(139,92,246,0.8)]'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'editorial-mix':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-serif italic ${
                  isActive
                    ? 'text-amber-200 font-bold scale-110 drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]'
                    : 'text-amber-100/70'
                }`}
                style={{ fontFamily: 'Georgia, serif' }}
              >
                {word}
              </span>
            );

          case 'pill-highlight':
          case 'doctor-pill':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-bold tracking-tight px-2 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-teal-400 text-slate-950 font-black shadow-md scale-110'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'subtitle-classic':
          case 'cinema-classic':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-medium ${
                  isActive ? 'text-yellow-300 font-bold scale-105' : 'text-white/90'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'highlighter':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black tracking-wide ${
                  isActive
                    ? 'bg-lime-400 text-slate-950 px-1.5 py-0.5 rounded font-black scale-110 shadow-xs'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'underline-track':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black ${
                  isActive
                    ? 'text-white border-b-2 border-orange-500 pb-0.5 scale-105'
                    : 'text-white/70'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'color-fill':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black ${
                  isActive
                    ? 'text-emerald-400 scale-115 drop-shadow-[0_2px_8px_rgba(52,211,153,0.8)]'
                    : 'text-slate-400'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'hormozi-viral-pop':
            return (
              <span
                key={word}
                className={`transition-all duration-150 text-xs sm:text-sm uppercase font-black tracking-wider ${
                  isActive
                    ? 'text-lime-400 scale-125 -rotate-2 inline-block drop-shadow-[0_3px_10px_rgba(0,0,0,1)] border-b-2 border-lime-400'
                    : 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,1)]'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'mrbeast-shorts-impact':
            return (
              <span
                key={word}
                className={`transition-all duration-150 text-xs sm:text-sm uppercase font-black tracking-tight ${
                  isActive
                    ? 'bg-yellow-400 text-black px-2 py-0.5 rounded-md scale-115 shadow-xl'
                    : 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,1)]'
                }`}
                style={{ fontFamily: 'Impact, Arial Black, sans-serif' }}
              >
                {word}
              </span>
            );

          case 'solo-word-pop':
            if (!isActive) return null;
            return (
              <span
                key={word}
                className="text-base sm:text-lg font-black text-amber-400 uppercase tracking-widest scale-120 drop-shadow-[0_4px_12px_rgba(0,0,0,1)] animate-in zoom-in-75 duration-150"
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'crazy-kinetic':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black ${
                  isActive
                    ? 'text-pink-400 scale-125 rotate-3 inline-block drop-shadow-[0_2px_10px_rgba(244,114,182,0.9)]'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'submagic-glow':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black ${
                  isActive
                    ? 'bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent scale-115 drop-shadow-[0_0_12px_rgba(192,132,252,0.8)]'
                    : 'text-white/70'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'simple-clean':
          case 'ali-abdaal-modern':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-semibold tracking-normal ${
                  isActive
                    ? 'text-white font-bold scale-105 border-b border-white/60'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'devane-luxury-serif':
          case 'editorial-dark-gold':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-serif italic ${
                  isActive
                    ? 'text-amber-300 font-bold scale-110 drop-shadow-[0_2px_8px_rgba(217,119,6,0.6)]'
                    : 'text-stone-300 font-medium'
                }`}
                style={{ fontFamily: 'Georgia, serif' }}
              >
                {word}
              </span>
            );

          case 'podcast-studio-master':
          case 'deep-discussion':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-bold ${
                  isActive
                    ? 'text-amber-400 scale-110 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]'
                    : 'text-slate-200'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'discipline-bold':
            return (
              <span
                key={word}
                className={`transition-all duration-150 text-xs sm:text-sm uppercase font-black ${
                  isActive
                    ? 'text-white bg-black px-1.5 py-0.5 border border-white/40 scale-110 shadow-md'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: 'sans-serif' }}
              >
                {word}
              </span>
            );

          case 'red-wipe-highlight':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black ${
                  isActive
                    ? 'text-white bg-red-600 px-1.5 py-0.5 rounded scale-110 shadow-md'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'spark-yellow':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black ${
                  isActive
                    ? 'text-yellow-400 scale-120 drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {isActive ? `✦ ${word}` : word}
              </span>
            );

          case 'scribble-handwritten':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-mono italic ${
                  isActive
                    ? 'text-orange-300 font-bold scale-115 underline decoration-wavy decoration-orange-400'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: 'cursive, sans-serif' }}
              >
                {word}
              </span>
            );

          case 'gradient-word':
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-black ${
                  isActive
                    ? 'bg-gradient-to-r from-orange-400 via-rose-500 to-purple-500 bg-clip-text text-transparent scale-120 drop-shadow-md'
                    : 'text-white/70'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          case 'zoom-punch':
            return (
              <span
                key={word}
                className={`transition-all duration-150 text-xs sm:text-sm font-black ${
                  isActive
                    ? 'text-rose-400 scale-130 drop-shadow-[0_3px_10px_rgba(244,63,94,0.9)]'
                    : 'text-white/80'
                }`}
                style={{ fontFamily: styleFont }}
              >
                {word}
              </span>
            );

          default:
            return (
              <span
                key={word}
                className={`transition-all duration-200 text-xs sm:text-sm font-bold ${
                  isActive ? 'scale-115 drop-shadow-md' : 'text-white/80'
                }`}
                style={{
                  color: isActive ? styleColor : undefined,
                  fontFamily: styleFont,
                }}
              >
                {word}
              </span>
            );
        }
      })}
    </div>
  );
}
