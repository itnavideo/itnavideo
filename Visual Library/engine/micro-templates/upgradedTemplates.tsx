'use client';

import React, { useId } from 'react';
import {
  Chip,
  DANGER,
  FONT,
  KineticPhrase,
  SERIF_FONT,
  SUCCESS,
  Shell,
  T,
  Tri,
  buildPath,
  clamp01,
  fmtMoney,
  fmtNum,
  mix,
  outCubic,
  parseLegacyHeadline,
  parseNumericValue,
  seg,
  signedMoney,
  splitLabelValue,
  springOut,
  type Colors,
  type MTProps,
  type Placement,
} from './foundation';
import type { MicroPayload, MicroTemplateId, Stat, Tone } from './types';

/* ───────────────────────── J-CURVE (arc-length path + anchored pills + useId) ───────────────────────── */

const JCURVE = buildPath({ x: 40, y: 180 }, [
  [{ x: 100, y: 250 }, { x: 170, y: 305 }, { x: 240, y: 305 }],
  [{ x: 330, y: 305 }, { x: 390, y: 230 }, { x: 440, y: 180 }],
  [{ x: 490, y: 130 }, { x: 610, y: 60 }, { x: 680, y: 40 }],
]);
const BREAKEVEN_Y = 180;

const SvgPill: React.FC<{
  x: number;
  y: number;
  text: string;
  color: string;
  o: number;
}> = ({ x, y, text, color, o }) => {
  const w = Math.max(180, text.length * 16 + 44);
  return (
    <g opacity={o} transform={`translate(${x} ${y + (1 - o) * 10})`}>
      <rect
        x={-w / 2}
        y={-24}
        width={w}
        height={48}
        rx={24}
        fill={mix(color, 18)}
        stroke={mix(color, 60)}
        strokeWidth={2}
      />
      <text
        textAnchor="middle"
        y={9}
        fontSize={25}
        fontWeight={800}
        fill={color}
        fontFamily={FONT}
      >
        {text}
      </text>
    </g>
  );
};

export const JCurveChart: React.FC<
  MTProps & { title: string; dipLabel: string; scaleLabel: string }
> = (p) => {
  const { t, scale: s, colors, title, dipLabel, scaleLabel } = p;
  const gid = useId().replace(/:/g, '');
  const draw = outCubic(seg(t, 0.2, 1.65));
  const dot = JCURVE.at(draw);
  const [troughP, breakP] = JCURVE.ends;
  const hit = (prog: number) => springOut(seg(draw, prog - 0.02, 0.08));
  const pulse = draw >= 1 ? 1 + 0.18 * Math.sin((t - 1.85) * 5) : 1;
  const areaPts = JCURVE.pts.filter((q) => q.x >= 440);
  const areaD = `M 440 ${BREAKEVEN_Y} ${areaPts.map((q) => `L ${q.x} ${q.y}`).join(' ')} L 680 ${BREAKEVEN_Y} Z`;

  return (
    <Shell {...p} width={960}>
      <div
        style={{
          fontSize: T.title * s,
          fontWeight: 900,
          letterSpacing: '-0.02em',
          marginBottom: 16 * s,
          lineHeight: 1.1,
        }}
      >
        {title}
      </div>
      <svg
        viewBox="0 -30 720 410"
        style={{ width: '100%', height: 'auto', overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`jg${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.accent} stopOpacity="0.38" />
            <stop offset="100%" stopColor={colors.accent} stopOpacity="0" />
          </linearGradient>
          <clipPath id={`jc${gid}`}>
            <rect x="0" y="-40" width={Math.max(0, dot.x)} height="440" />
          </clipPath>
        </defs>
        <line
          x1="20"
          y1={BREAKEVEN_Y}
          x2="700"
          y2={BREAKEVEN_Y}
          stroke={mix(colors.text, 45)}
          strokeWidth="2"
          strokeDasharray="8 8"
        />
        <text
          x="700"
          y={BREAKEVEN_Y + 32}
          textAnchor="end"
          fontSize="21"
          fontWeight="700"
          fill={mix(colors.text, 72)}
          fontFamily={FONT}
          letterSpacing="2"
        >
          BREAKEVEN
        </text>
        <path d={areaD} fill={`url(#jg${gid})`} clipPath={`url(#jc${gid})`} />
        <path
          d={JCURVE.d}
          fill="none"
          stroke={colors.accent}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={JCURVE.length}
          strokeDashoffset={JCURVE.length * (1 - draw)}
          style={{ filter: `drop-shadow(0 0 10px ${mix(colors.accent, 65)})` }}
        />
        {draw > 0.01 && (
          <>
            <circle cx={dot.x} cy={dot.y} r={20 * pulse} fill={mix(colors.accent, 25)} />
            <circle cx={dot.x} cy={dot.y} r="10" fill={colors.text} stroke={colors.accent} strokeWidth="5" />
          </>
        )}
        <SvgPill x={240} y={350} text={dipLabel} color={DANGER} o={clamp01(hit(troughP))} />
        <SvgPill
          x={560}
          y={-2}
          text={scaleLabel}
          color={colors.accent}
          o={clamp01(hit(Math.max(breakP, 0.92)))}
        />
      </svg>
    </Shell>
  );
};

/* ───────────────────────── STAT CARD (Study Citation & Cohort Split) ───────────────────────── */

const toneColor = (tone: Tone, c: Colors) =>
  tone === 'up' ? SUCCESS : tone === 'down' ? DANGER : c.text;
const toneOf = (st: Stat): Tone =>
  st.tone ?? (st.value > 0 ? 'up' : st.value < 0 ? 'down' : 'neutral');

export const StatCard: React.FC<
  MTProps & { badge?: string; source?: string; meta?: string; stats: Stat[] }
> = (p) => {
  const { t, scale: s, colors, badge, source, meta, stats } = p;
  const n = Math.max(1, stats.length);
  const heroSize = n === 1 ? T.hero : n === 2 ? 124 : 88;
  const maxAbs = Math.max(...stats.map((x) => Math.abs(x.value)), 1e-9);
  const width = n === 1 ? 760 : n === 2 ? 980 : 1140;

  return (
    <Shell {...p} width={width}>
      {(badge || source) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14 * s,
            flexWrap: 'wrap',
            marginBottom: 24 * s,
          }}
        >
          {badge && (
            <Chip color={colors.accent} scale={s}>
              {badge}
            </Chip>
          )}
          {source && (
            <span style={{ fontSize: T.label * s, fontWeight: 700, color: mix(colors.text, 85) }}>
              {source}
              {meta ? ` · ${meta}` : ''}
            </span>
          )}
        </div>
      )}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.min(3, n)}, minmax(0, 1fr))`,
          gap: 32 * s,
        }}
      >
        {stats.map((st, i) => {
          const tone = toneOf(st);
          const col = toneColor(tone, colors);
          const start = 0.2 + i * 0.16;
          const reveal = springOut(seg(t, start - 0.1, 0.4));
          const prog = outCubic(seg(t, start, 0.95));
          const shown = st.value * prog;
          return (
            <div
              key={`${st.label}-${i}`}
              style={{
                opacity: clamp01(reveal),
                transform: `translateY(${((1 - reveal) * 22 * s).toFixed(1)}px)`,
              }}
            >
              <div
                style={{
                  fontSize: T.label * s,
                  fontWeight: 700,
                  color: mix(colors.text, 80),
                  marginBottom: 6 * s,
                  lineHeight: 1.18,
                }}
              >
                {st.label}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 * s, color: col }}>
                {tone !== 'neutral' && (
                  <Tri up={tone === 'up'} color={col} size={heroSize * 0.34 * s} />
                )}
                <span
                  style={{
                    fontSize: heroSize * s,
                    fontWeight: 900,
                    letterSpacing: '-0.04em',
                    lineHeight: 1,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {fmtNum(shown, {
                    decimals: st.decimals,
                    prefix: st.prefix,
                    suffix: st.suffix,
                    sign: st.sign,
                  })}
                </span>
              </div>
              <div
                style={{
                  height: 10 * s,
                  borderRadius: 99,
                  marginTop: 18 * s,
                  background: mix(colors.text, 12),
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${(Math.abs(st.value) / maxAbs) * 100 * prog}%`,
                    background: col,
                    borderRadius: 99,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
};

