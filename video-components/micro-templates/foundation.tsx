'use client';

import React from 'react';

/* ───────────────────────── 1. TOKENS ───────────────────────── */

export const FONT = '"Inter Tight", "Inter", system-ui, -apple-system, sans-serif';
export const SERIF_FONT = '"Lora", "Georgia", serif';
export const SUCCESS = '#2EE59D';
export const DANGER = '#FF5C6C';

/** Type scale in 1080p reference pixels. Scaled via `scale` prop so preview & render match 1:1. */
export const T = {
  hero: 160,
  display: 92,
  title: 54,
  body: 38,
  label: 28,
  micro: 24,
  radius: 26,
  pad: 38,
} as const;

export type Colors = { bg: string; text: string; accent: string };

export type Placement =
  | 'lower-third'
  | 'side-split-left'
  | 'side-split-right'
  | 'corner-top-left'
  | 'corner-top-right'
  | 'corner-bottom-left'
  | 'corner-bottom-right';

export type MTProps = {
  t: number;
  dur: number;
  scale: number;
  colors: Colors;
  placement?: Placement;
};

/* ───────────────────────── 2. MOTION + FORMAT HELPERS ───────────────────────── */

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const seg = (t: number, start: number, dur: number) =>
  clamp01((t - start) / Math.max(0.001, dur));
export const outCubic = (p: number) => 1 - Math.pow(1 - clamp01(p), 3);

/** Damped spring (~13% overshoot), snaps to 1 at p >= 1. Clamp before opacity use. */
export const springOut = (p: number) => {
  const x = clamp01(p);
  return x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x);
};

/** CSS color-mix alpha helper that works for hex, rgb(), hsl(), and named colors. */
export const mix = (c: string, pct: number) =>
  `color-mix(in srgb, ${c} ${Math.round(pct)}%, transparent)`;

export const fmtNum = (
  n: number,
  o: { decimals?: number; prefix?: string; suffix?: string; sign?: boolean } = {}
) => {
  const { decimals = 0, prefix = '', suffix = '', sign = false } = o;
  const body = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const isZero = Number(body.replace(/,/g, '')) === 0;
  const s = isZero ? '' : n < 0 ? '−' : sign ? '+' : '';
  return `${s}${prefix}${body}${suffix}`;
};

export const fmtMoney = (n: number) => {
  const a = Math.abs(n);
  const s = n < 0 ? '−' : '';
  if (a >= 1e9) return `${s}$${(a / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
  if (a >= 1e3) return `${s}$${Math.round(a / 1e3)}K`;
  return `${s}$${Math.round(a)}`;
};

export const signedMoney = (n: number) =>
  (n < 0 ? '−' : '+') + fmtMoney(Math.abs(n)).replace('−', '');

/* ───────────────────────── 3. SAFE LEGACY PARSERS ───────────────────────── */

export function parseLegacyHeadline(headline: string): string[] {
  return headline
    .split(/\||\n/)
    .map((v) => v.trim())
    .filter(Boolean);
}

/** Splits only on the first colon so values containing colons remain intact. */
export function splitLabelValue(input: string): { label: string; value: string } {
  const idx = input.indexOf(':');
  if (idx === -1) return { label: input.trim(), value: '' };
  return {
    label: input.slice(0, idx).trim(),
    value: input.slice(idx + 1).trim(),
  };
}

export function parseNumericValue(input: unknown): number | null {
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  if (typeof input !== 'string') return null;
  const clean = input.replace(/[$,%x×+,\s]/gi, '').trim();
  const multiplier = /b$/i.test(input.trim())
    ? 1e9
    : /m$/i.test(input.trim())
      ? 1e6
      : /k$/i.test(input.trim())
        ? 1e3
        : 1;
  const num = Number(clean.replace(/[kmb]$/i, ''));
  return Number.isFinite(num) && clean !== '' ? num * multiplier : null;
}

/* ───────────────────────── 4. ARC-LENGTH PATH SAMPLER ───────────────────────── */

type Pt = { x: number; y: number };

/** Builds an SVG path + arc-length lookup so moving dots stay locked onto the Bezier curve. */
export function buildPath(start: Pt, curves: [Pt, Pt, Pt][], samplesPerCurve = 48) {
  const pts: Pt[] = [start];
  const endIdx: number[] = [];
  let d = `M ${start.x} ${start.y}`;
  let prev = start;
  for (const [c1, c2, e] of curves) {
    d += ` C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${e.x} ${e.y}`;
    for (let i = 1; i <= samplesPerCurve; i++) {
      const s = i / samplesPerCurve;
      const m = 1 - s;
      pts.push({
        x: m * m * m * prev.x + 3 * m * m * s * c1.x + 3 * m * s * s * c2.x + s * s * s * e.x,
        y: m * m * m * prev.y + 3 * m * m * s * c1.y + 3 * m * s * s * c2.y + s * s * s * e.y,
      });
    }
    endIdx.push(pts.length - 1);
    prev = e;
  }
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum[i] = cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  const length = cum[cum.length - 1] || 1;
  const at = (p: number): Pt => {
    const target = clamp01(p) * length;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < target) i++;
    const span = cum[i] - cum[i - 1] || 1;
    const k = (target - cum[i - 1]) / span;
    return {
      x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k,
      y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k,
    };
  };
  const ends = endIdx.map((i) => cum[i] / length);
  return { d, length, at, ends, pts };
}

/* ───────────────────────── 5. SHELL + CHIP + TRI ───────────────────────── */

const dirFor = (p?: Placement): 'left' | 'right' | 'top' | 'bottom' =>
  p === 'side-split-left'
    ? 'left'
    : p === 'side-split-right'
      ? 'right'
      : p?.startsWith('corner-top')
        ? 'top'
        : 'bottom';

/**
 * Directional spring entrance + smooth exit container.
 * Supports `borderless` for open editorial / typography / bubble compositions.
 */
export const Shell: React.FC<
  MTProps & {
    width?: number;
    pad?: number;
    borderless?: boolean;
    children: React.ReactNode;
  }
> = ({
  t,
  dur,
  scale: s,
  colors,
  placement,
  width = 880,
  pad = T.pad,
  borderless = false,
  children,
}) => {
  const safeDur = Math.max(1.2, dur);
  const inP = springOut(seg(t, 0, 0.5));
  const outP = outCubic(seg(t, safeDur - 0.25, 0.25));
  const alpha = clamp01(t / 0.16) * (1 - outP);
  const dist = 56 * s * (1 - inP) + 24 * s * outP;
  const dir = dirFor(placement);
  const dx = dir === 'left' ? -dist : dir === 'right' ? dist : 0;
  const dy = dir === 'top' ? -dist : dir === 'bottom' ? dist : 0;
  const bar = outCubic(seg(t, 0.08, 0.48));

  return (
    <div
      style={{
        position: 'relative',
        width: width * s,
        maxWidth: '100%',
        padding: borderless ? `${12 * s}px ${16 * s}px` : pad * s,
        borderRadius: borderless ? 0 : T.radius * s,
        fontFamily: FONT,
        color: colors.text,
        opacity: alpha,
        transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${(0.97 + 0.03 * inP).toFixed(3)})`,
        background: borderless
          ? 'transparent'
          : `linear-gradient(160deg, ${mix(colors.bg, 95)}, ${mix(colors.bg, 88)})`,
        backdropFilter: borderless ? undefined : 'blur(20px) saturate(135%)',
        boxShadow: borderless
          ? 'none'
          : [
              `0 ${36 * s}px ${80 * s}px -${20 * s}px rgba(0,0,0,0.62)`,
              `0 0 0 ${1.5 * s}px ${mix(colors.text, 10)}`,
              `0 0 ${64 * s}px -${18 * s}px ${mix(colors.accent, 45)}`,
            ].join(','),
        overflow: borderless ? 'visible' : 'hidden',
        boxSizing: 'border-box',
        userSelect: 'none',
      }}
    >
      {!borderless && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            height: Math.max(2, 7 * s),
            width: `${bar * 100}%`,
            background: `linear-gradient(90deg, ${colors.accent}, ${mix(colors.accent, 0)})`,
          }}
        />
      )}
      {children}
    </div>
  );
};

