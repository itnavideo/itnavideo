'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export type QuoteCardPaletteKey = 'blue' | 'emerald' | 'sunset' | 'paper';

export interface QuoteCardProps {
  quote?: string;
  author?: string;
  role?: string;
  highlight?: string[] | string;
  palette?: QuoteCardPaletteKey;
  variant?: 'auto' | 0 | 1 | 2;
  seed?: number;
  durationSec?: number;
  /** Optional explicit time in seconds (for interactive preview/scrubbing outside EngineContext) */
  timeSec?: number;
}

export const QC_PALETTES: Record<
  QuoteCardPaletteKey,
  {
    bg0: string;
    bg1: string;
    a: string;
    b: string;
    glow: string;
    card: string;
    txt: string;
    sub: string;
  }
> = {
  blue: {
    bg0: '#020a52',
    bg1: '#0a2bc2',
    a: '#4aa3ff',
    b: '#1f5bff',
    glow: 'rgba(160,190,255,.55)',
    card: 'rgba(255,255,255,.1)',
    txt: '#ffffff',
    sub: 'rgba(255,255,255,.72)',
  },
  emerald: {
    bg0: '#021a14',
    bg1: '#055c45',
    a: '#2fe0a0',
    b: '#059669',
    glow: 'rgba(150,255,210,.45)',
    card: 'rgba(255,255,255,.1)',
    txt: '#ffffff',
    sub: 'rgba(255,255,255,.72)',
  },
  sunset: {
    bg0: '#2a0a33',
    bg1: '#b2284a',
    a: '#ffb347',
    b: '#ff5722',
    glow: 'rgba(255,200,150,.5)',
    card: 'rgba(255,255,255,.12)',
    txt: '#ffffff',
    sub: 'rgba(255,255,255,.75)',
  },
  paper: {
    bg0: '#faf6f2',
    bg1: '#f1e9df',
    a: '#ea580c',
    b: '#2563eb',
    glow: 'rgba(0,0,0,0)',
    card: '#ffffff',
    txt: '#2c2b29',
    sub: '#6b655e',
  },
};