/* ───────────────────────── VALUATION CARD (live computed exit) ───────────────────────── */

const ValuationBlock: React.FC<{
  label: string;
  value: string;
  color?: string;
  scale: number;
  colors: Colors;
}> = ({ label, value, color, scale: s, colors }) => (
  <div>
    <div
      style={{
        fontSize: T.label * s,
        fontWeight: 700,
        color: mix(colors.text, 78),
        marginBottom: 6 * s,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontSize: 88 * s,
        fontWeight: 900,
        letterSpacing: '-0.04em',
        lineHeight: 1,
        color: color ?? colors.text,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {value}
    </div>
  </div>
);

export const ValuationCard: React.FC<
  MTProps & { sde: number; multiple: number; drivers: string[] }
> = (p) => {
  const { t, scale: s, colors, sde, multiple, drivers } = p;
  const mP = outCubic(seg(t, 0.2, 1.05));
  const m = 1 + (multiple - 1) * mP;
  const exit = sde * m;

  const op = (c: string) => (
    <span style={{ fontSize: 66 * s, fontWeight: 800, color: mix(colors.text, 55), paddingBottom: 6 * s }}>
      {c}
    </span>
  );

  return (
    <Shell {...p} width={1040}>
      <div style={{ marginBottom: 24 * s }}>
        <Chip color={colors.accent} scale={s}>
          Exit valuation
        </Chip>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 24 * s }}>
        <ValuationBlock label="SDE" value={fmtMoney(sde)} scale={s} colors={colors} />
        {op('×')}
        <ValuationBlock label="Multiple" value={`${m.toFixed(1)}x`} scale={s} colors={colors} />
        {op('=')}
        <ValuationBlock label="Exit value" value={fmtMoney(exit)} color={colors.accent} scale={s} colors={colors} />
      </div>
      {drivers.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 * s, marginTop: 32 * s }}>
          {drivers.map((d, i) => {
            const pop = springOut(seg(t, 0.9 + i * 0.14, 0.35));
            return (
              <span
                key={`${d}-${i}`}
                style={{
                  opacity: clamp01(pop),
                  transform: `scale(${(0.82 + 0.18 * pop).toFixed(3)})`,
                  padding: `${9 * s}px ${20 * s}px`,
                  borderRadius: 999,
                  background: mix(colors.accent, 14),
                  border: `${Math.max(1, 1.8 * s)}px solid ${mix(colors.accent, 45)}`,
                  fontSize: T.label * s,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ color: colors.accent }}>+ </span>
                {d}
              </span>
            );
          })}
        </div>
      )}
    </Shell>
  );
};

