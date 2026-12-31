import lucideJson from '@iconify-json/lucide/icons.json';
import phJson from '@iconify-json/ph/icons.json';
import notoJson from '@iconify-json/noto/icons.json';

export type ApprovedIconSet = 'lucide' | 'ph' | 'noto';
export type IconVisualStyle = 'outline' | 'filled' | 'hand_drawn';
export type IconRole = 'hero' | 'main' | 'supporting';
export type IconMotionType = 'draw_on' | 'pop' | 'slide' | 'pulse';

export interface ResolvedIconSvg {
  iconId: string;
  set: ApprovedIconSet;
  name: string;
  width: number;
  height: number;
  viewBox: string;
  body: string;
  isMulticolor: boolean;
}

export interface IconSearchCandidate extends ResolvedIconSvg {
  score: number;
}

interface IconifyCollection {
  prefix: string;
  width?: number;
  height?: number;
  icons: Record<string, { body: string; width?: number; height?: number }>;
  aliases?: Record<string, { parent: string }>;
}

const COLLECTIONS: Record<ApprovedIconSet, IconifyCollection> = {
  lucide: lucideJson as unknown as IconifyCollection,
  ph: phJson as unknown as IconifyCollection,
  noto: notoJson as unknown as IconifyCollection,
};

const svgCache = new Map<string, ResolvedIconSvg | null>();

const CONCEPT_SYNONYMS: Record<string, string[]> = {
  savings: ['piggy-bank', 'wallet', 'coins', 'banknote', 'vault'],
  money: ['banknote', 'coins', 'wallet', 'dollar-sign', 'circle-dollar-sign'],
  growth: ['trending-up', 'chart-line', 'bar-chart-3', 'rocket', 'sprout'],
  loss: ['trending-down', 'alert-triangle', 'circle-x', 'flame'],
  warning: ['alert-triangle', 'shield-alert', 'octagon-alert', 'siren'],
  success: ['check-circle-2', 'trophy', 'award', 'badge-check', 'sparkles'],
  time: ['clock', 'timer', 'hourglass', 'calendar', 'alarm-clock'],
  brain: ['brain', 'lightbulb', 'sparkles', 'cpu', 'book-open'],
  idea: ['lightbulb', 'sparkles', 'zap', 'compass'],
  goal: ['target', 'flag', 'crosshair', 'mountain'],
  security: ['shield-check', 'lock', 'key-round', 'fingerprint'],
  team: ['users', 'handshake', 'user-check', 'building-2'],
  health: ['heart-pulse', 'activity', 'dumbbell', 'apple'],
  video: ['video', 'clapperboard', 'film', 'play-circle', 'mic'],
  education: ['graduation-cap', 'book-open', 'notebook-pen', 'school'],
};

const UNICODE_TO_NOTO_NAME: Record<string, string> = {
  '🔥': 'fire',
  '🚀': 'rocket',
  '💡': 'light-bulb',
  '📈': 'chart-increasing',
  '📉': 'chart-decreasing',
  '💰': 'money-bag',
  '😎': 'smiling-face-with-sunglasses',
  '⚠️': 'warning',
  '✅': 'check-mark-button',
  '❌': 'cross-mark',
  '🎯': 'bullseye',
  '🧠': 'brain',
  '⏰': 'alarm-clock',
  '🏆': 'trophy',
  '✨': 'sparkles',
};

export function getApprovedSetForStyle(style: IconVisualStyle): 'lucide' | 'ph' {
  return style === 'filled' ? 'ph' : 'lucide';
}

