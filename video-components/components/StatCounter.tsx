'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export type StatCounterPaletteKey = 'blue' | 'emerald' | 'sunset' | 'mono';

export interface StatCounterProps {
  value?: string;
  label?: string;
  delta?: string;
  trend?: 'up' | 'down' | 'none';
  ring?: number | string | null;
  palette?: StatCounterPaletteKey;
  variant?: 'auto' | 0 | 1 | 2;
  seed?: number;
  durationSec?: number;
  /** Optional explicit time in seconds (for interactive preview/scrubbing outside EngineContext) */
  timeSec?: number;
}

export const SC_PALETTES: Record<
  StatCounterPaletteKey,
  {
    bg0: string;
    bg1: string;
    a: string;
    b: string;
    glow: string;
    good: string;
    bad: string;
  }
> = {
  blue: {
    bg0: '#020a52',
    bg1: '#0a2bc2',
    a: '#4aa3ff',
    b: '#1f5bff',
    glow: 'rgba(160,190,255,.6)',
    good: '#46e3a0',
    bad: '#ff8a8a',
  },
  emerald: {
    bg0: '#021a14',
    bg1: '#055c45',
    a: '#2fe0a0',
    b: '#059669',
    glow: 'rgba(150,255,210,.5)',
    good: '#c6ffe8',
    bad: '#ffa595',
  },
  sunset: {
    bg0: '#2a0a33',
    bg1: '#b2284a',
    a: '#ffb347',
    b: '#ff5722',
    glow: 'rgba(255,200,150,.55)',
    good: '#ffe38a',
    bad: '#ffc2c2',
  },
  mono: {
    bg0: '#0b0b0e',
    bg1: '#23232b',
    a: '#f2f2f2',
    b: '#b9b9c4',
    glow: 'rgba(255,255,255,.3)',
    good: '#ffffff',
    bad: '#bdbdc8',
  },
};

