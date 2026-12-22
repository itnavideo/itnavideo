'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export type StepListPaletteKey = 'blue' | 'emerald' | 'sunset' | 'mono';

export interface StepListProps {
  title?: string;
  steps?: unknown;
  palette?: StepListPaletteKey;
  variant?: 'auto' | 0 | 1 | 2;
  seed?: number;
  durationSec?: number;
  /** Optional explicit time in seconds (for interactive preview/scrubbing outside EngineContext) */
  timeSec?: number;
}

export const SL_PALETTES: Record<
  StepListPaletteKey,
  {
    bg0: string;
    bg1: string;
    a: string;
    b: string;
    glow: string;
    card: string;
  }
> = {
  blue: {
    bg0: '#020a52',
    bg1: '#0a2bc2',
    a: '#4aa3ff',
    b: '#1f5bff',
    glow: 'rgba(160,190,255,.6)',
    card: 'rgba(255,255,255,.1)',
  },
  emerald: {
    bg0: '#021a14',
    bg1: '#055c45',
    a: '#2fe0a0',
    b: '#059669',
    glow: 'rgba(150,255,210,.5)',
    card: 'rgba(255,255,255,.1)',
  },
  sunset: {
    bg0: '#2a0a33',
    bg1: '#b2284a',
    a: '#ffb347',
    b: '#ff5722',
    glow: 'rgba(255,200,150,.55)',
    card: 'rgba(255,255,255,.12)',
  },
  mono: {
    bg0: '#0b0b0e',
    bg1: '#23232b',
    a: '#f2f2f2',
    b: '#b9b9c4',
    glow: 'rgba(255,255,255,.3)',
    card: 'rgba(255,255,255,.08)',
  },
};