/* ───────────────────────── EXPECTED VALUE CARD (computed math, sign-aware) ───────────────────────── */

const EVRow: React.FC<{
  i: number;
  tag: string;
  pct: number;
  mult: string;
  result: string;
  color: string;
  t: number;
  scale: number;
  colors: Colors;
}> = ({ i, tag, pct, mult, result, color, t, scale: s, colors }) => {
  const r = springOut(seg(t, 0.18 + i * 0.24, 0.42));
  const bar = outCubic(seg(t, 0.28 + i * 0.24, 0.58));
  return (
    <div
      style={{
        opacity: clamp01(r),
        transform: `translateX(${((1 - r) * -36 * s).toFixed(1)}px)`,
        marginBottom: 20 * s,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 18 * s }}>
        <span style={{ fontSize: T.body * s, fontWeight: 800, color }}>
          {tag} {pct}%
        </span>
        <span
          style={{
            fontSize: T.body * s,
            fontWeight: 700,
            color: mix(colors.text, 80),
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          × {mult}
        </span>
        <span
          style={{
            fontSize: 60 * s,
            fontWeight: 900,
            color,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.03em',
          }}
        >
          {result}
        </span>
      </div>
      <div
        style={{
          height: 10 * s,
          borderRadius: 99,
          background: mix(colors.text, 12),
          marginTop: 8 * s,
          overflow: 'hidden',
        }}
      >
        <div style={{ height: '100%', width: `${pct * bar}%`, background: color, borderRadius: 99 }} />
      </div>
    </div>
  );
};

export const EVCard: React.FC<
  MTProps & {
    winPct: number;
    upside: number;
    lossPct: number;
    downside: number;
    unit?: string;
  }
> = (p) => {
  const { t, scale: s, colors, winPct, upside, lossPct, downside, unit = '/ bet' } = p;
  const winTerm = (winPct / 100) * upside;
  const lossTerm = -(lossPct / 100) * Math.abs(downside);
  const ev = winTerm + lossTerm;
  const evCol = ev >= 0 ? SUCCESS : DANGER;
  const evProg = outCubic(seg(t, 0.95, 0.85));

  return (
    <Shell {...p} width={900}>
      <div style={{ marginBottom: 24 * s }}>
        <Chip color={colors.accent} scale={s}>
          Expected value
        </Chip>
      </div>
      <EVRow i={0} tag="Win" pct={winPct} mult={signedMoney(upside)} result={signedMoney(winTerm)} color={SUCCESS} t={t} scale={s} colors={colors} />
      <EVRow
        i={1}
        tag="Lose"
        pct={lossPct}
        mult={signedMoney(-Math.abs(downside))}
        result={signedMoney(lossTerm)}
        color={DANGER}
        t={t}
        scale={s}
        colors={colors}
      />
      <div style={{ height: Math.max(1, 2 * s), background: mix(colors.text, 18), margin: `${8 * s}px 0 ${20 * s}px` }} />
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 * s }}>
        <span style={{ fontSize: T.body * s, fontWeight: 800, color: evCol }}>
          {ev >= 0 ? 'Positive EV' : 'Negative EV'}
        </span>
        <span
          style={{
            fontSize: 104 * s,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            color: evCol,
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1,
          }}
        >
          {signedMoney(ev * evProg)}
          <span style={{ fontSize: T.label * s, fontWeight: 700, color: mix(colors.text, 72), marginLeft: 10 * s }}>
            {unit}
          </span>
        </span>
      </div>
    </Shell>
  );
};

/* ───────────────────────── STACK RANK (flex boundary divider + ranked heights) ───────────────────────── */

export const StackRankBar: React.FC<
  MTProps & { title: string; keepPct: number; keepLabel: string; cutLabel: string; total?: number }
> = (p) => {
  const { t, scale: s, colors, title, keepPct, keepLabel, cutLabel, total = 10 } = p;
  const keep = Math.max(1, Math.min(total - 1, Math.round((total * keepPct) / 100)));
  const cut = total - keep;
  const cutP = outCubic(seg(t, 0.95, 0.48));
  const H = 220 * s;

  const bar = (i: number, isCut: boolean) => {
    const rise = springOut(seg(t, 0.12 + i * 0.045, 0.38));
    const h = (1 - (i / (total - 1)) * 0.62) * H * clamp01(rise);
    return (
      <div
        key={i}
        style={{
          flex: 1,
          height: h,
          borderRadius: 10 * s,
          background: isCut ? mix(DANGER, 100 - 50 * cutP) : colors.accent,
          opacity: isCut ? 1 - 0.42 * cutP : 1,
          transform: isCut ? `translateY(${(cutP * 30 * s).toFixed(1)}px)` : 'none',
        }}
      />
    );
  };

  return (
    <Shell {...p} width={920}>
      <div style={{ fontSize: T.title * s, fontWeight: 900, letterSpacing: '-0.02em', marginBottom: 24 * s }}>
        {title}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', height: H }}>
        <div style={{ flex: keep, display: 'flex', alignItems: 'flex-end', gap: 10 * s }}>
          {Array.from({ length: keep }, (_, i) => bar(i, false))}
        </div>
        <div
          style={{
            width: Math.max(2, 5 * s),
            margin: `0 ${14 * s}px`,
            height: H * 1.1 * cutP,
            background: DANGER,
            borderRadius: 4,
            boxShadow: `0 0 ${20 * s}px ${mix(DANGER, 70)}`,
          }}
        />
        <div style={{ flex: cut, display: 'flex', alignItems: 'flex-end', gap: 10 * s }}>
          {Array.from({ length: cut }, (_, i) => bar(keep + i, true))}
        </div>
      </div>
      <div style={{ display: 'flex', marginTop: 20 * s, fontSize: T.body * s, fontWeight: 800 }}>
        <span style={{ flex: keep, color: colors.accent }}>{keepLabel}</span>
        <span style={{ flex: cut, color: DANGER, opacity: cutP, textAlign: 'right', whiteSpace: 'nowrap' }}>
          {cutLabel}
        </span>
      </div>
    </Shell>
  );
};

