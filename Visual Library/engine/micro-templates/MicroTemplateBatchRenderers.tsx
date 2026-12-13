'use client';

import React from 'react';
import { clamp01, easeValue } from '../core/motionTimeline';
import { computeWhiteboardStrokeProps } from '../core/svgMotionPrimitives';
import { splitHeadingByHighlight } from '../16x9/shared/headingTypography';
import {
  extractDynamicItemsFromText,
  resolveItemRevealTimes,
  type WordTimestamp,
} from './contentExtractor';
import type { MicroTemplateId } from './types';

export interface BatchRendererProps {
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
}

/**
 * Modular renderer for the 20 additional high-craft creator Micro-Templates.
 * Every template is deterministic via `timeSeconds`, adapts to `16:9` and `9:16`,
 * honors dynamic user content/counts/timestamps, and adapts to light/dark backgrounds.
 */
export function renderExtendedMicroTemplate({
  templateId,
  isPortrait,
  isBgDark,
  timeSeconds,
  headline,
  text,
  accent,
  items,
  itemTimestampsSec,
  wordTimestamps,
  beatStartSec = 0,
}: BatchRendererProps): React.ReactNode | null {
  const surfaceBg = isBgDark ? `${text}0A` : '#FFFFFF';
  const surfaceBorder = isBgDark ? `${text}1E` : '#CBD5E1';
  const subtleShadow = isBgDark
    ? '0 14px 32px rgba(0, 0, 0, 0.42)'
    : '0 10px 24px rgba(15, 23, 42, 0.08)';

  switch (templateId) {
    case 'heading-terminal-cursor': {
      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const typedCount = Math.floor(clamp01((timeSeconds - 0.12) / 1.15) * headline.length);
      const visibleText = headline.slice(0, Math.max(1, typedCount));
      const cursorOn = Math.floor(timeSeconds * 2.5) % 2 === 0;
      return (
        <div
          className={`rounded-2xl border font-mono text-left select-none w-full ${
            isPortrait ? 'max-w-[238px] px-4 py-4' : 'max-w-[540px] px-6 py-5'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
          }}
        >
          <div className="flex items-center gap-1.5 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <div
            className="font-bold tracking-tight break-words"
            style={{ fontSize: isPortrait ? '0.95rem' : '1.45rem', color: text }}
          >
            <span style={{ color: accent }} className="mr-2">
              &gt;_
            </span>
            <span>{visibleText}</span>
            <span
              className="inline-block w-2.5 ml-1 align-middle"
              style={{
                height: isPortrait ? '1rem' : '1.45rem',
                backgroundColor: accent,
                opacity: cursorOn ? 1 : 0,
              }}
            />
          </div>
        </div>
      );
    }

    case 'heading-bracket-frame': {
      const enter = easeValue(clamp01(timeSeconds / 0.36), 'power3.out');
      const snapOffset = (1 - enter) * 14;
      const bracketStyle = { borderColor: accent };
      return (
        <div
          className={`relative select-none text-center ${
            isPortrait ? 'px-5 py-5 max-w-[238px]' : 'px-10 py-7 max-w-[560px]'
          }`}
          style={{ opacity: enter }}
        >
          <span
            className="absolute top-0 left-0 w-5 h-5 border-t-[3px] border-l-[3px]"
            style={{ ...bracketStyle, transform: `translate(${-snapOffset}px, ${-snapOffset}px)` }}
          />
          <span
            className="absolute top-0 right-0 w-5 h-5 border-t-[3px] border-r-[3px]"
            style={{ ...bracketStyle, transform: `translate(${snapOffset}px, ${-snapOffset}px)` }}
          />
          <span
            className="absolute bottom-0 left-0 w-5 h-5 border-b-[3px] border-l-[3px]"
            style={{ ...bracketStyle, transform: `translate(${-snapOffset}px, ${snapOffset}px)` }}
          />
          <span
            className="absolute bottom-0 right-0 w-5 h-5 border-b-[3px] border-r-[3px]"
            style={{ ...bracketStyle, transform: `translate(${snapOffset}px, ${snapOffset}px)` }}
          />
          <div
            className="font-black tracking-[-0.03em] leading-[1.08] uppercase"
            style={{ fontSize: isPortrait ? '1.6rem' : '2.7rem', color: text }}
          >
            {splitHeadingByHighlight(headline, undefined, true).map((seg, i) => (
              <span key={i} style={{ color: seg.isHighlighted ? accent : text }}>
                {seg.text}
              </span>
            ))}
          </div>
        </div>
      );
    }

    case 'heading-strikethrough-pivot': {
      const [myth = 'OLD MYTH', truth = 'NEW TRUTH'] = headline.split(/\||\n/).map((s) => s.trim());
      const mythEnter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const strikeWipe = easeValue(clamp01((timeSeconds - 0.32) / 0.35), 'power3.out');
      const truthEnter = easeValue(clamp01((timeSeconds - 0.62) / 0.38), 'power3.out');
      return (
        <div className="flex flex-col items-center text-center select-none">
          <div
            className="relative inline-block font-bold tracking-[-0.02em] uppercase"
            style={{
              fontSize: isPortrait ? '1.15rem' : '1.75rem',
              color: `${text}88`,
              opacity: mythEnter,
            }}
          >
            <span>{myth}</span>
            <span
              style={{
                position: 'absolute',
                left: '-4px',
                right: '-4px',
                top: '50%',
                height: '3.5px',
                backgroundColor: '#EF4444',
                borderRadius: '999px',
                transform: `translateY(-50%) scaleX(${strikeWipe.toFixed(3)})`,
                transformOrigin: 'left center',
              }}
            />
          </div>
          {truth && (
            <div
              className="mt-3 font-black tracking-[-0.03em] leading-[1.08] uppercase"
              style={{
                fontSize: isPortrait ? '1.65rem' : '2.7rem',
                color: accent,
                opacity: truthEnter,
                transform: `translateY(${((1 - truthEnter) * 14).toFixed(1)}px)`,
              }}
            >
              {truth}
            </div>
          )}
        </div>
      );
    }

    case 'heading-gradient-shimmer': {
      const enter = easeValue(clamp01(timeSeconds / 0.36), 'power3.out');
      const sweep = easeValue(clamp01((timeSeconds - 0.2) / 1.1), 'power2.inOut');
      const pos = Math.round(-40 + sweep * 180);
      return (
        <div
          className="font-black tracking-[-0.03em] leading-[1.08] uppercase text-center select-none"
          style={{
            fontSize: isPortrait ? '2rem' : '3.25rem',
            opacity: enter,
            transform: `scale(${(0.95 + enter * 0.05).toFixed(3)})`,
            backgroundImage: `linear-gradient(110deg, ${text} 0%, ${text} ${Math.max(0, pos - 18)}%, ${accent} ${pos}%, ${text} ${Math.min(100, pos + 18)}%, ${text} 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {headline}
        </div>
      );
    }

    case 'sparkline-trend-card': {
      const [label = 'GROWTH', metric = '+240%'] = headline.split(/\||\n/).map((s) => s.trim());
      const draw = easeValue(clamp01((timeSeconds - 0.12) / 0.85), 'power3.out');
      const stroke = computeWhiteboardStrokeProps(340, draw);
      return (
        <div
          className={`rounded-2xl border select-none w-full ${
            isPortrait ? 'max-w-[236px] p-4' : 'max-w-[460px] p-5'
          }`}
          style={{ backgroundColor: surfaceBg, borderColor: surfaceBorder, boxShadow: subtleShadow }}
        >
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <span className="text-xs font-extrabold tracking-wider uppercase" style={{ color: `${text}99` }}>
              {label}
            </span>
            <span
              className="font-black tracking-tight"
              style={{ fontSize: isPortrait ? '1.35rem' : '1.75rem', color: accent, fontVariantNumeric: 'tabular-nums' }}
            >
              {metric}
            </span>
          </div>
          <svg width="100%" height={isPortrait ? 78 : 110} viewBox="0 0 280 90" fill="none">
            <path
              d="M 10 76 L 65 64 L 118 68 L 176 38 L 224 44 L 270 14"
              stroke={accent}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={stroke.strokeDasharray}
              strokeDashoffset={stroke.strokeDashoffset}
            />
            {draw > 0.9 && <circle cx="270" cy="14" r="6" fill={accent} />}
          </svg>
        </div>
      );
    }

    case 'multi-stat-kpi-row': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const revealTimes = resolveItemRevealTimes({
        items: extracted.items,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.08,
        stepIntervalSec: 0.14,
      });
      return (
        <div
          className={`flex flex-wrap items-stretch justify-center select-none w-full ${
            isPortrait ? 'max-w-[240px] gap-2' : 'max-w-[580px] gap-3'
          }`}
        >
          {extracted.items.map((raw, idx) => {
            const [kLabel, kVal] = raw.includes(':')
              ? raw.split(':').map((s) => s.trim())
              : [`METRIC ${idx + 1}`, raw];
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.34), 'power3.out');
            return (
              <div
                key={`${raw}-${idx}`}
                className="flex-1 min-w-[100px] rounded-xl border px-3 py-3 text-center"
                style={{
                  backgroundColor: surfaceBg,
                  borderColor: surfaceBorder,
                  opacity: p,
                  transform: `translateY(${((1 - p) * 12).toFixed(1)}px)`,
                }}
              >
                <div className="text-[10px] font-bold tracking-wider uppercase" style={{ color: `${text}88` }}>
                  {kLabel}
                </div>
                <div
                  className="mt-1 font-black tracking-tight"
                  style={{
                    fontSize: isPortrait ? '1.2rem' : '1.65rem',
                    fontVariantNumeric: 'tabular-nums',
                    color: idx === 0 ? accent : text,
                  }}
                >
                  {kVal}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    case 'radial-speedometer-gauge': {
      const [scoreRaw = '94/100', label = 'RETENTION SCORE'] = headline.split(/\||\n/).map((s) => s.trim());
      const m = scoreRaw.match(/(\d+(?:\.\d+)?)/);
      const score = m ? Math.min(100, Math.max(1, Number(m[1]))) : 94;
      const fill = easeValue(clamp01((timeSeconds - 0.1) / 0.85), 'power3.out');
      const arcLen = Math.PI * 50;
      return (
        <div className="flex flex-col items-center text-center select-none">
          <div className="relative flex items-end justify-center">
            <svg width={isPortrait ? 160 : 210} height={isPortrait ? 95 : 120} viewBox="0 0 140 80">
              <path d="M 20 70 A 50 50 0 0 1 120 70" fill="none" stroke={`${text}1E`} strokeWidth="11" strokeLinecap="round" />
              <path
                d="M 20 70 A 50 50 0 0 1 120 70"
                fill="none"
                stroke={accent}
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={arcLen}
                strokeDashoffset={arcLen * (1 - (score / 100) * fill)}
              />
            </svg>
            <div
              className="absolute bottom-1 font-black tracking-tight"
              style={{ fontSize: isPortrait ? '1.65rem' : '2.2rem', fontVariantNumeric: 'tabular-nums', color: text }}
            >
              {Math.round(score * fill)}
              <span className="text-xs opacity-60">/100</span>
            </div>
          </div>
          <div className="mt-2 font-extrabold tracking-wider uppercase text-xs" style={{ color: accent }}>
            {label}
          </div>
        </div>
      );
    }

    case 'pro-con-scorecard': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const pros = extracted.items.filter((i) => !i.startsWith('-')).map((i) => i.replace(/^\+/, '').trim());
      const cons = extracted.items.filter((i) => i.startsWith('-')).map((i) => i.slice(1).trim());
      const reveal = easeValue(clamp01(timeSeconds / 0.36), 'power3.out');
      return (
        <div
          className={`grid w-full select-none ${
            isPortrait ? 'grid-cols-1 gap-2.5 max-w-[235px]' : 'grid-cols-2 gap-4 max-w-[540px]'
          }`}
          style={{ opacity: reveal }}
        >
          <div className="rounded-xl border p-3.5 text-left" style={{ backgroundColor: `${accent}12`, borderColor: `${accent}44` }}>
            <div className="text-[11px] font-extrabold uppercase tracking-wider mb-2" style={{ color: accent }}>
              ✓ PROS
            </div>
            <div className="flex flex-col gap-1.5">
              {(pros.length ? pros : ['Fast Workflow']).map((p, i) => (
                <div key={i} className="font-bold text-xs sm:text-sm" style={{ color: text }}>
                  • {p}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border p-3.5 text-left" style={{ backgroundColor: '#EF444412', borderColor: '#EF444444' }}>
            <div className="text-[11px] font-extrabold uppercase tracking-wider mb-2 text-red-400">
              ✕ CONS
            </div>
            <div className="flex flex-col gap-1.5">
              {(cons.length ? cons : ['None']).map((c, i) => (
                <div key={i} className="font-bold text-xs sm:text-sm" style={{ color: text }}>
                  • {c}
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case 'funnel-stage-flow': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const revealTimes = resolveItemRevealTimes({
        items: extracted.items,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.12,
        stepIntervalSec: 0.18,
      });
      return (
        <div className={`flex flex-col items-center select-none w-full ${isPortrait ? 'max-w-[235px] gap-2' : 'max-w-[460px] gap-2.5'}`}>
          {extracted.title && (
            <div className="font-black uppercase tracking-tight mb-1" style={{ fontSize: isPortrait ? '1rem' : '1.3rem', color: text }}>
              {extracted.title}
            </div>
          )}
          {extracted.items.map((stage, idx) => {
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.12)) / 0.34), 'power3.out');
            const widthPct = Math.max(46, 100 - idx * Math.round(45 / Math.max(1, extracted.items.length)));
            return (
              <div
                key={`${stage}-${idx}`}
                className="rounded-xl py-2.5 px-4 text-center font-extrabold tracking-tight"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: idx === extracted.items.length - 1 ? accent : `${accent}26`,
                  color: idx === extracted.items.length - 1 ? '#FFFFFF' : text,
                  fontSize: isPortrait ? '0.82rem' : '0.98rem',
                  opacity: p,
                  transform: `translateY(${((1 - p) * 10).toFixed(1)}px)`,
                }}
              >
                {stage}
              </div>
            );
          })}
        </div>
      );
    }

    case 'pyramid-tier-stack': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const revealTimes = resolveItemRevealTimes({
        items: extracted.items,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.12,
        stepIntervalSec: 0.18,
      });
      return (
        <div className={`flex flex-col items-center select-none w-full ${isPortrait ? 'max-w-[235px] gap-2' : 'max-w-[460px] gap-2.5'}`}>
          {extracted.title && (
            <div className="font-black uppercase tracking-tight mb-1" style={{ fontSize: isPortrait ? '1rem' : '1.3rem', color: text }}>
              {extracted.title}
            </div>
          )}
          {extracted.items.map((tier, idx) => {
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.12)) / 0.34), 'power3.out');
            const widthPct = Math.min(100, 48 + idx * Math.round(52 / Math.max(1, extracted.items.length)));
            return (
              <div
                key={`${tier}-${idx}`}
                className="rounded-xl border py-2.5 px-3 text-center font-extrabold"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: idx === 0 ? `${accent}24` : surfaceBg,
                  borderColor: idx === 0 ? accent : surfaceBorder,
                  color: text,
                  fontSize: isPortrait ? '0.82rem' : '0.98rem',
                  opacity: p,
                  transform: `translateY(${((1 - p) * 12).toFixed(1)}px)`,
                }}
              >
                {tier}
              </div>
            );
          })}
        </div>
      );
    }

    case 'calendar-streak-card': {
      const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      return (
        <div
          className={`rounded-2xl border select-none w-full text-center ${
            isPortrait ? 'max-w-[238px] p-4' : 'max-w-[440px] p-5'
          }`}
          style={{ backgroundColor: surfaceBg, borderColor: surfaceBorder, boxShadow: subtleShadow }}
        >
          <div className="font-black uppercase tracking-tight mb-4" style={{ fontSize: isPortrait ? '0.95rem' : '1.25rem', color: text }}>
            {headline}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((d, idx) => {
              const p = easeValue(clamp01((timeSeconds - (0.1 + idx * 0.11)) / 0.25), 'power3.out');
              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-bold" style={{ color: `${text}80` }}>
                    {d}
                  </span>
                  <div
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-xs font-black"
                    style={{
                      backgroundColor: p > 0.3 ? accent : `${text}14`,
                      color: p > 0.3 ? '#FFFFFF' : `${text}66`,
                      transform: `scale(${(0.8 + p * 0.2).toFixed(3)})`,
                    }}
                  >
                    ✓
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'versus-table-matrix': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const revealTimes = resolveItemRevealTimes({
        items: extracted.items,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.1,
        stepIntervalSec: 0.16,
      });
      return (
        <div
          className={`rounded-2xl border overflow-hidden select-none w-full ${
            isPortrait ? 'max-w-[238px]' : 'max-w-[480px]'
          }`}
          style={{ backgroundColor: surfaceBg, borderColor: surfaceBorder, boxShadow: subtleShadow }}
        >
          <div className="grid grid-cols-12 px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider border-b" style={{ borderColor: surfaceBorder, color: `${text}88` }}>
            <span className="col-span-6 text-left">Feature</span>
            <span className="col-span-3 text-center">Old</span>
            <span className="col-span-3 text-center" style={{ color: accent }}>New</span>
          </div>
          {extracted.items.map((row, idx) => {
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.3), 'power3.out');
            return (
              <div
                key={`${row}-${idx}`}
                className="grid grid-cols-12 items-center px-4 py-2.5 border-b last:border-b-0"
                style={{ borderColor: surfaceBorder, opacity: p }}
              >
                <span className="col-span-6 text-left font-bold text-xs sm:text-sm" style={{ color: text }}>
                  {row}
                </span>
                <span className="col-span-3 text-center text-xs font-bold text-red-400">✕</span>
                <span className="col-span-3 text-center text-xs font-black" style={{ color: accent }}>✓</span>
              </div>
            );
          })}
        </div>
      );
    }

    case 'document-highlight-card': {
      const [docTitle = 'SOURCE REPORT', excerpt = headline] = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim())
        : ['SOURCE REPORT', headline];
      const wipe = easeValue(clamp01((timeSeconds - 0.25) / 0.55), 'power3.out');
      return (
        <div
          className={`rounded-2xl border text-left select-none w-full ${
            isPortrait ? 'max-w-[238px] p-4' : 'max-w-[500px] p-6'
          }`}
          style={{
            backgroundColor: isBgDark ? '#141821' : '#FFFFFF',
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: easeValue(clamp01(timeSeconds / 0.32), 'power3.out'),
          }}
        >
          <div className="text-[10px] font-extrabold tracking-widest uppercase mb-2.5" style={{ color: `${text}80` }}>
            {docTitle}
          </div>
          <div className="font-bold leading-relaxed" style={{ fontSize: isPortrait ? '0.95rem' : '1.3rem', color: text }}>
            <span
              className="relative inline px-1"
              style={{
                color: wipe > 0.4 ? '#0F172A' : text,
                zIndex: 1,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  inset: '0 -2px',
                  backgroundColor: accent,
                  borderRadius: '4px',
                  clipPath: `inset(0 ${((1 - wipe) * 100).toFixed(1)}% 0 0 round 4px)`,
                  zIndex: -1,
                }}
              />
              {excerpt}
            </span>
          </div>
        </div>
      );
    }

    case 'browser-search-bar': {
      const enter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const typedLen = Math.floor(clamp01((timeSeconds - 0.14) / 1.1) * headline.length);
      return (
        <div
          className={`rounded-full border flex items-center gap-3 select-none w-full ${
            isPortrait ? 'max-w-[238px] px-4 py-3' : 'max-w-[520px] px-5 py-3.5'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
          }}
        >
          <span className="text-sm font-black" style={{ color: accent }}>
            ⌕
          </span>
          <span
            className="font-semibold truncate"
            style={{ fontSize: isPortrait ? '0.85rem' : '1.15rem', color: text }}
          >
            {headline.slice(0, Math.max(1, typedLen))}
          </span>
        </div>
      );
    }

    case 'chat-bubble-exchange': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const revealTimes = resolveItemRevealTimes({
        items: extracted.items,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.1,
        stepIntervalSec: 0.35,
      });
      return (
        <div className={`flex flex-col select-none w-full ${isPortrait ? 'max-w-[238px] gap-2.5' : 'max-w-[460px] gap-3'}`}>
          {extracted.items.map((msg, idx) => {
            const isRight = idx % 2 === 1;
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.32), 'power3.out');
            return (
              <div
                key={`${msg}-${idx}`}
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 font-semibold text-left ${
                  isRight ? 'self-end rounded-br-sm' : 'self-start rounded-bl-sm'
                }`}
                style={{
                  backgroundColor: isRight ? accent : surfaceBg,
                  color: isRight ? '#FFFFFF' : text,
                  border: isRight ? 'none' : `1px solid ${surfaceBorder}`,
                  fontSize: isPortrait ? '0.82rem' : '1rem',
                  opacity: p,
                  transform: `translateY(${((1 - p) * 10).toFixed(1)}px)`,
                }}
              >
                {msg}
              </div>
            );
          })}
        </div>
      );
    }

    case 'podcast-speaker-badge': {
      const [speaker = 'SPEAKER', role = 'Host'] = headline.split(/\||\n/).map((s) => s.trim());
      const enter = easeValue(clamp01(timeSeconds / 0.32), 'power3.out');
      return (
        <div
          className={`rounded-2xl border flex items-center gap-4 select-none ${
            isPortrait ? 'px-4 py-3 max-w-[238px]' : 'px-6 py-4 max-w-[440px]'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
          }}
        >
          <div className="flex items-end gap-1 h-7 shrink-0">
            {[0, 1, 2, 3].map((bar) => {
              const h = 35 + 65 * Math.abs(Math.sin(timeSeconds * 5.2 + bar * 1.1));
              return (
                <div
                  key={bar}
                  className="w-1.5 rounded-full"
                  style={{ height: `${Math.round(h)}%`, backgroundColor: accent }}
                />
              );
            })}
          </div>
          <div className="text-left">
            <div className="font-black tracking-tight uppercase" style={{ fontSize: isPortrait ? '0.95rem' : '1.25rem', color: text }}>
              {speaker}
            </div>
            <div className="text-xs font-semibold" style={{ color: accent }}>
              {role}
            </div>
          </div>
        </div>
      );
    }

    case 'floating-chip-cluster': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const revealTimes = resolveItemRevealTimes({
        items: extracted.items,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.06,
        stepIntervalSec: 0.1,
      });
      return (
        <div className={`flex flex-wrap items-center justify-center select-none ${isPortrait ? 'max-w-[240px] gap-2' : 'max-w-[540px] gap-2.5'}`}>
          {extracted.items.map((tag, idx) => {
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.06)) / 0.28), 'power3.out');
            return (
              <span
                key={`${tag}-${idx}`}
                className="px-3.5 py-1.5 rounded-full border font-extrabold tracking-wide uppercase"
                style={{
                  backgroundColor: idx === 0 ? `${accent}24` : surfaceBg,
                  borderColor: idx === 0 ? accent : surfaceBorder,
                  color: idx === 0 ? accent : text,
                  fontSize: isPortrait ? '0.78rem' : '0.95rem',
                  opacity: p,
                  transform: `scale(${(0.85 + p * 0.15).toFixed(3)})`,
                }}
              >
                {tag}
              </span>
            );
          })}
        </div>
      );
    }

    case 'progress-ring-timer': {
      const [secRaw = '3s', label = 'HOOK WINDOW'] = headline.split(/\||\n/).map((s) => s.trim());
      const m = secRaw.match(/(\d+)/);
      const totalSec = m ? Math.max(1, Number(m[1])) : 3;
      const frac = clamp01(timeSeconds / totalSec);
      const remaining = Math.max(0, Math.ceil(totalSec - timeSeconds));
      const c = 2 * Math.PI * 44;
      return (
        <div className="flex flex-col items-center text-center select-none">
          <div className="relative flex items-center justify-center mb-3">
            <svg width={isPortrait ? 116 : 140} height={isPortrait ? 116 : 140} viewBox="0 0 110 110">
              <circle cx="55" cy="55" r="44" fill="none" stroke={`${text}1A`} strokeWidth="8" />
              <circle
                cx="55"
                cy="55"
                r="44"
                fill="none"
                stroke={accent}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * frac}
                transform="rotate(-90 55 55)"
              />
            </svg>
            <span className="absolute font-black" style={{ fontSize: isPortrait ? '1.75rem' : '2.2rem', fontVariantNumeric: 'tabular-nums', color: text }}>
              {remaining}s
            </span>
          </div>
          <div className="text-xs font-extrabold tracking-wider uppercase" style={{ color: accent }}>
            {label}
          </div>
        </div>
      );
    }

    case 'star-rating-reveal': {
      const [score = '4.9 / 5.0', caption = headline] = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim())
        : ['5.0 / 5.0', headline];
      return (
        <div className="flex flex-col items-center text-center select-none">
          <div className="flex items-center gap-2 mb-3">
            {[0, 1, 2, 3, 4].map((idx) => {
              const p = easeValue(clamp01((timeSeconds - (0.08 + idx * 0.1)) / 0.25), 'power3.out');
              return (
                <svg
                  key={idx}
                  width={isPortrait ? 26 : 34}
                  height={isPortrait ? 26 : 34}
                  viewBox="0 0 24 24"
                  style={{ opacity: 0.25 + p * 0.75, transform: `scale(${(0.8 + p * 0.2).toFixed(3)})` }}
                >
                  <polygon
                    points="12,2 15,8.5 22,9.3 17,14 18.3,21 12,17.6 5.7,21 7,14 2,9.3 9,8.5"
                    fill={accent}
                  />
                </svg>
              );
            })}
          </div>
          <div className="font-black tracking-tight" style={{ fontSize: isPortrait ? '1.4rem' : '2rem', fontVariantNumeric: 'tabular-nums', color: text }}>
            {score}
          </div>
          <div className="mt-1 text-xs font-bold tracking-wider uppercase" style={{ color: `${text}99` }}>
            {caption}
          </div>
        </div>
      );
    }

    case 'bookmark-save-pill': {
      const enter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const tap = clamp01((timeSeconds - 0.45) / 0.25);
      const fillOn = tap > 0.45;
      const bounce = 1 - Math.sin(tap * Math.PI) * 0.06;
      return (
        <div
          className={`inline-flex items-center gap-3 rounded-full border font-extrabold tracking-wider uppercase select-none ${
            isPortrait ? 'px-5 py-3 text-xs' : 'px-6 py-3.5 text-sm'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: fillOn ? accent : surfaceBorder,
            color: text,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `scale(${((0.92 + enter * 0.08) * bounce).toFixed(3)})`,
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={fillOn ? accent : 'none'} stroke={accent} strokeWidth="2.4">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>{headline}</span>
        </div>
      );
    }

    case 'math-equation-breakdown': {
      const parts = (items && items.length > 0 ? items : headline.split(/\||\n/))
        .map((s) => s.trim())
        .filter(Boolean);
      const revealTimes = resolveItemRevealTimes({
        items: parts,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.08,
        stepIntervalSec: 0.22,
      });
      return (
        <div
          className={`flex items-center justify-center select-none w-full ${
            isPortrait ? 'flex-col gap-2 max-w-[235px]' : 'flex-row flex-wrap gap-3 max-w-[580px]'
          }`}
        >
          {parts.map((part, idx) => {
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.34), 'power3.out');
            const isResult = idx === parts.length - 1 || part.startsWith('=');
            return (
              <div
                key={`${part}-${idx}`}
                className={`rounded-2xl border font-black tracking-tight ${
                  isPortrait ? 'w-full px-4 py-3 text-center' : 'px-5 py-4 text-center'
                }`}
                style={{
                  backgroundColor: isResult ? `${accent}1A` : surfaceBg,
                  borderColor: isResult ? accent : surfaceBorder,
                  color: isResult ? accent : text,
                  fontSize: isPortrait ? '1.15rem' : '1.5rem',
                  fontVariantNumeric: 'tabular-nums',
                  boxShadow: subtleShadow,
                  opacity: p,
                  transform: `translateY(${((1 - p) * 12).toFixed(1)}px) scale(${(0.94 + p * 0.06).toFixed(3)})`,
                }}
              >
                {part}
              </div>
            );
          })}
        </div>
      );
    }

    case 'pillar-shelf-grid': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const revealTimes = resolveItemRevealTimes({
        items: extracted.items,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.1,
        stepIntervalSec: 0.15,
      });
      return (
        <div className={`flex flex-col items-center select-none w-full ${isPortrait ? 'max-w-[238px] gap-3' : 'max-w-[580px] gap-4'}`}>
          {extracted.title && (
            <div className="font-black uppercase tracking-[-0.02em] text-center" style={{ fontSize: isPortrait ? '1rem' : '1.35rem', color: text }}>
              {extracted.title}
            </div>
          )}
          <div className={`w-full grid ${isPortrait ? 'grid-cols-2 gap-2' : 'grid-cols-2 sm:grid-cols-4 gap-3'}`}>
            {extracted.items.map((raw, idx) => {
              const m = raw.match(/^(\d{1,2})\s+(.*)$/);
              const num = m ? m[1].padStart(2, '0') : String(idx + 1).padStart(2, '0');
              const label = m ? m[2].trim() : raw;
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.34), 'power3.out');
              return (
                <div
                  key={`${raw}-${idx}`}
                  className="rounded-xl border p-3 text-left flex flex-col justify-between"
                  style={{
                    backgroundColor: surfaceBg,
                    borderColor: surfaceBorder,
                    borderTopWidth: '3px',
                    borderTopColor: accent,
                    boxShadow: subtleShadow,
                    opacity: p,
                    transform: `translateY(${((1 - p) * 14).toFixed(1)}px)`,
                  }}
                >
                  <span className="text-[11px] font-black" style={{ color: accent, fontVariantNumeric: 'tabular-nums' }}>
                    {num}
                  </span>
                  <span className="mt-1.5 font-extrabold leading-snug" style={{ fontSize: isPortrait ? '0.8rem' : '0.95rem', color: text }}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'quadrant-matrix-2x2': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const cells = extracted.items.slice(0, 4);
      while (cells.length < 4) cells.push(`Quadrant ${cells.length + 1}`);
      const revealTimes = resolveItemRevealTimes({
        items: cells,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.1,
        stepIntervalSec: 0.14,
      });
      return (
        <div className={`flex flex-col items-center select-none w-full ${isPortrait ? 'max-w-[235px] gap-2.5' : 'max-w-[460px] gap-3'}`}>
          {extracted.title && (
            <div className="font-black uppercase tracking-tight text-center" style={{ fontSize: isPortrait ? '1rem' : '1.3rem', color: text }}>
              {extracted.title}
            </div>
          )}
          <div className="w-full grid grid-cols-2 gap-2.5">
            {cells.map((cell, idx) => {
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.32), 'power3.out');
              const isSweetSpot = idx === cells.length - 1;
              return (
                <div
                  key={`${cell}-${idx}`}
                  className="rounded-xl border px-3 py-4 text-center font-extrabold"
                  style={{
                    backgroundColor: isSweetSpot ? `${accent}20` : surfaceBg,
                    borderColor: isSweetSpot ? accent : surfaceBorder,
                    color: isSweetSpot ? accent : text,
                    fontSize: isPortrait ? '0.8rem' : '1rem',
                    opacity: p,
                    transform: `scale(${(0.92 + p * 0.08).toFixed(3)})`,
                  }}
                >
                  {cell}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'offer-ladder-tiers': {
      const extracted = extractDynamicItemsFromText(headline, items);
      const revealTimes = resolveItemRevealTimes({
        items: extracted.items,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.1,
        stepIntervalSec: 0.16,
      });
      return (
        <div
          className={`flex select-none w-full ${
            isPortrait ? 'flex-col-reverse gap-2 max-w-[235px]' : 'flex-row items-end justify-center gap-3 max-w-[580px]'
          }`}
        >
          {extracted.items.map((tier, idx) => {
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.34), 'power3.out');
            const isTop = idx === extracted.items.length - 1;
            const heightPx = isPortrait ? undefined : 76 + idx * 24;
            return (
              <div
                key={`${tier}-${idx}`}
                className="flex-1 rounded-xl border px-3 py-3 flex flex-col items-center justify-center text-center font-extrabold"
                style={{
                  minHeight: heightPx,
                  backgroundColor: isTop ? `${accent}1E` : surfaceBg,
                  borderColor: isTop ? accent : surfaceBorder,
                  color: isTop ? accent : text,
                  fontSize: isPortrait ? '0.85rem' : '0.95rem',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: p,
                  transform: `translateY(${((1 - p) * 14).toFixed(1)}px)`,
                }}
              >
                {tier}
              </div>
            );
          })}
        </div>
      );
    }

    default:
      return null;
  }
}