export const Chip: React.FC<{ color: string; scale: number; children: React.ReactNode }> = ({
  color,
  scale: s,
  children,
}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8 * s,
      whiteSpace: 'nowrap',
      padding: `${7 * s}px ${16 * s}px`,
      borderRadius: 999,
      background: mix(color, 16),
      border: `${Math.max(1, 1.8 * s)}px solid ${mix(color, 45)}`,
      color,
      fontSize: T.micro * s,
      fontWeight: 800,
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
    }}
  >
    {children}
  </span>
);

export const Tri: React.FC<{ up: boolean; color: string; size: number }> = ({
  up,
  color,
  size,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d={up ? 'M12 4 L22 20 H2 Z' : 'M12 20 L22 4 H2 Z'} fill={color} />
  </svg>
);

/* ───────────────────────── 6. KINETIC PHRASE ───────────────────────── */

export const KineticPhrase: React.FC<
  MTProps & {
    text: string;
    highlight?: string[];
    wordTimes?: number[];
    size?: number;
  }
> = ({ t, dur, scale: s, colors, text, highlight = [], wordTimes, size = T.display }) => {
  const words = text.split(/\s+/).filter(Boolean);
  const norm = (w: string) => w.toLowerCase().replace(/[^\w$%.]/g, '');
  const hi = new Set(highlight.map(norm));
  const safeDur = Math.max(1.2, dur);
  const out = 1 - outCubic(seg(t, safeDur - 0.22, 0.22));

  return (
    <div
      style={{
        fontFamily: FONT,
        fontSize: size * s,
        fontWeight: 900,
        lineHeight: 1.06,
        letterSpacing: '-0.03em',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: `${0.08 * size * s}px ${0.22 * size * s}px`,
        maxWidth: 1450 * s,
        opacity: out,
        textShadow: `0 ${4 * s}px 0 rgba(0,0,0,.3), 0 ${14 * s}px ${40 * s}px rgba(0,0,0,.45)`,
        color: colors.text,
        userSelect: 'none',
      }}
    >
      {words.map((w, i) => {
        const start = wordTimes?.[i] ?? 0.05 + i * 0.07;
        const pop = springOut(seg(t, start, 0.36));
        const isHi = hi.has(norm(w));
        const sweep = outCubic(seg(t, start + 0.1, 0.28));
        return (
          <span
            key={`${w}-${i}`}
            style={{
              position: 'relative',
              display: 'inline-block',
              opacity: clamp01(pop * 1.4),
              transform: `translateY(${((1 - pop) * 0.42 * size * s).toFixed(1)}px) rotate(${((1 - pop) * -2.5).toFixed(2)}deg)`,
            }}
          >
            {isHi && (
              <span
                style={{
                  position: 'absolute',
                  left: -0.08 * size * s,
                  right: -0.08 * size * s,
                  top: '10%',
                  bottom: '4%',
                  background: colors.accent,
                  borderRadius: 0.1 * size * s,
                  transform: `scaleX(${sweep})`,
                  transformOrigin: 'left center',
                  zIndex: -1,
                }}
              />
            )}
            <span style={{ color: isHi ? colors.bg : colors.text, textShadow: isHi ? 'none' : undefined }}>
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