/* ───────────────────────── PROPORTIONAL SCALE BUBBLES (true area + borderless) ───────────────────────── */

const bubbleRadius = (v: number, max: number, rMax: number, rMin: number, mode: 'area' | 'log') =>
  Math.max(
    rMin,
    mode === 'area' ? rMax * Math.sqrt(v / max) : (rMax * Math.log10(v + 1)) / Math.log10(max + 1)
  );

export const ScaleBubbles: React.FC<
  MTProps & {
    title: string;
    mode: 'area' | 'log';
    items: { label: string; value: number; display: string }[];
  }
> = (p) => {
  const { t, scale: s, colors, title, mode, items } = p;
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <Shell {...p} width={920} borderless>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 14 * s, marginBottom: 24 * s }}>
        <span
          style={{
            fontSize: T.title * s,
            fontWeight: 900,
            textShadow: `0 ${4 * s}px ${24 * s}px rgba(0,0,0,.45)`,
          }}
        >
          {title}
        </span>
        {mode === 'log' && (
          <Chip color={colors.accent} scale={s}>
            Log scale · not literal size
          </Chip>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 52 * s }}>
        {items.map((it, i) => {
          const r = bubbleRadius(it.value, max, 200, 44, mode) * s;
          const pop = springOut(seg(t, 0.14 + i * 0.28, 0.52));
          const last = i === items.length - 1;
          return (
            <div
              key={`${it.label}-${i}`}
              style={{
                textAlign: 'center',
                transform: `scale(${(0.42 + 0.58 * pop).toFixed(3)})`,
                opacity: clamp01(pop),
              }}
            >
              <div
                style={{
                  width: r * 2,
                  height: r * 2,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: last
                    ? `radial-gradient(circle at 30% 25%, ${mix(colors.accent, 80)}, ${mix(colors.accent, 35)})`
                    : mix(colors.text, 14),
                  border: `${Math.max(2, 3.5 * s)}px solid ${last ? colors.accent : mix(colors.text, 35)}`,
                  boxShadow: last ? `0 0 ${72 * s}px ${mix(colors.accent, 50)}` : 'none',
                  fontSize: Math.max(26 * s, r * 0.38),
                  fontWeight: 900,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {it.display}
              </div>
              <div
                style={{
                  marginTop: 14 * s,
                  fontSize: T.label * s,
                  fontWeight: 800,
                  color: last ? colors.accent : mix(colors.text, 85),
                }}
              >
                {it.label}
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
};

/* ───────────────────────── ANTHOLOGY MARKER + NUMBERED RULE (editorial hero numerals) ───────────────────────── */

export const AnthologyLessonMarker: React.FC<
  MTProps & { stepNumber: number; totalSteps: number; entity: string; hook: string; tag?: string }
> = (p) => {
  const { t, scale: s, colors, stepNumber, totalSteps, entity, hook, tag = 'Lesson' } = p;
  const pct = Math.min(100, Math.round((stepNumber / Math.max(1, totalSteps)) * 100));
  const bar = outCubic(seg(t, 0.14, 0.55));
  const numStr = String(stepNumber).padStart(2, '0');

  return (
    <Shell {...p} width={920}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 28 * s }}>
        <div
          style={{
            fontSize: T.display * s,
            fontWeight: 900,
            lineHeight: 0.92,
            letterSpacing: '-0.04em',
            color: colors.accent,
            fontVariantNumeric: 'tabular-nums',
            flexShrink: 0,
          }}
        >
          {numStr}
        </div>
        <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 * s, marginBottom: 10 * s }}>
            <Chip color={colors.accent} scale={s}>
              {tag} {numStr}/{String(totalSteps).padStart(2, '0')}
            </Chip>
            <span style={{ fontSize: T.label * s, fontWeight: 800, color: mix(colors.text, 85) }}>
              {entity}
            </span>
          </div>
          <div style={{ fontSize: T.title * s, fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.02em' }}>
            {hook}
          </div>
        </div>
      </div>
      <div
        style={{
          height: 8 * s,
          borderRadius: 99,
          marginTop: 24 * s,
          background: mix(colors.text, 12),
          overflow: 'hidden',
        }}
      >
        <div style={{ height: '100%', width: `${pct * bar}%`, background: colors.accent, borderRadius: 99 }} />
      </div>
    </Shell>
  );
};

export const NumberedRuleBanner: React.FC<MTProps & { ruleTag: string; ruleTitle: string }> = (p) => {
  const { t, scale: s, colors, ruleTag, ruleTitle } = p;
  const numMatch = ruleTag.match(/\d+/);
  const heroNum = numMatch ? numMatch[0].padStart(2, '0') : '01';
  const numPop = springOut(seg(t, 0.08, 0.42));

  return (
    <Shell {...p} width={940} borderless>
      <div style={{ display: 'flex', alignItems: 'center', gap: 30 * s, textAlign: 'left' }}>
        <div
          style={{
            fontSize: 132 * s,
            fontWeight: 900,
            lineHeight: 0.9,
            letterSpacing: '-0.05em',
            color: colors.accent,
            fontVariantNumeric: 'tabular-nums',
            transform: `scale(${(0.75 + 0.25 * numPop).toFixed(3)})`,
            flexShrink: 0,
          }}
        >
          {heroNum}
        </div>
        <div style={{ borderLeft: `${Math.max(2, 5 * s)}px solid ${colors.accent}`, paddingLeft: 26 * s }}>
          <div
            style={{
              fontSize: T.micro * s,
              fontWeight: 900,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: colors.accent,
              marginBottom: 8 * s,
            }}
          >
            {ruleTag}
          </div>
          <div style={{ fontSize: T.title * s, fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.025em' }}>
            {ruleTitle}
          </div>
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── DECISION DOORS (real door SVG shapes) ───────────────────────── */

const DoorSvg: React.FC<{ locked?: boolean; color: string; scale: number }> = ({
  locked,
  color,
  scale: s,
}) => (
  <svg width={56 * s} height={68 * s} viewBox="0 0 48 58" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="32" height="50" rx="4" stroke={color} strokeWidth="3" fill={mix(color, 14)} />
    {locked ? (
      <>
        <rect x="28" y="25" width="12" height="10" rx="2" fill={color} />
        <path d="M31 25v-3a3 3 0 0 1 6 0v3" stroke={color} strokeWidth="2.4" />
      </>
    ) : (
      <path d="M18 29h14M28 24l5 5-5 5M22 24l-5 5 5 5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    )}
  </svg>
);

export const DecisionDoorContrast: React.FC<
  MTProps & { title: string; twoTitle: string; twoDesc: string; oneTitle: string; oneDesc: string }
> = (p) => {
  const { t, scale: s, colors, title, twoTitle, twoDesc, oneTitle, oneDesc } = p;
  const leftP = springOut(seg(t, 0.12, 0.42));
  const rightP = springOut(seg(t, 0.3, 0.42));

  return (
    <Shell {...p} width={980}>
      <div style={{ fontSize: T.micro * s, fontWeight: 900, letterSpacing: '0.18em', textTransform: 'uppercase', color: colors.accent, marginBottom: 22 * s }}>
        {title}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28 * s, textAlign: 'left' }}>
        <div
          style={{
            padding: 24 * s,
            borderRadius: 18 * s,
            background: mix(SUCCESS, 10),
            border: `${Math.max(1, 2 * s)}px solid ${mix(SUCCESS, 45)}`,
            opacity: clamp01(leftP),
            transform: `translateY(${((1 - leftP) * 18 * s).toFixed(1)}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 * s, marginBottom: 12 * s }}>
            <DoorSvg color={SUCCESS} scale={s} />
            <span style={{ fontSize: T.body * s, fontWeight: 900, color: SUCCESS }}>{twoTitle}</span>
          </div>
          <div style={{ fontSize: T.label * s, fontWeight: 700, lineHeight: 1.25 }}>{twoDesc}</div>
        </div>
        <div
          style={{
            padding: 24 * s,
            borderRadius: 18 * s,
            background: mix(DANGER, 10),
            border: `${Math.max(1, 2 * s)}px solid ${mix(DANGER, 45)}`,
            opacity: clamp01(rightP),
            transform: `translateY(${((1 - rightP) * 18 * s).toFixed(1)}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 * s, marginBottom: 12 * s }}>
            <DoorSvg locked color={DANGER} scale={s} />
            <span style={{ fontSize: T.body * s, fontWeight: 900, color: DANGER }}>{oneTitle}</span>
          </div>
          <div style={{ fontSize: T.label * s, fontWeight: 700, lineHeight: 1.25 }}>{oneDesc}</div>
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── ERA WAVE (connected timeline nodes) ───────────────────────── */

export const EraWaveProgression: React.FC<
  MTProps & { title: string; eras: { tag: string; name: string }[] }
> = (p) => {
  const { t, scale: s, colors, title, eras } = p;
  const line = outCubic(seg(t, 0.15, 0.8));

  return (
    <Shell {...p} width={1020} borderless>
      <div style={{ fontSize: T.micro * s, fontWeight: 900, letterSpacing: '0.18em', textTransform: 'uppercase', color: colors.accent, marginBottom: 28 * s, textAlign: 'center' }}>
        {title}
      </div>
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, eras.length)}, 1fr)`, gap: 24 * s }}>
        <div
          style={{
            position: 'absolute',
            left: '8%',
            right: '8%',
            top: 18 * s,
            height: Math.max(2, 4 * s),
            background: mix(colors.text, 20),
          }}
        >
          <div style={{ height: '100%', width: `${line * 100}%`, background: colors.accent }} />
        </div>
        {eras.map((era, i) => {
          const isLast = i === eras.length - 1;
          const pop = springOut(seg(t, 0.18 + i * 0.22, 0.4));
          return (
            <div
              key={`${era.tag}-${i}`}
              style={{
                position: 'relative',
                textAlign: 'center',
                opacity: clamp01(pop),
                transform: `translateY(${((1 - pop) * 18 * s).toFixed(1)}px)`,
              }}
            >
              <div
                style={{
                  width: 36 * s,
                  height: 36 * s,
                  borderRadius: '50%',
                  margin: `0 auto ${16 * s}px`,
                  background: isLast ? colors.accent : colors.bg,
                  border: `${Math.max(2, 4 * s)}px solid ${isLast ? colors.accent : mix(colors.text, 55)}`,
                  boxShadow: isLast ? `0 0 ${28 * s}px ${mix(colors.accent, 65)}` : 'none',
                }}
              />
              <div style={{ fontSize: T.label * s, fontWeight: 900, color: isLast ? colors.accent : mix(colors.text, 75), fontVariantNumeric: 'tabular-nums' }}>
                {era.tag}
              </div>
              <div style={{ fontSize: T.body * s, fontWeight: 900, lineHeight: 1.15, marginTop: 6 * s }}>
                {era.name}
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
};

/* ───────────────────────── DIALOGUE REWRITE (speech bubbles with tails + SVG icons) ───────────────────────── */

export const DialogueRewriteContrast: React.FC<
  MTProps & { title: string; dontSay: string; sayInstead: string }
> = (p) => {
  const { t, scale: s, colors, title, dontSay, sayInstead } = p;
  const badP = springOut(seg(t, 0.12, 0.38));
  const goodP = springOut(seg(t, 0.36, 0.4));

  return (
    <Shell {...p} width={960} borderless>
      <div style={{ fontSize: T.micro * s, fontWeight: 900, letterSpacing: '0.18em', textTransform: 'uppercase', color: colors.accent, marginBottom: 20 * s, textAlign: 'center' }}>
        {title}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28 * s, textAlign: 'left' }}>
        <div
          style={{
            position: 'relative',
            padding: 28 * s,
            borderRadius: `${24 * s}px ${24 * s}px ${24 * s}px ${4 * s}px`,
            background: mix(DANGER, 14),
            border: `${Math.max(1, 2 * s)}px solid ${mix(DANGER, 45)}`,
            opacity: clamp01(badP),
            transform: `translateY(${((1 - badP) * 16 * s).toFixed(1)}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 * s, fontSize: T.micro * s, fontWeight: 900, color: DANGER, marginBottom: 10 * s }}>
            <svg width={20 * s} height={20 * s} viewBox="0 0 24 24" fill="none" stroke={DANGER} strokeWidth="3" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
            <span>AVOID SAYING</span>
          </div>
          <div style={{ fontSize: T.body * s, fontWeight: 700, lineHeight: 1.25 }}>&ldquo;{dontSay}&rdquo;</div>
        </div>
        <div
          style={{
            position: 'relative',
            padding: 28 * s,
            borderRadius: `${24 * s}px ${24 * s}px ${4 * s}px ${24 * s}px`,
            background: mix(SUCCESS, 16),
            border: `${Math.max(1, 2.5 * s)}px solid ${SUCCESS}`,
            opacity: clamp01(goodP),
            transform: `translateY(${((1 - goodP) * 18 * s).toFixed(1)}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 * s, fontSize: T.micro * s, fontWeight: 900, color: SUCCESS, marginBottom: 10 * s }}>
            <svg width={20 * s} height={20 * s} viewBox="0 0 24 24" fill="none" stroke={SUCCESS} strokeWidth="3" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>SAY INSTEAD</span>
          </div>
          <div style={{ fontSize: T.body * s, fontWeight: 900, lineHeight: 1.25 }}>&ldquo;{sayInstead}&rdquo;</div>
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── BOOK CITATION CARD (cover tile + non-quoted takeaway) ───────────────────────── */

export const BookCitationCard: React.FC<
  MTProps & { bookTitle: string; authorMeta: string; takeaway: string }
> = (p) => {
  const { t, scale: s, colors, bookTitle, authorMeta, takeaway } = p;
  const quoteP = outCubic(seg(t, 0.22, 0.42));

  return (
    <Shell {...p} width={960}>
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 32 * s, textAlign: 'left' }}>
        <div
          style={{
            width: 140 * s,
            minHeight: 185 * s,
            borderRadius: `${8 * s}px ${18 * s}px ${18 * s}px ${8 * s}px`,
            background: `linear-gradient(145deg, ${mix(colors.accent, 34)}, ${mix(colors.accent, 12)})`,
            borderLeft: `${10 * s}px solid ${colors.accent}`,
            borderTop: `${2 * s}px solid ${mix(colors.accent, 50)}`,
            borderRight: `${2 * s}px solid ${mix(colors.accent, 50)}`,
            borderBottom: `${2 * s}px solid ${mix(colors.accent, 50)}`,
            padding: 16 * s,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 18 * s, fontWeight: 900, letterSpacing: '0.14em', color: colors.accent }}>BOOK</span>
          <span style={{ fontSize: 22 * s, fontWeight: 900, lineHeight: 1.15 }}>{bookTitle}</span>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: T.micro * s, fontWeight: 900, letterSpacing: '0.14em', textTransform: 'uppercase', color: colors.accent, marginBottom: 10 * s }}>
            {authorMeta}
          </div>
          <div
            style={{
              fontFamily: SERIF_FONT,
              fontSize: 44 * s,
              fontWeight: 700,
              lineHeight: 1.24,
              opacity: quoteP,
              transform: `translateY(${((1 - quoteP) * 14 * s).toFixed(1)}px)`,
            }}
          >
            {takeaway}
          </div>
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── UNIFIED DISPATCHER (Typed Payload + Legacy Fallback) ───────────────────────── */

export function renderUpgradedMicroTemplate(params: {
  templateId: MicroTemplateId;
  isPortrait: boolean;
  timeSeconds: number;
  durationSeconds: number;
  headline: string;
  bg: string;
  text: string;
  accent: string;
  items?: string[];
  wordTimestamps?: Array<{ word: string; start: number; end: number }>;
  beatStartSec?: number;
  stepNumber?: number;
  totalSteps?: number;
  scale?: number;
  placement?: Placement;
  payload?: MicroPayload;
}): React.ReactNode | null {
  const {
    templateId,
    isPortrait,
    timeSeconds,
    durationSeconds,
    headline,
    bg,
    text,
    accent,
    items,
    wordTimestamps,
    beatStartSec = 0,
    stepNumber = 1,
    totalSteps = 15,
    scale: userScale,
    placement,
    payload,
  } = params;

  // Normalize reference scale: 1080p ref px -> clean fit in preview (default) or Remotion composition
  const baseScale = isPortrait ? 0.24 : 0.36;
  const s = typeof userScale === 'number' && userScale > 0 && userScale !== 1 ? userScale : baseScale;
  const mt: MTProps = {
    t: Math.max(0, timeSeconds),
    dur: Math.max(1.2, durationSeconds || 3.5),
    scale: s,
    colors: { bg, text, accent },
    placement,
  };

  if (templateId === 'kinetic-phrase' || payload?.kind === 'kinetic') {
    const kText = payload?.kind === 'kinetic' ? payload.text : headline;
    const wordTimes =
      payload?.kind === 'kinetic' && payload.wordTimes
        ? payload.wordTimes
        : wordTimestamps?.map((w) => Math.max(0, w.start - beatStartSec));
    const highlights =
      payload?.kind === 'kinetic' && payload.highlight
        ? payload.highlight
        : kText
            .split(/\s+/)
            .filter((w) => /\d|\$|%|scales|focus|not|only/i.test(w))
            .slice(0, 2);
    return <KineticPhrase {...mt} text={kText} highlight={highlights} wordTimes={wordTimes} />;
  }

  switch (templateId) {
    case 'j-curve-growth-chart': {
      if (payload?.kind === 'j-curve') {
        return <JCurveChart {...mt} title={payload.title} dipLabel={payload.dipLabel} scaleLabel={payload.scaleLabel} />;
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <JCurveChart
          {...mt}
          title={parts[0] || 'The J-Curve of Scale'}
          dipLabel={parts[1] || 'Reinvestment Dip'}
          scaleLabel={parts[2] || 'Exponential Scale'}
        />
      );
    }

    case 'study-citation-stat-card': {
      if (payload?.kind === 'stat-card') {
        return (
          <StatCard
            {...mt}
            badge={payload.badge}
            source={payload.source}
            meta={payload.meta}
            stats={payload.stats}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      const source = parts.length > 1 ? parts[0] : 'Research Study';
      const rawStats =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : ['Entry-Level (22–25): -16%', 'Experienced Workers: +9%'];
      const stats: Stat[] = rawStats.map((raw, idx) => {
        const { label, value } = splitLabelValue(raw);
        const num = parseNumericValue(value) ?? (idx === 0 ? -16 : 9);
        const isPct = value.includes('%');
        const isMoney = /\$/.test(value);
        return {
          label: label || `Cohort ${idx + 1}`,
          value: num,
          suffix: isPct ? '%' : '',
          prefix: isMoney ? '$' : '',
          sign: value.startsWith('+') || value.startsWith('-'),
        };
      });
      return <StatCard {...mt} badge="RESEARCH" source={source} stats={stats} />;
    }

    case 'valuation-multiple-card': {
      if (payload?.kind === 'valuation') {
        return <ValuationCard {...mt} sde={payload.sde} multiple={payload.multiple} drivers={payload.drivers} />;
      }
      const parts = parseLegacyHeadline(headline);
      const eq = parts[0] || '';
      const sdeMatch = eq.match(/\$?\s*([\d.,]+)\s*([kmb])?\s*sde/i);
      const multMatch = eq.match(/([\d.]+)\s*x/i);
      const parsedSde = sdeMatch
        ? (parseNumericValue(`${sdeMatch[1]}${sdeMatch[2] || 'k'}`) ?? 500_000)
        : 500_000;
      const parsedMult = multMatch ? Math.max(1, Number(multMatch[1])) : 4;
      const drivers =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : ['Recurring Revenue', 'Low Owner Reliance', 'Clean Books', 'Growth'];
      return <ValuationCard {...mt} sde={parsedSde} multiple={parsedMult} drivers={drivers} />;
    }

    case 'expected-value-odds-card': {
      if (payload?.kind === 'ev') {
        return (
          <EVCard
            {...mt}
            winPct={payload.winPct}
            upside={payload.upside}
            lossPct={payload.lossPct}
            downside={payload.downside}
            unit={payload.unit}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      const winM = (parts[1] || '').match(/(\d+)\s*%.*?([+-]?\s*\$?\s*[\d.,]+[kmb]?)/i);
      const lossM = (parts[2] || '').match(/(\d+)\s*%.*?([+-]?\s*\$?\s*[\d.,]+[kmb]?)/i);
      const winPct = winM ? Number(winM[1]) : 60;
      const upside = winM ? (parseNumericValue(winM[2]) ?? 100) : 100;
      const lossPct = lossM ? Number(lossM[1]) : 40;
      const downside = lossM ? Math.abs(parseNumericValue(lossM[2]) ?? 20) : 20;
      return <EVCard {...mt} winPct={winPct} upside={upside} lossPct={lossPct} downside={downside} />;
    }

    case 'stack-rank-cutoff-bar': {
      if (payload?.kind === 'stack-rank') {
        return (
          <StackRankBar
            {...mt}
            title={payload.title}
            keepPct={payload.keepPct}
            keepLabel={payload.keepLabel}
            cutLabel={payload.cutLabel}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      const pctMatch = (parts[1] || parts[0] || '').match(/(\d{1,2})\s*%/);
      const keepPct = pctMatch ? Math.min(90, Math.max(10, Number(pctMatch[1]))) : 80;
      return (
        <StackRankBar
          {...mt}
          title={parts[0] || 'Cut Bottom 20%'}
          keepPct={keepPct}
          keepLabel={parts[1] || `Top ${keepPct}% Retained`}
          cutLabel={parts[2] || `Bottom ${100 - keepPct}% Cut`}
        />
      );
    }

    case 'proportional-scale-bubbles': {
      if (payload?.kind === 'scale-bubbles') {
        return <ScaleBubbles {...mt} title={payload.title} mode={payload.mode} items={payload.items} />;
      }
      const parts = parseLegacyHeadline(headline);
      const title = parts.length >= 3 ? parts[0] : 'Scale Contrast';
      const rawItems = parts.length >= 3 ? parts.slice(1) : [parts[0] || 'Small: $10K', parts[1] || 'Big: $1B+'];
      const parsed = rawItems.map((r, i) => {
        const { label, value } = splitLabelValue(r);
        const num = parseNumericValue(value) ?? (i === 0 ? 10_000 : 1_000_000_000);
        return { label: label || `Tier ${i + 1}`, value: Math.max(1, num), display: value || `${num}` };
      });
      const ratio = Math.max(...parsed.map((x) => x.value)) / Math.max(1, Math.min(...parsed.map((x) => x.value)));
      return <ScaleBubbles {...mt} title={title} mode={ratio > 50 ? 'log' : 'area'} items={parsed} />;
    }

    case 'anthology-lesson-marker': {
      const parts = parseLegacyHeadline(headline);
      const counterStr = parts.length >= 3 ? parts[0] : `${stepNumber}/${totalSteps}`;
      const m = counterStr.match(/(\d+)\s*\/\s*(\d+)/);
      const cur = m ? Number(m[1]) : stepNumber;
      const tot = m ? Number(m[2]) : totalSteps;
      return (
        <AnthologyLessonMarker
          {...mt}
          stepNumber={cur}
          totalSteps={tot}
          entity={parts.length >= 3 ? parts[1] : parts[0] || 'Story'}
          hook={parts.length >= 3 ? parts.slice(2).join(' · ') : parts[1] || headline}
        />
      );
    }

    case 'numbered-rule-banner': {
      const parts = parseLegacyHeadline(headline);
      return (
        <NumberedRuleBanner
          {...mt}
          ruleTag={parts.length > 1 ? parts[0] : `RULE ${String(stepNumber).padStart(2, '0')}`}
          ruleTitle={parts.length > 1 ? parts.slice(1).join(' — ') : headline}
        />
      );
    }

    case 'decision-door-contrast': {
      const parts = parseLegacyHeadline(headline);
      const two = splitLabelValue(parts[1] || 'Two-Way Door: Reversible · Move Fast');
      const one = splitLabelValue(parts[2] || 'One-Way Door: Irreversible · Slow Down');
      return (
        <DecisionDoorContrast
          {...mt}
          title={parts.length >= 3 ? parts[0] : 'Decision Speed'}
          twoTitle={two.label || 'Two-Way Door'}
          twoDesc={two.value || 'Reversible · Move Fast'}
          oneTitle={one.label || 'One-Way Door'}
          oneDesc={one.value || 'Irreversible · Slow Down'}
        />
      );
    }

    case 'era-wave-progression': {
      const parts = parseLegacyHeadline(headline);
      const rawEras = items && items.length > 0 ? items : parts.length > 1 ? parts.slice(1) : ['1995: Internet', '2008: Social Media', '2026: AI Agents'];
      const eras = rawEras.map((r, i) => {
        const { label, value } = splitLabelValue(r);
        return { tag: label || `Wave ${i + 1}`, name: value || r };
      });
      return <EraWaveProgression {...mt} title={parts.length > 1 ? parts[0] : 'Early-Mover Waves'} eras={eras} />;
    }

    case 'dialogue-rewrite-contrast': {
      const parts = parseLegacyHeadline(headline);
      return (
        <DialogueRewriteContrast
          {...mt}
          title={parts.length >= 3 ? parts[0] : 'Say This Instead'}
          dontSay={parts.length >= 3 ? parts[1] : parts[0] || 'Why did you mess this up?'}
          sayInstead={parts.length >= 3 ? parts[2] : parts[1] || 'How can we fix this together?'}
        />
      );
    }

    case 'book-citation-card': {
      const parts = parseLegacyHeadline(headline);
      return (
        <BookCitationCard
          {...mt}
          bookTitle={parts.length >= 3 ? parts[0] : parts[0] || 'Classic Book'}
          authorMeta={parts.length >= 3 ? parts[1] : 'Recommended Reading'}
          takeaway={parts.length >= 3 ? parts.slice(2).join(' — ') : parts[1] || headline}
        />
      );
    }

    default:
      return null;
  }
}