export function resolveIconSvg(iconId: string): ResolvedIconSvg | null {
  const clean = String(iconId || '').trim().toLowerCase();
  if (!clean) return null;
  if (svgCache.has(clean)) return svgCache.get(clean) || null;

  const colonIdx = clean.indexOf(':');
  const setRaw = colonIdx > 0 ? clean.slice(0, colonIdx) : 'lucide';
  const nameRaw = colonIdx > 0 ? clean.slice(colonIdx + 1) : clean;

  if (setRaw !== 'lucide' && setRaw !== 'ph' && setRaw !== 'noto') {
    svgCache.set(clean, null);
    return null;
  }

  const col = COLLECTIONS[setRaw];
  let iconDef = col.icons[nameRaw];
  let resolvedName = nameRaw;

  if (!iconDef && col.aliases?.[nameRaw]) {
    resolvedName = col.aliases[nameRaw].parent;
    iconDef = col.icons[resolvedName];
  }

  // Prefer filled variant in Phosphor when available
  if (!iconDef && setRaw === 'ph' && !nameRaw.endsWith('-fill')) {
    const fillName = `${nameRaw}-fill`;
    if (col.icons[fillName]) {
      resolvedName = fillName;
      iconDef = col.icons[fillName];
    }
  }

  if (!iconDef?.body) {
    svgCache.set(clean, null);
    return null;
  }

  const width = iconDef.width ?? col.width ?? (setRaw === 'lucide' ? 24 : setRaw === 'ph' ? 256 : 128);
  const height = iconDef.height ?? col.height ?? (setRaw === 'lucide' ? 24 : setRaw === 'ph' ? 256 : 128);
  const result: ResolvedIconSvg = {
    iconId: `${setRaw}:${resolvedName}`,
    set: setRaw,
    name: resolvedName,
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    body: iconDef.body,
    isMulticolor: setRaw === 'noto',
  };

  svgCache.set(clean, result);
  return result;
}

export function resolveNotoEmojiSvg(emojiOrName: string): ResolvedIconSvg | null {
  const raw = String(emojiOrName || '').trim();
  if (!raw) return null;
  const mappedName = UNICODE_TO_NOTO_NAME[raw] || raw.replace(/^noto:/i, '').toLowerCase();
  return resolveIconSvg(`noto:${mappedName}`);
}

export function searchApprovedIcons(params: {
  concept: string;
  keywords?: string[];
  style?: IconVisualStyle;
  limit?: number;
}): IconSearchCandidate[] {
  const set = getApprovedSetForStyle(params.style || 'outline');
  const col = COLLECTIONS[set];
  const limit = Math.max(1, Math.min(10, params.limit ?? 5));

  const tokens = new Set<string>();
  const addTokens = (text: string) => {
    for (const w of text.toLowerCase().split(/[^a-z0-9]+/)) {
      if (w.length >= 2) {
        tokens.add(w);
        const syns = CONCEPT_SYNONYMS[w];
        if (syns) syns.forEach((s) => tokens.add(s));
      }
    }
  };

  addTokens(params.concept || '');
  for (const kw of params.keywords || []) addTokens(kw);

  if (tokens.size === 0) return [];

  const scored: Array<{ name: string; score: number }> = [];
  for (const iconName of Object.keys(col.icons)) {
    if (set === 'ph' && iconName.endsWith('-thin')) continue;
    let score = 0;
    const parts = iconName.split('-');
    for (const t of tokens) {
      if (iconName === t || iconName === `${t}-fill`) score += 10;
      else if (parts.includes(t)) score += 6;
      else if (iconName.includes(t)) score += 3;
    }
    if (set === 'ph' && iconName.endsWith('-fill') && score > 0) score += 2;
    if (score > 0) scored.push({ name: iconName, score });
  }

  scored.sort((a, b) => b.score - a.score || a.name.length - b.name.length);

  const out: IconSearchCandidate[] = [];
  for (const item of scored.slice(0, limit)) {
    const resolved = resolveIconSvg(`${set}:${item.name}`);
    if (resolved) {
      out.push({ ...resolved, score: item.score });
    }
  }
  return out;
}

/**
 * Icon size in pixels based on role & short side (1080px for 1080p).
 * Enforces minimum 7% floor.
 */
export function getIconPixelSize(role: IconRole, shortSidePx = 1080): number {
  const safeShort = Math.max(360, shortSidePx);
  const pct = role === 'hero' ? 0.36 : role === 'main' ? 0.22 : 0.10;
  return Math.max(Math.round(safeShort * 0.07), Math.round(safeShort * pct));
}

export function shouldAllowEmojisForMood(mood?: string): boolean {
  const m = String(mood || '').toLowerCase();
  if (/serious|documentary|finance|warning|urgent|news|legal|medical/.test(m)) {
    return false;
  }
  return true;
}

