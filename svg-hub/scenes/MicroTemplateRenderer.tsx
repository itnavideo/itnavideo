'use client';

import React, { Suspense, useMemo } from 'react';
import { clamp01, createMotionTimeline, easeValue } from '@/video-components/core/motionTimeline';
import {
  buildCalloutArrowPath,
  buildKineticTextLayout,
  computeWhiteboardStrokeProps,
} from '@/video-components/core/svgMotionPrimitives';
import { evaluateAlphaImageStyle } from '@/video-components/core/alphaImagePrimitives';
import { LazyThreeSceneCanvas, evaluate3DCardTransform } from '@/video-components/3d';
import {
  splitHeadingByHighlight,
  splitIntoBalancedLines,
} from '@/video-components/16x9/shared/headingTypography';
import { MicroTemplateCanvasLayer } from './MicroTemplateCanvasLayer';
import { renderExtendedMicroTemplate } from './MicroTemplateBatchRenderers';
import {
  extractDynamicItemsFromText,
  isMicroTemplateBgDark,
  resolveItemRevealTimes,
} from './contentExtractor';
import { MICRO_TEMPLATES } from './microTemplateRegistry';
import type { MicroTemplateRenderProps } from './types';

interface ParsedStatHeadline {
  prefix: string;
  targetNumber: number;
  decimals: number;
  useCommas: boolean;
  suffix: string;
  extractedContext: string;
}

