"use client";

import React, { useEffect, useRef } from "react";

export type PieSliceDatum = [
  name: string,
  value: number,
  color: string,
  startSec: number,
  caption: string,
];

export const PIE_CHART_DEFAULT_DATA: PieSliceDatum[] = [
  ["Editing", 45, "#1E9BE9", 1, "Editing takes the biggest share of our time."],
  ["Meetings", 5, "#1B4F8F", 4, "Meetings are only a small part."],
  ["Research", 10, "#EC2F7B", 6.5, "Research comes next at ten percent."],
  ["Scripting", 15, "#8CC220", 9, "Scripting needs a bit more."],
  ["Design", 25, "#F7A700", 11.5, "And design is a full quarter."],
];

const PIE_CSS = `
.npc-root{--bg:#f4f6f8;--ink:#263238;background:var(--bg);color:var(--ink);font-family:system-ui,sans-serif;text-align:center;padding:16px}
@media (prefers-color-scheme:dark){.npc-root:not([data-theme="light"]){--bg:#172026;--ink:#eef2f4}}
.npc-root[data-theme="dark"]{--bg:#172026;--ink:#eef2f4}
.npc-root svg{width:100%;max-width:520px;height:auto;aspect-ratio:1/1;margin:0 auto;display:block}
.npc-root .npc-cap{min-height:3em;font-size:1.1rem;margin-top:8px}
.npc-root .npc-btn{font:inherit;padding:10px 24px;border-radius:8px;border:1px solid var(--ink);background:none;color:var(--ink);cursor:pointer}
`;

export interface NarratedPieChartProps {
  title?: string;
  data?: PieSliceDatum[];
  /** Optional deterministic time in seconds (for frame-exact rendering); omits RAF loop when set */
  timeSec?: number;
  /** Optional theme override ("light" | "dark") */
  theme?: "light" | "dark";
  showReplay?: boolean;
  className?: string;
}

const pt = (r: number, d: number): [number, number] => {
  const a = ((d - 90) * Math.PI) / 180;
  return [500 + r * Math.cos(a), 500 + r * Math.sin(a)];
};

function renderPieAtTime(
  svg: SVGSVGElement,
  cap: HTMLElement | null,
  data: PieSliceDatum[],
  t: number
) {
  let active = -1;
  data.forEach((d, i) => {
    if (t >= d[3]) active = i;
  });

  let angle = 0;
  let out = "";
  data.forEach(([name, v, color, start], i) => {
    const from = angle;
    const sweep = v * 3.6;
    angle += sweep;
    if (t < start) return;
    const p = Math.min(1, (t - start) / 0.8);
    const g = 1 - Math.pow(1 - p, 3);
    const r = 300 + (v / 45) * 150;
    const on = i === active;
    const mid = from + sweep / 2;
    const [a, b] = pt(r * g, from);
    const [c, d] = pt(r * g, from + sweep * g);
    const [dx, dy] = pt(on ? 26 * g : 0, mid);
    const [lx, ly] = pt(r * 0.68, mid);
    const largeArc = sweep * g > 180 ? 1 : 0;
    const esc = (s: string) =>
      String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    out += `<g opacity="${on ? 1 : 0.45}" transform="translate(${dx - 500},${dy - 500})">
<path d="M500,500L${a},${b}A${r * g},${r * g} 0 ${largeArc} 1 ${c},${d}Z" fill="${esc(color)}" stroke="#fff" stroke-width="7"/>
<text x="${lx}" y="${ly}" fill="#fff" text-anchor="middle" font-weight="700" font-size="${v < 8 ? 28 : 44}">${Math.round(v * g)}%</text>
${v < 8 ? "" : `<text x="${lx}" y="${ly + 38}" fill="#fff" text-anchor="middle" font-size="30">${esc(name)}</text>`}</g>`;
  });

  svg.innerHTML = out + '<circle cx="500" cy="500" r="100" fill="#fff"/>';
  if (cap) {
    if (active < 0) cap.textContent = "";
    else {
      const words = data[active][4].split(" ");
      cap.textContent = words.slice(0, Math.ceil((t - data[active][3]) * 4)).join(" ");
    }
  }
}

export function NarratedPieChart({
  title = "Where our time goes",
  data = PIE_CHART_DEFAULT_DATA,
  timeSec,
  theme = "light",
  showReplay = true,
  className = "",
}: NarratedPieChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const capRef = useRef<HTMLParagraphElement | null>(null);
  const t0Ref = useRef<number>(0);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    if (typeof timeSec === "number") {
      renderPieAtTime(svg, capRef.current, data, Math.max(0, timeSec));
      return;
    }

    t0Ref.current = performance.now();
    let rafId = 0;
    const draw = (now: number) => {
      const t = Math.max(0, (now - t0Ref.current) / 1000);
      if (svgRef.current) {
        renderPieAtTime(svgRef.current, capRef.current, data, t);
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [data, timeSec]);

  return (
    <div className={`npc-root ${className}`} data-theme={theme}>
      <style dangerouslySetInnerHTML={{ __html: PIE_CSS }} />
      <h2 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.75rem" }}>{title}</h2>
      <svg ref={svgRef} viewBox="0 0 1000 1000" role="img" aria-label="Animated pie chart" />
      <p ref={capRef} className="npc-cap" />
      {showReplay && typeof timeSec !== "number" && (
        <button
          type="button"
          className="npc-btn"
          onClick={() => {
            t0Ref.current = performance.now();
          }}
        >
          Replay
        </button>
      )}
    </div>
  );
}

