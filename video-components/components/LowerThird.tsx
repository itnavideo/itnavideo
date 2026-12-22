'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export type LowerThirdPaletteKey = 'blue' | 'emerald' | 'sunset' | 'light';

export interface LowerThirdProps {
  name?: string;
  title?: string;
  tag?: string;
  align?: 'left' | 'right';
  palette?: LowerThirdPaletteKey;
  variant?: 'auto' | 0 | 1 | 2;
  seed?: number;
  durationSec?: number;
  /** Optional explicit time in seconds (for interactive preview/scrubbing outside EngineContext) */
  timeSec?: number;
}

export const LT_PALETTES: Record<
  LowerThirdPaletteKey,
  {
    a: string;
    card: string;
    txt: string;
    sub: string;
  }
> = {
  blue: {
    a: '#2f8bff',
    card: 'rgba(6,14,50,.86)',
    txt: '#ffffff',
    sub: '#9cc4ff',
  },
  emerald: {
    a: '#2fe0a0',
    card: 'rgba(2,26,20,.86)',
    txt: '#ffffff',
    sub: '#8ff0c8',
  },
  sunset: {
    a: '#ff5722',
    card: 'rgba(42,10,51,.86)',
    txt: '#ffffff',
    sub: '#ffc29a',
  },
  light: {
    a: '#111111',
    card: 'rgba(255,255,255,.93)',
    txt: '#111111',
    sub: '#555555',
  },
};