function parseStatHeadline(raw: string): ParsedStatHeadline | null {
  const trimmed = raw.trim();
  const statTokenMatch = trimmed.match(/([$₹€£+-]?\d[\d,]*(?:\.\d+)?[%KkMmXx×+]?)/);
  if (!statTokenMatch) return null;
  const token = statTokenMatch[1];
  const inner = token.match(/^([^\d\-+]*[+-]?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!inner) return null;
  const [, prefix, numStr, suffix] = inner;
  const cleanNum = numStr.replace(/,/g, '');
  const targetNumber = Number(cleanNum);
  if (!Number.isFinite(targetNumber)) return null;
  const dotIdx = cleanNum.indexOf('.');
  const extractedContext = trimmed.replace(token, '').replace(/\s+/g, ' ').trim();
  return {
    prefix,
    targetNumber,
    decimals: dotIdx >= 0 ? cleanNum.length - dotIdx - 1 : 0,
    useCommas: numStr.includes(','),
    suffix,
    extractedContext,
  };
}

function formatAnimatedStat(parsed: ParsedStatHeadline, progress: number): string {
  const current = parsed.targetNumber * progress;
  const fixed =
    parsed.decimals > 0
      ? current.toFixed(parsed.decimals)
      : String(Math.round(current));
  if (!parsed.useCommas) {
    return `${parsed.prefix}${fixed}${parsed.suffix}`;
  }
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${parsed.prefix}${formattedInt}${decPart ? `.${decPart}` : ''}${parsed.suffix}`;
}

/**
 * Deterministic, customizable Micro-Template renderer connected to Main Pipeline's visualContext.
 * Supports 16:9 and 9:16 framing, live color/font/scale overrides, and frameless alpha-channel icons.
 */
export function MicroTemplateRenderer({
  templateId,
  aspectRatio,
  timeSeconds,
  durationSeconds = 3.5,
  visualContext,
  headline,
  sublabel = '',
  badgeText = '',
  showBadge,
  backgroundColor,
  textColor,
  accentColor,
  fontFamily,
  scale = 1,
  showAccentElement = true,
  alphaIconUrl = '',
  tileCount = 3,
  tileIconUrls,
  stepNumber = 1,
  totalSteps = 3,
  items,
  itemTimestampsSec,
  wordTimestamps,
  beatStartSec = 0,
  respectUserTheme = false,
  payload,
  placement,
}: MicroTemplateRenderProps) {
  const isPortrait = aspectRatio === '9:16';
  const templateDefaults = MICRO_TEMPLATES[templateId]?.defaultColors;
  const contrastBg =
    backgroundColor ||
    (respectUserTheme ? visualContext.palette.bg : templateDefaults?.background) ||
    visualContext.palette.bg;
  const bg = backgroundColor || 'transparent';
  const isBgDark = isMicroTemplateBgDark(contrastBg);
  const text =
    textColor ||
    (respectUserTheme ? visualContext.palette.text : templateDefaults?.text) ||
    (isBgDark ? '#F8FAFC' : '#0F172A');
  const accent = accentColor || templateDefaults?.accent || visualContext.palette.accent;
  const resolvedFont = fontFamily || visualContext.headingFont;
  const safeScale = Math.max(0.5, Math.min(1.6, Number.isFinite(scale) ? scale : 1));
  const layout = useMemo(() => buildKineticTextLayout(aspectRatio, 'center'), [aspectRatio]);

  const timeline = useMemo(() => {
    const dur = Math.max(0.5, durationSeconds);
    return createMotionTimeline(dur)
      .to('badge', 0, Math.min(0.4, dur * 0.25), { opacity: [0, 1], y: [14, 0], scale: [0.92, 1] }, 'power3.out')
      .to('hero', 0.08, Math.min(0.55, dur * 0.3), { opacity: [0, 1], y: [24, 0], scale: [0.9, 1] }, 'power3.out')
      .to('sublabel', 0.28, Math.min(0.45, dur * 0.25), { opacity: [0, 1], y: [14, 0] }, 'power2.out')
      .to('stroke', 0.12, Math.min(0.75, dur * 0.4), { strokeProgress: [0, 1] }, 'power2.out');
  }, [durationSeconds]);

  const anim = timeline.seek(timeSeconds);
  const badgeAnim = anim.badge;
  const heroAnim = anim.hero;
  const subAnim = anim.sublabel;
  const strokeAnim = anim.stroke;

  const parsedStat = useMemo(
    () => (templateId === 'hero-stat-reveal' ? parseStatHeadline(headline) : null),
    [headline, templateId]
  );
  const countStartSec = 0.1;
  const countDurationSec = Math.min(1.5, Math.max(0.6, durationSeconds * 0.48));
  const rawCountProgress = clamp01((timeSeconds - countStartSec) / countDurationSec);
  const easedCountProgress = easeValue(rawCountProgress, 'power3.out');
  const isCountLanded = rawCountProgress >= 0.995;

  const landingPulse =
    templateId === 'hero-stat-reveal' && isCountLanded
      ? 1 + Math.sin(clamp01((timeSeconds - (countStartSec + countDurationSec)) / 0.22) * Math.PI) * 0.045
      : 1;

  const displayHeadline =
    templateId === 'hero-stat-reveal' && parsedStat
      ? formatAnimatedStat(parsedStat, easedCountProgress)
      : headline;

  const highlightWords = useMemo(
    () => (templateId === 'key-highlight-beat' ? headline.trim().split(/\s+/).filter(Boolean) : []),
    [headline, templateId]
  );

  const markerLines = useMemo(
    () =>
      templateId === 'heading-editorial-marker'
        ? splitIntoBalancedLines(headline, isPortrait ? 2 : 3)
        : [],
    [headline, isPortrait, templateId]
  );
  const markerSweepStart = 0.2 + Math.max(0, markerLines.length - 1) * 0.085;
  const markerSweep = easeValue(clamp01((timeSeconds - markerSweepStart) / 0.42), 'power3.out');

  const maskLines = useMemo(
    () =>
      templateId === 'heading-mask-line-reveal'
        ? splitIntoBalancedLines(headline, isPortrait ? 2 : 3)
        : [],
    [headline, isPortrait, templateId]
  );
  const maskRuleProgress = easeValue(clamp01((timeSeconds - 0.16) / 0.4), 'power3.out');

  const dualHeadlineParts = useMemo(() => {
    if (templateId !== 'dual-highlight-headline') return null;
    const rawParts = headline.includes('|')
      ? headline.split('|')
      : headline.includes('\n')
        ? headline.split('\n')
        : [headline, sublabel];
    const line1 = (rawParts[0] ?? '').trim();
    const line2 = (rawParts[1] ?? '').trim();

    const l1Words = line1.split(/\s+/).filter(Boolean);
    const l1HighlightCount = l1Words.length >= 4 ? 2 : l1Words.length >= 2 ? 1 : 0;
    const l1Prefix = l1Words.slice(0, l1Words.length - l1HighlightCount).join(' ');
    const l1Highlight = l1Words.slice(l1Words.length - l1HighlightCount).join(' ');

    const l2Words = line2.split(/\s+/).filter(Boolean);
    const l2PrefixCount = l2Words.length >= 3 ? 1 : l2Words.length === 2 ? 1 : 0;
    const l2Prefix = l2Words.slice(0, l2PrefixCount).join(' ');
    const l2Accent = l2Words.slice(l2PrefixCount).join(' ');

    return { l1Prefix, l1Highlight, l2Prefix, l2Accent };
  }, [headline, sublabel, templateId]);

  const dualLine1Entrance = easeValue(clamp01(timeSeconds / 0.35), 'power3.out');
  const dualBoxWipe = easeValue(clamp01((timeSeconds - 0.22) / 0.42), 'power3.out');
  const dualLine2Entrance = easeValue(clamp01((timeSeconds - 0.36) / 0.42), 'power3.out');
  const dualGlowProgress = easeValue(clamp01((timeSeconds - 0.52) / 0.36), 'power2.out');

  const leftBarLines = useMemo(
    () =>
      templateId === 'heading-left-accent-bar'
        ? splitIntoBalancedLines(headline, isPortrait ? 2 : 3)
        : [],
    [headline, isPortrait, templateId]
  );
  const leftBarGrow = easeValue(clamp01(timeSeconds / 0.34), 'power3.out');
  const leftBarWipe = easeValue(clamp01((timeSeconds - 0.14) / 0.42), 'power3.out');

  const threeTileData = useMemo(() => {
    if (templateId !== 'three-tile-icon-showcase') return null;
    const lines = headline
      .split(/\||\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const revealTimes = resolveItemRevealTimes({
      items: lines,
      itemTimestampsSec,
      wordTimestamps,
      beatStartSec,
      baseDelaySec: 0.28,
      stepIntervalSec: 0.22,
    });
    return { lines, revealTimes };
  }, [beatStartSec, headline, itemTimestampsSec, templateId, wordTimestamps]);

  const splitWeightParts = useMemo(() => {
    if (templateId !== 'heading-split-weight') return null;
    if (headline.includes('|') || headline.includes('\n')) {
      const [lightPart, boldPart] = headline.split(/\||\n/);
      return {
        lightText: (lightPart ?? '').trim(),
        boldText: (boldPart ?? '').trim(),
      };
    }
    const words = headline.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 1) return { lightText: '', boldText: headline.trim() };
    const splitIdx = Math.max(1, words.length - 2);
    return {
      lightText: words.slice(0, splitIdx).join(' '),
      boldText: words.slice(splitIdx).join(' '),
    };
  }, [headline, templateId]);

  const splitLightProgress = easeValue(clamp01(timeSeconds / 0.34), 'power3.out');
  const splitBoldProgress = easeValue(clamp01((timeSeconds - 0.22) / 0.38), 'power3.out');

  const outlinePopProgress = easeValue(clamp01(timeSeconds / 0.36), 'power3.out');
  const outlineFillWipe = easeValue(clamp01((timeSeconds - 0.28) / 0.54), 'power3.out');

  const versusParts = useMemo(() => {
    if (templateId !== 'versus-split-cards') return null;
    const splitNatural = (raw: string) => {
      if (items && items.length >= 2) return [items[0], items[1]];
      if (raw.includes('|') || raw.includes('\n')) return raw.split(/\||\n/);
      const vsSplit = raw.split(/\s+\b(?:vs\.?|versus|instead of)\b\s+/i);
      if (vsSplit.length >= 2) return [vsSplit[0], vsSplit[1]];
      return [raw, sublabel || ''];
    };
    const [rawLeft = '', rawRight = ''] = splitNatural(headline).map((s) => s.trim());
    const parseSide = (raw: string, fallbackTag: string) => {
      const colonIdx = raw.indexOf(':');
      if (colonIdx === -1) return { tag: fallbackTag, body: raw };
      return {
        tag: raw.slice(0, colonIdx).trim(),
        body: raw.slice(colonIdx + 1).trim(),
      };
    };
    return {
      left: parseSide(rawLeft, 'BEFORE'),
      right: parseSide(rawRight, 'AFTER'),
    };
  }, [headline, items, sublabel, templateId]);
  const versusLeftProgress = easeValue(clamp01((timeSeconds - 0.06) / 0.42), 'power3.out');
  const versusRightProgress = easeValue(clamp01((timeSeconds - 0.14) / 0.42), 'power3.out');
  const versusVsProgress = easeValue(clamp01((timeSeconds - 0.22) / 0.32), 'power3.out');

  const checklistParts = useMemo(() => {
    if (templateId !== 'checklist-reveal-beat') return null;
    const extracted = extractDynamicItemsFromText(headline, items);
    const revealTimes = resolveItemRevealTimes({
      items: extracted.items,
      itemTimestampsSec,
      wordTimestamps,
      beatStartSec,
      baseDelaySec: 0.16,
      stepIntervalSec: 0.18,
    });
    return { title: extracted.title, items: extracted.items, revealTimes };
  }, [beatStartSec, headline, itemTimestampsSec, items, templateId, wordTimestamps]);

  const statBarParts = useMemo(() => {
    if (templateId !== 'stat-bar-comparison') return null;
    const extracted = extractDynamicItemsFromText(headline, items);
    const bars = extracted.items.map((raw) => {
      const colonIdx = raw.indexOf(':');
      const label = colonIdx >= 0 ? raw.slice(0, colonIdx).trim() : raw;
      const valStr = colonIdx >= 0 ? raw.slice(colonIdx + 1).trim() : '50%';
      const numMatch = valStr.match(/(\d+(?:\.\d+)?)(.*)/);
      const numeric = numMatch ? Number(numMatch[1]) : 50;
      const suffix = numMatch ? numMatch[2] : '%';
      return { label, numeric: Number.isFinite(numeric) ? numeric : 50, suffix };
    });
    const maxVal = Math.max(1, ...bars.map((b) => b.numeric));
    const revealTimes = resolveItemRevealTimes({
      items: bars.map((b) => b.label),
      itemTimestampsSec,
      wordTimestamps,
      beatStartSec,
      baseDelaySec: 0.14,
      stepIntervalSec: 0.14,
    });
    return { title: extracted.title, bars, maxVal, revealTimes };
  }, [beatStartSec, headline, itemTimestampsSec, items, templateId, wordTimestamps]);

  const shouldShowBadge =
    Boolean(badgeText) &&
    (showBadge !== undefined ? showBadge : templateId === 'step-progress-beat');

  const resolvedSublabel =
    sublabel ||
    (templateId === 'hero-stat-reveal' && parsedStat?.extractedContext
      ? parsedStat.extractedContext
      : '');

  const calloutPillParts = useMemo(() => {
    if (templateId !== 'callout-badge-pill') return null;
    if (headline.includes('|') || headline.includes('\n')) {
      const [pill = 'PRO TIP', statement = ''] = headline.split(/\||\n/).map((s) => s.trim());
      return { pill, statement };
    }
    return { pill: badgeText || 'KEY INSIGHT', statement: headline.trim() };
  }, [badgeText, headline, templateId]);

  const brushUnderlineStroke = computeWhiteboardStrokeProps(
    280,
    easeValue(clamp01((timeSeconds - 0.18) / 0.45), 'power2.out')
  );

  const canvasUsesGrid =
    templateId === 'hero-stat-reveal' ||
    templateId === 'stat-bar-comparison' ||
    templateId === 'callout-arrow-beat' ||
    templateId === 'heading-numbered-chapter' ||
    templateId === 'timeline-milestone-beat' ||
    templateId === 'before-after-metric-card' ||
    templateId === 'donut-percentage-beat' ||
    templateId === 'ranking-podium-beat' ||
    templateId === 'sparkline-trend-card' ||
    templateId === 'multi-stat-kpi-row' ||
    templateId === 'radial-speedometer-gauge' ||
    templateId === 'versus-table-matrix' ||
    templateId === 'progress-ring-timer' ||
    templateId === 'math-equation-breakdown' ||
    templateId === 'pillar-shelf-grid' ||
    templateId === 'quadrant-matrix-2x2' ||
    templateId === 'offer-ladder-tiers';

  const extendedNode = renderExtendedMicroTemplate({
    templateId,
    isPortrait,
    isBgDark,
    timeSeconds,
    durationSeconds,
    headline,
    bg: contrastBg,
    text,
    accent,
    items,
    itemTimestampsSec,
    wordTimestamps,
    beatStartSec,
    stepNumber,
    totalSteps,
    scale,
    placement,
    payload,
  });
  const canvasUsesWaveform = templateId === 'kinetic-waveform-quote';
  const canvasWidth = isPortrait ? 360 : 640;
  const canvasHeight = isPortrait ? 640 : 360;

  const invertedSegments = useMemo(
    () =>
      templateId === 'heading-inverted-box'
        ? splitHeadingByHighlight(headline, undefined, true)
        : [],
    [headline, templateId]
  );
  const invertedEntrance = easeValue(clamp01(timeSeconds / 0.34), 'power3.out');
  const invertedBoxWipe = easeValue(clamp01((timeSeconds - 0.18) / 0.36), 'power3.out');

  const chapterParts = useMemo(() => {
    if (templateId !== 'heading-numbered-chapter') return null;
    if (headline.includes('|') || headline.includes('\n')) {
      const [numPart, titlePart] = headline.split(/\||\n/);
      return { indexLabel: (numPart ?? '01').trim(), title: (titlePart ?? '').trim() };
    }
    return { indexLabel: String(stepNumber).padStart(2, '0'), title: headline.trim() };
  }, [headline, stepNumber, templateId]);
  const chapterIndexProgress = easeValue(clamp01(timeSeconds / 0.34), 'power3.out');
  const chapterRuleProgress = easeValue(clamp01((timeSeconds - 0.16) / 0.38), 'power3.out');
  const chapterTitleProgress = easeValue(clamp01((timeSeconds - 0.24) / 0.4), 'power3.out');

  const skewProgress = easeValue(clamp01(timeSeconds / 0.42), 'power3.out');
  const skewStreakProgress = easeValue(clamp01((timeSeconds - 0.14) / 0.35), 'power3.out');

  const threeDParts = useMemo(() => {
    if (templateId !== 'three-d-card-showcase') return null;
    const [cardTitle = 'BUILT FOR MODERN CREATORS', cardSubtitle = '3D Depth Scene'] = headline
      .split(/\||\n/)
      .map((s) => s.trim());
    return { cardTitle, cardSubtitle };
  }, [headline, templateId]);
  const threeDFallbackTransform = evaluate3DCardTransform(timeSeconds, durationSeconds);

  const timelineParts = useMemo(() => {
    if (templateId !== 'timeline-milestone-beat') return null;
    const extracted = extractDynamicItemsFromText(headline, items);
    const nodes = extracted.items.map((raw, idx) => {
      const m = raw.match(/^(\d{1,2})\s+(.*)$/);
      return {
        num: m ? m[1].padStart(2, '0') : String(idx + 1).padStart(2, '0'),
        label: m ? m[2].trim() : raw,
      };
    });
    const revealTimes = resolveItemRevealTimes({
      items: nodes.map((n) => n.label),
      itemTimestampsSec,
      wordTimestamps,
      beatStartSec,
      baseDelaySec: 0.16,
      stepIntervalSec: 0.16,
    });
    return { title: extracted.title, nodes, revealTimes };
  }, [beatStartSec, headline, itemTimestampsSec, items, templateId, wordTimestamps]);
  const timelineLineProgress = easeValue(clamp01((timeSeconds - 0.14) / 0.68), 'power3.out');

  const beforeAfterParts = useMemo(() => {
    if (templateId !== 'before-after-metric-card') return null;
    const segs = headline
      .split(/\||\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const title = segs.length >= 3 && !segs[0].includes(':') ? segs[0] : '';
    const offset = title ? 1 : 0;
    const parseCard = (raw: string, fallbackTag: string) => {
      const idx = raw.indexOf(':');
      if (idx === -1) return { tag: fallbackTag, value: raw };
      return { tag: raw.slice(0, idx).trim(), value: raw.slice(idx + 1).trim() };
    };
    const before = parseCard(segs[offset] ?? 'BEFORE: 1,200', 'BEFORE');
    const after = parseCard(segs[offset + 1] ?? 'AFTER: 48,500', 'AFTER');
    const delta = segs[offset + 2] ?? '';
    return { title, before, after, delta };
  }, [headline, templateId]);
  const baBeforeProgress = easeValue(clamp01((timeSeconds - 0.06) / 0.36), 'power3.out');
  const baArrowProgress = easeValue(clamp01((timeSeconds - 0.24) / 0.32), 'power3.out');
  const baAfterProgress = easeValue(clamp01((timeSeconds - 0.36) / 0.4), 'power3.out');
  const baDeltaProgress = easeValue(clamp01((timeSeconds - 0.56) / 0.3), 'power3.out');

  const donutParts = useMemo(() => {
    if (templateId !== 'donut-percentage-beat') return null;
    const [pctRaw = '78%', labelRaw = 'HIGHER WATCH TIME'] = headline.split(/\||\n/).map((s) => s.trim());
    const numMatch = pctRaw.match(/(\d+(?:\.\d+)?)/);
    const pct = numMatch ? Math.min(100, Math.max(1, Number(numMatch[1]))) : 78;
    return { pct, label: labelRaw };
  }, [headline, templateId]);
  const donutFillProgress = easeValue(clamp01((timeSeconds - 0.1) / 0.85), 'power3.out');

  const quoteParts = useMemo(() => {
    if (templateId !== 'minimal-quote-card') return null;
    const [quoteText = '', attribution = ''] = headline.split(/\||\n/).map((s) => s.trim());
    return { quoteText, attribution };
  }, [headline, templateId]);

  const rankingParts = useMemo(() => {
    if (templateId !== 'ranking-podium-beat') return null;
    const extracted = extractDynamicItemsFromText(headline, items);
    const rows = extracted.items.map((raw, idx) => {
      const m = raw.match(/^(#?\d+)\s+(.*)$/);
      return {
        rank: m ? (m[1].startsWith('#') ? m[1] : `#${m[1]}`) : `#${idx + 1}`,
        label: m ? m[2].trim() : raw,
      };
    });
    const revealTimes = resolveItemRevealTimes({
      items: rows.map((r) => r.label),
      itemTimestampsSec,
      wordTimestamps,
      beatStartSec,
      baseDelaySec: 0.14,
      stepIntervalSec: 0.16,
    });
    return { title: extracted.title, rows, revealTimes };
  }, [beatStartSec, headline, itemTimestampsSec, items, templateId, wordTimestamps]);

  const notifParts = useMemo(() => {
    if (templateId !== 'social-proof-notification') return null;
    const [eyebrow = 'MILESTONE UNLOCKED', body = ''] = headline.split(/\||\n/).map((s) => s.trim());
    return { eyebrow, body };
  }, [headline, templateId]);

  const alphaEval = evaluateAlphaImageStyle({
    aspectRatio,
    timeSeconds,
    durationSeconds,
    scale: 1,
    motion: 'float',
  });

  const arrowGeom = useMemo(
    () =>
      buildCalloutArrowPath(
        { x: 40, y: 20 },
        { x: 150, y: 92 },
        0.28
      ),
    []
  );
  const arrowStroke = computeWhiteboardStrokeProps(
    arrowGeom.estimatedLength,
    strokeAnim?.strokeProgress ?? 1
  );

  const underlineStroke = computeWhiteboardStrokeProps(320, strokeAnim?.strokeProgress ?? 1);
  const safeTotalSteps = Math.max(1, totalSteps);
  const safeStepNumber = Math.min(safeTotalSteps, Math.max(1, stepNumber));
  const prevStepPct = ((safeStepNumber - 1) / safeTotalSteps) * 100;
  const targetStepPct = (safeStepNumber / safeTotalSteps) * 100;
  const stepIndicatorProgress = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
  const stepBarEase = easeValue(
    clamp01((timeSeconds - 0.2) / Math.min(0.9, Math.max(0.45, durationSeconds * 0.32))),
    'power3.out'
  );
  const stepHeadlineProgress = easeValue(clamp01((timeSeconds - 0.32) / 0.42), 'power3.out');
  const stepSublabelProgress = easeValue(clamp01((timeSeconds - 0.48) / 0.4), 'power2.out');
  const animatedStepPct = Math.min(100, Math.max(4, prevStepPct + (targetStepPct - prevStepPct) * stepBarEase));

  return (
    <div
      className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center select-none"
      style={{
        backgroundColor: bg,
        color: text,
        fontFamily: resolvedFont,
      }}
    >
      <MicroTemplateCanvasLayer
        width={canvasWidth}
        height={canvasHeight}
        timeSeconds={timeSeconds}
        transparentBackground={!backgroundColor}
        backgroundColor={
          templateId === 'three-tile-icon-showcase' && !backgroundColor && !respectUserTheme
            ? '#050C1F'
            : contrastBg
        }
        secondaryBackgroundColor={
          templateId === 'three-tile-icon-showcase' && !backgroundColor && !respectUserTheme
            ? '#0B2152'
            : undefined
        }
        accentColor={accent}
        isDark={isBgDark}
        showGrid={canvasUsesGrid}
        showParticles={templateId !== 'heading-mask-line-reveal'}
        particleOpacity={0.14}
        showWaveform={canvasUsesWaveform}
        waveformYCenter={Math.round(canvasHeight * 0.78)}
        waveformHeight={Math.round(canvasHeight * 0.14)}
      />

      <div
        className={`relative z-10 flex flex-col items-center text-center ${isPortrait ? 'px-4' : 'px-8'}`}
        style={{
          maxWidth: isPortrait ? '92%' : '84%',
          transform: `scale(${safeScale})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Optional Frameless Alpha-Channel Icon (Zero border, box, or shadow) */}
        {showAccentElement && alphaIconUrl && (
          <div className="mb-3 flex items-center justify-center" style={{ height: isPortrait ? 72 : 84 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={alphaIconUrl}
              alt=""
              style={{
                ...alphaEval.style,
                maxHeight: isPortrait ? 72 : 84,
              }}
            />
          </div>
        )}

        {/* Optional Default Money / Currency Stack SVG when no alphaIconUrl is provided */}
        {showAccentElement && !alphaIconUrl && templateId === 'hero-stat-reveal' && (
          <svg
            width={isPortrait ? 84 : 96}
            height={isPortrait ? 64 : 74}
            viewBox="0 0 96 74"
            className="mb-3"
            style={{
              opacity: badgeAnim.opacity,
              transform: `scale(${(badgeAnim.scale * landingPulse).toFixed(3)})`,
            }}
          >
            {/* Banknote */}
            <rect
              x="6"
              y="14"
              width="66"
              height="42"
              rx="8"
              fill={`${accent}1A`}
              stroke={accent}
              strokeWidth="3.2"
              strokeDasharray={220}
              strokeDashoffset={220 * (1 - (strokeAnim?.strokeProgress ?? 1))}
            />
            <circle
              cx="39"
              cy="35"
              r="11"
              fill="none"
              stroke={accent}
              strokeWidth="3"
              strokeDasharray={80}
              strokeDashoffset={80 * (1 - (strokeAnim?.strokeProgress ?? 1))}
            />
            {/* Stacked Coins */}
            <ellipse
              cx="74"
              cy="52"
              rx="15"
              ry="6.5"
              fill={contrastBg}
              stroke={accent}
              strokeWidth="3"
            />
            <ellipse
              cx="74"
              cy="43"
              rx="15"
              ry="6.5"
              fill={contrastBg}
              stroke={accent}
              strokeWidth="3"
            />
            <ellipse
              cx="74"
              cy="34"
              rx="15"
              ry="6.5"
              fill={`${accent}26`}
              stroke={accent}
              strokeWidth="3"
            />
          </svg>
        )}

        {/* Callout Arrow for callout-arrow-beat */}
        {showAccentElement && templateId === 'callout-arrow-beat' && (
          <svg width="190" height="105" viewBox="0 0 190 105" className="mb-1 overflow-visible">
            <path
              d={arrowGeom.d}
              fill="none"
              stroke={accent}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={arrowStroke.strokeDasharray}
              strokeDashoffset={arrowStroke.strokeDashoffset}
            />
            <polygon
              points={arrowGeom.headPoints}
              fill={accent}
              opacity={arrowStroke.opacity}
            />
          </svg>
        )}

        {/* Badge / Eyebrow (Optional; hidden by default on clean amount reveals) */}
        {shouldShowBadge && (
          <div
            className="mb-2.5 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase"
            style={{
              backgroundColor: `${accent}20`,
              color: accent,
              opacity: badgeAnim.opacity,
              transform: `translateY(${badgeAnim.y.toFixed(1)}px) scale(${badgeAnim.scale.toFixed(3)})`,
            }}
          >
            {badgeText}
          </div>
        )}

        {/* Step Progress Indicator & Bar for step-progress-beat */}
        {templateId === 'step-progress-beat' && (
          <div className={`${isPortrait ? 'mb-7' : 'mb-8'} flex flex-col items-center gap-3`}>
            <span
              className="px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase"
              style={{
                backgroundColor: `${accent}1E`,
                color: accent,
                fontVariantNumeric: 'tabular-nums',
                opacity: stepIndicatorProgress,
                transform: `translateY(${((1 - stepIndicatorProgress) * 8).toFixed(1)}px)`,
              }}
            >
              Step {safeStepNumber} of {safeTotalSteps}
            </span>
            <div
              className="relative h-2.5 rounded-full overflow-hidden"
              style={{
                width: isPortrait ? 220 : 288,
                backgroundColor: `${text}1A`,
                opacity: stepIndicatorProgress,
              }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${animatedStepPct.toFixed(1)}%`,
                  backgroundColor: accent,
                }}
              />
              {safeTotalSteps > 1 &&
                Array.from({ length: safeTotalSteps - 1 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="absolute top-0 bottom-0 w-0.5"
                    style={{
                      left: `${((idx + 1) / safeTotalSteps) * 100}%`,
                      backgroundColor: contrastBg,
                    }}
                  />
                ))}
            </div>
          </div>
        )}

        {/* Hero Headline / Stat */}
        {extendedNode ? (
          extendedNode
        ) : templateId === 'action-button-cta' ? (
          <div className="flex flex-col items-center justify-center select-none">
            {(() => {
              const enter = easeValue(clamp01(timeSeconds / 0.34), 'power3.out');
              const press = clamp01((timeSeconds - 0.55) / 0.24);
              const pressScale = 1 - Math.sin(press * Math.PI) * 0.045;
              const rippleProgress = easeValue(clamp01((timeSeconds - 0.58) / 0.52), 'power2.out');
              const arrowShift = Math.sin(clamp01((timeSeconds - 0.6) / 0.4) * Math.PI) * 5;
              return (
                <div className="relative inline-flex items-center justify-center">
                  {/* Subtle expanding ripple ring */}
                  <div
                    className="absolute inset-0 rounded-full pointer-events-none"
                    style={{
                      border: `2px solid ${accent}`,
                      opacity: (1 - rippleProgress) * 0.65,
                      transform: `scale(${(1 + rippleProgress * 0.22).toFixed(3)})`,
                    }}
                  />
                  <div
                    className={`relative overflow-hidden rounded-full inline-flex items-center gap-3 font-extrabold tracking-wide uppercase ${
                      isPortrait ? 'px-6 py-3.5 text-sm' : 'px-8 py-4 text-lg'
                    }`}
                    style={{
                      backgroundColor: accent,
                      color: '#FFFFFF',
                      boxShadow: `0 14px 32px ${accent}55`,
                      opacity: enter,
                      transform: `translateY(${((1 - enter) * 14).toFixed(1)}px) scale(${((0.92 + enter * 0.08) * pressScale).toFixed(3)})`,
                    }}
                  >
                    <span>{headline}</span>
                    <span
                      style={{
                        display: 'inline-block',
                        transform: `translateX(${arrowShift.toFixed(1)}px)`,
                      }}
                    >
                      →
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        ) : templateId === 'status-chip-badge' ? (
          <div className="flex flex-col items-center justify-center select-none">
            {(() => {
              const enter = easeValue(clamp01(timeSeconds / 0.3), 'power3.out');
              const toggleProgress = easeValue(clamp01((timeSeconds - 0.26) / 0.36), 'power3.out');
              return (
                <div
                  className={`inline-flex items-center gap-3.5 rounded-full border ${
                    isPortrait ? 'px-4 py-2.5' : 'px-5 py-3'
                  }`}
                  style={{
                    backgroundColor: isBgDark ? `${text}0C` : '#FFFFFF',
                    borderColor: toggleProgress > 0.5 ? `${accent}88` : `${text}24`,
                    boxShadow: isBgDark
                      ? '0 14px 32px rgba(0, 0, 0, 0.4)'
                      : '0 10px 24px rgba(15, 23, 42, 0.08)',
                    opacity: enter,
                    transform: `scale(${(0.92 + enter * 0.08).toFixed(3)})`,
                  }}
                >
                  {/* Animated Flutter-style Toggle Switch */}
                  <div
                    className="relative w-11 h-6 rounded-full shrink-0 p-0.5"
                    style={{
                      backgroundColor: toggleProgress > 0.45 ? accent : `${text}2E`,
                    }}
                  >
                    <div
                      className="w-5 h-5 rounded-full bg-white shadow"
                      style={{
                        transform: `translateX(${(toggleProgress * 20).toFixed(1)}px)`,
                      }}
                    />
                  </div>
                  <span
                    className="font-extrabold tracking-wider uppercase"
                    style={{
                      fontSize: isPortrait ? '0.88rem' : '1.15rem',
                      color: text,
                    }}
                  >
                    {headline}
                  </span>
                </div>
              );
            })()}
          </div>
        ) : templateId === 'callout-badge-pill' && calloutPillParts ? (
          <div className="flex flex-col items-center text-center select-none">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-extrabold tracking-wider uppercase mb-4 border"
              style={{
                backgroundColor: `${accent}1E`,
                borderColor: `${accent}55`,
                color: accent,
                opacity: easeValue(clamp01(timeSeconds / 0.28), 'power3.out'),
                transform: `translateY(${((1 - easeValue(clamp01(timeSeconds / 0.28), 'power3.out')) * 8).toFixed(1)}px)`,
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: accent,
                  opacity: 0.5 + 0.5 * Math.sin(timeSeconds * 6),
                }}
              />
              <span>{calloutPillParts.pill}</span>
            </div>
            <div
              className="font-black tracking-[-0.028em] leading-[1.1] uppercase"
              style={{
                fontSize: isPortrait ? '1.6rem' : '2.55rem',
                color: text,
                opacity: easeValue(clamp01((timeSeconds - 0.14) / 0.38), 'power3.out'),
                transform: `translateY(${((1 - easeValue(clamp01((timeSeconds - 0.14) / 0.38), 'power3.out')) * 12).toFixed(1)}px)`,
              }}
            >
              {splitHeadingByHighlight(calloutPillParts.statement, undefined, true).map((seg, idx) => (
                <span key={idx} style={{ color: seg.isHighlighted ? accent : text }}>
                  {seg.text}
                </span>
              ))}
            </div>
          </div>
        ) : templateId === 'curved-accent-underline' ? (
          <div className="flex flex-col items-center text-center select-none">
            <div
              className="font-black tracking-[-0.028em] leading-[1.12] uppercase"
              style={{
                fontSize: isPortrait ? '1.65rem' : '2.65rem',
                color: text,
                opacity: easeValue(clamp01(timeSeconds / 0.34), 'power3.out'),
                transform: `translateY(${((1 - easeValue(clamp01(timeSeconds / 0.34), 'power3.out')) * 12).toFixed(1)}px)`,
              }}
            >
              {splitHeadingByHighlight(headline, undefined, true).map((seg, idx) => (
                <span key={idx} style={{ color: seg.isHighlighted ? accent : text }}>
                  {seg.text}
                </span>
              ))}
            </div>
            <svg
              width={isPortrait ? 200 : 280}
              height="20"
              viewBox="0 0 280 20"
              className="mt-2.5 overflow-visible"
            >
              <path
                d="M 8 13 Q 140 2 272 12"
                fill="none"
                stroke={accent}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={brushUnderlineStroke.strokeDasharray}
                strokeDashoffset={brushUnderlineStroke.strokeDashoffset}
              />
            </svg>
          </div>
        ) : templateId === 'ranking-podium-beat' && rankingParts ? (
          <div
            className={`flex flex-col items-stretch text-left select-none w-full ${
              isPortrait ? 'max-w-[235px] gap-2' : 'max-w-[490px] gap-3'
            }`}
          >
            {rankingParts.title && (
              <div
                className="font-black tracking-[-0.025em] uppercase text-center mb-1"
                style={{
                  fontSize: isPortrait ? '1rem' : '1.35rem',
                  color: text,
                  opacity: easeValue(clamp01(timeSeconds / 0.28), 'power3.out'),
                }}
              >
                {rankingParts.title}
              </div>
            )}
            {rankingParts.rows.map((row, idx) => {
              const rowDelay = rankingParts.revealTimes[idx] ?? 0.14 + idx * 0.16;
              const rowProgress = easeValue(clamp01((timeSeconds - rowDelay) / 0.34), 'power3.out');
              const isFirst = idx === 0;
              return (
                <div
                  key={`${row.rank}-${idx}`}
                  className={`flex items-center gap-3 rounded-xl border ${
                    isPortrait ? 'px-3 py-2.5' : 'px-4 py-3'
                  }`}
                  style={{
                    backgroundColor: isFirst ? `${accent}16` : `${text}08`,
                    borderColor: isFirst ? `${accent}66` : `${text}1A`,
                    opacity: rowProgress,
                    transform: `translateX(${((1 - rowProgress) * -16).toFixed(1)}px)`,
                  }}
                >
                  <span
                    className="px-2 py-0.5 rounded-md text-xs font-black shrink-0"
                    style={{
                      backgroundColor: isFirst ? accent : `${text}18`,
                      color: isFirst ? '#0B0F17' : text,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {row.rank}
                  </span>
                  <span
                    className="font-bold tracking-[-0.015em]"
                    style={{
                      fontSize: isPortrait ? '0.84rem' : '1.05rem',
                      color: text,
                    }}
                  >
                    {row.label}
                  </span>
                </div>
              );
            })}
          </div>
        ) : templateId === 'social-proof-notification' && notifParts ? (
          <div
            className={`w-full rounded-2xl border text-left select-none ${
              isPortrait ? 'max-w-[238px] px-4 py-4' : 'max-w-[460px] px-6 py-5'
            }`}
            style={{
              backgroundColor: `${text}0A`,
              borderColor: `${accent}44`,
              boxShadow: '0 20px 44px rgba(0, 0, 0, 0.45)',
              opacity: easeValue(clamp01(timeSeconds / 0.34), 'power3.out'),
              transform: `translateY(${((1 - easeValue(clamp01(timeSeconds / 0.34), 'power3.out')) * 16).toFixed(1)}px) scale(${(0.95 + easeValue(clamp01(timeSeconds / 0.34), 'power3.out') * 0.05).toFixed(3)})`,
            }}
          >
            <div className="flex items-center gap-2 text-[11px] font-extrabold tracking-wider uppercase" style={{ color: accent }}>
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: accent,
                  opacity: 0.55 + 0.45 * Math.sin(timeSeconds * 6),
                }}
              />
              <span>{notifParts.eyebrow}</span>
            </div>
            {notifParts.body && (
              <div
                className="mt-2 font-black tracking-[-0.02em] leading-snug"
                style={{
                  fontSize: isPortrait ? '1.1rem' : '1.5rem',
                  color: text,
                }}
              >
                {notifParts.body}
              </div>
            )}
          </div>
        ) : templateId === 'donut-percentage-beat' && donutParts ? (
          <div className="flex flex-col items-center text-center select-none">
            <div className="relative flex items-center justify-center mb-4">
              <svg width={isPortrait ? 132 : 164} height={isPortrait ? 132 : 164} viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke={`${text}1A`}
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke={accent}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 48}
                  strokeDashoffset={2 * Math.PI * 48 * (1 - (donutParts.pct / 100) * donutFillProgress)}
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <span
                className="absolute font-black tracking-tight"
                style={{
                  fontSize: isPortrait ? '1.9rem' : '2.4rem',
                  fontVariantNumeric: 'tabular-nums',
                  color: text,
                }}
              >
                {Math.round(donutParts.pct * donutFillProgress)}%
              </span>
            </div>
            {donutParts.label && (
              <div
                className="font-extrabold tracking-[-0.02em] uppercase"
                style={{
                  fontSize: isPortrait ? '1.05rem' : '1.45rem',
                  color: text,
                  opacity: easeValue(clamp01((timeSeconds - 0.28) / 0.36), 'power3.out'),
                }}
              >
                {donutParts.label}
              </div>
            )}
          </div>
        ) : templateId === 'question-hook-card' ? (
          <div className="flex flex-col items-center text-center select-none">
            <div
              className="font-black leading-none mb-2"
              style={{
                fontSize: isPortrait ? '3.4rem' : '4.4rem',
                color: accent,
                opacity: easeValue(clamp01(timeSeconds / 0.28), 'power3.out'),
                transform: `scale(${(0.85 + easeValue(clamp01(timeSeconds / 0.34), 'power3.out') * 0.15).toFixed(3)})`,
              }}
            >
              ?
            </div>
            <div
              className="font-black tracking-[-0.025em] leading-[1.12] uppercase"
              style={{
                fontSize: isPortrait ? '1.45rem' : '2.25rem',
                color: text,
                opacity: easeValue(clamp01((timeSeconds - 0.14) / 0.38), 'power3.out'),
                transform: `translateY(${((1 - easeValue(clamp01((timeSeconds - 0.14) / 0.38), 'power3.out')) * 12).toFixed(1)}px)`,
              }}
            >
              {splitHeadingByHighlight(headline, undefined, true).map((seg, idx) => (
                <span key={idx} style={{ color: seg.isHighlighted ? accent : text }}>
                  {seg.text}
                </span>
              ))}
            </div>
          </div>
        ) : templateId === 'minimal-quote-card' && quoteParts ? (
          <div className={`flex flex-col items-center text-center select-none ${isPortrait ? 'max-w-[235px]' : 'max-w-[540px]'}`}>
            <div
              className="font-serif font-black leading-none mb-1"
              style={{
                fontSize: isPortrait ? '3.2rem' : '4.2rem',
                color: accent,
                opacity: easeValue(clamp01(timeSeconds / 0.3), 'power3.out'),
              }}
            >
              “
            </div>
            <div
              className="font-bold tracking-[-0.02em] leading-[1.24]"
              style={{
                fontSize: isPortrait ? '1.2rem' : '1.75rem',
                color: text,
                opacity: easeValue(clamp01((timeSeconds - 0.12) / 0.4), 'power3.out'),
                transform: `translateY(${((1 - easeValue(clamp01((timeSeconds - 0.12) / 0.4), 'power3.out')) * 10).toFixed(1)}px)`,
              }}
            >
              {quoteParts.quoteText}
            </div>
            {quoteParts.attribution && (
              <div
                className="mt-3 text-xs font-semibold tracking-wider uppercase"
                style={{
                  color: `${text}88`,
                  opacity: easeValue(clamp01((timeSeconds - 0.34) / 0.35), 'power2.out'),
                }}
              >
                {quoteParts.attribution}
              </div>
            )}
          </div>
        ) : templateId === 'warning-alert-beat' ? (
          <div className="flex flex-col items-center text-center select-none">
            <svg
              width={isPortrait ? 48 : 62}
              height={isPortrait ? 48 : 62}
              viewBox="0 0 48 48"
              fill="none"
              className="mb-3"
              style={{
                opacity: easeValue(clamp01(timeSeconds / 0.28), 'power3.out'),
                transform: `scale(${(0.86 + easeValue(clamp01(timeSeconds / 0.34), 'power3.out') * 0.14).toFixed(3)})`,
              }}
            >
              <path
                d="M24 6L43 40H5L24 6Z"
                fill={`${accent}20`}
                stroke={accent}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <rect x="22.3" y="18" width="3.4" height="11" rx="1.7" fill={accent} />
              <circle cx="24" cy="33.5" r="2" fill={accent} />
            </svg>
            <div
              className="font-black tracking-[-0.028em] leading-[1.1] uppercase"
              style={{
                fontSize: isPortrait ? '1.55rem' : '2.4rem',
                color: text,
                opacity: easeValue(clamp01((timeSeconds - 0.14) / 0.36), 'power3.out'),
                transform: `translateY(${((1 - easeValue(clamp01((timeSeconds - 0.14) / 0.36), 'power3.out')) * 12).toFixed(1)}px)`,
              }}
            >
              {splitHeadingByHighlight(headline, undefined, true).map((seg, idx) => (
                <span key={idx} style={{ color: seg.isHighlighted ? accent : text }}>
                  {seg.text}
                </span>
              ))}
            </div>
          </div>
        ) : templateId === 'before-after-metric-card' && beforeAfterParts ? (
          <div
            className={`flex flex-col items-center select-none w-full ${
              isPortrait ? 'max-w-[235px] gap-3' : 'max-w-[560px] gap-4'
            }`}
          >
            {beforeAfterParts.title && (
              <div
                className="font-black tracking-[-0.025em] uppercase text-center"
                style={{
                  fontSize: isPortrait ? '1rem' : '1.35rem',
                  color: text,
                  opacity: easeValue(clamp01(timeSeconds / 0.28), 'power3.out'),
                }}
              >
                {beforeAfterParts.title}
              </div>
            )}
            <div
              className={`w-full flex items-center justify-center ${
                isPortrait ? 'flex-col gap-2' : 'flex-row gap-4'
              }`}
            >
              <div
                className="flex-1 w-full rounded-2xl border px-4 py-3.5 text-center"
                style={{
                  backgroundColor: `${text}08`,
                  borderColor: `${text}1E`,
                  opacity: baBeforeProgress,
                  transform: `translateY(${((1 - baBeforeProgress) * 12).toFixed(1)}px)`,
                }}
              >
                <div className="text-[11px] font-bold tracking-wider uppercase" style={{ color: `${text}80` }}>
                  {beforeAfterParts.before.tag}
                </div>
                <div
                  className="mt-1 font-extrabold tracking-tight"
                  style={{ fontSize: isPortrait ? '1.35rem' : '1.85rem', fontVariantNumeric: 'tabular-nums', color: `${text}CC` }}
                >
                  {beforeAfterParts.before.value}
                </div>
              </div>

              <div
                className="shrink-0 font-black text-lg"
                style={{
                  color: accent,
                  opacity: baArrowProgress,
                  transform: isPortrait
                    ? `rotate(90deg) scale(${(0.75 + baArrowProgress * 0.25).toFixed(3)})`
                    : `scale(${(0.75 + baArrowProgress * 0.25).toFixed(3)})`,
                }}
              >
                →
              </div>

              <div
                className="flex-1 w-full rounded-2xl border px-4 py-3.5 text-center"
                style={{
                  backgroundColor: `${accent}14`,
                  borderColor: `${accent}66`,
                  opacity: baAfterProgress,
                  transform: `translateY(${((1 - baAfterProgress) * 12).toFixed(1)}px) scale(${(0.95 + baAfterProgress * 0.05).toFixed(3)})`,
                }}
              >
                <div className="text-[11px] font-extrabold tracking-wider uppercase" style={{ color: accent }}>
                  {beforeAfterParts.after.tag}
                </div>
                <div
                  className="mt-1 font-black tracking-tight"
                  style={{ fontSize: isPortrait ? '1.45rem' : '2.05rem', fontVariantNumeric: 'tabular-nums', color: text }}
                >
                  {beforeAfterParts.after.value}
                </div>
              </div>
            </div>
            {beforeAfterParts.delta && (
              <div
                className="px-3 py-1 rounded-full text-xs font-extrabold tracking-wide uppercase"
                style={{
                  backgroundColor: `${accent}22`,
                  color: accent,
                  fontVariantNumeric: 'tabular-nums',
                  opacity: baDeltaProgress,
                  transform: `translateY(${((1 - baDeltaProgress) * 8).toFixed(1)}px)`,
                }}
              >
                {beforeAfterParts.delta}
              </div>
            )}
          </div>
        ) : templateId === 'timeline-milestone-beat' && timelineParts ? (
          <div
            className={`flex flex-col items-center select-none w-full ${
              isPortrait ? 'max-w-[235px] gap-4' : 'max-w-[580px] gap-6'
            }`}
          >
            {timelineParts.title && (
              <div
                className="font-black tracking-[-0.025em] uppercase text-center"
                style={{
                  fontSize: isPortrait ? '1.05rem' : '1.45rem',
                  color: text,
                  opacity: easeValue(clamp01(timeSeconds / 0.3), 'power3.out'),
                }}
              >
                {timelineParts.title}
              </div>
            )}
            <div
              className={`relative w-full flex ${
                isPortrait ? 'flex-col gap-3.5 pl-4' : 'flex-row items-start justify-between gap-4 pt-2'
              }`}
            >
              {/* Animated Connector Line */}
              <div
                className={isPortrait ? 'absolute left-3.5 top-3 bottom-3 w-[2px]' : 'absolute left-8 right-8 top-6 h-[2px]'}
                style={{ backgroundColor: `${text}1E` }}
              >
                <div
                  style={{
                    width: isPortrait ? '100%' : `${(timelineLineProgress * 100).toFixed(1)}%`,
                    height: isPortrait ? `${(timelineLineProgress * 100).toFixed(1)}%` : '100%',
                    backgroundColor: accent,
                  }}
                />
              </div>

              {timelineParts.nodes.map((node, idx) => {
                const nodeDelay = timelineParts.revealTimes[idx] ?? 0.16 + idx * 0.16;
                const nodeProgress = easeValue(clamp01((timeSeconds - nodeDelay) / 0.34), 'power3.out');
                return (
                  <div
                    key={`${node.num}-${idx}`}
                    className={`relative z-10 flex ${
                      isPortrait ? 'flex-row items-center gap-3 text-left' : 'flex-1 flex-col items-center gap-2 text-center'
                    }`}
                    style={{
                      opacity: nodeProgress,
                      transform: `translateY(${((1 - nodeProgress) * 10).toFixed(1)}px)`,
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black border shrink-0"
                      style={{
                        backgroundColor: contrastBg,
                        borderColor: accent,
                        color: accent,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {node.num}
                    </div>
                    <span
                      className="font-bold tracking-[-0.015em] leading-snug"
                      style={{
                        fontSize: isPortrait ? '0.86rem' : '0.98rem',
                        color: text,
                      }}
                    >
                      {node.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : templateId === 'three-d-card-showcase' && threeDParts ? (
          <div className="relative w-full h-full flex flex-col items-center justify-center select-none">
            <div
              className="relative rounded-2xl overflow-hidden border"
              style={{
                width: isPortrait ? 236 : 440,
                height: isPortrait ? 290 : 240,
                borderColor: `${accent}44`,
                backgroundColor: contrastBg,
                boxShadow: `0 24px 48px rgba(0,0,0,0.55)`,
              }}
            >
              <Suspense
                fallback={
                  <div
                    className="w-full h-full flex flex-col items-center justify-center p-5 text-center"
                    style={{
                      transform: `perspective(900px) rotateY(${(threeDFallbackTransform.rotation.y * 18).toFixed(1)}deg) rotateX(${(threeDFallbackTransform.rotation.x * 12).toFixed(1)}deg)`,
                    }}
                  >
                    <div
                      className="font-black tracking-[-0.03em] leading-tight uppercase"
                      style={{ fontSize: isPortrait ? '1.3rem' : '1.9rem', color: text }}
                    >
                      {threeDParts.cardTitle}
                    </div>
                    {threeDParts.cardSubtitle && (
                      <div className="mt-2 text-xs font-semibold uppercase tracking-widest" style={{ color: accent }}>
                        {threeDParts.cardSubtitle}
                      </div>
                    )}
                  </div>
                }
              >
                <LazyThreeSceneCanvas
                  primitive="3d-card"
                  timeSeconds={timeSeconds}
                  durationSeconds={durationSeconds}
                  visualContext={visualContext}
                  cameraPreset="gentle-orbit"
                  title={threeDParts.cardTitle}
                  subtitle={threeDParts.cardSubtitle}
                  className="w-full h-full"
                />
              </Suspense>
            </div>
          </div>
        ) : templateId === 'kinetic-waveform-quote' ? (
          <div className="flex flex-col items-center text-center select-none pb-10">
            <div
              className="font-black tracking-[-0.025em] leading-[1.14] uppercase"
              style={{
                fontSize: isPortrait ? '1.25rem' : '2.05rem',
                color: text,
                opacity: easeValue(clamp01(timeSeconds / 0.35), 'power3.out'),
                transform: `translateY(${((1 - easeValue(clamp01(timeSeconds / 0.35), 'power3.out')) * 12).toFixed(1)}px)`,
              }}
            >
              {splitHeadingByHighlight(headline, undefined, true).map((seg, idx) => (
                <span key={idx} style={{ color: seg.isHighlighted ? accent : text }}>
                  {seg.text}
                </span>
              ))}
            </div>
          </div>
        ) : templateId === 'heading-kinetic-skew' ? (
          <div className="flex flex-col items-center text-center select-none">
            <div
              className="font-black tracking-[-0.03em] leading-[1.06] uppercase"
              style={{
                fontSize: isPortrait ? '1.85rem' : '3.05rem',
                color: text,
                opacity: skewProgress,
                transform: `translateX(${((1 - skewProgress) * -42).toFixed(1)}px) skewX(${((1 - skewProgress) * -12).toFixed(1)}deg)`,
              }}
            >
              {splitHeadingByHighlight(headline, undefined, true).map((seg, idx) => (
                <span key={idx} style={{ color: seg.isHighlighted ? accent : text }}>
                  {seg.text}
                </span>
              ))}
            </div>
            <div
              className="mt-3 h-1 rounded-full"
              style={{
                width: `${Math.round(skewStreakProgress * (isPortrait ? 120 : 200))}px`,
                backgroundColor: accent,
                opacity: skewStreakProgress,
              }}
            />
          </div>
        ) : templateId === 'heading-numbered-chapter' && chapterParts ? (
          <div className="flex flex-col items-center text-center select-none">
            <div
              className="font-black tracking-[-0.04em] leading-none"
              style={{
                fontSize: isPortrait ? '3rem' : '4.5rem',
                fontVariantNumeric: 'tabular-nums',
                color: accent,
                opacity: chapterIndexProgress,
                transform: `translateY(${((1 - chapterIndexProgress) * 14).toFixed(1)}px)`,
              }}
            >
              {chapterParts.indexLabel}
            </div>
            <div
              className="my-3.5 h-[2px] rounded-full"
              style={{
                width: `${Math.round(chapterRuleProgress * (isPortrait ? 64 : 96))}px`,
                backgroundColor: `${text}55`,
              }}
            />
            {chapterParts.title && (
              <div
                className="font-black tracking-[-0.025em] leading-[1.1] uppercase"
                style={{
                  fontSize: isPortrait ? '1.55rem' : '2.4rem',
                  color: text,
                  opacity: chapterTitleProgress,
                  transform: `translateY(${((1 - chapterTitleProgress) * 12).toFixed(1)}px)`,
                }}
              >
                {chapterParts.title}
              </div>
            )}
          </div>
        ) : templateId === 'heading-inverted-box' && invertedSegments.length > 0 ? (
          <div
            className="font-black tracking-[-0.03em] leading-[1.12] uppercase text-center select-none"
            style={{
              fontSize: isPortrait ? '1.8rem' : '2.85rem',
              color: text,
              opacity: invertedEntrance,
              transform: `translateY(${((1 - invertedEntrance) * 14).toFixed(1)}px)`,
            }}
          >
            {invertedSegments.map((seg, idx) => {
              if (!seg.isHighlighted) return <span key={idx}>{seg.text}</span>;
              return (
                <span
                  key={idx}
                  className="relative inline-block px-3 py-0.5 mx-1"
                  style={{
                    color: invertedBoxWipe > 0.4 ? '#090D16' : text,
                    zIndex: 1,
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      inset: '2% -2px',
                      backgroundColor: accent,
                      borderRadius: '4px',
                      clipPath: `inset(0 ${((1 - invertedBoxWipe) * 100).toFixed(1)}% 0 0 round 4px)`,
                      zIndex: -1,
                    }}
                  />
                  {seg.text}
                </span>
              );
            })}
          </div>
        ) : templateId === 'versus-split-cards' && versusParts ? (
          <div
            className={`relative flex items-center justify-center select-none w-full ${
              isPortrait ? 'flex-col gap-2.5 max-w-[230px]' : 'flex-row gap-4 max-w-[560px]'
            }`}
          >
            {/* Left / Before Card */}
            <div
              className="flex-1 w-full rounded-2xl border px-4 py-3.5 text-left"
              style={{
                backgroundColor: `${text}08`,
                borderColor: '#EF444444',
                opacity: versusLeftProgress,
                transform: `translateX(${((1 - versusLeftProgress) * (isPortrait ? -14 : -22)).toFixed(1)}px)`,
              }}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase text-red-400">
                <span>✕</span>
                <span>{versusParts.left.tag}</span>
              </div>
              <div
                className="mt-1.5 font-extrabold tracking-[-0.02em] leading-snug"
                style={{ fontSize: isPortrait ? '0.95rem' : '1.22rem', color: `${text}D9` }}
              >
                {versusParts.left.body}
              </div>
            </div>

            {/* Center VS Badge */}
            <div
              className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black tracking-wider uppercase border"
              style={{
                backgroundColor: contrastBg,
                borderColor: `${text}2E`,
                color: text,
                opacity: versusVsProgress,
                transform: `scale(${(0.82 + versusVsProgress * 0.18).toFixed(3)})`,
              }}
            >
              VS
            </div>

            {/* Right / After Card */}
            <div
              className="flex-1 w-full rounded-2xl border px-4 py-3.5 text-left"
              style={{
                backgroundColor: `${accent}14`,
                borderColor: `${accent}66`,
                opacity: versusRightProgress,
                transform: `translateX(${((1 - versusRightProgress) * (isPortrait ? 14 : 22)).toFixed(1)}px)`,
              }}
            >
              <div
                className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase"
                style={{ color: accent }}
              >
                <span>✓</span>
                <span>{versusParts.right.tag}</span>
              </div>
              <div
                className="mt-1.5 font-black tracking-[-0.02em] leading-snug"
                style={{ fontSize: isPortrait ? '0.95rem' : '1.22rem', color: text }}
              >
                {versusParts.right.body}
              </div>
            </div>
          </div>
        ) : templateId === 'checklist-reveal-beat' && checklistParts ? (
          <div
            className={`flex flex-col items-stretch text-left select-none w-full ${
              isPortrait ? 'max-w-[235px] gap-2' : 'max-w-[460px] gap-3'
            }`}
          >
            {checklistParts.title && (
              <div
                className="font-black tracking-[-0.025em] uppercase text-center mb-1"
                style={{
                  fontSize: isPortrait ? '1rem' : '1.35rem',
                  color: text,
                  opacity: easeValue(clamp01(timeSeconds / 0.3), 'power3.out'),
                }}
              >
                {checklistParts.title}
              </div>
            )}
            {checklistParts.items.map((item, idx) => {
              const rowDelay = checklistParts.revealTimes[idx] ?? 0.16 + idx * 0.18;
              const rowProgress = easeValue(clamp01((timeSeconds - rowDelay) / 0.34), 'power3.out');
              const checkDraw = easeValue(clamp01((timeSeconds - (rowDelay + 0.12)) / 0.28), 'power2.out');
              return (
                <div
                  key={`${item}-${idx}`}
                  className={`flex items-center gap-3 rounded-xl border ${
                    isPortrait ? 'px-3 py-2.5' : 'px-4 py-3'
                  }`}
                  style={{
                    backgroundColor: `${text}08`,
                    borderColor: `${text}18`,
                    opacity: rowProgress,
                    transform: `translateY(${((1 - rowProgress) * 12).toFixed(1)}px)`,
                  }}
                >
                  <div
                    className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${accent}24` }}
                  >
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        stroke={accent}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={18}
                        strokeDashoffset={18 * (1 - checkDraw)}
                      />
                    </svg>
                  </div>
                  <span
                    className="font-bold tracking-[-0.015em] leading-snug"
                    style={{
                      fontSize: isPortrait ? '0.82rem' : '1.05rem',
                      color: text,
                    }}
                  >
                    {item}
                  </span>
                </div>
              );
            })}
          </div>
        ) : templateId === 'stat-bar-comparison' && statBarParts ? (
          <div
            className={`flex flex-col items-stretch text-left select-none w-full ${
              isPortrait ? 'max-w-[232px] gap-3' : 'max-w-[500px] gap-4'
            }`}
          >
            {statBarParts.title && (
              <div
                className="font-black tracking-[-0.025em] uppercase text-center"
                style={{
                  fontSize: isPortrait ? '1rem' : '1.4rem',
                  color: text,
                  opacity: easeValue(clamp01(timeSeconds / 0.3), 'power3.out'),
                }}
              >
                {statBarParts.title}
              </div>
            )}
            <div className="flex flex-col gap-3">
              {statBarParts.bars.map((bar, idx) => {
                const rowDelay = statBarParts.revealTimes[idx] ?? 0.14 + idx * 0.14;
                const rowFade = easeValue(clamp01((timeSeconds - rowDelay) / 0.3), 'power2.out');
                const barFill = easeValue(clamp01((timeSeconds - (rowDelay + 0.08)) / 0.65), 'power3.out');
                const isWinner = bar.numeric === statBarParts.maxVal;
                const targetPct = Math.min(100, Math.max(8, (bar.numeric / statBarParts.maxVal) * 100));
                const animatedNumber = Math.round(bar.numeric * barFill);
                return (
                  <div
                    key={`${bar.label}-${idx}`}
                    className="flex flex-col gap-1.5"
                    style={{ opacity: rowFade }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-bold tracking-[-0.01em]"
                        style={{
                          fontSize: isPortrait ? '0.8rem' : '0.98rem',
                          color: isWinner ? text : `${text}B3`,
                        }}
                      >
                        {bar.label}
                      </span>
                      <span
                        className="font-black"
                        style={{
                          fontSize: isPortrait ? '0.88rem' : '1.1rem',
                          fontVariantNumeric: 'tabular-nums',
                          color: isWinner ? accent : `${text}99`,
                        }}
                      >
                        {animatedNumber}
                        {bar.suffix}
                      </span>
                    </div>
                    <div
                      className="w-full h-3 rounded-full overflow-hidden"
                      style={{ backgroundColor: `${text}16` }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(targetPct * barFill).toFixed(1)}%`,
                          backgroundColor: isWinner ? accent : `${text}40`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : templateId === 'heading-outline-to-fill' ? (
          <div
            className="relative font-black tracking-[-0.03em] leading-[1.08] uppercase text-center select-none"
            style={{
              fontSize: isPortrait
                ? headline.length > 20
                  ? '1.75rem'
                  : '2.15rem'
                : headline.length > 22
                  ? '2.75rem'
                  : '3.35rem',
              opacity: outlinePopProgress,
              transform: `scale(${(0.94 + outlinePopProgress * 0.06).toFixed(3)})`,
            }}
          >
            {/* Hollow stroke base */}
            <span
              style={{
                color: 'transparent',
                WebkitTextStroke: isPortrait ? `1.8px ${text}88` : `2.5px ${text}88`,
                display: 'block',
              }}
            >
              {headline}
            </span>
            {/* Solid fill wipe overlay */}
            <span
              aria-hidden
              style={{
                position: 'absolute',
                inset: 0,
                color: text,
                clipPath: `inset(0 ${((1 - outlineFillWipe) * 100).toFixed(1)}% 0 0)`,
                display: 'block',
              }}
            >
              {splitHeadingByHighlight(headline, undefined, true).map((seg, idx) => (
                <span key={idx} style={{ color: seg.isHighlighted ? accent : text }}>
                  {seg.text}
                </span>
              ))}
            </span>
          </div>
        ) : templateId === 'heading-split-weight' && splitWeightParts ? (
          <div className="flex flex-col items-center text-center select-none">
            {splitWeightParts.lightText && (
              <div
                className="font-light tracking-[0.06em] uppercase leading-[1.2]"
                style={{
                  fontSize: isPortrait ? '1.12rem' : '1.9rem',
                  color: `${text}D9`,
                  opacity: splitLightProgress,
                  transform: `translateY(${((1 - splitLightProgress) * 12).toFixed(1)}px)`,
                }}
              >
                {splitWeightParts.lightText}
              </div>
            )}
            {splitWeightParts.boldText && (
              <div
                className="mt-1.5 font-black tracking-[-0.03em] leading-[1.06]"
                style={{
                  fontSize: isPortrait
                    ? splitWeightParts.boldText.length > 16
                      ? '1.52rem'
                      : '1.85rem'
                    : splitWeightParts.boldText.length > 20
                      ? '2.55rem'
                      : '3.05rem',
                  color: accent,
                  opacity: splitBoldProgress,
                  transform: `translateY(${((1 - splitBoldProgress) * 14).toFixed(1)}px) scale(${(0.95 + splitBoldProgress * 0.05).toFixed(3)})`,
                }}
              >
                {splitWeightParts.boldText}
              </div>
            )}
          </div>
        ) : templateId === 'three-tile-icon-showcase' ? (
          <div className="flex flex-col items-center text-center select-none w-full">
            {/* Top Row: Flexible 1–N Staggered Rounded Icon Cards */}
            {(() => {
              const dynamicCount = items?.length ? items.length : tileCount;
              const safeTileCount = Math.max(1, Math.round(dynamicCount || 3));
              const cardSize = isPortrait
                ? safeTileCount >= 5
                  ? 50
                  : safeTileCount === 4
                    ? 60
                    : safeTileCount === 3
                      ? 82
                      : 98
                : safeTileCount >= 5
                  ? 100
                  : safeTileCount === 4
                    ? 120
                    : safeTileCount === 3
                      ? 142
                      : 160;
              const iconSize = Math.round(cardSize * 0.62);
              const rowGap = isPortrait ? (safeTileCount >= 4 ? 'gap-2 mb-5' : 'gap-3 mb-5') : safeTileCount >= 5 ? 'gap-3 mb-7' : 'gap-5 mb-7';

              return (
                <div className={`flex flex-wrap items-center justify-center ${rowGap}`}>
                  {Array.from({ length: safeTileCount }).map((_, slotIdx) => {
                    const cardDelay = slotIdx * 0.095;
                    const cardProgress = easeValue(clamp01((timeSeconds - cardDelay) / 0.36), 'power3.out');
                    const customIcon = tileIconUrls?.[slotIdx];
                    const iconKind = slotIdx % 6;
                    return (
                      <div
                        key={slotIdx}
                        className="flex items-center justify-center rounded-2xl shrink-0"
                        style={{
                          width: cardSize,
                          height: cardSize,
                          backgroundColor: isBgDark ? '#090D16' : '#FFFFFF',
                          border: isBgDark ? '1px solid #1E3A8A' : '1px solid #CBD5E1',
                          boxShadow: isBgDark
                            ? '0 16px 36px rgba(2, 6, 23, 0.55)'
                            : '0 10px 24px rgba(15, 23, 42, 0.08)',
                          opacity: cardProgress,
                          transform: `translateY(${((1 - cardProgress) * 20).toFixed(1)}px) scale(${(0.92 + cardProgress * 0.08).toFixed(3)})`,
                        }}
                      >
                        {customIcon ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={customIcon}
                            alt=""
                            style={{
                              ...alphaEval.style,
                              maxWidth: iconSize,
                              maxHeight: iconSize,
                            }}
                          />
                        ) : iconKind === 0 ? (
                          /* 1: E-Book / Digital Guide */
                          <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none">
                            <rect x="9" y="6" width="25" height="36" rx="4" fill="#1E3A8A" />
                            <rect x="13" y="9" width="24" height="33" rx="3.5" fill="#3B82F6" />
                            <rect x="18" y="15" width="14" height="3.5" rx="1.75" fill="#EFF6FF" />
                            <rect x="18" y="22" width="11" height="3" rx="1.5" fill="#BFDBFE" />
                            <rect x="18" y="28.5" width="8" height="3" rx="1.5" fill="#93C5FD" />
                          </svg>
                        ) : iconKind === 1 ? (
                          /* 2: Online Course / Video Lesson */
                          <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none">
                            <rect x="6" y="9" width="36" height="24" rx="4.5" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="2.5" />
                            <polygon points="21,15.5 31,21 21,26.5" fill="#F8FAFC" />
                            <rect x="16" y="36.5" width="16" height="3.5" rx="1.75" fill="#60A5FA" />
                          </svg>
                        ) : iconKind === 2 ? (
                          /* 3: Live Coaching / 1-on-1 */
                          <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none">
                            <circle cx="23" cy="18" r="7.5" fill="#3B82F6" />
                            <path d="M11 38C11 31.4 16.4 27 23 27C29.6 27 35 31.4 35 38" stroke="#60A5FA" strokeWidth="3.5" strokeLinecap="round" />
                            <circle cx="36" cy="13" r="4.5" fill="#22C55E" />
                          </svg>
                        ) : iconKind === 3 ? (
                          /* 4: Templates / Notion Kit */
                          <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none">
                            <rect x="7" y="8" width="34" height="32" rx="4.5" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="2.2" />
                            <rect x="12" y="13" width="11" height="10" rx="2.5" fill="#3B82F6" />
                            <rect x="26" y="13" width="10" height="10" rx="2.5" fill="#60A5FA" />
                            <rect x="12" y="26" width="24" height="8" rx="2.5" fill="#93C5FD" />
                          </svg>
                        ) : iconKind === 4 ? (
                          /* 5: Software / AI Tool */
                          <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none">
                            <rect x="8" y="8" width="32" height="32" rx="7" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="2.2" />
                            <path d="M24 14L26.8 21.2L34 24L26.8 26.8L24 34L21.2 26.8L14 24L21.2 21.2L24 14Z" fill="#F8FAFC" />
                          </svg>
                        ) : (
                          /* 6: Podcast / Audio Pack */
                          <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none">
                            <rect x="10" y="20" width="4" height="10" rx="2" fill="#60A5FA" />
                            <rect x="17" y="14" width="4" height="22" rx="2" fill="#3B82F6" />
                            <rect x="24" y="10" width="4" height="30" rx="2" fill="#F8FAFC" />
                            <rect x="31" y="16" width="4" height="18" rx="2" fill="#3B82F6" />
                          </svg>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {/* Bottom Multi-line Uppercase Kinetic Caption */}
            {threeTileData && (
              <div
                className="font-black tracking-[-0.025em] leading-[1.15] uppercase flex flex-col items-center gap-1.5"
                style={{
                  fontSize: isPortrait ? '0.94rem' : '1.35rem',
                  color: text,
                }}
              >
                {threeTileData.lines.map((lineText, lineIdx) => {
                  const lineDelay = threeTileData.revealTimes[lineIdx] ?? 0.28 + lineIdx * 0.22;
                  const lineProgress = easeValue(clamp01((timeSeconds - lineDelay) / 0.34), 'power3.out');
                  const tokens = lineText.split(/(\bWORTH IT\b|\bWORTH\b|\bAREN'T\b|\bNOT\b|\bDON'T\b|\bNEVER\b)/gi);
                  return (
                    <div
                      key={`${lineText}-${lineIdx}`}
                      style={{
                        opacity: lineProgress,
                        transform: `translateY(${((1 - lineProgress) * 12).toFixed(1)}px)`,
                      }}
                    >
                      {tokens.map((tok, tokIdx) => {
                        const upper = tok.toUpperCase();
                        const isPositive = upper === 'WORTH IT' || upper === 'WORTH';
                        const isNegative =
                          upper === "AREN'T" || upper === 'NOT' || upper === "DON'T" || upper === 'NEVER';
                        if (!isPositive && !isNegative) {
                          return <span key={tokIdx}>{tok}</span>;
                        }
                        const beatPulse =
                          1 +
                          Math.sin(clamp01((timeSeconds - (lineDelay + 0.14)) / 0.26) * Math.PI) * 0.06;
                        return (
                          <span
                            key={tokIdx}
                            style={{
                              display: 'inline-block',
                              color: isPositive ? accent : '#EF4444',
                              transform: `scale(${beatPulse.toFixed(3)})`,
                            }}
                          >
                            {tok}
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : templateId === 'heading-left-accent-bar' && leftBarLines.length > 0 ? (
          <div className={`flex items-stretch justify-center ${isPortrait ? 'gap-3.5' : 'gap-5'} text-left`}>
            <div
              className={`${isPortrait ? 'w-[4px]' : 'w-[6px]'} rounded-full shrink-0`}
              style={{
                backgroundColor: accent,
                transform: `scaleY(${leftBarGrow.toFixed(3)})`,
                transformOrigin: 'top center',
              }}
            />
            <div
              className="font-black tracking-[-0.028em] leading-[1.12] flex flex-col justify-center gap-1"
              style={{
                fontSize: isPortrait
                  ? headline.length > 22
                    ? '1.5rem'
                    : '1.78rem'
                  : headline.length > 24
                    ? '2.5rem'
                    : '2.85rem',
                color: text,
                clipPath: `inset(0 ${((1 - leftBarWipe) * 100).toFixed(1)}% 0 0)`,
                transform: `translateX(${((1 - leftBarWipe) * -12).toFixed(1)}px)`,
              }}
            >
              {leftBarLines.map((lineText, idx) => (
                <div
                  key={`${lineText}-${idx}`}
                  style={{
                    color: idx === leftBarLines.length - 1 && leftBarLines.length > 1 ? accent : text,
                  }}
                >
                  {lineText}
                </div>
              ))}
            </div>
          </div>
        ) : templateId === 'dual-highlight-headline' && dualHeadlineParts ? (
          <div className="flex flex-col items-center text-center uppercase select-none">
            {/* Line 1: Crisp uppercase lead + sweeping highlight block */}
            <div
              className="font-extrabold tracking-[-0.02em] leading-[1.2] flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
              style={{
                fontSize: isPortrait ? '0.88rem' : '1.3rem',
                color: text,
                opacity: dualLine1Entrance,
                transform: `translateY(${((1 - dualLine1Entrance) * 14).toFixed(1)}px)`,
              }}
            >
              {dualHeadlineParts.l1Prefix && <span>{dualHeadlineParts.l1Prefix}</span>}
              {dualHeadlineParts.l1Highlight && (
                <span className="relative inline-block px-2 py-0.5" style={{ zIndex: 1 }}>
                  <span
                    style={{
                      position: 'absolute',
                      inset: '0px',
                      backgroundColor: accent === '#3B82F6' ? '#2563EB' : accent,
                      borderRadius: '3px',
                      boxShadow: `0 0 24px ${accent}80`,
                      clipPath: `inset(0 ${((1 - dualBoxWipe) * 100).toFixed(1)}% 0 0 round 3px)`,
                      zIndex: -1,
                    }}
                  />
                  {dualHeadlineParts.l1Highlight}
                </span>
              )}
            </div>

            {/* Line 2: Larger bold display text with vibrant blue accent focal phrase */}
            {(dualHeadlineParts.l2Prefix || dualHeadlineParts.l2Accent) && (
              <div
                className="mt-1.5 font-black tracking-[-0.025em] leading-[1.06] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1"
                style={{
                  fontSize: isPortrait ? '1.38rem' : '2.18rem',
                  opacity: dualLine2Entrance,
                  transform: `translateY(${((1 - dualLine2Entrance) * 16).toFixed(1)}px) scale(${(0.96 + dualLine2Entrance * 0.04).toFixed(3)})`,
                }}
              >
                {dualHeadlineParts.l2Prefix && (
                  <span style={{ color: text }}>{dualHeadlineParts.l2Prefix}</span>
                )}
                {dualHeadlineParts.l2Accent && (
                  <span
                    style={{
                      color: accent,
                      textShadow: `0 4px 18px rgba(0, 0, 0, 0.45), 0 0 22px ${accent}${Math.round(
                        dualGlowProgress * 80
                      )
                        .toString(16)
                        .padStart(2, '0')}`,
                    }}
                  >
                    {dualHeadlineParts.l2Accent}
                  </span>
                )}
              </div>
            )}
          </div>
        ) : templateId === 'heading-mask-line-reveal' && maskLines.length > 0 ? (
          <div className="flex flex-col items-center text-center">
            <div
              className="font-black tracking-[-0.03em] leading-[1.08] flex flex-col items-center gap-1"
              style={{
                fontSize: isPortrait
                  ? headline.length > 24
                    ? '1.65rem'
                    : '1.95rem'
                  : headline.length > 24
                    ? '2.65rem'
                    : '3.05rem',
                color: text,
              }}
            >
              {maskLines.map((lineText, lineIdx) => {
                const lineDelay = lineIdx * 0.1;
                const lineProgress = easeValue(clamp01((timeSeconds - lineDelay) / 0.42), 'power3.out');
                const isLastLine = lineIdx === maskLines.length - 1 && maskLines.length > 1;
                return (
                  <div key={`${lineText}-${lineIdx}`} className="overflow-hidden pb-[0.06em]">
                    <div
                      style={{
                        color: isLastLine ? accent : text,
                        transform: `translateY(${((1 - lineProgress) * 108).toFixed(1)}%)`,
                        opacity: clamp01(lineProgress * 2.2),
                      }}
                    >
                      {lineText}
                    </div>
                  </div>
                );
              })}
            </div>
            <div
              className="mt-4 h-[3px] rounded-full"
              style={{
                width: `${Math.round(maskRuleProgress * (isPortrait ? 56 : 76))}px`,
                backgroundColor: accent,
                opacity: maskRuleProgress * 0.85,
              }}
            />
          </div>
        ) : templateId === 'heading-editorial-marker' && markerLines.length > 0 ? (
          <div
            className="font-black tracking-[-0.028em] leading-[1.14] text-center flex flex-col items-center gap-1.5"
            style={{
              fontSize: isPortrait ? '2.05rem' : '3.05rem',
              color: text,
            }}
          >
            {markerLines.map((lineText, lineIdx) => {
              const lineDelay = lineIdx * 0.085;
              const lineProgress = easeValue(clamp01((timeSeconds - lineDelay) / 0.34), 'power3.out');
              const isLastLine = lineIdx === markerLines.length - 1;
              const lineSegments = isLastLine
                ? splitHeadingByHighlight(lineText, undefined, markerLines.length === 1 || lineText.trim().split(/\s+/).length >= 1)
                : [{ text: lineText, isHighlighted: false }];

              // If the last line is a single word, highlight that whole word cleanly
              const resolvedSegments =
                isLastLine && lineSegments.every((s) => !s.isHighlighted)
                  ? [{ text: lineText, isHighlighted: true }]
                  : lineSegments;

              return (
                <div
                  key={`${lineText}-${lineIdx}`}
                  style={{
                    opacity: lineProgress,
                    transform: `translateY(${((1 - lineProgress) * 14).toFixed(1)}px)`,
                  }}
                >
                  {resolvedSegments.map((seg, segIdx) => {
                    if (!seg.isHighlighted) {
                      return <span key={segIdx}>{seg.text}</span>;
                    }
                    return (
                      <span
                        key={segIdx}
                        className="relative inline-block px-3 py-0.5 mx-0.5"
                        style={{
                          color: markerSweep > 0.42 ? '#0F172A' : text,
                          zIndex: 1,
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            inset: '4% -3px 2% -3px',
                            backgroundColor: accent,
                            borderRadius: '6px',
                            clipPath: `inset(0 ${((1 - markerSweep) * 100).toFixed(1)}% 0 0 round 6px)`,
                            transform: 'rotate(-1.35deg)',
                            transformOrigin: 'left center',
                            zIndex: -1,
                          }}
                        />
                        {seg.text}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        ) : templateId === 'key-highlight-beat' && highlightWords.length > 0 ? (
          <div
            className="font-black tracking-tight leading-[1.08] flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
            style={{
              fontSize: isPortrait ? '2.25rem' : '3.15rem',
            }}
          >
            {highlightWords.map((word, idx) => {
              const wordDelay = 0.05 + idx * 0.075;
              const wordProgress = easeValue(clamp01((timeSeconds - wordDelay) / 0.34), 'power3.out');
              const isFocusWord = highlightWords.length > 1 && idx === highlightWords.length - 1;
              return (
                <span
                  key={`${word}-${idx}`}
                  style={{
                    display: 'inline-block',
                    color: isFocusWord ? accent : text,
                    opacity: wordProgress,
                    transform: `translateY(${((1 - wordProgress) * 18).toFixed(1)}px) scale(${(0.94 + wordProgress * 0.06).toFixed(3)})`,
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>
        ) : (
          <div
            className="font-black tracking-tight leading-none"
            style={{
              fontSize:
                templateId === 'hero-stat-reveal'
                  ? isPortrait
                    ? '3.6rem'
                    : '4.75rem'
                  : isPortrait
                    ? '2.1rem'
                    : '2.75rem',
              fontVariantNumeric: 'tabular-nums',
              minHeight: layout.headingFontSize > 0 ? undefined : undefined,
              color: text,
              opacity: templateId === 'step-progress-beat' ? stepHeadlineProgress : heroAnim.opacity,
              transform:
                templateId === 'step-progress-beat'
                  ? `translateY(${((1 - stepHeadlineProgress) * 12).toFixed(1)}px)`
                  : `translateY(${heroAnim.y.toFixed(1)}px) scale(${(heroAnim.scale * landingPulse).toFixed(3)})`,
            }}
          >
            {displayHeadline}
          </div>
        )}

        {/* Animated Underline for key-highlight-beat */}
        {showAccentElement && templateId === 'key-highlight-beat' && (
          <svg
            width={isPortrait ? 240 : 320}
            height="18"
            viewBox="0 0 320 18"
            className="mt-2.5 max-w-[85%] overflow-visible"
          >
            <path
              d="M 8 11 Q 160 2 312 10"
              fill="none"
              stroke={accent}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={underlineStroke.strokeDasharray}
              strokeDashoffset={underlineStroke.strokeDashoffset}
            />
          </svg>
        )}

        {/* Supporting Caption */}
        {resolvedSublabel && (
          <p
            className="mt-3 font-medium leading-snug"
            style={{
              fontSize: isPortrait ? '1rem' : '1.15rem',
              opacity: (templateId === 'step-progress-beat' ? stepSublabelProgress : subAnim.opacity) * 0.85,
              transform:
                templateId === 'step-progress-beat'
                  ? `translateY(${((1 - stepSublabelProgress) * 8).toFixed(1)}px)`
                  : `translateY(${subAnim.y.toFixed(1)}px)`,
            }}
          >
            {resolvedSublabel}
          </p>
        )}
      </div>
    </div>
  );
}

