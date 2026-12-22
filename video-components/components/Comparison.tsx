'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export type ComparisonPaletteKey = 'blue' | 'emerald' | 'sunset' | 'mono';

export interface ComparisonItemsShape {
  left?: string;
  right?: string;
  leftPoints?: unknown;
  rightPoints?: unknown;
}

export interface ComparisonProps {
  left?: string;
  right?: string;
  leftPoints?: unknown;
  rightPoints?: unknown;
  comparisonItems?: ComparisonItemsShape;
  winner?: 'left' | 'right' | 'none';
  palette?: ComparisonPaletteKey;
  variant?: 'auto' | 0 | 1 | 2;
  seed?: number;
  durationSec?: number;
  /** Optional explicit time in seconds (for interactive preview/scrubbing outside EngineContext) */
  timeSec?: number;
}

export const CP_PALETTES: Record<
  ComparisonPaletteKey,
  {
    bg0: string;
    bg1: string;
    a: string;
    b: string;
    glow: string;
    card: string;
    good: string;
    bad: string;
  }
> = {
  blue: {
    bg0: '#020a52',
    bg1: '#0a2bc2',
    a: '#4aa3ff',
    b: '#7b8cff',
    glow: 'rgba(160,190,255,.6)',
    card: 'rgba(255,255,255,.1)',
    good: '#46e3a0',
    bad: '#ff8a8a',
  },
  emerald: {
    bg0: '#021a14',
    bg1: '#055c45',
    a: '#2fe0a0',
    b: '#8fd8c0',
    glow: 'rgba(150,255,210,.5)',
    card: 'rgba(255,255,255,.1)',
    good: '#c6ffe8',
    bad: '#ffa595',
  },
  sunset: {
    bg0: '#2a0a33',
    bg1: '#b2284a',
    a: '#ffb347',
    b: '#ff7a5c',
    glow: 'rgba(255,200,150,.55)',
    card: 'rgba(255,255,255,.12)',
    good: '#ffe38a',
    bad: '#ffc2c2',
  },
  mono: {
    bg0: '#0b0b0e',
    bg1: '#23232b',
    a: '#f2f2f2',
    b: '#9a9aa6',
    glow: 'rgba(255,255,255,.3)',
    card: 'rgba(255,255,255,.08)',
    good: '#ffffff',
    bad: '#bdbdc8',
  },
};

