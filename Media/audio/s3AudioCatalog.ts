/**
 * CREATIVE ASSETS — Static Audio Catalog
 *
 * Lambda-safe: zero file-system reads, zero server-only imports.
 * All SFX are served from /assets/reusable/sound-effects/ via Remotion staticFile().
 * All BGM are served from AWS S3 (remotionlambda-useast1-2zq6twaok1).
 *
 * To add a new track: append an entry to SFX_CATALOG or BGM_CATALOG below.
 */

import type { CreativeAssetIntent } from '@/Visual Library/engine/core/types';

export interface S3AudioAsset {
  id: string;
  title: string;
  url: string;
  kind: 'sound-effect' | 'background-music';
  tags: string[];
  mood?: string;
  category?: string;
  description?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// SFX — served via Remotion staticFile() from public/assets/reusable/sound-effects/
// ─────────────────────────────────────────────────────────────────────────────
const SFX_BASE = '/assets/reusable/sound-effects';

const SFX_CATALOG: S3AudioAsset[] = [
  { id: 'whoosh-short',        title: 'Whoosh Short',          url: `${SFX_BASE}/whoosh-short.wav`,        kind: 'sound-effect', tags: ['whoosh', 'transition', 'scene-change'] },
  { id: 'whoosh-medium',       title: 'Whoosh Medium',         url: `${SFX_BASE}/whoosh-medium.wav`,       kind: 'sound-effect', tags: ['whoosh', 'transition', 'swipe'] },
  { id: 'whoosh-fast',         title: 'Whoosh Fast',           url: `${SFX_BASE}/whoosh-fast.wav`,         kind: 'sound-effect', tags: ['whoosh', 'fast', 'cinematic'] },
  { id: 'pop-soft',            title: 'Pop Soft',              url: `${SFX_BASE}/pop-soft.wav`,            kind: 'sound-effect', tags: ['pop', 'soft', 'bubble', 'card'] },
  { id: 'pop-medium',          title: 'Pop Medium',            url: `${SFX_BASE}/pop-medium.wav`,          kind: 'sound-effect', tags: ['pop', 'medium', 'card', 'appear'] },
  { id: 'pop-strong',          title: 'Pop Strong',            url: `${SFX_BASE}/pop-strong.wav`,          kind: 'sound-effect', tags: ['pop', 'strong', 'impact', 'hook'] },
  { id: 'cinematic-boom',      title: 'Cinematic Boom',        url: `${SFX_BASE}/cinematic-boom.wav`,      kind: 'sound-effect', tags: ['boom', 'cinematic', 'impact', 'hook', 'rise'] },
  { id: 'hit-soft',            title: 'Hit Soft',              url: `${SFX_BASE}/hit-soft.wav`,            kind: 'sound-effect', tags: ['hit', 'soft', 'stat', 'tap'] },
  { id: 'hit-medium',          title: 'Hit Medium',            url: `${SFX_BASE}/hit-medium.wav`,          kind: 'sound-effect', tags: ['hit', 'medium', 'stat', 'impact'] },
  { id: 'hit-strong',          title: 'Hit Strong',            url: `${SFX_BASE}/hit-strong.wav`,          kind: 'sound-effect', tags: ['hit', 'strong', 'impact', 'stat', 'hook'] },
  { id: 'success-chime',       title: 'Success Chime',         url: `${SFX_BASE}/success-chime.wav`,       kind: 'sound-effect', tags: ['chime', 'success', 'ding', 'positive', 'cta'] },
  { id: 'notification-ding',   title: 'Notification Ding',     url: `${SFX_BASE}/notification-ding.wav`,   kind: 'sound-effect', tags: ['ding', 'notification', 'bell', 'alert'] },
  { id: 'transition-sweep',    title: 'Transition Sweep',      url: `${SFX_BASE}/transition-sweep.wav`,    kind: 'sound-effect', tags: ['sweep', 'transition', 'slide', 'chapter'] },
  { id: 'page-flip',           title: 'Page Flip',             url: `${SFX_BASE}/page-flip.wav`,           kind: 'sound-effect', tags: ['page', 'flip', 'paper', 'book', 'quote'] },
  { id: 'keyboard-tap',        title: 'Keyboard Tap',          url: `${SFX_BASE}/keyboard-tap.wav`,        kind: 'sound-effect', tags: ['keyboard', 'type', 'click', 'tech', 'terminal'] },
  { id: 'digital-beep',        title: 'Digital Beep',          url: `${SFX_BASE}/digital-beep.wav`,        kind: 'sound-effect', tags: ['digital', 'beep', 'tech', 'glitch'] },
  { id: 'data-pulse',          title: 'Data Pulse',            url: `${SFX_BASE}/data-pulse.wav`,          kind: 'sound-effect', tags: ['data', 'pulse', 'tech', 'stat'] },
  { id: 'coin-drop',           title: 'Coin Drop',             url: `${SFX_BASE}/coin-drop.wav`,           kind: 'sound-effect', tags: ['coin', 'money', 'finance', 'stat'] },
  { id: 'cash-register',       title: 'Cash Register',         url: `${SFX_BASE}/cash-register.wav`,       kind: 'sound-effect', tags: ['cash', 'money', 'finance', 'cta'] },
  { id: 'achievement-unlock',  title: 'Achievement Unlock',    url: `${SFX_BASE}/achievement-unlock.wav`,  kind: 'sound-effect', tags: ['achievement', 'unlock', 'win', 'cta', 'celebrate'] },
  { id: 'stamp-approved',      title: 'Stamp Approved',        url: `${SFX_BASE}/stamp-approved.wav`,      kind: 'sound-effect', tags: ['stamp', 'approved', 'confirm', 'hook'] },
  { id: 'swipe-right',         title: 'Swipe Right',           url: `${SFX_BASE}/swipe-right.wav`,         kind: 'sound-effect', tags: ['swipe', 'slide', 'transition', 'process'] },
  { id: 'pen-writing',         title: 'Pen Writing',           url: `${SFX_BASE}/pen-writing.wav`,         kind: 'sound-effect', tags: ['pen', 'write', 'editorial', 'story'] },
  { id: 'end-stinger',         title: 'End Stinger',           url: `${SFX_BASE}/end-stinger.wav`,         kind: 'sound-effect', tags: ['end', 'stinger', 'cta', 'subscribe', 'outro'] },
];

// ─────────────────────────────────────────────────────────────────────────────
// BGM — served from AWS S3 bucket
// ─────────────────────────────────────────────────────────────────────────────
const S3_BASE = 'https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com/assets/reusable/music';

export const BGM_CATALOG: S3AudioAsset[] = [
  { id: 'parasail',       title: 'Calm Lofi (Recommended)', url: `${S3_BASE}/parasail-silent-partner.mp3`,          kind: 'background-music', tags: ['lofi', 'calm', 'warm', 'relaxed'], mood: 'lofi', category: 'Lo-Fi', description: 'Warm, relaxing lo-fi guitar' },
  { id: '19th-floor',     title: 'Deep Focus & Ambient',    url: `${S3_BASE}/19th-floor-bobby-richards.mp3`,        kind: 'background-music', tags: ['piano', 'ambient', 'focus', 'subtle'], mood: 'cinematic', category: 'Piano', description: 'Inspiring subtle piano tone' },
  { id: 'dutty-vibe',     title: 'Optimistic Beat',         url: `${S3_BASE}/dutty-vibe-tracks.mp3`,                kind: 'background-music', tags: ['upbeat', 'optimistic', 'guitar', 'positive'], mood: 'upbeat', category: 'Upbeat', description: 'Gentle, positive guitar rhythm' },
  { id: 'book-rental',    title: 'Energetic Storyteller',   url: `${S3_BASE}/book-the-rental-wit-it-rage.mp3`,      kind: 'background-music', tags: ['narrative', 'energetic', 'dynamic', 'story'], mood: 'dynamic', category: 'Narrative', description: 'Dynamic narrative flow' },
  { id: 'crimson-fly',    title: 'Cinematic Drama',         url: `${S3_BASE}/crimson-fly-huma-huma.mp3`,            kind: 'background-music', tags: ['cinematic', 'drama', 'documentary', 'emotional'], mood: 'cinematic', category: 'Cinematic', description: 'Emotional documentary drive' },
  { id: 'crock-pot',      title: 'Funky Chill Groove',      url: `${S3_BASE}/crock-pot-diamond-ortiz.mp3`,          kind: 'background-music', tags: ['funky', 'chill', 'lofi', 'groove'], mood: 'lofi', category: 'Chill', description: 'Playful lofi pulse' },
  { id: 'illusions',      title: 'Modern Swagger Beat',     url: `${S3_BASE}/illusions-anno-domini-beats.mp3`,      kind: 'background-music', tags: ['modern', 'beat', 'swagger', 'upbeat'], mood: 'dynamic', category: 'Beats', description: 'Modern high-production beat' },
  { id: 'not-for-nothing',title: 'Lounge Instrumental',     url: `${S3_BASE}/not-for-nothing-otis-mcdonald.mp3`,    kind: 'background-music', tags: ['lounge', 'smooth', 'brass', 'relaxed'], mood: 'lofi', category: 'Lounge', description: 'Smooth brass & relaxed tempo' },
  { id: 'something-going',title: 'Philosophical Mystery',   url: `${S3_BASE}/something-is-going-on-godmode.mp3`,    kind: 'background-music', tags: ['mystery', 'philosophical', 'deep', 'ambient'], mood: 'cinematic', category: 'Deep', description: 'Pensive intrigue & discovery' },
  { id: 'bar-scene',      title: 'Warm Guitar',             url: `${S3_BASE}/that-one-bar-scene-rkvc.mp3`,          kind: 'background-music', tags: ['guitar', 'warm', 'relaxed', 'story'], mood: 'acoustic', category: 'Guitar', description: 'Gentle, relaxing guitar storytelling' },
  { id: 'true-messiah',   title: 'Victorious Inspiration',  url: `${S3_BASE}/true-messiah-dj-freedem.mp3`,          kind: 'background-music', tags: ['epic', 'inspiration', 'victory', 'motivational'], mood: 'upbeat', category: 'Epic', description: 'Triumphant motivational melody' },
  { id: 'vishnu',         title: 'Zen Reflection',          url: `${S3_BASE}/vishnu-patrick-patrikios.mp3`,         kind: 'background-music', tags: ['zen', 'ambient', 'meditation', 'calm'], mood: 'cinematic', category: 'Zen', description: 'Serene ambient meditation' },
  { id: 'what-it-is',     title: 'Smooth Motown',           url: `${S3_BASE}/what-it-is-silent-partner.mp3`,        kind: 'background-music', tags: ['motown', 'smooth', 'positive', 'catchy'], mood: 'upbeat', category: 'Motown', description: 'Catchy positive baseline' },
];

// ─────────────────────────────────────────────────────────────────────────────
// Public API — intent-to-SFX and mood-to-BGM mapping
// ─────────────────────────────────────────────────────────────────────────────

/** Tags that best represent each intent for SFX selection */
const SFX_INTENT_TAGS: Partial<Record<CreativeAssetIntent, string[]>> = {
  hook:       ['boom', 'cinematic', 'impact', 'rise', 'hit', 'pop-strong'],
  chapter:    ['sweep', 'transition', 'whoosh', 'slide'],
  stat:       ['pop', 'ding', 'chime', 'coin', 'data', 'hit'],
  tech:       ['keyboard', 'digital', 'beep', 'type', 'glitch'],
  quote:      ['page', 'paper', 'pen', 'soft'],
  process:    ['swipe', 'transition', 'whoosh'],
  comparison: ['hit', 'impact', 'boom'],
  cta:        ['achievement', 'stamp', 'chime', 'end'],
  story:      ['pen', 'page', 'sweep'],
  concept:    ['pop', 'whoosh'],
  metric:     ['coin', 'cash', 'data', 'ding'],
  editorial:  ['page', 'pen', 'soft'],
};

export function pickS3SfxForIntent(intent: CreativeAssetIntent): S3AudioAsset | undefined {
  const targets = SFX_INTENT_TAGS[intent] ?? ['pop', 'whoosh'];
  const match = SFX_CATALOG.find((item) => {
    const hay = `${item.id} ${item.tags.join(' ')}`.toLowerCase();
    return targets.some((k) => hay.includes(k));
  });
  return match ?? SFX_CATALOG[0];
}

export function pickS3BgmForMood(mood = 'cinematic'): S3AudioAsset | undefined {
  if (!mood || mood === 'none') return undefined;
  const q = mood.toLowerCase();
  return (
    BGM_CATALOG.find((item) =>
      `${item.id} ${item.mood ?? ''} ${item.tags.join(' ')}`.toLowerCase().includes(q)
    ) ?? BGM_CATALOG[0]
  );
}

export function getS3SoundEffects(): S3AudioAsset[] {
  return SFX_CATALOG;
}

export function getS3BackgroundMusic(): S3AudioAsset[] {
  return BGM_CATALOG;
}
