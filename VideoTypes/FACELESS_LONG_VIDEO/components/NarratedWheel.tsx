import React from "react";
import { AbsoluteFill, Audio, spring, useCurrentFrame, useVideoConfig } from "@/services/engine/runtime";

export type Step = { title: string; text: string; start: number }; // start in seconds
type Props = { steps?: Step[]; audioSrc?: string; background?: string; textColor?: string };

const colors = ["#F6B81A", "#F58220", "#EA4B35", "#D62F4B", "#AD2559", "#7D2A7E",
  "#51389A", "#2458A6", "#1689C4", "#16AFC0", "#1FB58A", "#8DBF2E"];

const sample: Step[] = colors.map((_, i) => ({
  title: `Step ${i + 1}`,
  text: "Short line about this step",
  start: 1 + i * 2,
}));

const pt = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${r * Math.cos(a)},${r * Math.sin(a)}`;
};

export const NarratedWheel: React.FC<Props> = ({
  steps = sample,
  audioSrc,
  background = "#F4F6F8",
  textColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const size = 360 / steps.length;
  let active = -1;
  steps.forEach((s, i) => { if (t >= s.start) active = i; });

  return (
    <AbsoluteFill style={{ background, color: textColor, fontFamily: "Poppins, sans-serif" }}>
      {audioSrc ? <Audio src={audioSrc} /> : null}
      <svg viewBox="-960 -540 1920 1080">
        <g transform="translate(-360,0)">
          {steps.map((s, i) => {
            if (t < s.start) return null;
            const g = spring({ frame: frame - Math.round(s.start * fps), fps, config: { damping: 15 } });
            const on = i === active;
            const r = (on ? 470 : 430) * g;
            const from = i * size, to = from + size;
            const xy = (k: number) => pt(r * k, from + size / 2).split(",").map(Number);
            const [x, y] = xy(0.84);
            const [u, v] = xy(0.61);
            // wrap slice text: about 13 characters a line, 3 lines at most
            const lines = s.text.split(" ").reduce<string[]>((l, w) => {
              const last = l[l.length - 1];
              if (last && (last + " " + w).length <= 13) l[l.length - 1] = last + " " + w;
              else l.push(w);
              return l;
            }, []).slice(0, 3);
            const largeArc = size > Math.PI ? 1 : 0;
            return (
              <g key={i} opacity={on ? 1 : 0.7}>
                <path d={`M0,0 L${pt(r, from)} A${r},${r} 0 ${largeArc} 1 ${pt(r, to)} Z`}
                  fill={colors[i % colors.length]} stroke="#fff" strokeWidth={6} />
                <g fill="#fff" textAnchor="middle" opacity={g}>
                  <text x={x} y={y + 12} fontSize={36} fontWeight={700}>{i + 1}</text>
                  <text x={u} y={v - 18} fontSize={25} fontWeight={700}>{s.title}</text>
                  {lines.map((line, n) => (
                    <text key={n} x={u} y={v + 8 + n * 23} fontSize={19}>{line}</text>
                  ))}
                </g>
              </g>
            );
          })}
          <circle r={170} fill="#fff" />
          <text fontSize={110} fontWeight={700} textAnchor="middle" dominantBaseline="central"
            fill={colors[Math.max(active, 0) % colors.length]}>
            {active < 0 ? steps.length : active + 1}
          </text>
        </g>
        {active >= 0 && (
          <foreignObject x={200} y={-200} width={660} height={400}>
            <div style={{ color: "#263238" }}>
              <div style={{ fontSize: 68, fontWeight: 700, color: colors[active % colors.length] }}>
                {steps[active].title}
              </div>
              <div style={{ fontSize: 44, lineHeight: 1.4 }}>{steps[active].text}</div>
            </div>
          </foreignObject>
        )}
      </svg>
    </AbsoluteFill>
  );
};

