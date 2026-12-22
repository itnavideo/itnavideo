'use client';

import React from 'react';
import { clamp01, easeValue } from '@/video-components/core/motionTimeline';
import { computeWhiteboardStrokeProps } from '@/video-components/core/svgMotionPrimitives';
import { splitHeadingByHighlight } from '@/video-components/16x9/shared/headingTypography';
import {
  extractDynamicItemsFromText,
  resolveItemRevealTimes,
  type WordTimestamp,
} from './contentExtractor';
import type { MicroPayload, MicroTemplateId, Placement } from './types';
import { renderUpgradedMicroTemplate } from './upgradedTemplates';
import { renderBatch2MicroTemplate } from './MicroTemplateBatch2Renderers';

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
  stepNumber?: number;
  totalSteps?: number;
  scale?: number;
  placement?: Placement;
  payload?: MicroPayload;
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
  durationSeconds,
  headline,
  bg,
  text,
  accent,
  items,
  itemTimestampsSec,
  wordTimestamps,
  beatStartSec = 0,
  stepNumber,
  totalSteps,
  scale,
  placement,
  payload,
}: BatchRendererProps): React.ReactNode | null {
  const upgradedNode = renderUpgradedMicroTemplate({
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
    beatStartSec,
    stepNumber,
    totalSteps,
    scale,
    placement,
    payload,
  });
  if (upgradedNode !== null) {
    return upgradedNode;
  }
  const batch2Node = renderBatch2MicroTemplate({
    templateId,
    isPortrait,
    isBgDark,
    timeSeconds,
    durationSeconds,
    headline,
    bg,
    text,
    accent,
    items,
    itemTimestampsSec,
    wordTimestamps,
    beatStartSec,
    scale,
    placement,
    payload,
  });
  if (batch2Node !== null) {
    return batch2Node;
  }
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

    case 'phone-revenue-mockup': {
      const [header = 'ANALYTICS', mainVal = '$12,480', secondaryVal = 'Net: $10,920'] = headline
        .split(/\||\n/)
        .map((s) => s.trim());
      const enter = easeValue(clamp01(timeSeconds / 0.38), 'power3.out');
      const sparkDraw = easeValue(clamp01((timeSeconds - 0.2) / 0.85), 'power3.out');
      const sparkStroke = computeWhiteboardStrokeProps(220, sparkDraw);
      return (
        <div
          className={`rounded-[26px] border-2 p-4 text-left select-none w-full ${
            isPortrait ? 'max-w-[215px]' : 'max-w-[260px]'
          }`}
          style={{
            backgroundColor: isBgDark ? '#0B0F17' : '#FFFFFF',
            borderColor: isBgDark ? '#334155' : '#94A3B8',
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 18).toFixed(1)}px)`,
          }}
        >
          <div className="w-12 h-1.5 rounded-full mx-auto mb-3" style={{ backgroundColor: `${text}22` }} />
          <div className="text-[10px] font-extrabold tracking-widest uppercase" style={{ color: `${text}80` }}>
            {header}
          </div>
          <div
            className="mt-1 font-black tracking-tight"
            style={{ fontSize: isPortrait ? '1.35rem' : '1.6rem', fontVariantNumeric: 'tabular-nums', color: text }}
          >
            {mainVal}
          </div>
          <svg width="100%" height="52" viewBox="0 0 180 50" fill="none" className="my-2">
            <path
              d="M 4 42 L 36 38 L 62 40 L 82 14 L 106 34 L 130 22 L 152 36 L 176 28"
              stroke={accent}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={sparkStroke.strokeDasharray}
              strokeDashoffset={sparkStroke.strokeDashoffset}
            />
          </svg>
          <div
            className="rounded-xl border px-3 py-2 text-xs font-bold"
            style={{
              backgroundColor: `${accent}14`,
              borderColor: `${accent}44`,
              color: accent,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {secondaryVal}
          </div>
        </div>
      );
    }

    case 'ai-prompt-chat-mockup': {
      const enter = easeValue(clamp01(timeSeconds / 0.32), 'power3.out');
      const typedLen = Math.floor(clamp01((timeSeconds - 0.18) / 1.35) * headline.length);
      const visiblePrompt = headline.slice(0, Math.max(1, typedLen));
      const sendPulse = 1 + Math.sin(clamp01((timeSeconds - 1.55) / 0.25) * Math.PI) * 0.12;
      return (
        <div
          className={`rounded-2xl border overflow-hidden select-none w-full text-left ${
            isPortrait ? 'max-w-[238px]' : 'max-w-[540px]'
          }`}
          style={{
            backgroundColor: isBgDark ? '#111622' : '#FFFFFF',
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
          }}
        >
          <div className="px-4 py-2.5 border-b flex items-center justify-between" style={{ borderColor: surfaceBorder }}>
            <span className="text-[11px] font-extrabold tracking-wider uppercase" style={{ color: `${text}88` }}>
              AI Assistant
            </span>
            <div className="flex gap-1">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: `${text}28` }} />
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: `${text}28` }} />
            </div>
          </div>
          <div className={isPortrait ? 'p-3.5' : 'p-6'}>
            <div
              className="rounded-xl border px-3.5 py-3 flex items-center justify-between gap-3"
              style={{
                backgroundColor: isBgDark ? '#0B0F17' : '#F8FAFC',
                borderColor: surfaceBorder,
              }}
            >
              <span
                className="font-medium leading-snug"
                style={{ fontSize: isPortrait ? '0.8rem' : '1rem', color: text }}
              >
                {visiblePrompt}
              </span>
              <span
                className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-black"
                style={{ backgroundColor: accent, transform: `scale(${sendPulse.toFixed(3)})` }}
              >
                ↑
              </span>
            </div>
          </div>
        </div>
      );
    }

    case 'floating-file-icon-badge': {
      const [fileTag = 'PDF', title = headline] = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim())
        : ['PDF', headline];
      const enter = easeValue(clamp01(timeSeconds / 0.34), 'power3.out');
      return (
        <div
          className="flex flex-col items-center text-center select-none"
          style={{
            opacity: enter,
            transform: `translateY(${((1 - enter) * 14).toFixed(1)}px) scale(${(0.9 + enter * 0.1).toFixed(3)})`,
          }}
        >
          <div
            className="rounded-2xl border-2 flex flex-col items-center justify-center relative mb-3"
            style={{
              width: isPortrait ? 88 : 108,
              height: isPortrait ? 104 : 126,
              backgroundColor: isBgDark ? '#0B0F17' : '#FFFFFF',
              borderColor: accent,
              boxShadow: `0 18px 36px ${accent}33`,
            }}
          >
            <svg width={isPortrait ? 44 : 54} height={isPortrait ? 44 : 54} viewBox="0 0 48 48" fill="none">
              <path d="M12 6H29L37 14V42H12V6Z" fill={isBgDark ? '#E2E8F0' : '#F1F5F9'} />
              <path d="M29 6L37 14H29V6Z" fill="#94A3B8" />
              <rect x="8" y="22" width="32" height="12" rx="3" fill={accent} />
            </svg>
            <span
              className="absolute font-black text-white tracking-wider uppercase"
              style={{ fontSize: isPortrait ? '10px' : '12px', top: isPortrait ? '51px' : '61px' }}
            >
              {fileTag.slice(0, 6)}
            </span>
          </div>
          {title && (
            <div
              className="font-extrabold tracking-tight"
              style={{ fontSize: isPortrait ? '1rem' : '1.35rem', color: text }}
            >
              {title}
            </div>
          )}
        </div>
      );
    }

    case 'who-problem-solution-triad': {
      const rawItems = items && items.length > 0 ? items : headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean);
      const revealTimes = resolveItemRevealTimes({
        items: rawItems,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.1,
        stepIntervalSec: 0.18,
      });
      return (
        <div
          className={`grid w-full select-none ${
            isPortrait ? 'grid-cols-1 gap-2.5 max-w-[238px]' : 'grid-cols-3 gap-3.5 max-w-[600px]'
          }`}
        >
          {rawItems.map((raw, idx) => {
            const colonIdx = raw.indexOf(':');
            const tag = colonIdx >= 0 ? raw.slice(0, colonIdx).trim() : `STAGE ${idx + 1}`;
            const body = colonIdx >= 0 ? raw.slice(colonIdx + 1).trim() : raw;
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.34), 'power3.out');
            const isLast = idx === rawItems.length - 1;
            return (
              <div
                key={`${raw}-${idx}`}
                className="rounded-2xl border p-4 text-left flex flex-col justify-between"
                style={{
                  backgroundColor: isLast ? `${accent}16` : surfaceBg,
                  borderColor: isLast ? accent : surfaceBorder,
                  boxShadow: subtleShadow,
                  opacity: p,
                  transform: `translateY(${((1 - p) * 14).toFixed(1)}px)`,
                }}
              >
                <div className="text-[11px] font-black tracking-wider uppercase" style={{ color: accent }}>
                  {tag}
                </div>
                <div className="mt-2 font-extrabold leading-snug" style={{ fontSize: isPortrait ? '0.88rem' : '1.05rem', color: text }}>
                  {body}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    case 'risk-reversal-guarantee-seal': {
      const [badge = '100% GUARANTEE', statement = headline] = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim())
        : ['RISK-FREE GUARANTEE', headline];
      const enter = easeValue(clamp01(timeSeconds / 0.34), 'power3.out');
      return (
        <div
          className={`rounded-2xl border p-5 flex flex-col items-center text-center select-none w-full ${
            isPortrait ? 'max-w-[236px]' : 'max-w-[460px]'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: `${accent}66`,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `scale(${(0.92 + enter * 0.08).toFixed(3)})`,
          }}
        >
          <svg width={isPortrait ? 44 : 54} height={isPortrait ? 44 : 54} viewBox="0 0 48 48" fill="none" className="mb-3">
            <path
              d="M24 5L40 11V23C40 33 33 40 24 44C15 40 8 33 8 23V11L24 5Z"
              fill={`${accent}20`}
              stroke={accent}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path d="M17 24L22 29L31 19" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="text-xs font-black tracking-widest uppercase" style={{ color: accent }}>
            {badge}
          </div>
          <div className="mt-2 font-extrabold leading-snug" style={{ fontSize: isPortrait ? '1rem' : '1.35rem', color: text }}>
            {statement}
          </div>
        </div>
      );
    }

    case 'service-vs-product-tiers': {
      const rawTiers = items && items.length > 0 ? items : headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean);
      const revealTimes = resolveItemRevealTimes({
        items: rawTiers,
        itemTimestampsSec,
        wordTimestamps,
        beatStartSec,
        baseDelaySec: 0.1,
        stepIntervalSec: 0.16,
      });
      return (
        <div
          className={`flex items-stretch justify-center w-full select-none ${
            isPortrait ? 'flex-col gap-2.5 max-w-[236px]' : 'flex-row gap-3.5 max-w-[580px]'
          }`}
        >
          {rawTiers.map((raw, idx) => {
            const colonIdx = raw.indexOf(':');
            const name = colonIdx >= 0 ? raw.slice(0, colonIdx).trim() : raw;
            const price = colonIdx >= 0 ? raw.slice(colonIdx + 1).trim() : '';
            const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.1)) / 0.34), 'power3.out');
            const isFeatured = idx === rawTiers.length - 1;
            return (
              <div
                key={`${raw}-${idx}`}
                className="flex-1 rounded-2xl border p-4 text-center flex flex-col justify-center"
                style={{
                  backgroundColor: isFeatured ? `${accent}18` : surfaceBg,
                  borderColor: isFeatured ? accent : surfaceBorder,
                  boxShadow: subtleShadow,
                  opacity: p,
                  transform: `translateY(${((1 - p) * 14).toFixed(1)}px)`,
                }}
              >
                <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: isFeatured ? accent : `${text}99` }}>
                  {name}
                </div>
                {price && (
                  <div
                    className="mt-1.5 font-black tracking-tight"
                    style={{ fontSize: isPortrait ? '1.35rem' : '1.75rem', fontVariantNumeric: 'tabular-nums', color: text }}
                  >
                    {price}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    case 'editorial-serif-callout': {
      const [eyebrow = 'CORE PRINCIPLE', quote = headline] = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim())
        : ['CORE PRINCIPLE', headline];
      const enter = easeValue(clamp01(timeSeconds / 0.36), 'power3.out');
      const ruleWipe = easeValue(clamp01((timeSeconds - 0.18) / 0.4), 'power3.out');
      return (
        <div className={`flex flex-col items-center text-center select-none ${isPortrait ? 'max-w-[238px]' : 'max-w-[560px]'}`}>
          <div className="text-[11px] font-black tracking-[0.2em] uppercase mb-3" style={{ color: accent, opacity: enter }}>
            {eyebrow}
          </div>
          <div
            className="font-serif font-bold tracking-[-0.02em] leading-[1.18]"
            style={{
              fontSize: isPortrait ? '1.45rem' : '2.35rem',
              color: text,
              opacity: enter,
              transform: `translateY(${((1 - enter) * 12).toFixed(1)}px)`,
            }}
          >
            {quote}
          </div>
          <div
            className="mt-4 h-[3px] rounded-full"
            style={{ width: `${Math.round(ruleWipe * (isPortrait ? 72 : 110))}px`, backgroundColor: accent }}
          />
        </div>
      );
    }

    case 'time-budget-allocation-bar': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [];
      const titleText = parts.length > 1 ? parts[0] : headline;
      const rawSegments: string[] =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : extractDynamicItemsFromText(headline, [
                'Sleep & Basics: 68',
                'Deep Work: 50',
                'Life & Rest: 50',
              ]).items;

      const parsedSegments = rawSegments.map((seg, idx) => {
        const colonIdx = seg.indexOf(':');
        const label = colonIdx >= 0 ? seg.slice(0, colonIdx).trim() : seg;
        const valText = colonIdx >= 0 ? seg.slice(colonIdx + 1).trim() : '';
        const numMatch = valText.match(/[\d.]+/);
        const num = numMatch ? Math.max(1, Number(numMatch[0])) : 1;
        const palette = [
          isBgDark ? '#64748B' : '#94A3B8',
          accent,
          '#10B981',
          '#F59E0B',
          '#8B5CF6',
        ];
        return {
          label,
          valText: valText || `${num}`,
          num,
          color: palette[idx % palette.length],
        };
      });

      const totalVal = parsedSegments.reduce((acc, s) => acc + s.num, 0) || 1;
      const headerProgress = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const revealTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: rawSegments,
        beatStartSec,
        baseDelaySec: 0.16,
        stepIntervalSec: 0.18,
      });

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[600px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: headerProgress,
            transform: `translateY(${((1 - headerProgress) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-baseline justify-between gap-2 mb-3.5">
            <div
              className="font-black tracking-tight"
              style={{
                fontSize: isPortrait ? '1.05rem' : '1.45rem',
                fontVariantNumeric: 'tabular-nums',
                color: text,
              }}
            >
              {titleText}
            </div>
            <div
              className="text-[11px] font-extrabold uppercase tracking-wider shrink-0"
              style={{ color: accent, fontVariantNumeric: 'tabular-nums' }}
            >
              {Math.round(totalVal)} Total
            </div>
          </div>

          {/* Segmented Proportional Bar */}
          <div
            className="w-full rounded-xl overflow-hidden flex gap-1 p-1 border"
            style={{
              height: isPortrait ? '28px' : '36px',
              backgroundColor: isBgDark ? 'rgba(255,255,255,0.04)' : '#F1F5F9',
              borderColor: surfaceBorder,
            }}
          >
            {parsedSegments.map((seg, idx) => {
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.16)) / 0.42), 'power3.out');
              const sharePct = (seg.num / totalVal) * 100;
              return (
                <div
                  key={`${seg.label}-${idx}`}
                  className="h-full rounded-lg transition-none"
                  style={{
                    width: `${(sharePct * p).toFixed(2)}%`,
                    backgroundColor: seg.color,
                    opacity: p,
                  }}
                />
              );
            })}
          </div>

          {/* Dynamic Legend Pills */}
          <div className={`mt-3.5 grid gap-2 ${isPortrait ? 'grid-cols-1' : 'grid-cols-3'}`}>
            {parsedSegments.map((seg, idx) => {
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.16)) / 0.34), 'power3.out');
              return (
                <div
                  key={`${seg.label}-legend-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                  style={{
                    borderColor: surfaceBorder,
                    backgroundColor: isBgDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                    opacity: p,
                    transform: `translateY(${((1 - p) * 6).toFixed(1)}px)`,
                  }}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-[11px] font-bold truncate" style={{ color: `${text}CC` }}>
                      {seg.label}
                    </span>
                  </span>
                  <span
                    className="text-xs font-black shrink-0"
                    style={{ color: text, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {seg.valText}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'friction-curve-diagram': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts[0] || headline;
      const peakLabel = parts[1] || 'Friction';
      const flowLabel = parts[2] || 'Momentum';

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const drawProgress = easeValue(clamp01((timeSeconds - 0.14) / 1.1), 'power2.out');
      const peakReveal = easeValue(clamp01((timeSeconds - 0.38) / 0.28), 'power3.out');
      const flowReveal = easeValue(clamp01((timeSeconds - 0.85) / 0.28), 'power3.out');

      // Smooth cubic path: starts at bottom-left, rises over friction hump, drops into smooth momentum rise
      const curveStroke = computeWhiteboardStrokeProps(drawProgress, 440);
      // Sample animated dot along the conceptual curve
      const dotX = 24 + drawProgress * 312;
      const dotY =
        drawProgress < 0.35
          ? 112 - Math.sin((drawProgress / 0.35) * Math.PI * 0.5) * 62
          : drawProgress < 0.6
            ? 50 + ((drawProgress - 0.35) / 0.25) * 44
            : 94 - ((drawProgress - 0.6) / 0.4) * 68;

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[560px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div
            className="font-black tracking-tight mb-3 text-center"
            style={{ fontSize: isPortrait ? '1rem' : '1.35rem', color: text }}
          >
            {titleText}
          </div>

          <div className="relative w-full">
            <svg viewBox="0 0 360 140" className="w-full h-auto overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="frictionHumpFill" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={accent} stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Baseline */}
              <line
                x1="20"
                y1="120"
                x2="340"
                y2="120"
                stroke={isBgDark ? 'rgba(255,255,255,0.14)' : '#CBD5E1'}
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />

              {/* Soft shaded friction hump area */}
              <path
                d="M24 112 C 70 46, 118 46, 152 84 C 185 112, 245 78, 336 26 L 336 120 L 24 120 Z"
                fill="url(#frictionHumpFill)"
                opacity={drawProgress}
              />

              {/* Main conceptual curve */}
              <path
                d="M24 112 C 70 46, 118 46, 152 84 C 185 112, 245 78, 336 26"
                fill="none"
                stroke={accent}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={curveStroke.strokeDasharray}
                strokeDashoffset={curveStroke.strokeDashoffset}
              />

              {/* Animated rider dot */}
              {drawProgress > 0.02 && (
                <circle
                  cx={dotX}
                  cy={dotY}
                  r="6"
                  fill={text}
                  stroke={accent}
                  strokeWidth="3"
                />
              )}
            </svg>

            {/* Peak & Flow labels */}
            <div className="flex items-center justify-between mt-1 px-2">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border"
                style={{
                  borderColor: `${accent}55`,
                  backgroundColor: `${accent}18`,
                  color: accent,
                  opacity: peakReveal,
                }}
              >
                {peakLabel}
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border"
                style={{
                  borderColor: '#10B98155',
                  backgroundColor: '#10B98118',
                  color: '#10B981',
                  opacity: flowReveal,
                }}
              >
                {flowLabel}
              </span>
            </div>
          </div>
        </div>
      );
    }

    case 'quest-season-board': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const seasonLabel = parts.length > 1 ? parts[0] : '90-DAY SEASON';
      const mainQuestRaw = parts.length > 1 ? parts[1] : headline;
      const mainQuestText = mainQuestRaw.replace(/^main(\s*quest)?\s*:\s*/i, '').trim();
      const sideQuests =
        items && items.length > 0
          ? items
          : parts.length > 2
            ? parts.slice(2).map((s) => s.replace(/^side(\s*quest)?\s*:\s*/i, '').trim())
            : ['3 Workouts / Week', 'Weekly Essay'];

      const heroEnter = easeValue(clamp01(timeSeconds / 0.34), 'power3.out');
      const sideTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: sideQuests,
        beatStartSec,
        baseDelaySec: 0.28,
        stepIntervalSec: 0.16,
      });

      return (
        <div
          className={`flex flex-col w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-2.5' : 'max-w-[580px] gap-3.5'
          }`}
        >
          {/* Season Eyebrow */}
          <div className="flex items-center justify-between px-1" style={{ opacity: heroEnter }}>
            <span className="text-[11px] font-black tracking-[0.18em] uppercase" style={{ color: accent }}>
              {seasonLabel}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: `${text}80` }}>
              1 Main • {sideQuests.length} Side
            </span>
          </div>

          {/* Hero Main Quest Card */}
          <div
            className={`rounded-2xl border-l-4 border ${isPortrait ? 'p-3.5' : 'p-5'}`}
            style={{
              backgroundColor: isBgDark ? `${accent}14` : '#FFFFFF',
              borderColor: surfaceBorder,
              borderLeftColor: accent,
              boxShadow: subtleShadow,
              opacity: heroEnter,
              transform: `translateY(${((1 - heroEnter) * 10).toFixed(1)}px)`,
            }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2.5" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span className="text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: accent }}>
                Main Quest
              </span>
            </div>
            <div
              className="font-black tracking-tight leading-snug"
              style={{ fontSize: isPortrait ? '1.1rem' : '1.5rem', color: text }}
            >
              {mainQuestText}
            </div>
          </div>

          {/* Dynamic Side Quests */}
          <div className={`grid gap-2.5 ${isPortrait ? 'grid-cols-1' : sideQuests.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {sideQuests.map((quest, idx) => {
              const p = easeValue(clamp01((timeSeconds - (sideTimes[idx] ?? 0.28)) / 0.32), 'power3.out');
              return (
                <div
                  key={`${quest}-${idx}`}
                  className="rounded-xl border px-3.5 py-2.5"
                  style={{
                    backgroundColor: surfaceBg,
                    borderColor: surfaceBorder,
                    opacity: p,
                    transform: `translateY(${((1 - p) * 8).toFixed(1)}px)`,
                  }}
                >
                  <div className="text-[9px] font-extrabold uppercase tracking-wider mb-0.5" style={{ color: `${text}80` }}>
                    Side Quest {idx + 1}
                  </div>
                  <div className="text-xs font-bold leading-snug" style={{ color: text }}>
                    {quest}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'ai-vs-human-split-meter': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const splitHeader = parts[0] || headline;
      const pctMatches = splitHeader.match(/\b(\d{1,3})\s*%/g) || [];
      const aiPct = pctMatches[0] ? Math.min(95, Math.max(5, parseInt(pctMatches[0], 10))) : 85;
      const humanPct = pctMatches[1] ? Math.min(95, Math.max(5, parseInt(pctMatches[1], 10))) : 100 - aiPct;

      const factorItems: string[] =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : ['Startup Cost: $0', 'Learning Curve: Low', 'Tools: 2', 'Competition: Medium'];

      const enter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const barFill = easeValue(clamp01((timeSeconds - 0.14) / 0.55), 'power3.out');
      const revealTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: factorItems,
        beatStartSec,
        baseDelaySec: 0.24,
        stepIntervalSec: 0.14,
      });

      const animatedAi = Math.round(aiPct * barFill);
      const animatedHuman = Math.round(humanPct * barFill);

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[590px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          {/* Split Header */}
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accent }} />
              <span className="text-xs font-black uppercase tracking-wider" style={{ color: accent, fontVariantNumeric: 'tabular-nums' }}>
                AI {animatedAi}%
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: `${text}75` }}>
              Effort Split
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider" style={{ color: '#F59E0B', fontVariantNumeric: 'tabular-nums' }}>
                Human {animatedHuman}%
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            </div>
          </div>

          {/* Dual Ratio Bar */}
          <div
            className="w-full rounded-xl overflow-hidden flex gap-1 p-1 border mb-4"
            style={{
              height: isPortrait ? '22px' : '28px',
              backgroundColor: isBgDark ? 'rgba(255,255,255,0.04)' : '#F1F5F9',
              borderColor: surfaceBorder,
            }}
          >
            <div
              className="h-full rounded-lg"
              style={{
                width: `${(aiPct * barFill).toFixed(1)}%`,
                backgroundColor: accent,
              }}
            />
            <div
              className="h-full rounded-lg bg-amber-500"
              style={{
                width: `${(humanPct * barFill).toFixed(1)}%`,
              }}
            />
          </div>

          {/* Dynamic Factor Scorecard Pills */}
          <div
            className={`grid gap-2 ${
              isPortrait
                ? 'grid-cols-2'
                : factorItems.length >= 4
                  ? 'grid-cols-4'
                  : factorItems.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2'
            }`}
          >
            {factorItems.map((raw, idx) => {
              const colonIdx = raw.indexOf(':');
              const label = colonIdx >= 0 ? raw.slice(0, colonIdx).trim() : `Metric ${idx + 1}`;
              const val = colonIdx >= 0 ? raw.slice(colonIdx + 1).trim() : raw;
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.24)) / 0.3), 'power3.out');
              return (
                <div
                  key={`${raw}-${idx}`}
                  className="rounded-xl border px-3 py-2.5 text-left"
                  style={{
                    borderColor: surfaceBorder,
                    backgroundColor: isBgDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                    opacity: p,
                    transform: `translateY(${((1 - p) * 8).toFixed(1)}px)`,
                  }}
                >
                  <div className="text-[9px] font-extrabold uppercase tracking-wider truncate" style={{ color: `${text}80` }}>
                    {label}
                  </div>
                  <div
                    className="mt-0.5 text-xs sm:text-sm font-black truncate"
                    style={{ color: text, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {val}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'before-after-visual-transform': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts.length > 1 ? parts[0] : 'AI Visual Upgrade';
      const compareLine = parts.length > 1 ? parts[1] : headline;
      const arrowSplit = compareLine.split(/\s*(?:→|->)\s*/);
      const beforeLabel = arrowSplit[0]?.trim() || 'Before';
      const afterLabel = arrowSplit[1]?.trim() || 'After';

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const wipe = easeValue(clamp01((timeSeconds - 0.25) / 0.9), 'power2.inOut');
      const splitPct = 22 + wipe * 56; // Sweeps smoothly from 22% to 78%

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-3.5' : 'max-w-[580px] p-5'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-black tracking-tight truncate" style={{ fontSize: isPortrait ? '0.95rem' : '1.25rem', color: text }}>
              {titleText}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider shrink-0" style={{ color: accent }}>
              Before → After
            </span>
          </div>

          <div
            className="relative w-full rounded-xl overflow-hidden border"
            style={{
              height: isPortrait ? '138px' : '180px',
              borderColor: surfaceBorder,
              backgroundColor: isBgDark ? 'rgba(255,255,255,0.03)' : '#F1F5F9',
            }}
          >
            {/* Base Layer: BEFORE */}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
              <span
                className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border mb-2"
                style={{ borderColor: surfaceBorder, color: `${text}88` }}
              >
                Before
              </span>
              <div className="font-bold text-sm sm:text-base max-w-[80%]" style={{ color: `${text}99` }}>
                {beforeLabel}
              </div>
            </div>

            {/* Revealed Layer: AFTER */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
              style={{
                clipPath: `inset(0 ${(100 - splitPct).toFixed(1)}% 0 0)`,
                backgroundColor: isBgDark ? `${accent}22` : '#ECFDF5',
              }}
            >
              <span
                className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest mb-2"
                style={{ backgroundColor: accent, color: '#090D16' }}
              >
                After AI
              </span>
              <div className="font-black text-sm sm:text-lg max-w-[80%]" style={{ color: text }}>
                {afterLabel}
              </div>
            </div>

            {/* Animated Wipe Divider */}
            <div
              className="absolute top-0 bottom-0 w-[2px]"
              style={{
                left: `${splitPct.toFixed(1)}%`,
                backgroundColor: accent,
                boxShadow: `0 0 12px ${accent}`,
              }}
            >
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shadow-md"
                style={{ backgroundColor: accent, color: '#090D16' }}
              >
                ↔
              </div>
            </div>
          </div>
        </div>
      );
    }

    case 'tool-stack-pill-chain': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts.length > 1 ? parts[0] : 'AI Tool Stack';
      const toolList: string[] =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : extractDynamicItemsFromText(headline, ['Meta Ad Library', 'AI Image Gen', 'Short-Form Editor']).items;

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const revealTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: toolList,
        beatStartSec,
        baseDelaySec: 0.14,
        stepIntervalSec: 0.2,
      });

      return (
        <div
          className={`flex flex-col items-center w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-2.5' : 'max-w-[620px] gap-4'
          }`}
          style={{ opacity: enter }}
        >
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-[0.16em]" style={{ color: accent }}>
              {titleText}
            </span>
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-black border"
              style={{ borderColor: `${accent}44`, color: text }}
            >
              {toolList.length} Tools
            </span>
          </div>

          <div
            className={`flex items-center justify-center w-full ${
              isPortrait ? 'flex-col gap-2' : 'flex-row flex-wrap gap-2.5'
            }`}
          >
            {toolList.map((tool, idx) => {
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.14)) / 0.3), 'power3.out');
              return (
                <React.Fragment key={`${tool}-${idx}`}>
                  <div
                    className="rounded-xl border px-3.5 py-2.5 flex items-center gap-2 shadow-sm"
                    style={{
                      backgroundColor: surfaceBg,
                      borderColor: idx === toolList.length - 1 ? accent : surfaceBorder,
                      boxShadow: subtleShadow,
                      opacity: p,
                      transform: `translateY(${((1 - p) * 8).toFixed(1)}px)`,
                    }}
                  >
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0"
                      style={{
                        backgroundColor: `${accent}24`,
                        color: accent,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap" style={{ color: text }}>
                      {tool}
                    </span>
                  </div>
                  {idx < toolList.length - 1 && (
                    <span
                      className="text-xs font-black select-none"
                      style={{ color: accent, opacity: p }}
                      aria-hidden="true"
                    >
                      {isPortrait ? '↓' : '→'}
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      );
    }

    case 'mentor-lesson-callout': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const speakerName = parts.length >= 3 ? parts[0] : parts.length === 2 ? parts[0] : 'Top 0.01% Mentor';
      const speakerRole = parts.length >= 3 ? parts[1] : 'Founder & Operator';
      const lessonText = parts.length >= 3 ? parts.slice(2).join(' — ') : parts.length === 2 ? parts[1] : headline;

      const initials = speakerName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('');

      const enter = easeValue(clamp01(timeSeconds / 0.32), 'power3.out');
      const lessonReveal = easeValue(clamp01((timeSeconds - 0.16) / 0.36), 'power3.out');

      return (
        <div
          className={`rounded-2xl border border-l-4 w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[600px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            borderLeftColor: accent,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 12).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-center gap-3 mb-3.5">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-black text-xs shrink-0 border"
              style={{
                backgroundColor: `${accent}20`,
                borderColor: `${accent}55`,
                color: accent,
              }}
            >
              {initials || 'M'}
            </div>
            <div className="min-w-0 text-left">
              <div className="text-xs sm:text-sm font-black truncate" style={{ color: text }}>
                {speakerName}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: accent }}>
                {speakerRole}
              </div>
            </div>
          </div>

          <div
            className="font-bold tracking-tight leading-snug text-left"
            style={{
              fontSize: isPortrait ? '1.05rem' : '1.45rem',
              color: text,
              opacity: lessonReveal,
              transform: `translateY(${((1 - lessonReveal) * 8).toFixed(1)}px)`,
            }}
          >
            &ldquo;{lessonText}&rdquo;
          </div>
        </div>
      );
    }

    case 'venn-overlap-diagram': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const centerLabel = parts.length >= 3 ? parts[0] : 'Sweet Spot';
      const circleLabels =
        items && items.length >= 2
          ? items.slice(0, 3)
          : parts.length >= 4
            ? parts.slice(1, 4)
            : parts.length === 3
              ? parts
              : ['Skill', 'Passion', 'Demand'];

      const isTwoCircle = circleLabels.length === 2;
      const enter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const converge = easeValue(clamp01((timeSeconds - 0.12) / 0.7), 'power3.out');
      const centerReveal = easeValue(clamp01((timeSeconds - 0.58) / 0.32), 'power3.out');

      const spread = (1 - converge) * 28;
      const colors = [accent, '#10B981', '#A78BFA'];

      return (
        <div
          className={`flex flex-col items-center w-full select-none ${
            isPortrait ? 'max-w-[244px]' : 'max-w-[520px]'
          }`}
          style={{ opacity: enter }}
        >
          <svg
            viewBox="0 0 320 220"
            className={isPortrait ? 'w-[228px] h-auto' : 'w-[360px] h-auto'}
            aria-hidden="true"
          >
            {isTwoCircle ? (
              <>
                <circle
                  cx={126 - spread}
                  cy={110}
                  r={66}
                  fill={`${colors[0]}26`}
                  stroke={colors[0]}
                  strokeWidth="2.5"
                />
                <circle
                  cx={194 + spread}
                  cy={110}
                  r={66}
                  fill={`${colors[1]}26`}
                  stroke={colors[1]}
                  strokeWidth="2.5"
                />
                <text x={88 - spread} y={114} textAnchor="middle" fill={text} fontSize="12" fontWeight="800">
                  {circleLabels[0]}
                </text>
                <text x={232 + spread} y={114} textAnchor="middle" fill={text} fontSize="12" fontWeight="800">
                  {circleLabels[1]}
                </text>
              </>
            ) : (
              <>
                <circle
                  cx={160}
                  cy={82 - spread}
                  r={62}
                  fill={`${colors[0]}26`}
                  stroke={colors[0]}
                  strokeWidth="2.5"
                />
                <circle
                  cx={122 - spread}
                  cy={138 + spread * 0.6}
                  r={62}
                  fill={`${colors[1]}26`}
                  stroke={colors[1]}
                  strokeWidth="2.5"
                />
                <circle
                  cx={198 + spread}
                  cy={138 + spread * 0.6}
                  r={62}
                  fill={`${colors[2]}26`}
                  stroke={colors[2]}
                  strokeWidth="2.5"
                />
                <text x={160} y={50 - spread} textAnchor="middle" fill={text} fontSize="11.5" fontWeight="800">
                  {circleLabels[0]}
                </text>
                <text x={94 - spread} y={156 + spread * 0.6} textAnchor="middle" fill={text} fontSize="11.5" fontWeight="800">
                  {circleLabels[1]}
                </text>
                <text x={226 + spread} y={156 + spread * 0.6} textAnchor="middle" fill={text} fontSize="11.5" fontWeight="800">
                  {circleLabels[2]}
                </text>
              </>
            )}

            {/* Center Sweet Spot Pill */}
            <g opacity={centerReveal}>
              <rect
                x={112}
                y={isTwoCircle ? 95 : 104}
                width={96}
                height={28}
                rx={14}
                fill={accent}
              />
              <text
                x={160}
                y={isTwoCircle ? 113 : 122}
                textAnchor="middle"
                fill="#090D16"
                fontSize="10.5"
                fontWeight="900"
              >
                {centerLabel.slice(0, 14)}
              </text>
            </g>
          </svg>
        </div>
      );
    }

    case 'power-law-outlier-card': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const outlierStat = parts[0] || 'Top 0.01%';
      const subtitle = parts[1] || '#1 Takes All vs Baseline Zero';

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const barHeights = [14, 18, 22, 28, 100];
      const labels = ['50%', '20%', '5%', '1%', '#1'];

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[540px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div
              className="font-black tracking-tight"
              style={{
                fontSize: isPortrait ? '1.35rem' : '1.9rem',
                fontVariantNumeric: 'tabular-nums',
                color: accent,
              }}
            >
              {outlierStat}
            </div>
            <div className="text-[11px] font-bold text-right" style={{ color: `${text}BB` }}>
              {subtitle}
            </div>
          </div>

          {/* Power-Law Exponential Bars */}
          <div
            className="flex items-end gap-2.5 px-2 pt-2 border-b"
            style={{
              height: isPortrait ? '106px' : '132px',
              borderColor: surfaceBorder,
            }}
          >
            {barHeights.map((h, idx) => {
              const isOutlier = idx === barHeights.length - 1;
              const delay = isOutlier ? 0.42 : 0.08 + idx * 0.07;
              const p = easeValue(clamp01((timeSeconds - delay) / (isOutlier ? 0.45 : 0.28)), 'power3.out');
              return (
                <div key={labels[idx]} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
                  <div
                    className="w-full rounded-t-lg"
                    style={{
                      height: `${Math.max(4, h * p)}%`,
                      backgroundColor: isOutlier ? accent : isBgDark ? 'rgba(255,255,255,0.16)' : '#CBD5E1',
                    }}
                  />
                  <span
                    className="text-[10px] font-black pb-1"
                    style={{
                      color: isOutlier ? accent : `${text}75`,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {labels[idx]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'concept-mashup-synthesis': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const resultTitle = parts.length > 1 ? parts[0] : 'Breakthrough Idea';
      const equationText = parts.length > 1 ? parts[1] : headline;
      const ingredients: string[] =
        items && items.length > 0
          ? items
          : equationText.split(/\s*\+\s*/).map((s) => s.trim()).filter(Boolean);

      const safeIngredients = ingredients.length >= 2 ? ingredients : ['Existing Concept A', 'New Mechanism B'];
      const revealTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: safeIngredients,
        beatStartSec,
        baseDelaySec: 0.12,
        stepIntervalSec: 0.18,
      });
      const resultReveal = easeValue(
        clamp01((timeSeconds - ((revealTimes[safeIngredients.length - 1] ?? 0.3) + 0.25)) / 0.36),
        'power3.out'
      );

      return (
        <div
          className={`flex flex-col items-center w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-2.5' : 'max-w-[620px] gap-3.5'
          }`}
        >
          {/* Ingredient Cards with + Connectors */}
          <div
            className={`flex items-center justify-center w-full ${
              isPortrait ? 'flex-col gap-1.5' : 'flex-row flex-wrap gap-2'
            }`}
          >
            {safeIngredients.map((ing, idx) => {
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.12)) / 0.3), 'power3.out');
              return (
                <React.Fragment key={`${ing}-${idx}`}>
                  <div
                    className="rounded-xl border px-3.5 py-2 text-center"
                    style={{
                      backgroundColor: surfaceBg,
                      borderColor: surfaceBorder,
                      boxShadow: subtleShadow,
                      opacity: p,
                      transform: `translateY(${((1 - p) * 8).toFixed(1)}px)`,
                    }}
                  >
                    <span className="text-xs sm:text-sm font-extrabold" style={{ color: text }}>
                      {ing}
                    </span>
                  </div>
                  {idx < safeIngredients.length - 1 && (
                    <span className="text-sm font-black" style={{ color: accent, opacity: p }} aria-hidden="true">
                      +
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Downward Synthesis Arrow */}
          <div className="text-sm font-black" style={{ color: accent, opacity: resultReveal }} aria-hidden="true">
            ↓
          </div>

          {/* Synthesized Breakthrough Card */}
          <div
            className={`rounded-2xl border-2 text-center w-full ${
              isPortrait ? 'max-w-[230px] px-4 py-3' : 'max-w-[380px] px-6 py-4'
            }`}
            style={{
              backgroundColor: isBgDark ? `${accent}1A` : '#FFFFFF',
              borderColor: accent,
              boxShadow: subtleShadow,
              opacity: resultReveal,
              transform: `scale(${(0.92 + 0.08 * resultReveal).toFixed(3)})`,
            }}
          >
            <div className="text-[10px] font-black uppercase tracking-[0.18em] mb-1" style={{ color: accent }}>
              Mashup Result
            </div>
            <div className="font-black tracking-tight" style={{ fontSize: isPortrait ? '1.15rem' : '1.65rem', color: text }}>
              {resultTitle}
            </div>
          </div>
        </div>
      );
    }

    case 'mode-isolation-rooms': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts.length > 1 ? parts[0] : 'Separate Modes';
      const roomItems: string[] =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : ['Dreamer: Generate', 'Builder: Draft', 'Editor: Cut'];

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const revealTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: roomItems,
        beatStartSec,
        baseDelaySec: 0.14,
        stepIntervalSec: 0.18,
      });

      return (
        <div
          className={`flex flex-col w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-2.5' : 'max-w-[600px] gap-3.5'
          }`}
          style={{ opacity: enter }}
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-black uppercase tracking-[0.16em]" style={{ color: accent }}>
              {titleText}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: `${text}80` }}>
              Never Mix Rooms
            </span>
          </div>

          <div
            className={`grid gap-2.5 ${
              isPortrait
                ? 'grid-cols-1'
                : roomItems.length >= 4
                  ? 'grid-cols-4'
                  : roomItems.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2'
            }`}
          >
            {roomItems.map((raw, idx) => {
              const colonIdx = raw.indexOf(':');
              const roomTitle = colonIdx >= 0 ? raw.slice(0, colonIdx).trim() : `Room ${idx + 1}`;
              const roomAction = colonIdx >= 0 ? raw.slice(colonIdx + 1).trim() : raw;
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.14)) / 0.32), 'power3.out');
              const roomColors = [accent, '#10B981', '#F59E0B', '#A78BFA'];
              const c = roomColors[idx % roomColors.length];
              return (
                <div
                  key={`${raw}-${idx}`}
                  className="rounded-2xl border p-3.5 text-left flex flex-col justify-between"
                  style={{
                    backgroundColor: surfaceBg,
                    borderColor: surfaceBorder,
                    borderTopWidth: '3px',
                    borderTopColor: c,
                    boxShadow: subtleShadow,
                    opacity: p,
                    transform: `translateY(${((1 - p) * 10).toFixed(1)}px)`,
                  }}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: c }}>
                      Room 0{idx + 1}
                    </span>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c }} />
                  </div>
                  <div className="font-black text-sm tracking-tight" style={{ color: text }}>
                    {roomTitle}
                  </div>
                  <div className="mt-1 text-[11px] font-semibold leading-snug" style={{ color: `${text}AA` }}>
                    {roomAction}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'surface-vs-mechanism-card': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const surfaceRaw = parts[0] || 'Surface: What People Copy';
      const mechRaw = parts[1] || 'Mechanism: Why It Actually Works';

      const surfaceText = surfaceRaw.replace(/^surface\s*:\s*/i, '').trim();
      const mechText = mechRaw.replace(/^mechanism\s*:\s*/i, '').trim();

      const surfaceEnter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const mechReveal = easeValue(clamp01((timeSeconds - 0.36) / 0.42), 'power3.out');

      return (
        <div
          className={`flex flex-col w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-2' : 'max-w-[560px] gap-3'
          }`}
        >
          {/* Top Layer: Surface (Muted / Crossed Out) */}
          <div
            className="rounded-2xl border px-4 py-3 text-left"
            style={{
              backgroundColor: isBgDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
              borderColor: surfaceBorder,
              opacity: surfaceEnter * 0.72,
              transform: `translateY(${((1 - surfaceEnter) * 8).toFixed(1)}px)`,
            }}
          >
            <div className="text-[10px] font-black uppercase tracking-[0.16em] mb-1" style={{ color: `${text}75` }}>
              Surface (Don&apos;t Copy This)
            </div>
            <div
              className="font-bold line-through decoration-2"
              style={{ fontSize: isPortrait ? '0.95rem' : '1.2rem', color: `${text}99` }}
            >
              {surfaceText}
            </div>
          </div>

          {/* Depth Arrow */}
          <div className="flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest" style={{ color: accent, opacity: mechReveal }}>
            <span>↓ Underneath Mechanism</span>
          </div>

          {/* Bottom Layer: Core Mechanism (Highlighted) */}
          <div
            className="rounded-2xl border-2 px-5 py-4 text-left"
            style={{
              backgroundColor: isBgDark ? `${accent}18` : '#ECFDF5',
              borderColor: accent,
              boxShadow: subtleShadow,
              opacity: mechReveal,
              transform: `translateY(${((1 - mechReveal) * 12).toFixed(1)}px)`,
            }}
          >
            <div className="text-[10px] font-black uppercase tracking-[0.16em] mb-1" style={{ color: accent }}>
              Core Mechanism (Copy This)
            </div>
            <div
              className="font-black tracking-tight leading-snug"
              style={{ fontSize: isPortrait ? '1.1rem' : '1.5rem', color: text }}
            >
              {mechText}
            </div>
          </div>
        </div>
      );
    }

    case 'j-curve-growth-chart': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts[0] || 'The J-Curve of Scale';
      const dipLabel = parts[1] || 'Reinvestment Dip';
      const scaleLabel = parts[2] || 'Exponential Scale';

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const drawProgress = easeValue(clamp01((timeSeconds - 0.14) / 1.15), 'power2.out');
      const dipReveal = easeValue(clamp01((timeSeconds - 0.35) / 0.28), 'power3.out');
      const scaleReveal = easeValue(clamp01((timeSeconds - 0.85) / 0.3), 'power3.out');

      const curveStroke = computeWhiteboardStrokeProps(drawProgress, 480);
      // Breakeven line at y = 78; curve starts at (24, 78), dips to bottom ~(120, 124), crosses breakeven ~(198, 78), climbs to (336, 18)
      const dotX = 24 + drawProgress * 312;
      const dotY =
        drawProgress < 0.35
          ? 78 + Math.sin((drawProgress / 0.35) * Math.PI * 0.5) * 44
          : drawProgress < 0.56
            ? 122 - ((drawProgress - 0.35) / 0.21) * 44
            : 78 - Math.pow((drawProgress - 0.56) / 0.44, 1.35) * 60;

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[570px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-black tracking-tight" style={{ fontSize: isPortrait ? '1rem' : '1.35rem', color: text }}>
              {titleText}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: `${text}80` }}>
              Breakeven Line
            </span>
          </div>

          <svg viewBox="0 0 360 140" className="w-full h-auto overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="jCurveScaleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
                <stop offset="100%" stopColor={accent} stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Breakeven Zero Line */}
            <line
              x1="20"
              y1="78"
              x2="340"
              y2="78"
              stroke={isBgDark ? 'rgba(255,255,255,0.22)' : '#94A3B8'}
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />

            {/* Positive Scale Fill */}
            <path
              d="M 198 78 C 248 56, 294 34, 336 18 L 336 78 Z"
              fill="url(#jCurveScaleGrad)"
              opacity={scaleReveal}
            />

            {/* J-Curve Path */}
            <path
              d="M 24 78 C 68 122, 118 128, 154 110 C 178 96, 188 86, 198 78 C 244 54, 294 34, 336 18"
              fill="none"
              stroke={accent}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={curveStroke.strokeDasharray}
              strokeDashoffset={curveStroke.strokeDashoffset}
            />

            {drawProgress > 0.02 && (
              <circle cx={dotX} cy={dotY} r="6" fill={text} stroke={accent} strokeWidth="3" />
            )}
          </svg>

          <div className="flex items-center justify-between gap-2 mt-2">
            <span
              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border"
              style={{
                borderColor: '#EF444455',
                backgroundColor: '#EF444418',
                color: '#F87171',
                opacity: dipReveal,
              }}
            >
              {dipLabel}
            </span>
            <span
              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border"
              style={{
                borderColor: `${accent}55`,
                backgroundColor: `${accent}18`,
                color: accent,
                opacity: scaleReveal,
              }}
            >
              {scaleLabel}
            </span>
          </div>
        </div>
      );
    }

    case 'valuation-multiple-card': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const equationStr = parts[0] || '$500K SDE × 4x = $2.0M Exit';
      const drivers: string[] =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : ['Recurring Revenue', 'Low Owner Reliance', 'Clean Books', 'Growth'];

      const enter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const revealTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: drivers,
        beatStartSec,
        baseDelaySec: 0.25,
        stepIntervalSec: 0.14,
      });

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[600px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="text-[10px] font-black uppercase tracking-[0.18em] mb-1.5" style={{ color: accent }}>
            Exit Valuation Formula
          </div>
          <div
            className="font-black tracking-tight mb-4"
            style={{
              fontSize: isPortrait ? '1.1rem' : '1.65rem',
              fontVariantNumeric: 'tabular-nums',
              color: text,
            }}
          >
            {equationStr}
          </div>

          {/* Dynamic Multiple Drivers */}
          <div className="text-[10px] font-extrabold uppercase tracking-wider mb-2" style={{ color: `${text}80` }}>
            Multiple Boost Drivers ({drivers.length})
          </div>
          <div
            className={`grid gap-2 ${
              isPortrait ? 'grid-cols-1' : drivers.length >= 4 ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {drivers.map((drv, idx) => {
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.25)) / 0.3), 'power3.out');
              return (
                <div
                  key={`${drv}-${idx}`}
                  className="rounded-xl border px-3 py-2 flex items-center gap-2"
                  style={{
                    borderColor: surfaceBorder,
                    backgroundColor: isBgDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                    opacity: p,
                    transform: `translateY(${((1 - p) * 6).toFixed(1)}px)`,
                  }}
                >
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black shrink-0"
                    style={{ backgroundColor: `${accent}24`, color: accent }}
                  >
                    +
                  </span>
                  <span className="text-xs font-bold truncate" style={{ color: text }}>
                    {drv}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'anthology-lesson-marker': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const counterStr = parts.length >= 3 ? parts[0] : '01/15';
      const personName = parts.length >= 3 ? parts[1] : parts.length === 2 ? parts[0] : 'Chapter Story';
      const hookText = parts.length >= 3 ? parts.slice(2).join(' · ') : parts.length === 2 ? parts[1] : headline;

      const ratioMatch = counterStr.match(/(\d+)\s*\/\s*(\d+)/);
      const currentIdx = ratioMatch ? Math.max(1, parseInt(ratioMatch[1], 10)) : 1;
      const totalCount = ratioMatch ? Math.max(currentIdx, parseInt(ratioMatch[2], 10)) : 15;
      const progressPct = Math.min(100, Math.round((currentIdx / totalCount) * 100));

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const barFill = easeValue(clamp01((timeSeconds - 0.14) / 0.45), 'power3.out');

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[540px] p-5'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span
              className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-widest uppercase"
              style={{
                backgroundColor: `${accent}22`,
                color: accent,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              Lesson {counterStr}
            </span>
            <span className="text-[11px] font-extrabold uppercase tracking-wider truncate" style={{ color: `${text}BB` }}>
              {personName}
            </span>
          </div>

          <div
            className="font-black tracking-tight leading-snug text-left mb-3"
            style={{ fontSize: isPortrait ? '1.05rem' : '1.4rem', color: text }}
          >
            {hookText}
          </div>

          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: isBgDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${(progressPct * barFill).toFixed(1)}%`,
                backgroundColor: accent,
              }}
            />
          </div>
        </div>
      );
    }

    case 'proportional-scale-bubbles': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts.length >= 3 ? parts[0] : 'Scale Contrast';
      const smallRaw = parts.length >= 3 ? parts[1] : parts[0] || 'Small: $10K';
      const bigRaw = parts.length >= 3 ? parts[2] : parts[1] || 'Big: $1B+';

      const [smallLabel, smallVal] = smallRaw.includes(':')
        ? smallRaw.split(':').map((s) => s.trim())
        : [smallRaw, '1×'];
      const [bigLabel, bigVal] = bigRaw.includes(':')
        ? bigRaw.split(':').map((s) => s.trim())
        : [bigRaw, '100×'];

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const smallPop = easeValue(clamp01((timeSeconds - 0.1) / 0.3), 'power3.out');
      const bigPop = easeValue(clamp01((timeSeconds - 0.34) / 0.45), 'back.out');

      return (
        <div
          className={`flex flex-col items-center w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-3' : 'max-w-[560px] gap-4'
          }`}
          style={{ opacity: enter }}
        >
          <div className="text-[11px] font-black uppercase tracking-[0.18em]" style={{ color: accent }}>
            {titleText}
          </div>

          <div className={`flex items-center justify-center w-full ${isPortrait ? 'gap-4' : 'gap-8'}`}>
            {/* Small Scale Bubble */}
            <div
              className="flex flex-col items-center gap-1.5"
              style={{ opacity: smallPop, transform: `scale(${(0.7 + 0.3 * smallPop).toFixed(3)})` }}
            >
              <div
                className="rounded-full border flex items-center justify-center font-black text-xs"
                style={{
                  width: isPortrait ? '54px' : '68px',
                  height: isPortrait ? '54px' : '68px',
                  backgroundColor: surfaceBg,
                  borderColor: surfaceBorder,
                  color: `${text}BB`,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {smallVal || '1×'}
              </div>
              <span className="text-[10px] font-bold" style={{ color: `${text}88` }}>
                {smallLabel}
              </span>
            </div>

            <span className="text-sm font-black" style={{ color: `${text}66` }} aria-hidden="true">
              vs
            </span>

            {/* Massive Scale Bubble */}
            <div
              className="flex flex-col items-center gap-1.5"
              style={{ opacity: clamp01(bigPop), transform: `scale(${(0.5 + 0.5 * bigPop).toFixed(3)})` }}
            >
              <div
                className="rounded-full border-2 flex items-center justify-center font-black shadow-lg"
                style={{
                  width: isPortrait ? '108px' : '152px',
                  height: isPortrait ? '108px' : '152px',
                  fontSize: isPortrait ? '1.15rem' : '1.65rem',
                  backgroundColor: isBgDark ? `${accent}22` : '#EFF6FF',
                  borderColor: accent,
                  color: text,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {bigVal || '100×'}
              </div>
              <span className="text-xs font-extrabold" style={{ color: accent }}>
                {bigLabel}
              </span>
            </div>
          </div>
        </div>
      );
    }

    case 'stack-rank-cutoff-bar': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts[0] || 'Cut Bottom 20%';
      const keepLabel = parts[1] || 'Top 80% Retained';
      const cutLabel = parts[2] || 'Bottom 20% Cut';

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const cutDrop = easeValue(clamp01((timeSeconds - 0.35) / 0.38), 'power3.out');
      const totalBlocks = 10;

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[560px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <span className="font-black tracking-tight" style={{ fontSize: isPortrait ? '1rem' : '1.35rem', color: text }}>
              {titleText}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-rose-400">
              80 / 20 Rule
            </span>
          </div>

          <div className="relative flex items-center gap-1.5 w-full mb-3.5">
            {Array.from({ length: totalBlocks }).map((_, idx) => {
              const isCut = idx >= 8;
              const blockPop = easeValue(clamp01((timeSeconds - idx * 0.04) / 0.25), 'power3.out');
              return (
                <div
                  key={idx}
                  className="flex-1 rounded-md transition-none"
                  style={{
                    height: isPortrait ? '28px' : '36px',
                    backgroundColor: isCut
                      ? isCut && cutDrop > 0.2
                        ? '#EF444455'
                        : `${accent}44`
                      : accent,
                    opacity: isCut ? blockPop * (1 - cutDrop * 0.55) : blockPop,
                    transform: isCut && cutDrop > 0.2 ? `translateY(${(cutDrop * 5).toFixed(1)}px)` : 'none',
                  }}
                />
              );
            })}

            {/* Cutoff Divider Line at 80% */}
            <div
              className="absolute top-[-4px] bottom-[-4px] w-[2px] bg-rose-500"
              style={{
                left: '80%',
                opacity: cutDrop,
                boxShadow: '0 0 10px rgba(239,68,68,0.6)',
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span style={{ color: accent }}>{keepLabel}</span>
            <span style={{ color: '#F87171', opacity: cutDrop }}>{cutLabel}</span>
          </div>
        </div>
      );
    }

    case 'numbered-rule-banner': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const ruleTag = parts.length > 1 ? parts[0] : 'RULE 01';
      const ruleTitle = parts.length > 1 ? parts.slice(1).join(' — ') : headline;

      const enter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const titleReveal = easeValue(clamp01((timeSeconds - 0.14) / 0.34), 'power3.out');

      return (
        <div
          className={`rounded-2xl border border-l-4 w-full select-none text-left ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[580px] p-5'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            borderLeftColor: accent,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="inline-flex items-center gap-2 mb-2">
            <span
              className="px-2.5 py-0.5 rounded-md text-[10px] font-black tracking-[0.18em] uppercase"
              style={{
                backgroundColor: `${accent}24`,
                color: accent,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {ruleTag}
            </span>
          </div>
          <div
            className="font-black tracking-tight leading-snug"
            style={{
              fontSize: isPortrait ? '1.08rem' : '1.48rem',
              color: text,
              opacity: titleReveal,
              transform: `translateY(${((1 - titleReveal) * 6).toFixed(1)}px)`,
            }}
          >
            {ruleTitle}
          </div>
        </div>
      );
    }

    case 'expected-value-odds-card': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts.length >= 4 ? parts[0] : 'Expected Value (+EV)';
      const winBranch = parts.length >= 4 ? parts[1] : parts[0] || '60% Win × +$100';
      const lossBranch = parts.length >= 4 ? parts[2] : parts[1] || '40% Loss × -$20';
      const netEv = parts.length >= 4 ? parts[3] : parts[2] || 'Net +$52 / Bet';

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const branchWin = easeValue(clamp01((timeSeconds - 0.14) / 0.34), 'power3.out');
      const branchLoss = easeValue(clamp01((timeSeconds - 0.28) / 0.34), 'power3.out');
      const resultPop = easeValue(clamp01((timeSeconds - 0.52) / 0.36), 'back.out');

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[580px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="text-[10px] font-black uppercase tracking-[0.18em] mb-3" style={{ color: accent }}>
            {titleText}
          </div>

          <div className={`grid gap-2.5 mb-3.5 ${isPortrait ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div
              className="rounded-xl border px-3.5 py-2.5 text-left"
              style={{
                borderColor: `${accent}55`,
                backgroundColor: `${accent}14`,
                opacity: branchWin,
                transform: `translateY(${((1 - branchWin) * 8).toFixed(1)}px)`,
              }}
            >
              <div className="text-[9px] font-black uppercase tracking-wider mb-0.5" style={{ color: accent }}>
                Upside Branch
              </div>
              <div className="text-xs sm:text-sm font-black" style={{ color: text, fontVariantNumeric: 'tabular-nums' }}>
                {winBranch}
              </div>
            </div>

            <div
              className="rounded-xl border px-3.5 py-2.5 text-left"
              style={{
                borderColor: '#EF444444',
                backgroundColor: '#EF444412',
                opacity: branchLoss,
                transform: `translateY(${((1 - branchLoss) * 8).toFixed(1)}px)`,
              }}
            >
              <div className="text-[9px] font-black uppercase tracking-wider mb-0.5 text-rose-400">
                Downside Branch
              </div>
              <div className="text-xs sm:text-sm font-black" style={{ color: text, fontVariantNumeric: 'tabular-nums' }}>
                {lossBranch}
              </div>
            </div>
          </div>

          <div
            className="rounded-xl border-2 px-4 py-2.5 flex items-center justify-between gap-2"
            style={{
              borderColor: accent,
              backgroundColor: isBgDark ? `${accent}1C` : '#ECFDF5',
              opacity: clamp01(resultPop),
              transform: `scale(${(0.92 + 0.08 * resultPop).toFixed(3)})`,
            }}
          >
            <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: accent }}>
              Positive EV
            </span>
            <span
              className="font-black tracking-tight"
              style={{ fontSize: isPortrait ? '1rem' : '1.3rem', color: text, fontVariantNumeric: 'tabular-nums' }}
            >
              {netEv}
            </span>
          </div>
        </div>
      );
    }

    case 'decision-door-contrast': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts.length >= 3 ? parts[0] : 'Decision Doors';
      const twoWayRaw = parts.length >= 3 ? parts[1] : parts[0] || 'Two-Way Door: Reversible · Move Fast';
      const oneWayRaw = parts.length >= 3 ? parts[2] : parts[1] || 'One-Way Door: Irreversible · Slow Down';

      const [twoTitle, twoDesc] = twoWayRaw.includes(':')
        ? twoWayRaw.split(':').map((s) => s.trim())
        : ['Two-Way Door', twoWayRaw];
      const [oneTitle, oneDesc] = oneWayRaw.includes(':')
        ? oneWayRaw.split(':').map((s) => s.trim())
        : ['One-Way Door', oneWayRaw];

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const leftPop = easeValue(clamp01((timeSeconds - 0.12) / 0.34), 'power3.out');
      const rightPop = easeValue(clamp01((timeSeconds - 0.32) / 0.34), 'power3.out');

      return (
        <div
          className={`flex flex-col w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-2.5' : 'max-w-[580px] gap-3.5'
          }`}
          style={{ opacity: enter }}
        >
          <div className="text-[11px] font-black uppercase tracking-[0.18em] text-center" style={{ color: accent }}>
            {titleText}
          </div>

          <div className={`grid gap-3 ${isPortrait ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {/* Two-Way Reversible Door */}
            <div
              className="rounded-2xl border p-4 text-left"
              style={{
                backgroundColor: surfaceBg,
                borderColor: `${accent}66`,
                boxShadow: subtleShadow,
                opacity: leftPop,
                transform: `translateY(${((1 - leftPop) * 10).toFixed(1)}px)`,
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2.4" aria-hidden="true">
                  <path d="M7 16l-4-4 4-4" />
                  <path d="M17 8l4 4-4 4" />
                  <path d="M3 12h18" />
                </svg>
                <span className="text-xs font-black" style={{ color: accent }}>
                  {twoTitle}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold leading-snug" style={{ color: text }}>
                {twoDesc}
              </p>
            </div>

            {/* One-Way Irreversible Door */}
            <div
              className="rounded-2xl border p-4 text-left"
              style={{
                backgroundColor: surfaceBg,
                borderColor: '#F59E0B66',
                boxShadow: subtleShadow,
                opacity: rightPop,
                transform: `translateY(${((1 - rightPop) * 10).toFixed(1)}px)`,
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2.4" aria-hidden="true">
                  <path d="M5 12h12" />
                  <path d="M13 8l4 4-4 4" />
                  <path d="M20 5v14" />
                </svg>
                <span className="text-xs font-black text-amber-400">
                  {oneTitle}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold leading-snug" style={{ color: text }}>
                {oneDesc}
              </p>
            </div>
          </div>
        </div>
      );
    }

    case 'study-citation-stat-card': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const sourceTitle = parts.length > 1 ? parts[0] : 'Research Study';
      const cohorts: string[] =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : ['Entry-Level (22–25): -16%', 'Experienced Workers: +9%'];

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const revealTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: cohorts,
        beatStartSec,
        baseDelaySec: 0.16,
        stepIntervalSec: 0.18,
      });

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[580px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-center gap-2 mb-3.5">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2.3" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <span className="text-[11px] font-black uppercase tracking-[0.14em]" style={{ color: accent }}>
              {sourceTitle}
            </span>
          </div>

          <div className={`grid gap-2.5 ${isPortrait ? 'grid-cols-1' : cohorts.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {cohorts.map((raw, idx) => {
              const colonIdx = raw.indexOf(':');
              const label = colonIdx >= 0 ? raw.slice(0, colonIdx).trim() : `Cohort ${idx + 1}`;
              const val = colonIdx >= 0 ? raw.slice(colonIdx + 1).trim() : raw;
              const isNeg = val.startsWith('-');
              const valColor = isNeg ? '#F87171' : '#10B981';
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.16)) / 0.34), 'power3.out');
              return (
                <div
                  key={`${raw}-${idx}`}
                  className="rounded-xl border px-3.5 py-3 text-left"
                  style={{
                    borderColor: surfaceBorder,
                    backgroundColor: isBgDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                    opacity: p,
                    transform: `translateY(${((1 - p) * 8).toFixed(1)}px)`,
                  }}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: `${text}88` }}>
                    {label}
                  </div>
                  <div
                    className="font-black tracking-tight"
                    style={{
                      fontSize: isPortrait ? '1.35rem' : '1.75rem',
                      color: valColor,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {val}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'era-wave-progression': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts.length > 1 ? parts[0] : 'Early-Mover Waves';
      const eras: string[] =
        items && items.length > 0
          ? items
          : parts.length > 1
            ? parts.slice(1)
            : ['1995: Internet', '2008: Social Media', '2026: AI Agents'];

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const revealTimes = resolveItemRevealTimes({
        itemTimestampsSec,
        wordTimestamps,
        items: eras,
        beatStartSec,
        baseDelaySec: 0.14,
        stepIntervalSec: 0.2,
      });

      return (
        <div
          className={`flex flex-col w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-2.5' : 'max-w-[600px] gap-4'
          }`}
          style={{ opacity: enter }}
        >
          <div className="text-[11px] font-black uppercase tracking-[0.18em] text-center" style={{ color: accent }}>
            {titleText}
          </div>

          <div className={`grid gap-2.5 items-end ${isPortrait ? 'grid-cols-1' : eras.length >= 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
            {eras.map((raw, idx) => {
              const colonIdx = raw.indexOf(':');
              const yearTag = colonIdx >= 0 ? raw.slice(0, colonIdx).trim() : `Wave ${idx + 1}`;
              const eraName = colonIdx >= 0 ? raw.slice(colonIdx + 1).trim() : raw;
              const isCurrent = idx === eras.length - 1;
              const p = easeValue(clamp01((timeSeconds - (revealTimes[idx] ?? 0.14)) / 0.34), 'power3.out');
              return (
                <div
                  key={`${raw}-${idx}`}
                  className="rounded-2xl border p-3.5 text-left transition-none"
                  style={{
                    backgroundColor: isCurrent ? `${accent}18` : surfaceBg,
                    borderColor: isCurrent ? accent : surfaceBorder,
                    boxShadow: subtleShadow,
                    paddingTop: isPortrait ? '14px' : `${14 + idx * 8}px`,
                    opacity: p,
                    transform: `translateY(${((1 - p) * 10).toFixed(1)}px)`,
                  }}
                >
                  <div
                    className="text-[10px] font-black uppercase tracking-widest mb-1"
                    style={{ color: isCurrent ? accent : `${text}75`, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {yearTag}
                  </div>
                  <div className="text-xs sm:text-sm font-black leading-snug" style={{ color: text }}>
                    {eraName}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'dialogue-rewrite-contrast': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const titleText = parts.length >= 3 ? parts[0] : 'Say This Instead';
      const dontSay = parts.length >= 3 ? parts[1] : parts[0] || 'Why did you mess this up?';
      const sayInstead = parts.length >= 3 ? parts[2] : parts[1] || 'How can we fix this together?';

      const enter = easeValue(clamp01(timeSeconds / 0.28), 'power3.out');
      const badPop = easeValue(clamp01((timeSeconds - 0.1) / 0.32), 'power3.out');
      const goodPop = easeValue(clamp01((timeSeconds - 0.34) / 0.36), 'power3.out');

      return (
        <div
          className={`flex flex-col w-full select-none ${
            isPortrait ? 'max-w-[244px] gap-2' : 'max-w-[580px] gap-3'
          }`}
          style={{ opacity: enter }}
        >
          <div className="text-[10px] font-black uppercase tracking-[0.18em] text-center" style={{ color: accent }}>
            {titleText}
          </div>

          <div className={`grid gap-2.5 ${isPortrait ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {/* Weak / Defensive Phrasing */}
            <div
              className="rounded-2xl border p-4 text-left"
              style={{
                backgroundColor: isBgDark ? 'rgba(239,68,68,0.08)' : '#FEF2F2',
                borderColor: '#EF444444',
                opacity: badPop,
                transform: `translateY(${((1 - badPop) * 8).toFixed(1)}px)`,
              }}
            >
              <div className="flex items-center gap-1.5 mb-1.5 text-[10px] font-black uppercase tracking-wider text-rose-400">
                <span>✕</span>
                <span>Avoid Saying</span>
              </div>
              <p className="text-xs sm:text-sm font-bold leading-snug" style={{ color: `${text}CC` }}>
                &ldquo;{dontSay}&rdquo;
              </p>
            </div>

            {/* High-EQ Phrasing */}
            <div
              className="rounded-2xl border-2 p-4 text-left"
              style={{
                backgroundColor: isBgDark ? `${accent}18` : '#ECFDF5',
                borderColor: accent,
                boxShadow: subtleShadow,
                opacity: goodPop,
                transform: `translateY(${((1 - goodPop) * 10).toFixed(1)}px)`,
              }}
            >
              <div className="flex items-center gap-1.5 mb-1.5 text-[10px] font-black uppercase tracking-wider" style={{ color: accent }}>
                <span>✓</span>
                <span>Say Instead</span>
              </div>
              <p className="text-xs sm:text-sm font-black leading-snug" style={{ color: text }}>
                &ldquo;{sayInstead}&rdquo;
              </p>
            </div>
          </div>
        </div>
      );
    }

    case 'book-citation-card': {
      const parts = headline.includes('|')
        ? headline.split(/\||\n/).map((s) => s.trim()).filter(Boolean)
        : [headline];
      const bookTitle = parts.length >= 3 ? parts[0] : parts.length === 2 ? parts[0] : 'Classic Book';
      const authorMeta = parts.length >= 3 ? parts[1] : 'Recommended Reading';
      const takeaway = parts.length >= 3 ? parts.slice(2).join(' — ') : parts.length === 2 ? parts[1] : headline;

      const enter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
      const quoteReveal = easeValue(clamp01((timeSeconds - 0.18) / 0.36), 'power3.out');

      return (
        <div
          className={`rounded-2xl border w-full select-none ${
            isPortrait ? 'max-w-[244px] p-4' : 'max-w-[580px] p-6'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: surfaceBorder,
            boxShadow: subtleShadow,
            opacity: enter,
            transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-10 h-12 rounded-lg border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: `${accent}20`,
                borderColor: `${accent}55`,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2.2" aria-hidden="true">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </div>
            <div className="min-w-0 text-left">
              <div className="text-xs sm:text-sm font-black truncate" style={{ color: text }}>
                {bookTitle}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: accent }}>
                {authorMeta}
              </div>
            </div>
          </div>

          <div
            className="font-serif font-bold leading-snug text-left"
            style={{
              fontSize: isPortrait ? '1.05rem' : '1.35rem',
              color: text,
              opacity: quoteReveal,
              transform: `translateY(${((1 - quoteReveal) * 6).toFixed(1)}px)`,
            }}
          >
            &ldquo;{takeaway}&rdquo;
          </div>
        </div>
      );
    }

    default:
      return null;
  }
}