export const SC_CSS = `
.sc{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,var(--bg0),var(--bg1));font-family:Montserrat,"Segoe UI",Arial,sans-serif;color:#fff;text-align:center;container-type:inline-size}
.sc .col{display:flex;flex-direction:column;align-items:center;gap:1.6cqw;padding:0 8cqw}
.sc .row{display:flex;align-items:center;gap:5cqw;padding:0 8cqw}
.sc .vb{display:inline-grid;font-weight:800;line-height:1;text-shadow:0 0 3cqw var(--glow);font-variant-numeric:tabular-nums}
.sc .vb b{grid-area:1/1;font-weight:800;text-align:center}
.sc .gh{visibility:hidden}
.sc .lbl{font-weight:600;letter-spacing:.08em;text-transform:uppercase;opacity:.92}
.sc .ul{display:block;height:.35cqw;width:22cqw;background:var(--a);border-radius:.2cqw;transform-origin:center}
.sc .bar{display:block;height:.9cqw;width:100%;margin-top:1.6cqw;background:linear-gradient(90deg,var(--a),var(--b));border-radius:.5cqw;transform-origin:left}
.sc .dl{display:inline-flex;align-items:center;gap:.7cqw;padding:.7cqw 1.6cqw;border-radius:5cqw;background:rgba(255,255,255,.12);font-weight:800;font-size:2.2cqw}
.sc .dl.up{color:var(--good)}.sc .dl.down{color:var(--bad)}
.sc .left{display:flex;flex-direction:column;align-items:stretch}
.sc .right{display:flex;flex-direction:column;align-items:flex-start;gap:1.6cqw;text-align:left;max-width:34cqw}
.sc .ringwrap{position:relative;width:27cqw;height:27cqw;display:flex;align-items:center;justify-content:center}
.sc .ringwrap svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.sc .trk{fill:none;stroke:rgba(255,255,255,.15);stroke-width:6}
.sc .arc{fill:none;stroke:var(--a);stroke-width:6;stroke-linecap:round}
`;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mountStatCounterTimeline(
  root: HTMLElement,
  props: StatCounterProps
): gsap.core.Timeline {
  const o = {
    value: '$18,500',
    label: 'Monthly revenue',
    delta: '+825%',
    trend: 'up' as 'up' | 'down' | 'none',
    ring: null as number | string | null,
    palette: 'blue' as StatCounterPaletteKey,
    variant: 'auto' as 'auto' | 0 | 1 | 2,
    seed: 7,
    durationSec: 4.5,
    ...props,
  };

  const clean = (x: unknown, n: number) =>
    String(x == null ? '' : x)
      .replace(/\[object Object\]|undefined|null|NaN/g, '')
      .trim()
      .slice(0, n);

  const raw = clean(o.value, 14) || '0';
  const label = clean(o.label, 40);
  const delta = clean(o.delta, 12);
  const pal = SC_PALETTES[o.palette] || SC_PALETTES.blue;
  const v = o.variant === 'auto' ? Math.abs(o.seed) % 3 : Number(o.variant);

  const m = raw.match(/^([^\d\-.]*)(-?\d[\d,]*\.?\d*|\.\d+)(.*)$/);
  const numStr = m ? m[2] : '';
  const hasComma = numStr.indexOf(',') > -1;
  const dec = m ? (numStr.split('.')[1] || '').length : 0;
  const target = m ? parseFloat(numStr.replace(/,/g, '')) : NaN;
  const countable = Boolean(m && isFinite(target));

  const fmt = (n: number) => {
    if (!m) return raw;
    let s = n.toFixed(dec);
    if (hasComma) {
      const p = s.split('.');
      s =
        p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') +
        (p[1] ? '.' + p[1] : '');
    }
    return m[1] + s + m[3];
  };

  const avail = v === 0 ? 62 : v === 1 ? 36 : 17;
  const maxFs = v === 0 ? 14 : v === 1 ? 11 : 6.5;
  const fsV = Math.min(maxFs, avail / (Math.max(3, raw.length) * 0.6));
  const fsL = Math.min(
    2.8,
    (v === 1 ? 34 : 60) / (Math.max(8, label.length) * 0.66)
  );

  const vb = `<span class="vb" style="font-size:${fsV}cqw"><b class="gh">${escapeHtml(
    raw
  )}</b><b class="lv">${escapeHtml(
    countable ? fmt(0) : raw
  )}</b></span>`;
  const lb = label
    ? `<div class="lbl" style="font-size:${fsL}cqw">${escapeHtml(label)}</div>`
    : '';
  const arrow = o.trend === 'up' ? '\u25B2' : o.trend === 'down' ? '\u25BC' : '';
  const dl = delta
    ? `<div class="dl ${o.trend === 'none' ? '' : o.trend}">${
        arrow ? `<span>${arrow}</span>` : ''
      }${escapeHtml(delta)}</div>`
    : '';

  const R = 44;
  const C = 2 * Math.PI * R;
  let pct =
    o.ring === null || o.ring === '' || isNaN(Number(o.ring))
      ? m && m[3].trim().charAt(0) === '%'
        ? target
        : 75
      : Number(o.ring);
  pct = Math.max(0, Math.min(100, pct));

  const body =
    v === 0
      ? `<div class="col">${vb}<i class="ul"></i>${lb}${dl}</div>`
      : v === 1
      ? `<div class="row"><div class="left">${vb}<i class="bar"></i></div><div class="right">${lb}${dl}</div></div>`
      : `<div class="col"><div class="ringwrap"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="${R}"/><circle class="arc" cx="50" cy="50" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>${vb}</div>${lb}${dl}</div>`;

  const styleVars = Object.entries(pal)
    .map(([k, x]) => `--${k}:${x}`)
    .join(';');

  root.innerHTML = `<div class="sc" style="${styleVars}">${body}</div>`;

  const q = (sel: string) => root.querySelectorAll(sel);
  const dur = Math.max(3, o.durationSec);
  const COUNT = 2;
  const START = 0.3;

  const tl = gsap.timeline({ paused: true });
  if (v === 0) {
    tl.fromTo(
      q('.vb'),
      { opacity: 0, scale: 0.92, y: 20 },
      { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: 'power3.out' },
      0
    );
  } else if (v === 1) {
    tl.fromTo(
      q('.vb'),
      { opacity: 0, x: -40 },
      { opacity: 1, x: 0, duration: 0.6, ease: 'power3.out' },
      0
    );
  } else {
    tl.fromTo(
      q('.ringwrap'),
      { opacity: 0, scale: 0.9 },
      { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' },
      0
    );
  }

  if (countable) {
    const obj = { n: 0 };
    const live = q('.lv')[0];
    if (live) {
      tl.to(
        obj,
        {
          n: target,
          duration: COUNT,
          ease: 'power3.out',
          modifiers: {
            n: (val: number) => {
              live.textContent = fmt(val);
              return val;
            },
          },
        },
        START
      );
    }
  }

  if (v === 0) {
    tl.fromTo(
      q('.ul'),
      { scaleX: 0 },
      { scaleX: 1, duration: 0.7, ease: 'power2.out' },
      1.2
    );
  }
  if (v === 1) {
    tl.fromTo(
      q('.bar'),
      { scaleX: 0 },
      { scaleX: 1, duration: COUNT, ease: 'power3.out' },
      START
    );
  }
  if (v === 2) {
    tl.fromTo(
      q('.arc'),
      { strokeDashoffset: C },
      {
        strokeDashoffset: C * (1 - pct / 100),
        duration: COUNT,
        ease: 'power3.out',
      },
      START
    );
  }

  tl.fromTo(
    q('.lbl'),
    { opacity: 0, y: 16 },
    { opacity: 0.92, y: 0, duration: 0.5, ease: 'power2.out' },
    0.9
  )
    .fromTo(
      q('.dl'),
      { opacity: 0, scale: 0.6 },
      { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' },
      2.2
    )
    .to({}, { duration: 0.001 }, dur - 0.001);

  return tl;
}

export const StatCounter: React.FC<StatCounterProps> = (props) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec =
    typeof props.timeSec === 'number' ? props.timeSec : frame / Math.max(1, fps);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const tl = mountStatCounterTimeline(el, props);
    tlRef.current = tl;
    tl.time(currentSec);
    return () => {
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    props.value,
    props.label,
    props.delta,
    props.trend,
    props.ring,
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
      <style>{SC_CSS}</style>
      <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />
    </div>
  );
};