export const QC_CSS = `
.qc{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,var(--bg0),var(--bg1));font-family:Montserrat,"Segoe UI",Arial,sans-serif;color:var(--txt);container-type:inline-size}
.qc .qm{font-family:Georgia,"Times New Roman",serif;font-weight:700;line-height:.8;color:var(--a);height:9cqw;font-size:16cqw}
.qc .qt{font-weight:800;line-height:1.3;text-shadow:0 0 2.5cqw var(--glow)}
.qc .w{display:inline-block;margin-right:.28em}
.qc .hi{color:var(--a);background:linear-gradient(var(--a),var(--a)) 0 100% / 0% .12em no-repeat}
.qc .au{font-weight:800;font-size:2.2cqw;letter-spacing:.04em}
.qc .ro{font-weight:600;font-size:1.6cqw;color:var(--sub);margin-top:.4cqw;letter-spacing:.06em;text-transform:uppercase}
.qc .ln{display:block;height:.35cqw;width:12cqw;background:var(--a);border-radius:.2cqw;margin:2.4cqw auto 2cqw}
.qc.v0 .col{display:flex;flex-direction:column;align-items:center;text-align:center;width:66cqw}
.qc.v1 .col{display:flex;gap:3cqw;width:70cqw;align-items:stretch}
.qc.v1 .bar{flex:none;width:.8cqw;background:var(--a);border-radius:.4cqw;transform-origin:top}
.qc.v1 .body{flex:1;text-align:left}
.qc.v1 .wm{position:absolute;left:8cqw;top:2cqw;font:700 34cqw/1 Georgia,serif;color:var(--a);opacity:.1}
.qc.v1 .who{display:flex;align-items:center;gap:1.6cqw;margin-top:2.4cqw}
.qc.v1 .av{flex:none;width:5cqw;height:5cqw;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.9cqw;color:#fff;background:linear-gradient(145deg,var(--a),var(--b))}
.qc.v2 .card{position:relative;width:64cqw;background:var(--card);border-radius:2cqw;padding:5cqw 4.5cqw 3.5cqw;box-shadow:0 1cqw 4cqw rgba(0,0,0,.2)}
.qc.v2 .badge{position:absolute;top:-3.5cqw;left:4cqw;width:7cqw;height:7cqw;border-radius:50%;display:flex;align-items:center;justify-content:center;padding-top:2cqw;font:700 7cqw/1 Georgia,serif;color:#fff;background:linear-gradient(145deg,var(--a),var(--b))}
.qc.v2 .qt{text-align:left}
.qc.v2 .who{margin-top:2.4cqw}
`;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mountQuoteCardTimeline(
  root: HTMLElement,
  props: QuoteCardProps
): gsap.core.Timeline {
  const o = {
    quote: 'Consistency beats intensity, every single time.',
    author: 'Rahul Sharma',
    role: 'Founder, ItnaVideo',
    highlight: ['consistency'] as string[] | string,
    palette: 'blue' as QuoteCardPaletteKey,
    variant: 'auto' as 'auto' | 0 | 1 | 2,
    seed: 7,
    durationSec: 6,
    ...props,
  };

  const pal = QC_PALETTES[o.palette] || QC_PALETTES.blue;
  const v = o.variant === 'auto' ? Math.abs(o.seed) % 3 : Number(o.variant);
  const bad = /\[object Object\]|undefined|null|NaN/g;
  const cut = (s: string, n: number) =>
    s.length <= n
      ? s
      : (s.slice(0, n).replace(/\s+\S*$/, '') || s.slice(0, n)) + '\u2026';
  const txt = (x: unknown, n: number) =>
    cut(String(x == null ? '' : x).replace(bad, '').trim(), n);

  const quote =
    txt(o.quote, 160)
      .replace(/^["\u201C\u201D'\u2018\u2019]+|["\u201C\u201D'\u2018\u2019]+$/g, '')
      .trim() || 'Add your quote here';
  const author = txt(o.author, 30);
  const role = txt(o.role, 40);

  const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const hiSet = new Set(
    (Array.isArray(o.highlight)
      ? o.highlight
      : String(o.highlight || '').split(',')
    )
      .map(norm)
      .filter(Boolean)
  );

  const words = quote.split(/\s+/);
  const W = v === 0 ? 66 : v === 1 ? 56 : 52;
  const fs = Math.min(4.4, Math.sqrt((W * 22) / (quote.length * 0.56 * 1.3)));
  const wordsHtml = words
    .map(
      (w) =>
        `<span class="w${hiSet.has(norm(w)) ? ' hi' : ''}">${escapeHtml(w)}</span>`
    )
    .join('');

  const textHtml = `<div class="qt" style="font-size:${fs}cqw">${wordsHtml}</div>`;
  const whoHtml = author
    ? `<div class="au">${v === 2 ? '\u2014 ' : ''}${escapeHtml(author)}</div>${
        role ? `<div class="ro">${escapeHtml(role)}</div>` : ''
      }`
    : '';
  const initials = author
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s.charAt(0).toUpperCase())
    .join('');

  const body =
    v === 0
      ? `<div class="col"><div class="qm">\u201C</div>${textHtml}${
          author ? '<i class="ln"></i>' : ''
        }<div class="who">${whoHtml}</div></div>`
      : v === 1
      ? `<div class="wm">\u201C</div><div class="col"><i class="bar"></i><div class="body">${textHtml}${
          author
            ? `<div class="who"><div class="av">${escapeHtml(initials)}</div><div>${whoHtml}</div></div>`
            : ''
        }</div></div>`
      : `<div class="card"><div class="badge">\u201C</div>${textHtml}<div class="who">${whoHtml}</div></div>`;

  const styleVars = Object.entries(pal)
    .map(([k, x]) => `--${k}:${x}`)
    .join(';');

  root.innerHTML = `<div class="qc v${v}" style="${styleVars}">${body}</div>`;

  const q = (sel: string) => root.querySelectorAll(sel);
  const dur = Math.max(4, o.durationSec);
  const n = words.length;
  const rev = Math.min(2.2, n * 0.09);
  const st = rev / Math.max(1, n);
  const T0 = 0.6;
  const tEnd = T0 + rev;

  const tl = gsap.timeline({ paused: true });
  if (v === 0) {
    tl.fromTo(
      q('.qm'),
      { scale: 0, rotation: -20, opacity: 0 },
      { scale: 1, rotation: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.8)' },
      0
    )
      .fromTo(
        q('.w'),
        { opacity: 0, y: 14, filter: 'blur(8px)' },
        {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 0.45,
          stagger: st,
          ease: 'power2.out',
        },
        T0
      )
      .fromTo(
        q('.ln'),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.5, ease: 'power2.out' },
        tEnd
      );
  } else if (v === 1) {
    tl.fromTo(
      q('.bar'),
      { scaleY: 0 },
      { scaleY: 1, duration: 0.7, ease: 'power3.out' },
      0
    )
      .fromTo(q('.wm'), { opacity: 0 }, { opacity: 0.1, duration: 0.8 }, 0.1)
      .fromTo(
        q('.w'),
        { opacity: 0, x: -14 },
        { opacity: 1, x: 0, duration: 0.45, stagger: st, ease: 'power2.out' },
        0.5
      );
  } else {
    tl.fromTo(
      q('.card'),
      { y: 40, opacity: 0, scale: 0.96 },
      { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' },
      0
    )
      .fromTo(
        q('.badge'),
        { scale: 0 },
        { scale: 1, duration: 0.5, ease: 'back.out(2)' },
        0.4
      )
      .fromTo(
        q('.w'),
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.45, stagger: st, ease: 'power2.out' },
        0.7
      );
  }

  const tAu = (v === 0 ? tEnd : v === 1 ? 0.5 + rev : 0.7 + rev) + 0.1;
  tl.fromTo(
    q('.who'),
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
    tAu
  )
    .to(
      q('.hi'),
      {
        backgroundSize: '100% .12em',
        duration: 0.5,
        stagger: 0.2,
        ease: 'power2.out',
      },
      tAu + 0.2
    )
    .to({}, { duration: 0.001 }, dur - 0.001);

  return tl;
}

export const QuoteCard: React.FC<QuoteCardProps> = (props) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec =
    typeof props.timeSec === 'number' ? props.timeSec : frame / Math.max(1, fps);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const tl = mountQuoteCardTimeline(el, props);
    tlRef.current = tl;
    tl.time(currentSec);
    return () => {
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    props.quote,
    props.author,
    props.role,
    JSON.stringify(props.highlight),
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
      <style>{QC_CSS}</style>
      <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />
    </div>
  );
};

