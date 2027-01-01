'use client';

import React, { useId } from 'react';
import {
  DANGER,
  FONT,
  SERIF_FONT,
  SUCCESS,
  Shell,
  T,
  buildPath,
  clamp01,
  fmtNum,
  mix,
  outCubic,
  parseLegacyHeadline,
  parseNumericValue,
  seg,
  splitLabelValue,
  springOut,
  type MTProps,
  type Placement,
} from './foundation';
import { resolveItemRevealTimes, type WordTimestamp } from './contentExtractor';
import type { MicroPayload, MicroTemplateId } from './types';

export interface Batch2RendererProps {
  templateId: MicroTemplateId;
  isPortrait: boolean;
  isBgDark: boolean;
  timeSeconds: number;
  durationSeconds: number;
  headline: string;
  bg: string;
  text: string;
  accent: string;
  items?: string[];
  itemTimestampsSec?: number[];
  wordTimestamps?: WordTimestamp[];
  beatStartSec?: number;
  scale?: number;
  placement?: Placement;
  payload?: MicroPayload;
}

const EXIT_WINDOW = 0.35;
function exitAlpha(t: number, dur: number): number {
  if (dur <= 0.8) return 1;
  return 1 - outCubic(seg(t, Math.max(0.4, dur - EXIT_WINDOW), EXIT_WINDOW));
}

/* ───────────────────────── 13. KINETIC TYPOGRAPHY ───────────────────────── */