export const LT_CSS = `
.lt{position:absolute;inset:0;container-type:inline-size;pointer-events:none}
.lt .box{position:absolute;bottom:7cqw;max-width:62cqw}
.lt .box.left{left:6cqw}
.lt .box.right{right:6cqw;text-align:right}
.lt .card{position:relative;display:inline-block;overflow:hidden;padding:1.5cqw 2.6cqw;background:var(--card);border-radius:.6cqw;text-align:inherit}
.lt .bar{position:absolute;top:0;bottom:0;width:.7cqw;background:var(--a);transform-origin:bottom}
.lt .left .bar{left:0}.lt .right .bar{right:0}
.lt .wipe{position:absolute;inset:0;background:var(--a);transform:scaleX(0)}
.lt .tg{font:800 .95cqw/1 Montserrat,"Segoe UI",Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--a);margin-bottom:.6cqw}
.lt .nm{font-family:Montserrat,"Segoe UI",Arial,sans-serif;font-weight:800;line-height:1.15;color:var(--txt);white-space:nowrap}
.lt .tt{font-family:Montserrat,"Segoe UI",Arial,sans-serif;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--sub);white-space:nowrap;margin-top:.5cqw}
.lt .ul{display:none;height:.35cqw;width:100%;background:var(--a);margin-top:.6cqw;border-radius:.2cqw}
`;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mountLowerThirdTimeline(
  root: HTMLElement,
  props: LowerThirdProps
): gsap.core.Timeline {
  const o = {
    name: 'Rahul Sharma',
    title: 'Founder, ItnaVideo',
    tag: '',
    align: 'left' as 'left' | 'right',
    palette: 'blue' as LowerThirdPaletteKey,
    variant: 'auto' as 'auto' | 0 | 1 | 2,
    seed: 7,
    durationSec: 4,
    ...props,
  };

  const clean = (x: unknown, n: number) =>
    String(x == null ? '' : x)
      .replace(/\[object Object\]|undefined|null|NaN/g, '')
      .trim()
      .slice(0, n);

  const name = clean(o.name, 32);
  const title = clean(o.title, 44);
  const tag = clean(o.tag, 16);
  const pal = LT_PALETTES[o.palette] || LT_PALETTES.blue;
  const v = o.variant === 'auto' ? Math.abs(o.seed) % 3 : Number(o.variant);
  const side = o.align === 'right' ? 'right' : 'left';
  const s = side === 'left' ? -1 : 1;

  const fsN = Math.min(3.4, 44 / (Math.max(8, name.length) * 0.66));
  const fsT = Math.min(1.7, 44 / (Math.max(8, title.length) * 0.72));
  const cardBg =
    v === 2
      ? `background:linear-gradient(${
          side === 'left' ? 90 : 270
        }deg,var(--card),transparent)`
      : '';

  const styleVars = Object.entries(pal)
    .map(([k, x]) => `--${k}:${x}`)
    .join(';');

  root.innerHTML = `<div class="lt" style="${styleVars}"><div class="box ${side}"><div class="card" style="${cardBg}">${
    v === 0 ? '<i class="bar"></i>' : ''
  }${v === 1 ? '<i class="wipe"></i>' : ''}<div class="in">${
    tag ? `<div class="tg">${escapeHtml(tag)}</div>` : ''
  }<div class="nm" style="font-size:${fsN}cqw">${escapeHtml(name)}</div>${
    title
      ? `<div class="tt" style="font-size:${fsT}cqw">${escapeHtml(title)}</div>`
      : ''
  }</div></div>${
    v === 2
      ? `<i class="ul" style="display:block;transform-origin:${side}"></i>`
      : ''
  }</div></div>`;

  const q = (sel: string) => root.querySelectorAll(sel);
  const dur = Math.max(2, o.durationSec);
  const INTRO = 1.2;
  const OUTRO = 0.5;
  const hold = Math.max(0.3, dur - INTRO - OUTRO);

  const tl = gsap.timeline({ paused: true });
  if (v === 0) {
    tl.fromTo(
      q('.card'),
      { xPercent: s * 110, opacity: 0 },
      { xPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out' },
      0
    )
      .fromTo(
        q('.bar'),
        { scaleY: 0 },
        { scaleY: 1, duration: 0.5, ease: 'power2.out' },
        0.15
      )
      .fromTo(
        q('.in > *'),
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.1, ease: 'power2.out' },
        0.35
      );
  } else if (v === 1) {
    tl.fromTo(
      q('.card'),
      {
        clipPath:
          side === 'left' ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)',
      },
      { clipPath: 'inset(0 0% 0 0%)', duration: 0.35, ease: 'power2.out' },
      0
    )
      .set(
        q('.wipe'),
        { scaleX: 1, transformOrigin: side === 'left' ? 'right' : 'left' },
        0
      )
      .fromTo(
        q('.in > *'),
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.1, ease: 'power2.out' },
        0.55
      )
      .to(
        q('.wipe'),
        { scaleX: 0, duration: 0.45, ease: 'power2.inOut' },
        0.35
      );
  } else {
    tl.fromTo(q('.card'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0)
      .fromTo(
        q('.ul'),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.55, ease: 'power3.out' },
        0
      )
      .fromTo(
        q('.nm'),
        { clipPath: 'inset(0 0 100% 0)', y: 18 },
        {
          clipPath: 'inset(0 0 0% 0)',
          y: 0,
          duration: 0.5,
          ease: 'power3.out',
        },
        0.25
      )
      .fromTo(
        q('.tg, .tt'),
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.1 },
        0.5
      );
  }

  tl.to(
    q('.box'),
    { opacity: 0, xPercent: s * 8, duration: OUTRO, ease: 'power2.in' },
    INTRO + hold
  ).to({}, { duration: 0.001 }, INTRO + hold + OUTRO - 0.001);

  return tl;
}

export const LowerThird: React.FC<LowerThirdProps> = (props) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec =
    typeof props.timeSec === 'number' ? props.timeSec : frame / Math.max(1, fps);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const tl = mountLowerThirdTimeline(el, props);
    tlRef.current = tl;
    tl.time(currentSec);
    return () => {
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    props.name,
    props.title,
    props.tag,
    props.align,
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
      <style>{LT_CSS}</style>
      <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />
    </div>
  );
};