export const CP_CSS = `
.cp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,var(--bg0),var(--bg1));font-family:Montserrat,"Segoe UI",Arial,sans-serif;color:#fff;container-type:inline-size}
.cp .wrap{position:relative;display:flex;align-items:stretch;gap:8cqw;width:88cqw}
.cp .sd{position:relative;flex:1;background:var(--card);border-radius:1.4cqw;padding:2.6cqw 2.4cqw}
.cp .sd.L{border-top:.5cqw solid var(--b)}
.cp .sd.R{border-top:.5cqw solid var(--a)}
.cp .t{font-weight:800;text-transform:uppercase;letter-spacing:.04em;text-align:center;margin-bottom:2cqw;text-shadow:0 0 2.5cqw var(--glow)}
.cp .pt{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:1.5cqw}
.cp .pt li{display:flex;gap:1.2cqw;align-items:center;font-weight:600;white-space:nowrap}
.cp .ic{flex:none;width:2.8cqw;height:2.8cqw;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.7cqw;background:rgba(255,255,255,.14)}
.cp .ic.good{color:var(--good)}.cp .ic.bad{color:var(--bad)}.cp .ic.dot{color:var(--a)}
.cp .vs{position:absolute;left:calc(50% - 4cqw);top:calc(50% - 4cqw);width:8cqw;height:8cqw;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:2.8cqw;background:linear-gradient(145deg,var(--a),var(--b));box-shadow:0 .8cqw 2.4cqw rgba(0,0,0,.4);z-index:3}
.cp .hl{position:absolute;inset:-.4cqw;border:.4cqw solid var(--a);border-radius:1.8cqw;opacity:0;pointer-events:none}
.cp.v1 .wrap{gap:0;background:var(--card);border-radius:1.6cqw;overflow:hidden;width:86cqw}
.cp.v1 .sd{background:transparent;border-top:none;border-radius:0;padding:3cqw}
.cp.v1 .sd.L{border-right:.25cqw solid rgba(255,255,255,.2)}
.cp.v1 .hl{inset:.3cqw;border-radius:1.2cqw}
.cp.v1 .vs{width:6cqw;height:6cqw;left:calc(50% - 3cqw);top:calc(50% - 3cqw);font-size:2.2cqw}
.cp.v2 .wrap{position:absolute;inset:0;width:100%;gap:0}
.cp.v2 .sd{border-radius:0;border-top:none;padding:0 6cqw;display:flex;flex-direction:column;justify-content:center;align-items:center;background:rgba(0,0,0,.38)}
.cp.v2 .sd.R{background:rgba(255,255,255,.09);border-left:.3cqw solid var(--a)}
.cp.v2 .hl{inset:.8cqw;border-radius:0}
.cp.v2 .pt{align-self:center}
`;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mountComparisonTimeline(
  root: HTMLElement,
  props: ComparisonProps
): gsap.core.Timeline {
  const o = {
    left: 'Traditional Grind',
    right: 'Modern System',
    leftPoints: [
      'Manual editing for hours',
      'Inconsistent quality',
      'Burnout in 90 days',
    ] as unknown,
    rightPoints: [
      'Automated in minutes',
      'Consistent every time',
      'Sustainable growth',
    ] as unknown,
    winner: 'right' as 'left' | 'right' | 'none',
    palette: 'blue' as ComparisonPaletteKey,
    variant: 'auto' as 'auto' | 0 | 1 | 2,
    seed: 7,
    durationSec: 7,
    ...props,
    ...(props.comparisonItems || {}),
  };

  const pal = CP_PALETTES[o.palette] || CP_PALETTES.blue;
  const v = o.variant === 'auto' ? Math.abs(o.seed) % 3 : Number(o.variant);
  const win = o.winner === 'left' || o.winner === 'right' ? o.winner : 'none';

  const bad = /\[object Object\]|undefined|null|NaN/g;
  const toText = (x: unknown): string => {
    if (x == null) return '';
    if (typeof x === 'object') {
      const obj = x as Record<string, unknown>;
      return String(
        obj.title ||
          obj.label ||
          obj.text ||
          obj.name ||
          obj.heading ||
          Object.values(obj)
            .filter((y) => typeof y === 'string')
            .join(' ')
      );
    }
    return String(x);
  };
  const cut = (s: string, n: number) =>
    s.length <= n
      ? s
      : (s.slice(0, n).replace(/\s+\S*$/, '') || s.slice(0, n)) + '\u2026';
  const title = (x: unknown) => cut(toText(x).replace(bad, '').trim(), 26);
  const points = (x: unknown) =>
    (Array.isArray(x) ? x : String(x == null ? '' : x).split(/\n+|;/))
      .map(toText)
      .map((s) =>
        cut(
          s
            .replace(bad, '')
            .replace(/^\s*[\u2022\-\u2013\u2014*]\s*/, '')
            .replace(/[.;,\s]+$/, '')
            .trim(),
          30
        )
      )
      .filter(Boolean)
      .slice(0, 4);

  const lt = title(o.left) || 'Option A';
  const rt = title(o.right) || 'Option B';
  const L = points(o.leftPoints);
  const R = points(o.rightPoints);

  const maxP = Math.max(8, ...L.concat(R).map((s) => s.length));
  const maxT = Math.max(6, lt.length, rt.length);
  const avail = v === 0 ? 33 : 36;
  const fsP = Math.min(2.6, avail / (maxP * 0.62));
  const fsT = Math.min(v === 2 ? 4.2 : 3.4, avail / (maxT * 0.7));

  const ic = (side: 'left' | 'right') =>
    win === 'none'
      ? ['\u2022', 'dot']
      : win === side
      ? ['\u2713', 'good']
      : ['\u2715', 'bad'];

  const sd = (
    cls: 'L' | 'R',
    t: string,
    pts: string[],
    side: 'left' | 'right'
  ) => {
    const [iconChar, iconCls] = ic(side);
    return `<div class="sd ${cls}"><i class="hl"></i><div class="t" style="font-size:${fsT}cqw">${escapeHtml(
      t
    )}</div><ul class="pt">${pts
      .map(
        (p) =>
          `<li><span class="ic ${iconCls}">${iconChar}</span><span style="font-size:${fsP}cqw">${escapeHtml(
            p
          )}</span></li>`
      )
      .join('')}</ul></div>`;
  };

  const styleVars = Object.entries(pal)
    .map(([k, x]) => `--${k}:${x}`)
    .join(';');

  root.innerHTML = `<div class="cp v${v}" style="${styleVars}"><div class="wrap">${sd(
    'L',
    lt,
    L,
    'left'
  )}${sd('R', rt, R, 'right')}<div class="vs">VS</div></div></div>`;

  const q = (sel: string) => root.querySelectorAll(sel);
  const dur = Math.max(4, o.durationSec);
  const nPt = Math.max(L.length, R.length, 1);
  const gap = Math.max(0.3, Math.min(0.7, (dur - 2.6) / nPt));

  const tl = gsap.timeline({ paused: true });
  if (v === 0) {
    tl.fromTo(
      q('.sd.L'),
      { xPercent: -40, opacity: 0 },
      { xPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out' },
      0
    ).fromTo(
      q('.sd.R'),
      { xPercent: 40, opacity: 0 },
      { xPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out' },
      0
    );
  } else if (v === 1) {
    tl.fromTo(
      q('.wrap'),
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' },
      0
    );
  } else {
    tl.fromTo(
      q('.sd.L'),
      { xPercent: -100 },
      { xPercent: 0, duration: 0.7, ease: 'power3.inOut' },
      0
    ).fromTo(
      q('.sd.R'),
      { xPercent: 100 },
      { xPercent: 0, duration: 0.7, ease: 'power3.inOut' },
      0
    );
  }

  tl.fromTo(
    q('.vs'),
    { scale: 0, rotation: -90 },
    { scale: 1, rotation: 0, duration: 0.5, ease: 'back.out(2)' },
    0.5
  ).fromTo(
    q('.t'),
    { opacity: 0, y: -10 },
    { opacity: 1, y: 0, duration: 0.4, stagger: 0.1 },
    0.5
  );

  q('.sd.L li').forEach((el, i) =>
    tl.fromTo(
      el,
      { opacity: 0, x: -20 },
      { opacity: 1, x: 0, duration: 0.4, ease: 'power2.out' },
      0.95 + i * gap
    )
  );
  q('.sd.R li').forEach((el, i) =>
    tl.fromTo(
      el,
      { opacity: 0, x: 20 },
      { opacity: 1, x: 0, duration: 0.4, ease: 'power2.out' },
      0.95 + i * gap + (v === 0 ? gap / 2 : 0)
    )
  );

  if (win !== 'none') {
    const t0 = 0.95 + nPt * gap + 0.5;
    const W = q(`.sd.${win === 'left' ? 'L' : 'R'}`);
    const Lo = q(`.sd.${win === 'left' ? 'R' : 'L'}`);
    tl.to(
      q(`.sd.${win === 'left' ? 'L' : 'R'} .hl`),
      { opacity: 1, duration: 0.4 },
      t0
    ).to(Lo, { opacity: 0.55, duration: 0.4 }, t0);
    if (v === 0) {
      tl.to(W, { scale: 1.03, duration: 0.4, ease: 'power2.out' }, t0);
    }
  }

  tl.to({}, { duration: 0.001 }, dur - 0.001);
  return tl;
}

export const Comparison: React.FC<ComparisonProps> = (props) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec =
    typeof props.timeSec === 'number' ? props.timeSec : frame / Math.max(1, fps);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const tl = mountComparisonTimeline(el, props);
    tlRef.current = tl;
    tl.time(currentSec);
    return () => {
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    props.left,
    props.right,
    JSON.stringify(props.leftPoints),
    JSON.stringify(props.rightPoints),
    JSON.stringify(props.comparisonItems),
    props.winner,
    props.palette,
    props.variant,
    props.seed,
    props.durationSec,
  ]);

  useEffect(() => {
    if (tlRef.current) {
      tlRef.current.time(currentSec);
    }
  }, [currentSec]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <style>{CP_CSS}</style>
      <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />
    </div>
  );
};