export const KineticTypographyBeat: React.FC<
  MTProps & {
    lines: string[];
    emphasisWords: string[];
    wordTimes?: number[];
    alignment?: 'left' | 'center';
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, lines, emphasisWords, wordTimes, alignment = 'center', isPortrait }) => {
  const exitO = exitAlpha(t, dur);
  const emphSet = new Set(emphasisWords.map((w) => w.toLowerCase().replace(/[^\w$%+-]/g, '')));
  let globalWordIdx = 0;

  return (
    <Shell
      t={t}
      dur={dur}
      scale={s}
      colors={colors}
      placement={placement}
      width={isPortrait ? 920 : 1420}
      borderless
    >
      <div
        style={{
          fontFamily: FONT,
          opacity: exitO,
          textAlign: alignment,
          display: 'flex',
          flexDirection: 'column',
          alignItems: alignment === 'left' ? 'flex-start' : 'center',
          gap: 14,
        }}
      >
        {lines.map((line, li) => {
          const words = line.trim().split(/\s+/).filter(Boolean);
          return (
            <div
              key={`${li}-${line}`}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: alignment === 'left' ? 'flex-start' : 'center',
                alignItems: 'baseline',
                columnGap: 24,
                rowGap: 8,
                lineHeight: 1.02,
              }}
            >
              {words.map((word) => {
                const idx = globalWordIdx++;
                const start = wordTimes?.[idx] ?? 0.08 + idx * 0.14;
                const p = springOut(seg(t, start, 0.38));
                const o = clamp01(seg(t, start, 0.18));
                const clean = word.toLowerCase().replace(/[^\w$%+-]/g, '');
                const isEmph = emphSet.has(clean);
                const sweep = outCubic(seg(t, start + 0.08, 0.32));

                return (
                  <span
                    key={`${idx}-${word}`}
                    style={{
                      position: 'relative',
                      display: 'inline-block',
                      fontSize: isEmph ? (isPortrait ? 84 : 112) : isPortrait ? 68 : 90,
                      fontWeight: isEmph ? 900 : li === 0 ? 300 : 800,
                      letterSpacing: isEmph ? '-0.035em' : '-0.025em',
                      color: isEmph ? colors.accent : colors.text,
                      opacity: o,
                      transform: `translateY(${(1 - p) * 34}px) scale(${0.88 + 0.12 * p}) skewY(${(1 - p) * -3}deg)`,
                      transformOrigin: 'center bottom',
                    }}
                  >
                    {word}
                    {isEmph && (
                      <span
                        aria-hidden
                        style={{
                          position: 'absolute',
                          left: -6,
                          right: -6,
                          bottom: -4,
                          height: 8,
                          borderRadius: 99,
                          background: colors.accent,
                          transform: `scaleX(${sweep})`,
                          transformOrigin: 'left center',
                          opacity: 0.9,
                        }}
                      />
                    )}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </Shell>
  );
};

/* ───────────────────────── 14. ANIMATED NUMBER COUNTER ───────────────────────── */

export const AnimatedNumberCounterBeat: React.FC<
  MTProps & {
    title: string;
    value: number;
    prefix?: string;
    suffix?: string;
    duration?: number;
    decimals?: number;
    subtitle?: string;
    delta?: string;
    accentOverride?: string;
  }
> = ({
  t,
  dur,
  scale: s,
  colors,
  placement,
  title,
  value,
  prefix = '',
  suffix = '',
  duration = 2.0,
  decimals = 0,
  subtitle,
  delta,
  accentOverride,
}) => {
  const gid = useId().replace(/:/g, '');
  const accent = accentOverride || colors.accent;
  const countDur = Math.max(0.6, Math.min(dur - 0.3, duration));
  const countP = outCubic(seg(t, 0.14, countDur));
  const current = value * countP;
  const settled = clamp01(seg(t, 0.14 + countDur - 0.1, 0.25));
  const pulse = 1 + Math.sin(settled * Math.PI) * 0.045;
  const ringP = outCubic(seg(t, 0.1, countDur));
  const exitO = exitAlpha(t, dur);
  const titleO = outCubic(seg(t, 0.02, 0.32));
  const subO = outCubic(seg(t, 0.45, 0.4));

  const circ = 2 * Math.PI * 104;

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={1180} borderless>
      <div
        style={{
          fontFamily: FONT,
          opacity: exitO,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          position: 'relative',
        }}
      >
        {/* Subtle Precision Arc Ring Behind Number */}
        <svg
          width={240}
          height={240}
          viewBox="0 0 240 240"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -48%)',
            pointerEvents: 'none',
            opacity: 0.24,
          }}
        >
          <defs>
            <linearGradient id={`${gid}-ring`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
              <stop offset="100%" stopColor={colors.text} stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <circle cx="120" cy="120" r="104" fill="none" stroke={mix(colors.text, 12)} strokeWidth="6" />
          <circle
            cx="120"
            cy="120"
            r="104"
            fill="none"
            stroke={`url(#${gid}-ring)`}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - ringP)}
            transform="rotate(-90 120 120)"
          />
        </svg>

        <div
          style={{
            fontSize: T.label,
            fontWeight: 800,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: accent,
            opacity: titleO,
            transform: `translateY(${(1 - titleO) * 14}px)`,
            marginBottom: 14,
          }}
        >
          {title}
        </div>

        <div
          style={{
            fontSize: T.hero,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            lineHeight: 0.95,
            color: colors.text,
            fontVariantNumeric: 'tabular-nums',
            transform: `scale(${pulse})`,
          }}
        >
          {fmtNum(current, { decimals, prefix, suffix })}
        </div>

        <div
          style={{
            marginTop: 22,
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            opacity: subO,
            transform: `translateY(${(1 - subO) * 12}px)`,
          }}
        >
          <span
            style={{
              width: 56 * subO,
              height: 3,
              borderRadius: 99,
              background: accent,
              display: 'inline-block',
            }}
          />
          {subtitle && (
            <span style={{ fontSize: T.body * 0.85, fontWeight: 600, color: mix(colors.text, 78) }}>
              {subtitle}
            </span>
          )}
          {delta && (
            <span
              style={{
                fontSize: T.label,
                fontWeight: 800,
                color: SUCCESS,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {delta}
            </span>
          )}
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 15. TIMELINE JOURNEY ───────────────────────── */

export const TimelineJourneyBeat: React.FC<
  MTProps & {
    title: string;
    milestones: Array<{ date: string; label: string; detail?: string; highlight?: boolean }>;
    orientation?: 'auto' | 'horizontal' | 'vertical';
    isPortrait: boolean;
    revealTimes?: number[];
  }
> = ({ t, dur, scale: s, colors, placement, title, milestones, orientation = 'auto', isPortrait, revealTimes }) => {
  const gid = useId().replace(/:/g, '');
  const useVertical = orientation === 'vertical' || (orientation === 'auto' && isPortrait);
  const exitO = exitAlpha(t, dur);
  const list = milestones.slice(0, 5);
  const count = Math.max(1, list.length);
  const spineDraw = outCubic(seg(t, 0.18, 1.25));

  if (useVertical) {
    const h = 110 + count * 170;
    return (
      <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={880} borderless>
        <div style={{ fontFamily: FONT, opacity: exitO }}>
          <div
            style={{
              fontSize: T.label,
              fontWeight: 800,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: colors.accent,
              marginBottom: 24,
              opacity: outCubic(seg(t, 0.02, 0.3)),
            }}
          >
            {title}
          </div>
          <svg viewBox={`0 0 820 ${h}`} style={{ width: '100%', overflow: 'visible' }}>
            <defs>
              <linearGradient id={`${gid}-vspine`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={mix(colors.text, 35)} />
                <stop offset="100%" stopColor={colors.accent} />
              </linearGradient>
            </defs>
            <line
              x1={190}
              y1={40}
              x2={190}
              y2={40 + (count - 1) * 165 * spineDraw}
              stroke={`url(#${gid}-vspine)`}
              strokeWidth={5}
              strokeLinecap="round"
            />
            {list.map((m, i) => {
              const start = revealTimes?.[i] ?? 0.25 + i * 0.32;
              const p = springOut(seg(t, start, 0.38));
              const o = clamp01(seg(t, start, 0.22));
              const cy = 40 + i * 165;
              const isHi = m.highlight || i === count - 1;
              return (
                <g key={`${i}-${m.date}`} opacity={o}>
                  <text
                    x={155}
                    y={cy + 9}
                    textAnchor="end"
                    fontSize={28}
                    fontWeight={800}
                    fill={isHi ? colors.accent : mix(colors.text, 70)}
                    fontFamily={FONT}
                  >
                    {m.date}
                  </text>
                  <circle
                    cx={190}
                    cy={cy}
                    r={isHi ? 16 * p : 12 * p}
                    fill={isHi ? colors.accent : colors.text}
                    stroke={colors.bg === 'transparent' ? '#09090B' : colors.bg}
                    strokeWidth={4}
                  />
                  <g transform={`translate(${230 + (1 - p) * 24} ${cy})`}>
                    <text y={6} fontSize={38} fontWeight={800} fill={colors.text} fontFamily={FONT}>
                      {m.label}
                    </text>
                    {m.detail && (
                      <text y={44} fontSize={26} fontWeight={500} fill={mix(colors.text, 68)} fontFamily={FONT}>
                        {m.detail}
                      </text>
                    )}
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      </Shell>
    );
  }

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={1460} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        <div
          style={{
            fontSize: T.title * 0.88,
            fontWeight: 900,
            letterSpacing: '-0.025em',
            color: colors.text,
            marginBottom: 44,
            textAlign: 'center',
            opacity: outCubic(seg(t, 0.02, 0.3)),
          }}
        >
          {title}
        </div>
        <svg viewBox="0 0 1380 410" style={{ width: '100%', overflow: 'visible' }}>
          <defs>
            <linearGradient id={`${gid}-hspine`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={mix(colors.text, 35)} />
              <stop offset="100%" stopColor={colors.accent} />
            </linearGradient>
          </defs>
          <line x1={120} y1={205} x2={1260} y2={205} stroke={mix(colors.text, 16)} strokeWidth={4} strokeLinecap="round" />
          <line
            x1={120}
            y1={205}
            x2={120 + 1140 * spineDraw}
            y2={205}
            stroke={`url(#${gid}-hspine)`}
            strokeWidth={6}
            strokeLinecap="round"
          />
          {list.map((m, i) => {
            const x = count === 1 ? 690 : 140 + (i / (count - 1)) * 1100;
            const above = i % 2 === 0;
            const start = revealTimes?.[i] ?? 0.24 + i * 0.32;
            const p = springOut(seg(t, start, 0.4));
            const o = clamp01(seg(t, start, 0.22));
            const isHi = m.highlight || i === count - 1;
            const stemY = above ? 148 : 262;
            return (
              <g key={`${i}-${m.date}`} opacity={o}>
                <line
                  x1={x}
                  y1={205}
                  x2={x}
                  y2={205 + (stemY - 205) * p}
                  stroke={isHi ? colors.accent : mix(colors.text, 40)}
                  strokeWidth={3}
                />
                {isHi && (
                  <circle cx={x} cy={205} r={26 * p} fill={mix(colors.accent, 22)} />
                )}
                <circle
                  cx={x}
                  cy={205}
                  r={(isHi ? 15 : 11) * p}
                  fill={isHi ? colors.accent : colors.text}
                />
                <g transform={`translate(${x} ${above ? 120 - (1 - p) * 16 : 302 + (1 - p) * 16})`}>
                  <text
                    textAnchor="middle"
                    y={above ? -42 : 0}
                    fontSize={26}
                    fontWeight={800}
                    fill={colors.accent}
                    fontFamily={FONT}
                  >
                    {m.date}
                  </text>
                  <text
                    textAnchor="middle"
                    y={above ? -4 : 38}
                    fontSize={34}
                    fontWeight={800}
                    fill={colors.text}
                    fontFamily={FONT}
                  >
                    {m.label}
                  </text>
                  {m.detail && (
                    <text
                      textAnchor="middle"
                      y={above ? 28 : 70}
                      fontSize={23}
                      fontWeight={500}
                      fill={mix(colors.text, 66)}
                      fontFamily={FONT}
                    >
                      {m.detail}
                    </text>
                  )}
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 16. PROCESS FLOW DIAGRAM ───────────────────────── */

export const ProcessFlowDiagramBeat: React.FC<
  MTProps & {
    title: string;
    steps: Array<{ id: string; label: string; sub?: string; branchLabel?: string }>;
    isPortrait: boolean;
    revealTimes?: number[];
  }
> = ({ t, dur, scale: s, colors, placement, title, steps, isPortrait, revealTimes }) => {
  const gid = useId().replace(/:/g, '');
  const exitO = exitAlpha(t, dur);
  const list = steps.slice(0, 4);
  const count = Math.max(2, list.length);

  if (isPortrait) {
    return (
      <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={860} borderless>
        <div style={{ fontFamily: FONT, opacity: exitO }}>
          <div style={{ fontSize: T.label, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: colors.accent, marginBottom: 24 }}>
            {title}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {list.map((st, i) => {
              const start = revealTimes?.[i] ?? 0.16 + i * 0.32;
              const p = springOut(seg(t, start, 0.36));
              const o = clamp01(seg(t, start, 0.2));
              const arrowDraw = outCubic(seg(t, start + 0.14, 0.26));
              return (
                <React.Fragment key={st.id}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 24,
                      opacity: o,
                      transform: `translateX(${(1 - p) * -28}px)`,
                      borderLeft: `5px solid ${i === count - 1 ? SUCCESS : colors.accent}`,
                      paddingLeft: 24,
                    }}
                  >
                    <span style={{ fontSize: T.title, fontWeight: 900, color: mix(colors.text, 35), fontVariantNumeric: 'tabular-nums' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div style={{ fontSize: T.title * 0.82, fontWeight: 800, color: colors.text }}>{st.label}</div>
                      {st.sub && <div style={{ fontSize: T.label, color: mix(colors.text, 66) }}>{st.sub}</div>}
                    </div>
                  </div>
                  {i < count - 1 && (
                    <svg width={60} height={38} viewBox="0 0 60 38" style={{ marginLeft: 32 }}>
                      <path
                        d="M 20 2 L 20 32 M 12 24 L 20 34 L 28 24"
                        fill="none"
                        stroke={colors.accent}
                        strokeWidth={4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={60}
                        strokeDashoffset={60 * (1 - arrowDraw)}
                      />
                    </svg>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </Shell>
    );
  }

  const nodeW = count <= 3 ? 320 : 250;
  const span = 1280;
  const stepGap = (span - nodeW * count) / Math.max(1, count - 1);

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={1460} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        <div style={{ fontSize: T.title * 0.86, fontWeight: 900, letterSpacing: '-0.025em', color: colors.text, marginBottom: 44, textAlign: 'center', opacity: outCubic(seg(t, 0.02, 0.3)) }}>
          {title}
        </div>
        <svg viewBox="0 0 1380 340" style={{ width: '100%', overflow: 'visible' }}>
          <defs>
            <marker id={`${gid}-arr`} viewBox="0 0 12 12" refX="9" refY="6" markerWidth="10" markerHeight="10" orient="auto">
              <path d="M 1 2 L 10 6 L 1 10 z" fill={colors.accent} />
            </marker>
          </defs>
          {list.map((st, i) => {
            const x = 50 + i * (nodeW + stepGap);
            const start = revealTimes?.[i] ?? 0.16 + i * 0.32;
            const p = springOut(seg(t, start, 0.38));
            const o = clamp01(seg(t, start, 0.22));
            const nextX = 50 + (i + 1) * (nodeW + stepGap);
            const arrowP = outCubic(seg(t, start + 0.18, 0.3));
            const isLast = i === count - 1;
            const pathLen = Math.max(40, nextX - (x + nodeW) - 18);

            return (
              <g key={st.id}>
                <g opacity={o} transform={`translate(${x} ${120 + (1 - p) * 20})`}>
                  <text fontSize={26} fontWeight={900} fill={isLast ? SUCCESS : colors.accent} fontFamily={FONT} y={-24}>
                    {String(i + 1).padStart(2, '0')}
                  </text>
                  <line x1={0} y1={-6} x2={nodeW} y2={-6} stroke={isLast ? SUCCESS : colors.accent} strokeWidth={5} strokeLinecap="round" />
                  <text fontSize={36} fontWeight={800} fill={colors.text} fontFamily={FONT} y={46}>
                    {st.label}
                  </text>
                  {st.sub && (
                    <text fontSize={24} fontWeight={500} fill={mix(colors.text, 68)} fontFamily={FONT} y={84}>
                      {st.sub}
                    </text>
                  )}
                </g>

                {i < count - 1 && (
                  <g opacity={clamp01(arrowP * 2)}>
                    <path
                      d={`M ${x + nodeW + 14} 145 C ${x + nodeW + 14 + pathLen * 0.4} 145, ${nextX - 18 - pathLen * 0.4} 145, ${nextX - 18} 145`}
                      fill="none"
                      stroke={colors.accent}
                      strokeWidth={4}
                      strokeDasharray={pathLen + 20}
                      strokeDashoffset={(pathLen + 20) * (1 - arrowP)}
                      markerEnd={arrowP > 0.85 ? `url(#${gid}-arr)` : undefined}
                    />
                    {st.branchLabel && (
                      <text
                        x={(x + nodeW + nextX) / 2}
                        y={128}
                        textAnchor="middle"
                        fontSize={20}
                        fontWeight={700}
                        fill={mix(colors.text, 68)}
                        fontFamily={FONT}
                      >
                        {st.branchLabel}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 17. BEFORE / AFTER TRANSFORMATION ───────────────────────── */

export const BeforeAfterTransformationBeat: React.FC<
  MTProps & {
    title?: string;
    beforeLabel: string;
    beforeValue: string;
    beforeDetail?: string;
    afterLabel: string;
    afterValue: string;
    afterDetail?: string;
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, title, beforeLabel, beforeValue, beforeDetail, afterLabel, afterValue, afterDetail, isPortrait }) => {
  const exitO = exitAlpha(t, dur);
  const beforeO = outCubic(seg(t, 0.08, 0.35));
  const wipe = outCubic(seg(t, 0.65, 0.7));
  const afterP = springOut(seg(t, 0.85, 0.42));

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 900 : 1400} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        {title && (
          <div style={{ fontSize: T.label, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: colors.accent, textAlign: 'center', marginBottom: 28 }}>
            {title}
          </div>
        )}
        <div
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : '1fr 1fr',
            gap: isPortrait ? 36 : 72,
            alignItems: 'center',
          }}
        >
          {/* BEFORE */}
          <div style={{ opacity: beforeO * (1 - wipe * 0.25), textAlign: isPortrait ? 'center' : 'right', paddingRight: isPortrait ? 0 : 12 }}>
            <div style={{ fontSize: T.label, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: DANGER }}>
              {beforeLabel}
            </div>
            <div style={{ position: 'relative', display: 'inline-block', marginTop: 10 }}>
              <span style={{ fontSize: isPortrait ? 86 : 112, fontWeight: 900, letterSpacing: '-0.03em', color: mix(colors.text, 55), fontVariantNumeric: 'tabular-nums' }}>
                {beforeValue}
              </span>
              <span
                style={{
                  position: 'absolute',
                  left: -8,
                  right: -8,
                  top: '52%',
                  height: 7,
                  background: DANGER,
                  borderRadius: 99,
                  transform: `scaleX(${wipe}) rotate(-4deg)`,
                  transformOrigin: 'left center',
                }}
              />
            </div>
            {beforeDetail && (
              <div style={{ marginTop: 8, fontSize: T.label, color: mix(colors.text, 62), fontWeight: 600 }}>
                {beforeDetail}
              </div>
            )}
          </div>

          {/* Animated Wipe Divider */}
          {!isPortrait && (
            <div
              aria-hidden
              style={{
                position: 'absolute',
                left: '50%',
                top: 0,
                bottom: 0,
                width: 4,
                transform: `translateX(-50%) scaleY(${wipe})`,
                background: `linear-gradient(180deg, transparent, ${colors.accent}, transparent)`,
              }}
            />
          )}

          {/* AFTER */}
          <div
            style={{
              opacity: clamp01(seg(t, 0.78, 0.3)),
              transform: `translateY(${(1 - afterP) * 28}px) scale(${0.92 + 0.08 * afterP})`,
              textAlign: isPortrait ? 'center' : 'left',
              paddingLeft: isPortrait ? 0 : 12,
            }}
          >
            <div style={{ fontSize: T.label, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: SUCCESS }}>
              {afterLabel}
            </div>
            <div style={{ marginTop: 10, fontSize: isPortrait ? 98 : 126, fontWeight: 900, letterSpacing: '-0.04em', color: colors.text, fontVariantNumeric: 'tabular-nums', lineHeight: 0.96 }}>
              {afterValue}
            </div>
            {afterDetail && (
              <div style={{ marginTop: 10, fontSize: T.body * 0.85, color: SUCCESS, fontWeight: 700 }}>
                {afterDetail}
              </div>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 18. ANIMATED BAR CHART ───────────────────────── */

export const AnimatedBarChartBeat: React.FC<
  MTProps & {
    title: string;
    orientation?: 'vertical' | 'horizontal';
    unit?: string;
    seriesNames?: [string, string];
    bars: Array<{ label: string; value: number; secondaryValue?: number; highlight?: boolean }>;
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, title, orientation = 'vertical', unit = '', seriesNames, bars, isPortrait }) => {
  const gid = useId().replace(/:/g, '');
  const exitO = exitAlpha(t, dur);
  const list = bars.slice(0, 6);
  const maxVal = Math.max(1, ...list.flatMap((b) => [b.value, b.secondaryValue ?? 0]));
  const hasSecond = list.some((b) => typeof b.secondaryValue === 'number');
  const useHorizontal = orientation === 'horizontal' || isPortrait;

  if (useHorizontal) {
    return (
      <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 880 : 1280} borderless>
        <div style={{ fontFamily: FONT, opacity: exitO }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 28 }}>
            <div style={{ fontSize: T.title * 0.88, fontWeight: 900, color: colors.text }}>{title}</div>
            {seriesNames && hasSecond && (
              <div style={{ display: 'flex', gap: 18, fontSize: 22, fontWeight: 700, color: mix(colors.text, 75) }}>
                <span style={{ color: colors.accent }}>● {seriesNames[0]}</span>
                <span style={{ color: mix(colors.text, 55) }}>● {seriesNames[1]}</span>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {list.map((b, i) => {
              const p = outCubic(seg(t, 0.14 + i * 0.14, 0.72));
              const pct = (b.value / maxVal) * 100 * p;
              const pct2 = typeof b.secondaryValue === 'number' ? (b.secondaryValue / maxVal) * 100 * p : 0;
              return (
                <div key={`${i}-${b.label}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: T.label, fontWeight: 700, color: colors.text }}>{b.label}</span>
                    <span style={{ fontSize: T.label, fontWeight: 900, color: b.highlight ? colors.accent : colors.text, fontVariantNumeric: 'tabular-nums' }}>
                      {Math.round(b.value * p)}
                      {unit}
                    </span>
                  </div>
                  <div style={{ height: hasSecond ? 18 : 26, borderRadius: 99, background: mix(colors.text, 10), overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 99,
                        background: b.highlight ? colors.accent : mix(colors.text, 78),
                      }}
                    />
                  </div>
                  {hasSecond && typeof b.secondaryValue === 'number' && (
                    <div style={{ height: 14, borderRadius: 99, background: mix(colors.text, 8), overflow: 'hidden', marginTop: 6 }}>
                      <div style={{ width: `${pct2}%`, height: '100%', borderRadius: 99, background: mix(colors.text, 38) }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Shell>
    );
  }

  const W = 1280;
  const H = 430;
  const base = 365;
  const chartH = 290;
  const slotW = (W - 120) / Math.max(1, list.length);

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={1380} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 24 }}>
          <div style={{ fontSize: T.title * 0.9, fontWeight: 900, letterSpacing: '-0.025em', color: colors.text }}>{title}</div>
          {seriesNames && hasSecond && (
            <div style={{ display: 'flex', gap: 22, fontSize: 24, fontWeight: 700 }}>
              <span style={{ color: colors.accent }}>■ {seriesNames[0]}</span>
              <span style={{ color: mix(colors.text, 55) }}>■ {seriesNames[1]}</span>
            </div>
          )}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', overflow: 'visible' }}>
          <defs>
            <linearGradient id={`${gid}-bar`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.accent} />
              <stop offset="100%" stopColor={mix(colors.accent, 45)} />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75, 1].map((g) => (
            <line key={g} x1={60} y1={base - chartH * g} x2={W - 60} y2={base - chartH * g} stroke={mix(colors.text, 10)} strokeWidth={2} strokeDasharray="6 8" />
          ))}
          <line x1={60} y1={base} x2={W - 60} y2={base} stroke={mix(colors.text, 30)} strokeWidth={3} />
          {list.map((b, i) => {
            const p = outCubic(seg(t, 0.14 + i * 0.14, 0.75));
            const cx = 60 + slotW * i + slotW / 2;
            const bw = hasSecond ? Math.min(64, slotW * 0.34) : Math.min(92, slotW * 0.55);
            const h1 = (b.value / maxVal) * chartH * p;
            const h2 = typeof b.secondaryValue === 'number' ? (b.secondaryValue / maxVal) * chartH * p : 0;

            return (
              <g key={`${i}-${b.label}`}>
                <rect
                  x={hasSecond ? cx - bw - 4 : cx - bw / 2}
                  y={base - h1}
                  width={bw}
                  height={h1}
                  rx={10}
                  fill={b.highlight ? `url(#${gid}-bar)` : mix(colors.text, 78)}
                />
                <text
                  x={hasSecond ? cx - bw / 2 - 4 : cx}
                  y={base - h1 - 14}
                  textAnchor="middle"
                  fontSize={28}
                  fontWeight={900}
                  fill={b.highlight ? colors.accent : colors.text}
                  fontFamily={FONT}
                >
                  {Math.round(b.value * p)}
                  {unit}
                </text>
                {hasSecond && typeof b.secondaryValue === 'number' && (
                  <>
                    <rect x={cx + 4} y={base - h2} width={bw} height={h2} rx={10} fill={mix(colors.text, 32)} />
                    <text x={cx + 4 + bw / 2} y={base - h2 - 14} textAnchor="middle" fontSize={24} fontWeight={700} fill={mix(colors.text, 68)} fontFamily={FONT}>
                      {Math.round(b.secondaryValue * p)}
                      {unit}
                    </text>
                  </>
                )}
                <text x={cx} y={base + 38} textAnchor="middle" fontSize={26} fontWeight={700} fill={mix(colors.text, 80)} fontFamily={FONT}>
                  {b.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 19. DONUT / PIE CHART ───────────────────────── */

export const DonutPieChartBeat: React.FC<
  MTProps & {
    title: string;
    centerValue: string;
    centerLabel: string;
    segments: Array<{ label: string; percentage: number; color?: string }>;
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, title, centerValue, centerLabel, segments, isPortrait }) => {
  const exitO = exitAlpha(t, dur);
  const sweep = outCubic(seg(t, 0.14, 1.05));
  const R = 135;
  const C = 2 * Math.PI * R;
  const palette = [colors.accent, SUCCESS, '#38BDF8', '#A78BFA', '#F43F5E'];
  const total = Math.max(1, segments.reduce((acc, item) => acc + item.percentage, 0));

  const slices = segments.slice(0, 5).reduce<Array<{ label: string; percentage: number; color: string; startFrac: number; frac: number }>>(
    (acc, segItem, i) => {
      const prevEnd = acc.length > 0 ? acc[acc.length - 1].startFrac + acc[acc.length - 1].frac : 0;
      const frac = segItem.percentage / total;
      acc.push({
        label: segItem.label,
        percentage: segItem.percentage,
        color: segItem.color || palette[i % palette.length],
        startFrac: prevEnd,
        frac,
      });
      return acc;
    },
    []
  );

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 880 : 1260} borderless>
      <div
        style={{
          fontFamily: FONT,
          opacity: exitO,
          display: 'flex',
          flexDirection: isPortrait ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isPortrait ? 34 : 68,
        }}
      >
        <div style={{ position: 'relative', width: 340, height: 340, flexShrink: 0 }}>
          <svg viewBox="0 0 340 340" style={{ width: '100%', height: '100%' }}>
            <circle cx={170} cy={170} r={R} fill="none" stroke={mix(colors.text, 10)} strokeWidth={38} />
            {slices.map((sl, i) => {
              const drawn = clamp01((sweep - sl.startFrac) / Math.max(0.05, sl.frac));
              const len = C * sl.frac * drawn;
              return (
                <circle
                  key={`${i}-${sl.label}`}
                  cx={170}
                  cy={170}
                  r={R}
                  fill="none"
                  stroke={sl.color}
                  strokeWidth={38}
                  strokeDasharray={`${Math.max(0, len - 4)} ${C}`}
                  strokeDashoffset={-C * sl.startFrac}
                  transform="rotate(-90 170 170)"
                />
              );
            })}
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <span style={{ fontSize: 64, fontWeight: 900, letterSpacing: '-0.03em', color: colors.text, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
              {centerValue}
            </span>
            <span style={{ marginTop: 6, fontSize: 22, fontWeight: 700, color: mix(colors.text, 66), textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {centerLabel}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: isPortrait ? '100%' : 440 }}>
          <div style={{ fontSize: T.title * 0.88, fontWeight: 900, letterSpacing: '-0.02em', color: colors.text, marginBottom: 4 }}>
            {title}
          </div>
          {slices.map((sl, i) => {
            const o = outCubic(seg(t, 0.3 + i * 0.16, 0.34));
            return (
              <div key={`${i}-${sl.label}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, opacity: o, transform: `translateX(${(1 - o) * 20}px)` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ width: 16, height: 16, borderRadius: 4, background: sl.color, display: 'inline-block' }} />
                  <span style={{ fontSize: T.body * 0.84, fontWeight: 700, color: colors.text }}>{sl.label}</span>
                </div>
                <span style={{ fontSize: T.body * 0.88, fontWeight: 900, color: sl.color, fontVariantNumeric: 'tabular-nums' }}>
                  {sl.percentage}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 20. FUNNEL VISUALIZATION ───────────────────────── */

export const FunnelVisualizationBeat: React.FC<
  MTProps & {
    title: string;
    stages: Array<{ label: string; countDisplay: string; percentage: number; dropOffPct?: number }>;
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, title, stages, isPortrait }) => {
  const exitO = exitAlpha(t, dur);
  const list = stages.slice(0, 5);
  const stageH = 92;
  const gap = 14;
  const maxW = isPortrait ? 620 : 780;
  const totalH = list.length * (stageH + gap);

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 900 : 1320} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        <div style={{ fontSize: T.title * 0.88, fontWeight: 900, letterSpacing: '-0.025em', color: colors.text, marginBottom: 28, textAlign: 'center' }}>
          {title}
        </div>
        <svg viewBox={`0 0 ${isPortrait ? 860 : 1220} ${totalH + 20}`} style={{ width: '100%', overflow: 'visible' }}>
          {list.map((st, i) => {
            const p = outCubic(seg(t, 0.14 + i * 0.22, 0.45));
            const topW = maxW * Math.max(0.28, st.percentage / 100);
            const nextPct = list[i + 1]?.percentage ?? Math.max(14, st.percentage * 0.65);
            const botW = maxW * Math.max(0.22, nextPct / 100);
            const cx = isPortrait ? 330 : 450;
            const y = i * (stageH + gap);
            const curTop = topW * p;
            const curBot = botW * p;
            const fill = i === list.length - 1 ? SUCCESS : mix(colors.accent, 88 - i * 16);

            return (
              <g key={`${i}-${st.label}`} opacity={clamp01(p * 1.4)}>
                <polygon
                  points={`${cx - curTop / 2},${y} ${cx + curTop / 2},${y} ${cx + curBot / 2},${y + stageH} ${cx - curBot / 2},${y + stageH}`}
                  fill={fill}
                  rx={8}
                />
                <text x={cx} y={y + 42} textAnchor="middle" fontSize={28} fontWeight={900} fill="#FFFFFF" fontFamily={FONT}>
                  {st.label}
                </text>
                <text x={cx} y={y + 72} textAnchor="middle" fontSize={23} fontWeight={700} fill="rgba(255,255,255,0.9)" fontFamily={FONT}>
                  {st.countDisplay} ({st.percentage}%)
                </text>
                {typeof st.dropOffPct === 'number' && (
                  <g>
                    <line x1={cx + curTop / 2 + 16} y1={y + stageH / 2} x2={cx + maxW / 2 + 44} y2={y + stageH / 2} stroke={mix(colors.text, 30)} strokeWidth={2} strokeDasharray="4 4" />
                    <text x={cx + maxW / 2 + 56} y={y + stageH / 2 + 8} fontSize={25} fontWeight={800} fill={DANGER} fontFamily={FONT}>
                      −{st.dropOffPct}% drop
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 21. PYRAMID HIERARCHY ───────────────────────── */

export const PyramidHierarchyBeat: React.FC<
  MTProps & {
    title: string;
    levels: Array<{ label: string; detail?: string; active?: boolean }>;
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, title, levels, isPortrait }) => {
  const exitO = exitAlpha(t, dur);
  const list = levels.slice(0, 5);
  const count = Math.max(2, list.length);
  const rowH = 92;
  const gap = 12;
  const maxW = isPortrait ? 640 : 720;
  const totalH = count * (rowH + gap);

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 900 : 1340} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        <div style={{ fontSize: T.title * 0.88, fontWeight: 900, letterSpacing: '-0.025em', color: colors.text, marginBottom: 28, textAlign: 'center' }}>
          {title}
        </div>
        <svg viewBox={`0 0 ${isPortrait ? 860 : 1240} ${totalH + 20}`} style={{ width: '100%', overflow: 'visible' }}>
          {list.map((lv, i) => {
            // Reveal bottom-to-top
            const order = count - 1 - i;
            const p = springOut(seg(t, 0.14 + order * 0.24, 0.4));
            const o = clamp01(seg(t, 0.14 + order * 0.24, 0.22));
            const topFrac = i === 0 ? 0.08 : i / count;
            const botFrac = (i + 1) / count;
            const topW = maxW * topFrac;
            const botW = maxW * botFrac;
            const cx = isPortrait ? 430 : 400;
            const y = i * (rowH + gap);
            const isActive = lv.active || i === 0;
            const fill = isActive ? colors.accent : mix(colors.text, 16 + i * 7);

            return (
              <g key={`${i}-${lv.label}`} opacity={o} transform={`translate(0 ${(1 - p) * 18})`}>
                <polygon
                  points={`${cx - topW / 2},${y} ${cx + topW / 2},${y} ${cx + botW / 2},${y + rowH} ${cx - botW / 2},${y + rowH}`}
                  fill={fill}
                  stroke={isActive ? colors.accent : mix(colors.text, 28)}
                  strokeWidth={2}
                />
                {!isPortrait && (
                  <g>
                    <line x1={cx + botW / 2 + 18} y1={y + rowH / 2} x2={cx + maxW / 2 + 48} y2={y + rowH / 2} stroke={isActive ? colors.accent : mix(colors.text, 30)} strokeWidth={2.5} />
                    <text x={cx + maxW / 2 + 64} y={y + rowH / 2 - 2} fontSize={32} fontWeight={isActive ? 900 : 700} fill={isActive ? colors.accent : colors.text} fontFamily={FONT}>
                      {lv.label}
                    </text>
                    {lv.detail && (
                      <text x={cx + maxW / 2 + 64} y={y + rowH / 2 + 30} fontSize={23} fontWeight={500} fill={mix(colors.text, 66)} fontFamily={FONT}>
                        {lv.detail}
                      </text>
                    )}
                  </g>
                )}
                {isPortrait && (
                  <text x={cx} y={y + rowH / 2 + 10} textAnchor="middle" fontSize={28} fontWeight={800} fill={isActive ? '#FFFFFF' : colors.text} fontFamily={FONT}>
                    {lv.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 22. CINEMATIC QUOTE HIGHLIGHT ───────────────────────── */

export const CinematicQuoteHighlightBeat: React.FC<
  MTProps & {
    quote: string;
    author: string;
    role?: string;
    emphasisPhrase?: string;
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, quote, author, role, emphasisPhrase, isPortrait }) => {
  const exitO = exitAlpha(t, dur);
  const markP = springOut(seg(t, 0.05, 0.4));
  const quoteP = outCubic(seg(t, 0.14, 0.55));
  const ruleP = outCubic(seg(t, 0.45, 0.36));
  const authorO = outCubic(seg(t, 0.55, 0.38));

  const renderQuote = () => {
    if (!emphasisPhrase) return quote;
    const idx = quote.toLowerCase().indexOf(emphasisPhrase.toLowerCase());
    if (idx === -1) return quote;
    const before = quote.slice(0, idx);
    const match = quote.slice(idx, idx + emphasisPhrase.length);
    const after = quote.slice(idx + emphasisPhrase.length);
    return (
      <>
        {before}
        <span style={{ color: colors.accent, fontStyle: 'italic' }}>{match}</span>
        {after}
      </>
    );
  };

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 900 : 1340} borderless>
      <div style={{ opacity: exitO, position: 'relative', paddingLeft: isPortrait ? 0 : 28 }}>
        {/* Sculpted SVG Opening Quote Glyph */}
        <svg
          width={96}
          height={76}
          viewBox="0 0 96 76"
          style={{
            marginBottom: 16,
            opacity: clamp01(markP) * 0.9,
            transform: `scale(${0.7 + 0.3 * markP})`,
            transformOrigin: 'left bottom',
          }}
        >
          <path
            d="M 10 44 C 10 22, 24 8, 42 4 L 46 16 C 34 20, 28 28, 28 38 L 42 38 L 42 72 L 10 72 Z M 56 44 C 56 22, 70 8, 88 4 L 92 16 C 80 20, 74 28, 74 38 L 88 38 L 88 72 L 56 72 Z"
            fill={colors.accent}
          />
        </svg>

        <blockquote
          style={{
            margin: 0,
            fontFamily: SERIF_FONT,
            fontSize: isPortrait ? 54 : 66,
            fontWeight: 700,
            lineHeight: 1.18,
            letterSpacing: '-0.015em',
            color: colors.text,
            clipPath: `inset(0 ${(1 - quoteP) * 100}% 0 0)`,
          }}
        >
          {renderQuote()}
        </blockquote>

        <div style={{ marginTop: 32, display: 'flex', alignItems: 'center', gap: 18 }}>
          <span style={{ width: 64 * ruleP, height: 3, background: colors.accent, borderRadius: 99, display: 'inline-block' }} />
          <div style={{ fontFamily: FONT, opacity: authorO, transform: `translateX(${(1 - authorO) * 16}px)` }}>
            <span style={{ fontSize: T.body * 0.8, fontWeight: 800, color: colors.text }}>{author}</span>
            {role && (
              <span style={{ fontSize: T.label, fontWeight: 500, color: mix(colors.text, 64), marginLeft: 14 }}>
                · {role}
              </span>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 23. GEOGRAPHIC MAP ROUTES ───────────────────────── */

const WORLD_CONTINENT_PATHS = [
  // Stylized vector landmasses (zero network dependency)
  'M 120 140 L 260 110 L 320 170 L 250 250 L 180 260 L 130 200 Z', // North America
  'M 250 280 L 330 300 L 310 430 L 245 450 L 230 350 Z', // South America
  'M 490 120 L 610 105 L 635 170 L 530 190 L 485 160 Z', // Europe
  'M 505 215 L 630 220 L 660 320 L 580 410 L 520 350 L 490 270 Z', // Africa
  'M 645 110 L 940 125 L 980 230 L 860 290 L 720 265 L 650 195 Z', // Asia
  'M 845 335 L 965 345 L 950 420 L 850 410 Z', // Australia
];

export const GeographicMapRoutesBeat: React.FC<
  MTProps & {
    title: string;
    nodes: Array<{ label: string; xPct: number; yPct: number; metric?: string }>;
    routes: Array<[number, number]>;
  }
> = ({ t, dur, scale: s, colors, placement, title, nodes, routes }) => {
  const gid = useId().replace(/:/g, '');
  const exitO = exitAlpha(t, dur);
  const mapO = outCubic(seg(t, 0.04, 0.4));

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={1380} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        <div style={{ fontSize: T.title * 0.86, fontWeight: 900, letterSpacing: '-0.025em', color: colors.text, marginBottom: 18, textAlign: 'center' }}>
          {title}
        </div>
        <svg viewBox="0 0 1100 500" style={{ width: '100%', overflow: 'visible' }}>
          <defs>
            <radialGradient id={`${gid}-glow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={colors.accent} stopOpacity="0.6" />
              <stop offset="100%" stopColor={colors.accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          {WORLD_CONTINENT_PATHS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill={mix(colors.text, 10)}
              stroke={mix(colors.text, 24)}
              strokeWidth={2}
              strokeLinejoin="round"
              opacity={mapO}
            />
          ))}

          {routes.map(([aIdx, bIdx], i) => {
            const a = nodes[aIdx];
            const b = nodes[bIdx];
            if (!a || !b) return null;
            const ax = (a.xPct / 100) * 1100;
            const ay = (a.yPct / 100) * 500;
            const bx = (b.xPct / 100) * 1100;
            const by = (b.yPct / 100) * 500;
            const mx = (ax + bx) / 2;
            const my = Math.min(ay, by) - 90;
            const routePath = buildPath({ x: ax, y: ay }, [
              [{ x: mx, y: my }, { x: mx, y: my }, { x: bx, y: by }],
            ]);
            const draw = outCubic(seg(t, 0.3 + i * 0.25, 0.7));
            const dotPos = routePath.at(draw);

            return (
              <g key={`${aIdx}-${bIdx}-${i}`}>
                <path
                  d={routePath.d}
                  fill="none"
                  stroke={colors.accent}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeDasharray={routePath.length}
                  strokeDashoffset={routePath.length * (1 - draw)}
                />
                {draw > 0.02 && draw < 0.99 && (
                  <circle cx={dotPos.x} cy={dotPos.y} r={8} fill="#FFFFFF" stroke={colors.accent} strokeWidth={3} />
                )}
              </g>
            );
          })}

          {nodes.map((n, i) => {
            const nx = (n.xPct / 100) * 1100;
            const ny = (n.yPct / 100) * 500;
            const p = springOut(seg(t, 0.18 + i * 0.2, 0.36));
            const o = clamp01(seg(t, 0.18 + i * 0.2, 0.2));
            return (
              <g key={`${i}-${n.label}`} opacity={o}>
                <circle cx={nx} cy={ny} r={34 * p} fill={`url(#${gid}-glow)`} />
                <circle cx={nx} cy={ny} r={10 * p} fill={colors.accent} stroke="#FFFFFF" strokeWidth={3} />
                <text x={nx} y={ny - 20} textAnchor="middle" fontSize={26} fontWeight={800} fill={colors.text} fontFamily={FONT}>
                  {n.label}
                </text>
                {n.metric && (
                  <text x={nx} y={ny + 32} textAnchor="middle" fontSize={21} fontWeight={700} fill={colors.accent} fontFamily={FONT}>
                    {n.metric}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 24. RANKING PODIUM ───────────────────────── */

export const RankingPodiumBeat: React.FC<
  MTProps & {
    title: string;
    entries: Array<{ rank: 1 | 2 | 3; name: string; valueDisplay: string; badge?: string }>;
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, title, entries, isPortrait }) => {
  const gid = useId().replace(/:/g, '');
  const exitO = exitAlpha(t, dur);
  // Display order: 2nd (left), 1st (center), 3rd (right)
  const r2 = entries.find((e) => e.rank === 2) || { rank: 2 as const, name: 'Second', valueDisplay: '#2' };
  const r1 = entries.find((e) => e.rank === 1) || { rank: 1 as const, name: 'First', valueDisplay: '#1' };
  const r3 = entries.find((e) => e.rank === 3) || { rank: 3 as const, name: 'Third', valueDisplay: '#3' };
  const ordered = [
    { ...r2, h: 195, delay: 0.36 },
    { ...r1, h: 275, delay: 0.62 },
    { ...r3, h: 140, delay: 0.14 },
  ];
  const base = 360;
  const colW = isPortrait ? 230 : 280;
  const gap = isPortrait ? 26 : 48;
  const totalW = colW * 3 + gap * 2;

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 900 : 1260} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        <div style={{ fontSize: T.title * 0.9, fontWeight: 900, letterSpacing: '-0.025em', color: colors.text, marginBottom: 32, textAlign: 'center' }}>
          {title}
        </div>
        <svg viewBox={`0 0 ${totalW + 80} 420`} style={{ width: '100%', overflow: 'visible' }}>
          <defs>
            <linearGradient id={`${gid}-gold`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.accent} />
              <stop offset="100%" stopColor={mix(colors.accent, 35)} />
            </linearGradient>
          </defs>
          <line x1={20} y1={base} x2={totalW + 60} y2={base} stroke={mix(colors.text, 28)} strokeWidth={3} />
          {ordered.map((item, idx) => {
            const p = springOut(seg(t, item.delay, 0.52));
            const o = clamp01(seg(t, item.delay, 0.25));
            const x = 40 + idx * (colW + gap);
            const curH = item.h * Math.max(0.05, p);
            const isFirst = item.rank === 1;
            const cx = x + colW / 2;

            return (
              <g key={item.rank} opacity={o}>
                <path
                  d={`M ${x} ${base} L ${x} ${base - curH + 18} Q ${x} ${base - curH} ${x + 18} ${base - curH} L ${x + colW - 18} ${base - curH} Q ${x + colW} ${base - curH} ${x + colW} ${base - curH + 18} L ${x + colW} ${base} Z`}
                  fill={isFirst ? `url(#${gid}-gold)` : mix(colors.text, 16)}
                  stroke={isFirst ? colors.accent : mix(colors.text, 30)}
                  strokeWidth={2}
                />
                <text x={cx} y={base - curH + 64} textAnchor="middle" fontSize={44} fontWeight={900} fill={isFirst ? '#FFFFFF' : mix(colors.text, 65)} fontFamily={FONT}>
                  #{item.rank}
                </text>
                {item.badge && (
                  <text x={cx} y={base - curH + 100} textAnchor="middle" fontSize={22} fontWeight={700} fill={isFirst ? 'rgba(255,255,255,0.9)' : mix(colors.text, 55)} fontFamily={FONT}>
                    {item.badge}
                  </text>
                )}
                <text x={cx} y={base - curH - 52} textAnchor="middle" fontSize={32} fontWeight={900} fill={colors.text} fontFamily={FONT}>
                  {item.name}
                </text>
                <text x={cx} y={base - curH - 16} textAnchor="middle" fontSize={28} fontWeight={800} fill={isFirst ? colors.accent : SUCCESS} fontFamily={FONT}>
                  {item.valueDisplay}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 25. ANIMATED CHECKLIST ───────────────────────── */

export const AnimatedChecklistBeat: React.FC<
  MTProps & {
    title?: string;
    numbered?: boolean;
    items: Array<{ label: string; detail?: string }>;
    isPortrait: boolean;
    revealTimes?: number[];
  }
> = ({ t, dur, scale: s, colors, placement, title, numbered = false, items, isPortrait, revealTimes }) => {
  const exitO = exitAlpha(t, dur);
  const list = items.slice(0, 5);

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 880 : 1220} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        {title && (
          <div style={{ fontSize: T.title * 0.88, fontWeight: 900, letterSpacing: '-0.025em', color: colors.text, marginBottom: 28 }}>
            {title}
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {list.map((item, i) => {
            const start = revealTimes?.[i] ?? 0.14 + i * 0.34;
            const rowO = outCubic(seg(t, start, 0.28));
            const checkDraw = outCubic(seg(t, start + 0.18, 0.32));
            return (
              <div
                key={`${i}-${item.label}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  opacity: rowO,
                  transform: `translateY(${(1 - rowO) * 18}px)`,
                }}
              >
                <svg width={48} height={48} viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
                  <circle cx={24} cy={24} r={21} fill={mix(SUCCESS, 16)} stroke={SUCCESS} strokeWidth={3} />
                  <path
                    d="M 14 24.5 L 21 31.5 L 34 17.5"
                    fill="none"
                    stroke={SUCCESS}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={36}
                    strokeDashoffset={36 * (1 - checkDraw)}
                  />
                </svg>
                <div>
                  <div style={{ fontSize: T.title * 0.78, fontWeight: 800, color: colors.text, lineHeight: 1.15 }}>
                    {numbered && (
                      <span style={{ color: colors.accent, marginRight: 12, fontVariantNumeric: 'tabular-nums' }}>
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                    )}
                    {item.label}
                  </div>
                  {item.detail && (
                    <div style={{ marginTop: 4, fontSize: T.label, fontWeight: 500, color: mix(colors.text, 66) }}>
                      {item.detail}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 26. PROS & CONS COMPARISON ───────────────────────── */

export const ProsConsComparisonBeat: React.FC<
  MTProps & {
    title?: string;
    prosTitle?: string;
    consTitle?: string;
    pros: string[];
    cons: string[];
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, title, prosTitle = 'PROS', consTitle = 'CONS', pros, cons, isPortrait }) => {
  const exitO = exitAlpha(t, dur);
  const divP = outCubic(seg(t, 0.08, 0.42));

  return (
    <Shell t={t} dur={dur} scale={s} colors={colors} placement={placement} width={isPortrait ? 880 : 1340} borderless>
      <div style={{ fontFamily: FONT, opacity: exitO }}>
        {title && (
          <div style={{ fontSize: T.title * 0.88, fontWeight: 900, letterSpacing: '-0.025em', color: colors.text, marginBottom: 32, textAlign: 'center' }}>
            {title}
          </div>
        )}
        <div
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : '1fr 1fr',
            gap: isPortrait ? 34 : 68,
          }}
        >
          {!isPortrait && (
            <div
              aria-hidden
              style={{
                position: 'absolute',
                left: '50%',
                top: 0,
                bottom: 0,
                width: 2,
                background: mix(colors.text, 18),
                transform: `translateX(-50%) scaleY(${divP})`,
              }}
            />
          )}

          {/* PROS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: T.label, fontWeight: 900, letterSpacing: '0.14em', color: SUCCESS }}>
              {prosTitle}
            </div>
            {pros.slice(0, 4).map((item, i) => {
              const o = outCubic(seg(t, 0.16 + i * 0.2, 0.34));
              return (
                <div key={`${i}-${item}`} style={{ display: 'flex', alignItems: 'center', gap: 16, opacity: o, transform: `translateX(${(1 - o) * -20}px)` }}>
                  <svg width={32} height={32} viewBox="0 0 32 32" style={{ flexShrink: 0 }}>
                    <circle cx={16} cy={16} r={14} fill={mix(SUCCESS, 18)} />
                    <path d="M 10 16 L 14.5 20.5 L 22.5 11.5" fill="none" stroke={SUCCESS} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span style={{ fontSize: T.body * 0.88, fontWeight: 700, color: colors.text }}>{item}</span>
                </div>
              );
            })}
          </div>

          {/* CONS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: T.label, fontWeight: 900, letterSpacing: '0.14em', color: DANGER }}>
              {consTitle}
            </div>
            {cons.slice(0, 4).map((item, i) => {
              const o = outCubic(seg(t, 0.24 + i * 0.2, 0.34));
              return (
                <div key={`${i}-${item}`} style={{ display: 'flex', alignItems: 'center', gap: 16, opacity: o, transform: `translateX(${(1 - o) * 20}px)` }}>
                  <svg width={32} height={32} viewBox="0 0 32 32" style={{ flexShrink: 0 }}>
                    <circle cx={16} cy={16} r={14} fill={mix(DANGER, 18)} />
                    <path d="M 11 11 L 21 21 M 21 11 L 11 21" fill="none" stroke={DANGER} strokeWidth={3.2} strokeLinecap="round" />
                  </svg>
                  <span style={{ fontSize: T.body * 0.88, fontWeight: 700, color: mix(colors.text, 84) }}>{item}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── 27. EDITORIAL LOWER THIRD ───────────────────────── */

export const EditorialLowerThirdBeat: React.FC<
  MTProps & {
    name: string;
    designation: string;
    company?: string;
    location?: string;
    isPortrait: boolean;
  }
> = ({ t, dur, scale: s, colors, placement, name, designation, company, location, isPortrait }) => {
  const enterBar = outCubic(seg(t, 0.05, 0.32));
  const enterName = outCubic(seg(t, 0.16, 0.36));
  const enterSub = outCubic(seg(t, 0.28, 0.36));
  const exitP = dur > 0.9 ? outCubic(seg(t, Math.max(0.5, dur - 0.45), 0.45)) : 0;
  const vis = 1 - exitP;

  const subParts = [designation, company, location].filter(Boolean).join(' · ');

  return (
    <Shell
      t={t}
      dur={dur}
      scale={s}
      colors={colors}
      placement={placement || 'lower-third'}
      width={isPortrait ? 920 : 1240}
      borderless
    >
      <div
        style={{
          fontFamily: FONT,
          display: 'inline-flex',
          alignItems: 'stretch',
          gap: 24,
          opacity: vis,
          transform: `translateY(${exitP * 18}px)`,
        }}
      >
        <div
          style={{
            width: 8,
            borderRadius: 99,
            background: colors.accent,
            transform: `scaleY(${enterBar * vis})`,
            transformOrigin: 'bottom center',
          }}
        />
        <div style={{ overflow: 'hidden', paddingRight: 16 }}>
          <div
            style={{
              fontSize: isPortrait ? 52 : 62,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              lineHeight: 1.05,
              color: colors.text,
              transform: `translateX(${(1 - enterName) * -36}px)`,
              opacity: enterName,
            }}
          >
            {name}
          </div>
          {subParts && (
            <div
              style={{
                marginTop: 8,
                fontSize: isPortrait ? 26 : 30,
                fontWeight: 600,
                letterSpacing: '0.02em',
                color: mix(colors.text, 78),
                transform: `translateX(${(1 - enterSub) * -28}px)`,
                opacity: enterSub,
              }}
            >
              {subParts}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
};

/* ───────────────────────── RUNTIME PAYLOAD VALIDATOR & DISPATCHER ───────────────────────── */

export function isValidBatch2Payload(templateId: MicroTemplateId, payload?: MicroPayload): boolean {
  if (!payload) return false;
  switch (templateId) {
    case 'kinetic-typography':
      return payload.kind === 'kinetic-typography' && Array.isArray(payload.lines) && payload.lines.length > 0;
    case 'animated-number-counter':
      return payload.kind === 'animated-number-counter' && Number.isFinite(payload.value);
    case 'timeline-journey':
      return payload.kind === 'timeline-journey' && Array.isArray(payload.milestones) && payload.milestones.length > 0;
    case 'process-flow-diagram':
      return payload.kind === 'process-flow-diagram' && Array.isArray(payload.steps) && payload.steps.length > 0;
    case 'before-after-transformation':
      return payload.kind === 'before-after-transformation' && Boolean(payload.beforeValue && payload.afterValue);
    case 'animated-bar-chart':
      return payload.kind === 'animated-bar-chart' && Array.isArray(payload.bars) && payload.bars.length > 0;
    case 'donut-pie-chart':
      return payload.kind === 'donut-pie-chart' && Array.isArray(payload.segments) && payload.segments.length > 0;
    case 'funnel-visualization':
      return payload.kind === 'funnel-visualization' && Array.isArray(payload.stages) && payload.stages.length > 0;
    case 'pyramid-hierarchy':
      return payload.kind === 'pyramid-hierarchy' && Array.isArray(payload.levels) && payload.levels.length > 0;
    case 'cinematic-quote-highlight':
      return payload.kind === 'cinematic-quote-highlight' && Boolean(payload.quote && payload.author);
    case 'geographic-map-routes':
      return payload.kind === 'geographic-map-routes' && Array.isArray(payload.nodes) && payload.nodes.length > 0;
    case 'ranking-podium':
      return payload.kind === 'ranking-podium' && Array.isArray(payload.entries) && payload.entries.length > 0;
    case 'animated-checklist':
      return payload.kind === 'animated-checklist' && Array.isArray(payload.items) && payload.items.length > 0;
    case 'pros-cons-comparison':
      return payload.kind === 'pros-cons-comparison' && Array.isArray(payload.pros) && Array.isArray(payload.cons);
    case 'editorial-lower-third':
      return payload.kind === 'editorial-lower-third' && Boolean(payload.name && payload.designation);
    default:
      return false;
  }
}

export function renderBatch2MicroTemplate({
  templateId,
  isPortrait,
  timeSeconds,
  durationSeconds,
  headline,
  bg,
  text,
  accent,
  items,
  itemTimestampsSec,
  wordTimestamps,
  beatStartSec = 0,
  scale = 1,
  placement,
  payload,
}: Batch2RendererProps): React.ReactNode | null {
  const mt: MTProps = {
    t: timeSeconds,
    dur: durationSeconds,
    scale,
    colors: { bg, text, accent },
    placement,
  };

  switch (templateId) {
    case 'kinetic-typography': {
      if (payload?.kind === 'kinetic-typography' && isValidBatch2Payload(templateId, payload)) {
        return (
          <KineticTypographyBeat
            {...mt}
            lines={payload.lines}
            emphasisWords={payload.emphasisWords ?? []}
            wordTimes={payload.wordTimes}
            alignment={payload.alignment}
            isPortrait={isPortrait}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      const wordTimes = wordTimestamps?.map((w) => Math.max(0.05, w.start - beatStartSec));
      return (
        <KineticTypographyBeat
          {...mt}
          lines={parts.length > 0 ? parts : [headline || 'BUILD ONCE', 'SCALE EVERYWHERE']}
          emphasisWords={items ?? []}
          wordTimes={wordTimes}
          isPortrait={isPortrait}
        />
      );
    }

    case 'animated-number-counter': {
      if (payload?.kind === 'animated-number-counter' && isValidBatch2Payload(templateId, payload)) {
        return (
          <AnimatedNumberCounterBeat
            {...mt}
            title={payload.title}
            value={payload.value}
            prefix={payload.prefix}
            suffix={payload.suffix}
            duration={payload.duration}
            decimals={payload.decimals}
            subtitle={payload.subtitle}
            delta={payload.delta}
            accentOverride={payload.accent}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      const num = parseNumericValue(parts[1] || headline) ?? 2500000;
      return (
        <AnimatedNumberCounterBeat
          {...mt}
          title={parts[0] || 'Revenue Growth'}
          value={num}
          prefix={headline.includes('$') ? '$' : ''}
          suffix={headline.includes('%') ? '%' : ''}
          subtitle={parts[2]}
        />
      );
    }

    case 'timeline-journey': {
      if (payload?.kind === 'timeline-journey' && isValidBatch2Payload(templateId, payload)) {
        const revealTimes = resolveItemRevealTimes({
          items: payload.milestones.map((m) => m.label),
          itemTimestampsSec,
          beatStartSec,
        });
        return (
          <TimelineJourneyBeat
            {...mt}
            title={payload.title}
            milestones={payload.milestones}
            orientation={payload.orientation}
            isPortrait={isPortrait}
            revealTimes={revealTimes}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      const raw = items && items.length > 0 ? items : parts.slice(1);
      const milestones = (raw.length > 0 ? raw : ['2022: First $1K', '2024: $10K/mo', '2026: 1M Views']).map((r, i) => {
        const { label, value } = splitLabelValue(r);
        return { date: label || `Phase ${i + 1}`, label: value || r };
      });
      const revealTimes = resolveItemRevealTimes({
        items: milestones.map((m) => m.label),
        itemTimestampsSec,
        beatStartSec,
      });
      return <TimelineJourneyBeat {...mt} title={parts[0] || 'Growth Timeline'} milestones={milestones} isPortrait={isPortrait} revealTimes={revealTimes} />;
    }

    case 'process-flow-diagram': {
      if (payload?.kind === 'process-flow-diagram' && isValidBatch2Payload(templateId, payload)) {
        const revealTimes = resolveItemRevealTimes({
          items: payload.steps.map((st) => st.label),
          itemTimestampsSec,
          beatStartSec,
        });
        return <ProcessFlowDiagramBeat {...mt} title={payload.title} steps={payload.steps} isPortrait={isPortrait} revealTimes={revealTimes} />;
      }
      const parts = parseLegacyHeadline(headline);
      const raw = items && items.length > 0 ? items : parts.slice(1);
      const steps = (raw.length > 0 ? raw : ['Hook: First 3s', 'Story: Core Idea', 'Payoff: Clear Action']).map((r, i) => {
        const { label, value } = splitLabelValue(r);
        return { id: `step-${i}`, label: label || r, sub: value || undefined };
      });
      const revealTimes = resolveItemRevealTimes({
        items: steps.map((st) => st.label),
        itemTimestampsSec,
        beatStartSec,
      });
      return <ProcessFlowDiagramBeat {...mt} title={parts[0] || 'Execution System'} steps={steps} isPortrait={isPortrait} revealTimes={revealTimes} />;
    }

    case 'before-after-transformation': {
      if (payload?.kind === 'before-after-transformation' && isValidBatch2Payload(templateId, payload)) {
        return (
          <BeforeAfterTransformationBeat
            {...mt}
            title={payload.title}
            beforeLabel={payload.beforeLabel}
            beforeValue={payload.beforeValue}
            beforeDetail={payload.beforeDetail}
            afterLabel={payload.afterLabel}
            afterValue={payload.afterValue}
            afterDetail={payload.afterDetail}
            isPortrait={isPortrait}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <BeforeAfterTransformationBeat
          {...mt}
          title={parts[0] || 'Transformation'}
          beforeLabel="BEFORE"
          beforeValue={parts[1] || '1.8%'}
          afterLabel="AFTER"
          afterValue={parts[2] || '9.4%'}
          isPortrait={isPortrait}
        />
      );
    }

    case 'animated-bar-chart': {
      if (payload?.kind === 'animated-bar-chart' && isValidBatch2Payload(templateId, payload)) {
        return (
          <AnimatedBarChartBeat
            {...mt}
            title={payload.title}
            orientation={payload.orientation}
            unit={payload.unit}
            seriesNames={payload.seriesNames}
            bars={payload.bars}
            isPortrait={isPortrait}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      const bars = (items && items.length > 0 ? items : ['Q1: 24', 'Q2: 48', 'Q3: 72', 'Q4: 96']).map((r, i) => {
        const { label, value } = splitLabelValue(r);
        return { label: label || `Item ${i + 1}`, value: parseNumericValue(value) ?? (i + 1) * 20, highlight: i === 3 };
      });
      return <AnimatedBarChartBeat {...mt} title={parts[0] || 'Performance'} unit="%" bars={bars} isPortrait={isPortrait} />;
    }

    case 'donut-pie-chart': {
      if (payload?.kind === 'donut-pie-chart' && isValidBatch2Payload(templateId, payload)) {
        return (
          <DonutPieChartBeat
            {...mt}
            title={payload.title}
            centerValue={payload.centerValue}
            centerLabel={payload.centerLabel}
            segments={payload.segments}
            isPortrait={isPortrait}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <DonutPieChartBeat
          {...mt}
          title={parts[0] || 'Traffic Breakdown'}
          centerValue="78%"
          centerLabel="Organic"
          segments={[
            { label: 'Organic Search', percentage: 52 },
            { label: 'Suggested Feed', percentage: 26 },
            { label: 'Direct', percentage: 22 },
          ]}
          isPortrait={isPortrait}
        />
      );
    }

    case 'funnel-visualization': {
      if (payload?.kind === 'funnel-visualization' && isValidBatch2Payload(templateId, payload)) {
        return <FunnelVisualizationBeat {...mt} title={payload.title} stages={payload.stages} isPortrait={isPortrait} />;
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <FunnelVisualizationBeat
          {...mt}
          title={parts[0] || 'Conversion Funnel'}
          stages={[
            { label: 'Impressions', countDisplay: '100K', percentage: 100, dropOffPct: 72 },
            { label: 'Clicks', countDisplay: '28K', percentage: 64, dropOffPct: 68 },
            { label: 'Signups', countDisplay: '9K', percentage: 42, dropOffPct: 75 },
            { label: 'Customers', countDisplay: '2.2K', percentage: 26 },
          ]}
          isPortrait={isPortrait}
        />
      );
    }

    case 'pyramid-hierarchy': {
      if (payload?.kind === 'pyramid-hierarchy' && isValidBatch2Payload(templateId, payload)) {
        return <PyramidHierarchyBeat {...mt} title={payload.title} levels={payload.levels} isPortrait={isPortrait} />;
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <PyramidHierarchyBeat
          {...mt}
          title={parts[0] || 'Creator Leverage'}
          levels={[
            { label: 'Brand Equity', detail: 'Long-term pricing power', active: true },
            { label: 'Owned Audience', detail: 'Newsletter & community' },
            { label: 'Distribution', detail: 'Daily high-retention video' },
            { label: 'Core Craft', detail: 'Relentless skill acquisition' },
          ]}
          isPortrait={isPortrait}
        />
      );
    }

    case 'cinematic-quote-highlight': {
      if (payload?.kind === 'cinematic-quote-highlight' && isValidBatch2Payload(templateId, payload)) {
        return (
          <CinematicQuoteHighlightBeat
            {...mt}
            quote={payload.quote}
            author={payload.author}
            role={payload.role}
            emphasisPhrase={payload.emphasisPhrase}
            isPortrait={isPortrait}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <CinematicQuoteHighlightBeat
          {...mt}
          quote={parts[0] || 'Simplicity is the ultimate sophistication in storytelling.'}
          author={parts[1] || 'Editorial Principle'}
          isPortrait={isPortrait}
        />
      );
    }

    case 'geographic-map-routes': {
      if (payload?.kind === 'geographic-map-routes' && isValidBatch2Payload(templateId, payload)) {
        return <GeographicMapRoutesBeat {...mt} title={payload.title} nodes={payload.nodes} routes={payload.routes} />;
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <GeographicMapRoutesBeat
          {...mt}
          title={parts[0] || 'Global Reach'}
          nodes={[
            { label: 'New York', xPct: 24, yPct: 35, metric: '42%' },
            { label: 'London', xPct: 49, yPct: 29, metric: '28%' },
            { label: 'Singapore', xPct: 78, yPct: 52, metric: '30%' },
          ]}
          routes={[[0, 1], [1, 2]]}
        />
      );
    }

    case 'ranking-podium': {
      if (payload?.kind === 'ranking-podium' && isValidBatch2Payload(templateId, payload)) {
        return <RankingPodiumBeat {...mt} title={payload.title} entries={payload.entries} isPortrait={isPortrait} />;
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <RankingPodiumBeat
          {...mt}
          title={parts[0] || 'Top Performers'}
          entries={[
            { rank: 1, name: 'Short-Form Hooks', valueDisplay: '68% Ret.', badge: 'Winner' },
            { rank: 2, name: 'Deep Explainers', valueDisplay: '54% Ret.' },
            { rank: 3, name: 'Case Studies', valueDisplay: '47% Ret.' },
          ]}
          isPortrait={isPortrait}
        />
      );
    }

    case 'animated-checklist': {
      if (payload?.kind === 'animated-checklist' && isValidBatch2Payload(templateId, payload)) {
        const revealTimes = resolveItemRevealTimes({
          items: payload.items.map((it) => it.label),
          itemTimestampsSec,
          beatStartSec,
        });
        return (
          <AnimatedChecklistBeat
            {...mt}
            title={payload.title}
            numbered={payload.numbered}
            items={payload.items}
            isPortrait={isPortrait}
            revealTimes={revealTimes}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      const raw = items && items.length > 0 ? items : parts.slice(1);
      const parsedItems = (raw.length > 0 ? raw : ['Hook viewer in 3 seconds', 'Cut dead air completely', 'Deliver one clear takeaway']).map(
        (r) => ({ label: r })
      );
      const revealTimes = resolveItemRevealTimes({
        items: parsedItems.map((it) => it.label),
        itemTimestampsSec,
        beatStartSec,
      });
      return <AnimatedChecklistBeat {...mt} title={parts[0]} numbered items={parsedItems} isPortrait={isPortrait} revealTimes={revealTimes} />;
    }

    case 'pros-cons-comparison': {
      if (payload?.kind === 'pros-cons-comparison' && isValidBatch2Payload(templateId, payload)) {
        return (
          <ProsConsComparisonBeat
            {...mt}
            title={payload.title}
            prosTitle={payload.prosTitle}
            consTitle={payload.consTitle}
            pros={payload.pros}
            cons={payload.cons}
            isPortrait={isPortrait}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <ProsConsComparisonBeat
          {...mt}
          title={parts[0] || 'Trade-Off Analysis'}
          pros={['High compounding leverage', 'Zero inventory overhead']}
          cons={['Slower initial traction', 'Requires consistent output']}
          isPortrait={isPortrait}
        />
      );
    }

    case 'editorial-lower-third': {
      if (payload?.kind === 'editorial-lower-third' && isValidBatch2Payload(templateId, payload)) {
        return (
          <EditorialLowerThirdBeat
            {...mt}
            name={payload.name}
            designation={payload.designation}
            company={payload.company}
            location={payload.location}
            isPortrait={isPortrait}
          />
        );
      }
      const parts = parseLegacyHeadline(headline);
      return (
        <EditorialLowerThirdBeat
          {...mt}
          name={parts[0] || 'Maya Lin'}
          designation={parts[1] || 'VP of Product'}
          company={parts[2]}
          location={parts[3]}
          isPortrait={isPortrait}
        />
      );
    }

    default:
      return null;
  }
}

