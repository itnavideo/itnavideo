"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

export type NumberedTitlePaletteKey = "blue" | "emerald" | "sunset" | "mono";
export type NumberedTitleVariant = "auto" | 0 | 1 | 2 | "0" | "1" | "2";

export interface NumberedTitleProps {
  number?: number | string;
  lines?: string[];
  palette?: NumberedTitlePaletteKey;
  variant?: NumberedTitleVariant;
  seed?: number;
  durationSec?: number;
}

// Component 1: NumberedTitle  (needs GSAP 3.12.5, fonts: Montserrat 800 + Oswald 700)

export const NT_CSS = `
.nt{position:absolute;inset:0;overflow:hidden;background:linear-gradient(180deg,var(--bg0),var(--bg1))}
.nt .tile{position:absolute;left:10cqw;top:50%;width:20cqw;height:23cqw;margin-top:-11.5cqw;border-radius:2cqw;display:flex;align-items:center;justify-content:center;font:700 15cqw/1 Oswald,Impact,"Arial Narrow",sans-serif;color:#f4f4f4;background:linear-gradient(145deg,var(--a),var(--b));box-shadow:0 1cqw 3cqw rgba(0,0,0,.35)}
.nt .txt{position:absolute;left:35cqw;right:4cqw;top:50%;transform:translateY(-50%);font-family:Montserrat,"Segoe UI",Arial,sans-serif;font-weight:800;line-height:1.25;color:#fff;text-transform:uppercase;text-shadow:0 0 2cqw var(--glow)}
.nt .ln{display:block;white-space:nowrap}
.nt .w{display:inline-block;margin-right:.3em}
.nt .sweep{position:absolute;left:35cqw;height:.25cqw;width:32cqw;background:linear-gradient(90deg,transparent,#fff,transparent);transform-origin:left;opacity:0}
.nt .spark{position:absolute;left:33.5cqw;width:2.4cqw;height:2.4cqw;background:#fff;opacity:0;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)}
.nt .flash{position:absolute;inset:0;background:var(--flash);opacity:0}`;

export const NT_PALETTES = {
  "blue": {
    "bg0": "#020a52",
    "bg1": "#0a2bc2",
    "a": "#2f8bff",
    "b": "#1233e6",
    "glow": "rgba(160,190,255,.7)",
    "flash": "linear-gradient(160deg,#ffd36b,#ffe9c9 60%,#ff6fb5)"
  },
  "emerald": {
    "bg0": "#021a14",
    "bg1": "#055c45",
    "a": "#2fe0a0",
    "b": "#059669",
    "glow": "rgba(150,255,210,.6)",
    "flash": "linear-gradient(160deg,#d9fff0,#9ff5d0)"
  },
  "sunset": {
    "bg0": "#2a0a33",
    "bg1": "#b2284a",
    "a": "#ffb347",
    "b": "#ff5722",
    "glow": "rgba(255,200,150,.65)",
    "flash": "linear-gradient(160deg,#fff0c9,#ffb3a0)"
  },
  "mono": {
    "bg0": "#0b0b0e",
    "bg1": "#23232b",
    "a": "#f2f2f2",
    "b": "#b9b9c4",
    "glow": "rgba(255,255,255,.35)",
    "flash": "linear-gradient(160deg,#ffffff,#cfcfd8)"
  }
} as const;