export const SL_CSS = `
.sl{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3cqw;background:linear-gradient(180deg,var(--bg0),var(--bg1));font-family:Montserrat,"Segoe UI",Arial,sans-serif;color:#fff;container-type:inline-size}
.sl .hd{font-weight:800;text-transform:uppercase;letter-spacing:.06em;text-shadow:0 0 2.5cqw var(--glow);text-align:center}
.sl .list{position:relative;width:62cqw}
.sl .it{position:relative;display:flex;align-items:center;gap:2cqw;height:var(--rh)}
.sl .nb{flex:none;width:var(--bd);height:var(--bd);border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:calc(var(--bd) * .5);background:linear-gradient(145deg,var(--a),var(--b));box-shadow:0 .6cqw 1.6cqw rgba(0,0,0,.3)}
.sl .tx{font-weight:600;line-height:1.2;white-space:nowrap}
.sl .rail{position:absolute;left:calc(var(--bd) / 2 - .15cqw);top:calc(var(--rh) / 2);width:.3cqw;background:var(--a);opacity:.6;border-radius:.2cqw;transform-origin:top}
.sl.v2 .list{width:72cqw}
.sl.v2 .it{background:var(--card);border-radius:5cqw;padding:0 3cqw 0 .8cqw;height:calc(var(--rh) * .86);margin-bottom:calc(var(--rh) * .14)}
.sl.v1 .row{display:flex;gap:3cqw;width:86cqw;align-items:stretch}
.sl.v1 .cd{flex:1;position:relative;background:var(--card);border-top:.5cqw solid var(--a);border-radius:1cqw;padding:2cqw;min-height:20cqw;display:flex;flex-direction:column;gap:1.4cqw}
.sl.v1 .n2{font-weight:800;font-size:4.6cqw;color:var(--a);line-height:1}
.sl.v1 .cd .tx{white-space:normal}
.sl.v1 .cd:not(:last-child)::after{content:"\u203A";position:absolute;right:-2.4cqw;top:50%;transform:translateY(-50%);font-size:3cqw;font-weight:800;color:var(--a)}
`;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mountStepListTimeline(
  root: HTMLElement,
  props: StepListProps
): gsap.core.Timeline {
  const o = {
    title: 'How it works',
    steps: [
      'Validate audience pain',
      'Build templates',
      'Automate distribution',
    ] as unknown,
    palette: 'blue' as StepListPaletteKey,
    variant: 'auto' as 'auto' | 0 | 1 | 2,
    seed: 7,
    durationSec: 6,
    ...props,
  };

  const pal = SL_PALETTES[o.palette] || SL_PALETTES.blue;
  const v = o.variant === 'auto' ? Math.abs(o.seed) % 3 : Number(o.variant);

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
          obj.step ||
          obj.description ||
          Object.values(obj)
            .filter((y) => typeof y === 'string')
            .join(' ')
      );
    }
    return String(x);
  };
  const strip = (s: string) =>
    s
      .replace(
        /^\s*(step|stage|phase)\s*(\d+|one|two|three|four|five|six)\s*[:\-\u2013\u2014.)]*\s*/i,
        ''
      )
      .replace(/^\s*(\d+[.)]|[\u2022\-\u2013\u2014*])\s*/, '')
      .replace(
        /^\s*(first|second|third|fourth|fifth)\s*[:,\-\u2013\u2014]\s*/i,
        ''
      );
  const cut = (s: string, n: number) =>
    s.length <= n
      ? s
      : (s.slice(0, n).replace(/\s+\S*$/, '') || s.slice(0, n)) + '\u2026';

  let src = o.steps;
  if (typeof src === 'string') {
    src = src.split(
      /\n+|;|\s+(?=(?:step|stage|phase)\s*(?:\d+|one|two|three|four|five)\s*[:\-\u2013\u2014.)])/i
    );
  }
  const steps = (Array.isArray(src) ? src : [src])
    .map(toText)
    .map((s) => strip(String(s).replace(bad, '').trim()))
    .map((s) =>
      s
        .replace(/[.;,\s]+$/, '')
        .replace(/\s+(step|stage|phase|part)\s*\d*$/i, '')
        .trim()
    )
    .filter(Boolean)
    .slice(0, 5)
    .map((s) => cut(s, 40));

  if (!steps.length) steps.push('Add your first step');

  const title = String(o.title == null ? '' : o.title)
    .replace(bad, '')
    .trim()
    .slice(0, 40);

  const n = steps.length;
  const maxC = Math.max(8, ...steps.map((s) => s.length));
  const rh = Math.min(9, 34 / n);
  const bd = rh * 0.68;
  const fs = Math.min(3.4, rh * 0.42, 52 / (maxC * 0.6));
  const cw = (86 - (n - 1) * 3) / n;
  const fs1 = Math.min(2.8, ((cw - 4) * 4) / (maxC * 0.6));
  const fsT = Math.min(4, 60 / (Math.max(8, title.length) * 0.66));

  const items = steps
    .map((s, i) =>
      v === 1
        ? `<div class="cd"><div class="n2">0${
            i + 1
          }</div><div class="tx" style="font-size:${fs1}cqw">${escapeHtml(
            s
          )}</div></div>`
        : `<div class="it"><span class="nb">${
            i + 1
          }</span><span class="tx" style="font-size:${fs}cqw">${escapeHtml(
            s
          )}</span></div>`
    )
    .join('');

  const list =
    v === 1
      ? `<div class="row">${items}</div>`
      : `<div class="list">${
          v === 0
            ? `<i class="rail" style="height:${(n - 1) * rh}cqw"></i>`
            : ''
        }${items}</div>`;

  const styleVars = Object.entries(pal)
    .map(([k, x]) => `--${k}:${x}`)
    .join(';');

  root.innerHTML = `<div class="sl v${v}" style="--rh:${rh}cqw;--bd:${bd}cqw;${styleVars}">${
    title
      ? `<div class="hd" style="font-size:${fsT}cqw">${escapeHtml(title)}</div>`
      : ''
  }${list}</div>`;

  const q = (sel: string) => root.querySelectorAll(sel);
  const dur = Math.max(3, o.durationSec);
  const gap = Math.max(0.25, Math.min(0.8, (dur - 1.6) / n));

  const tl = gsap.timeline({ paused: true });
  tl.fromTo(
    q('.hd'),
    { opacity: 0, y: 14 },
    { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
    0
  );
  if (v === 0) {
    tl.fromTo(
      q('.rail'),
      { scaleY: 0 },
      { scaleY: 1, duration: gap * n, ease: 'none' },
      0.5
    );
  }
  q(v === 1 ? '.cd' : '.it').forEach((el, i) => {
    const from =
      v === 0
        ? { opacity: 0, x: -30 }
        : v === 1
        ? { opacity: 0, y: 30 }
        : { opacity: 0, xPercent: i % 2 ? 30 : -30 };
    tl.fromTo(
      el,
      from,
      { opacity: 1, x: 0, y: 0, xPercent: 0, duration: 0.5, ease: 'power3.out' },
      0.5 + i * gap
    );
  });

  tl.to({}, { duration: 0.001 }, dur - 0.001);
  return tl;
}

export const StepList: React.FC<StepListProps> = (props) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec =
    typeof props.timeSec === 'number' ? props.timeSec : frame / Math.max(1, fps);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const tl = mountStepListTimeline(el, props);
    tlRef.current = tl;
    tl.time(currentSec);
    return () => {
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    props.title,
    JSON.stringify(props.steps),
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
      <style>{SL_CSS}</style>
      <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />
    </div>
  );
};