export function NumberedTitle(root: HTMLElement, props?: NumberedTitleProps) {
  const o = Object.assign({number: 3, lines: ['Niche Mini Guides', 'and Ebooks'],
    palette: 'blue', variant: 'auto', seed: 7, durationSec: 4.2}, props);
  const pal = NT_PALETTES[o.palette as NumberedTitlePaletteKey] || NT_PALETTES.blue;
  const v = o.variant === 'auto' ? Math.abs(o.seed) % 3 : Number(o.variant);
  // text safety: strip bad values, trim, max 3 lines, max 28 chars per line
  const lines = o.lines
    .map(l => String(l == null ? '' : l).replace(/\[object Object\]|undefined|null|NaN/g, '').trim().slice(0, 28))
    .filter(Boolean).slice(0, 3);
  const maxC = Math.max(8, ...lines.map(l => l.length));
  const fs = Math.min(5.2, 60 / (maxC * 0.68));           // auto-fit (cqw)
  const half = lines.length * fs * 1.25 / 2;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  root.innerHTML = '<div class="nt" style="' + Object.entries(pal).map(([k, x]) => '--' + k + ':' + x).join(';') + '">' +
    '<div class="tile">' + esc(String(o.number).slice(0, 2)) + '</div>' +
    '<div class="txt" style="font-size:' + fs + 'cqw">' +
      lines.map(l => '<span class="ln">' + l.split(/\s+/).map(w => '<span class="w">' + esc(w) + '</span>').join('') + '</span>').join('') +
    '</div>' +
    '<div class="sweep" style="top:calc(50% + ' + (half + 0.8) + 'cqw)"></div>' +
    '<div class="spark" style="top:calc(50% - ' + half + 'cqw)"></div>' +
    '<div class="flash"></div></div>';
  const q = (s: string) => root.querySelectorAll(s);
  const from = v === 0 ? {xPercent: 200, scale: .6}
             : v === 1 ? {yPercent: 130, scale: .6}
             :           {xPercent: -160, rotationY: 70, transformPerspective: 800, scale: .7};
  const tl = gsap.timeline({paused: true});
  tl.fromTo(q('.flash'), {opacity: 1}, {opacity: 0, duration: .6, ease: 'power2.out'}, 0)
    .fromTo(q('.tile'), Object.assign({opacity: 0, rotation: -3}, from),
      {opacity: 1, xPercent: 0, yPercent: 0, scale: 1, rotation: -1, rotationY: 0, duration: 1, ease: 'back.out(1.2)'}, .3)
    .fromTo(q('.w'), {opacity: 0, filter: 'blur(12px)', y: v === 1 ? 14 : 6, x: v === 2 ? -14 : 0},
      {opacity: 1, filter: 'blur(0px)', y: 0, x: 0, duration: .5, stagger: .3, ease: 'power2.out'}, 1.2)
    .fromTo(q('.sweep'), {scaleX: 0, opacity: 1}, {scaleX: 1, duration: .7, ease: 'power2.out'}, 1.5)
    .to(q('.sweep'), {opacity: 0, duration: .2}, 2.2)
    .fromTo(q('.spark'), {scale: 0, rotation: 0, opacity: 0}, {scale: 1.2, rotation: 90, opacity: 1, duration: .4}, 1.5)
    .to(q('.spark'), {scale: .4, rotation: 180, opacity: 0, duration: .6}, 1.9)
    .to({}, {duration: .001}, 4.199);            // pad base length to 4.2s
  tl.duration(o.durationSec);                    // scale to requested duration
  return tl;                                     // paused, seekable: tl.time(t)
}

export interface NumberedTitleCanvasProps extends NumberedTitleProps {
  /** Seek time in seconds (for frame-exact rendering via tl.time(t)) */
  timeSec?: number;
  /** Play continuously in interactive demo mode when timeSec is omitted */
  autoPlay?: boolean;
  /** Callback with GSAP timeline instance */
  onTimelineReady?: (tl: gsap.core.Timeline) => void;
  className?: string;
}

/**
 * Reusable container-query-aware React mount for NumberedTitle(root, props).
 */
export function NumberedTitleCanvas({
  timeSec,
  autoPlay = false,
  onTimelineReady,
  className = "",
  ...props
}: NumberedTitleCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const tl = NumberedTitle(el, props);
    tlRef.current = tl;
    onTimelineReady?.(tl);

    if (typeof timeSec === "number") {
      tl.time(timeSec);
    } else if (autoPlay) {
      tl.play(0);
    }

    return () => {
      tl.kill();
      tlRef.current = null;
    };
  }, [
    props.number,
    Array.isArray(props.lines) ? props.lines.join("|") : "",
    props.palette,
    props.variant,
    props.seed,
    props.durationSec,
    autoPlay,
  ]);

  useEffect(() => {
    if (typeof timeSec === "number" && tlRef.current) {
      tlRef.current.time(timeSec);
    }
  }, [timeSec]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{ containerType: "inline-size" }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Montserrat:wght@800&family=Oswald:wght@700&display=swap"
      />
      <style dangerouslySetInnerHTML={{ __html: NT_CSS }} />
      <div ref={hostRef} className="absolute inset-0" />
    </div>
  );
}

