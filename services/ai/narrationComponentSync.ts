/**
 * Narration-Synchronized Component Director
 *
 * Intelligently selects and configures our custom visual components
 * (NumberedTitle, StatCounter, StepList, Comparison, QuoteCard, NarratedWheel, NarratedPieChart)
 * ONLY when the narration and scene content genuinely call for them — never randomly,
 * and never repeating the same component back-to-back.
 *
 * All progressive timing (NarratedPieChart slices, NarratedWheel steps) is derived
 * directly from the narration word timestamps (`narrationSegment.words`) or proportional
 * spoken-word positions within the scene.
 */

import type { PieSliceDatum } from '@/video-components/components/NarratedPieChart';
import type { Step as WheelStep } from '@/video-components/components/NarratedWheel';

export type CustomComponentId =
  | 'numbered_title'
  | 'stat_counter'
  | 'step_list'
  | 'comparison'
  | 'quote_card'
  | 'narrated_wheel'
  | 'narrated_pie_chart';

export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

export interface SyncableSceneLike {
  sceneNumber?: number;
  sceneType?: string;
  heading?: string;
  supportingText?: string;
  duration?: number;
  layoutType?: string;
  statValue?: string;
  statLabel?: string;
  quoteAuthor?: string;
  highlightedWords?: string[];
  listItems?: string[];
  timelineSteps?: Array<string | { title?: string; label?: string; text?: string }>;
  comparisonItems?: {
    left?: string;
    right?: string;
    leftPoints?: string[];
    rightPoints?: string[];
  };
  narrationSegment?: {
    text?: string;
    startSeconds?: number;
    endSeconds?: number;
    words?: WordTimestamp[];
  };
  customComponent?: CustomComponentId;
  customComponentProps?: Record<string, unknown>;
  [key: string]: unknown;
}

const CHART_COLORS = [
  '#1E9BE9',
  '#1B4F8F',
  '#EC2F7B',
  '#8CC220',
  '#F7A700',
  '#7D2A7E',
  '#1FB58A',
];

/**
 * Finds the relative timestamp (in seconds from scene start) when a target phrase
 * or keyword is spoken in `narrationSegment.words`. Falls back to proportional
 * character position in `narrationSegment.text`.
 */
export function findSpokenRelativeTime(
  scene: SyncableSceneLike,
  targetPhrase: string,
  fallbackIndex: number,
  totalItems: number
): number {
  const seg = scene.narrationSegment;
  const sceneStart = typeof seg?.startSeconds === 'number' ? seg.startSeconds : 0;
  const sceneDur =
    typeof scene.duration === 'number' && scene.duration > 0
      ? scene.duration
      : Math.max(4, ((seg?.endSeconds ?? 0) - sceneStart) || 6);

  const tokens = targetPhrase
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s%$]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const words = Array.isArray(seg?.words) ? seg!.words! : [];
  if (words.length > 0 && tokens.length > 0) {
    for (const tok of tokens) {
      const hit = words.find((w) =>
        w.word.toLowerCase().replace(/[^\p{L}\p{N}%$]/gu, '').includes(tok)
      );
      if (hit && typeof hit.start === 'number') {
        const rel = Math.max(0.2, hit.start - sceneStart);
        return Number(Math.min(sceneDur - 0.5, rel).toFixed(2));
      }
    }
  }

  const fullText = (seg?.text || '').toLowerCase();
  if (fullText && tokens.length > 0) {
    for (const tok of tokens) {
      const idx = fullText.indexOf(tok);
      if (idx >= 0) {
        const ratio = idx / Math.max(1, fullText.length);
        return Number(Math.max(0.2, Math.min(sceneDur - 0.5, ratio * (sceneDur * 0.85))).toFixed(2));
      }
    }
  }

  const stepSpan = Math.max(0.8, (sceneDur - 1.2) / Math.max(1, totalItems));
  return Number((0.4 + fallbackIndex * stepSpan).toFixed(2));
}

function pickGsapPalette(
  backgroundTheme?: string,
  isLightCanvas?: boolean
): 'blue' | 'emerald' | 'sunset' | 'mono' {
  const bg = (backgroundTheme || '').toLowerCase();
  if (bg.includes('emerald') || bg.includes('green') || bg.includes('10b981') || bg.includes('064e3b')) {
    return 'emerald';
  }
  if (bg.includes('sunset') || bg.includes('orange') || bg.includes('coral') || bg.includes('ff5722') || bg.includes('ea580c')) {
    return 'sunset';
  }
  if (bg.includes('black') || bg.includes('mono') || bg.includes('slate') || bg.includes('000000') || bg.includes('1e293b')) {
    return isLightCanvas ? 'blue' : 'mono';
  }
  return 'blue';
}

/**
 * Extracts percentage slices from narration text (e.g. "45% editing, 25% design, 30% scripting").
 * Returns null if fewer than 2 distinct percentage slices exist.
 */
export function extractPieSlicesFromNarration(scene: SyncableSceneLike): PieSliceDatum[] | null {
  const narrationOnly = (scene.narrationSegment?.text || '').trim();
  const supportOnly = (scene.supportingText || '').trim();
  const primaryText = narrationOnly || supportOnly;
  if (!primaryText) return null;

  const regex = /(\d{1,3}(?:\.\d+)?)\s*%\s*(?:is|are|for|on|of|in|to)?\s*([A-Za-z][A-Za-z0-9\s-]{1,22})/gi;
  let matches = Array.from(primaryText.matchAll(regex));
  if (matches.length < 2 && supportOnly && supportOnly !== primaryText) {
    matches = Array.from(supportOnly.matchAll(regex));
  }
  if (matches.length < 2) return null;

  const seen = new Set<string>();
  const slices: PieSliceDatum[] = [];
  for (let idx = 0; idx < matches.length && slices.length < 6; idx++) {
    const m = matches[idx];
    const pct = Math.max(1, Math.min(99, Math.round(parseFloat(m[1]))));
    const rawLabel = m[2].replace(/\b(and|then|while|with|the|our|your|takes|is|completes)\b.*$/i, '').trim();
    const label = rawLabel.split(/\s+/).slice(0, 2).join(' ') || `Part ${slices.length + 1}`;
    const key = `${label.toLowerCase()}-${pct}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const startSec = findSpokenRelativeTime(scene, `${m[1]}% ${label}`, slices.length, matches.length);
    const sentence = `${label}: ${pct}%`;
    slices.push([label, pct, CHART_COLORS[slices.length % CHART_COLORS.length], startSec, sentence]);
  }
  if (slices.length < 2) return null;

  // Ensure strictly increasing startSec so progressive reveal matches speech order
  for (let i = 1; i < slices.length; i++) {
    if (slices[i][3] <= slices[i - 1][3]) {
      slices[i][3] = Number((slices[i - 1][3] + 1.2).toFixed(2));
    }
  }

  return slices;
}

/**
 * Extracts sequential wheel steps with narration-synced `start` seconds.
 */
export function extractWheelStepsFromScene(scene: SyncableSceneLike): WheelStep[] | null {
  const rawItems =
    (Array.isArray(scene.timelineSteps) && scene.timelineSteps.length >= 3
      ? scene.timelineSteps
      : Array.isArray(scene.listItems) && scene.listItems.length >= 3
      ? scene.listItems
      : []) as Array<string | { title?: string; label?: string; text?: string }>;

  if (rawItems.length < 3) return null;

  const steps: WheelStep[] = rawItems.slice(0, 8).map((item, idx) => {
    const rawStr =
      typeof item === 'string'
        ? item
        : item.title || item.label || item.text || `Step ${idx + 1}`;
    const parts = rawStr.split(/[:\-–—]/);
    const title = (parts[0] || `Step ${idx + 1}`).trim().slice(0, 22);
    const text = (parts.slice(1).join(' ').trim() || rawStr.trim()).slice(0, 48);
    const start = findSpokenRelativeTime(scene, title, idx, rawItems.length);
    return { title, text, start };
  });

  for (let i = 1; i < steps.length; i++) {
    if (steps[i].start <= steps[i - 1].start) {
      steps[i].start = Number((steps[i - 1].start + 1.1).toFixed(2));
    }
  }

  return steps;
}

/**
 * Assigns an appropriate custom component + narration-synced props to a scene
 * ONLY when content genuinely warrants it, avoiding back-to-back repetition.
 */
export function planCustomComponentsForScenes<T extends SyncableSceneLike>(
  scenes: T[],
  options: { backgroundTheme?: string; isLightCanvas?: boolean } = {}
): T[] {
  let prevComponent: CustomComponentId | null = null;
  const gsapPalette = pickGsapPalette(options.backgroundTheme, options.isLightCanvas);

  return scenes.map((scene) => {
    // Respect explicit component assignment if already set
    if (scene.customComponent && scene.customComponentProps) {
      prevComponent = scene.customComponent;
      return scene;
    }

    const layout = String(scene.layoutType || '').toLowerCase();
    const stype = String(scene.sceneType || '').toLowerCase();
    const heading = String(scene.heading || '').trim();
    const narration = String(scene.narrationSegment?.text || scene.supportingText || '').trim();
    const durationSec = Math.max(3, Number(scene.duration) || 5);

    let chosen: CustomComponentId | null = null;
    let props: Record<string, unknown> = {};

    // 1. NarratedPieChart: genuine multi-percentage breakdown in narration
    const pieSlices = extractPieSlicesFromNarration(scene);
    if (pieSlices && prevComponent !== 'narrated_pie_chart') {
      chosen = 'narrated_pie_chart';
      props = {
        title: heading || 'Breakdown',
        data: pieSlices,
        theme: options.isLightCanvas ? 'light' : 'dark',
        showReplay: false,
      };
    }

    // 2. Comparison: explicit comparison layout or valid comparisonItems
    if (
      !chosen &&
      prevComponent !== 'comparison' &&
      (layout === 'comparison' ||
        (scene.comparisonItems?.left && scene.comparisonItems?.right))
    ) {
      chosen = 'comparison';
      props = {
        left: scene.comparisonItems?.left || 'Before',
        right: scene.comparisonItems?.right || 'After',
        leftPoints: scene.comparisonItems?.leftPoints || [],
        rightPoints: scene.comparisonItems?.rightPoints || [],
        winner: 'right',
        palette: gsapPalette,
        seed: scene.sceneNumber || 7,
        durationSec,
      };
    }

    // 3. NarratedWheel: 3+ phase framework / ecosystem / wheel breakdown
    if (
      !chosen &&
      prevComponent !== 'narrated_wheel' &&
      (layout === 'ecosystem' ||
        layout === 'framework' ||
        layout === 'radial_wheel' ||
        /\b(flywheel|wheel|cycle|pillars|phases)\b/i.test(`${heading} ${narration}`))
    ) {
      const wheelSteps = extractWheelStepsFromScene(scene);
      if (wheelSteps) {
        chosen = 'narrated_wheel';
        props = { steps: wheelSteps };
      }
    }

    // 4. StepList: sequential 2–5 steps
    if (
      !chosen &&
      prevComponent !== 'step_list' &&
      (layout === 'process_steps' ||
        layout === 'horizontal_process' ||
        layout === '5_step_process' ||
        layout === 'numbered_steps')
    ) {
      const stepsSource =
        (Array.isArray(scene.timelineSteps) && scene.timelineSteps.length >= 2
          ? scene.timelineSteps
          : Array.isArray(scene.listItems) && scene.listItems.length >= 2
          ? scene.listItems
          : narration) || heading;
      chosen = 'step_list';
      props = {
        title: heading || 'How it works',
        steps: stepsSource,
        palette: gsapPalette,
        seed: scene.sceneNumber || 7,
        durationSec,
      };
    }

    // 5. StatCounter: hero numeric metric / percentage / dollar figure
    if (
      !chosen &&
      prevComponent !== 'stat_counter' &&
      (layout === 'stat_card' || layout === 'stat' || stype === 'example_stat' || Boolean(scene.statValue)) &&
      (scene.statValue || /\$[\d,.]+|\d+(?:\.\d+)?%|\d+(?:\.\d+)?x\b/i.test(`${heading} ${narration}`))
    ) {
      const metricMatch = `${scene.statValue || ''} ${heading} ${narration}`.match(
        /(\$[\d,.]+[KMB+]?|\d[\d,.]*%|\d+(?:\.\d+)?x)/i
      );
      const val = scene.statValue || metricMatch?.[1] || '100%';
      chosen = 'stat_counter';
      props = {
        value: val,
        label: scene.statLabel || heading || 'Key Metric',
        delta: '',
        trend: 'up',
        palette: gsapPalette,
        seed: scene.sceneNumber || 7,
        durationSec,
      };
    }

    // 6. QuoteCard: quote layout
    if (!chosen && prevComponent !== 'quote_card' && layout === 'quote') {
      chosen = 'quote_card';
      props = {
        quote: narration || heading,
        author: scene.quoteAuthor || '',
        role: '',
        highlight: Array.isArray(scene.highlightedWords) ? scene.highlightedWords : [],
        palette: options.isLightCanvas ? 'paper' : gsapPalette,
        seed: scene.sceneNumber || 7,
        durationSec,
      };
    }

    // 7. NumberedTitle: explicit numbered chapter/listicle item ("3. Niche Mini Guides", "Tip 2:")
    if (!chosen && prevComponent !== 'numbered_title') {
      const numMatch = heading.match(/^(?:#|step|tip|reason|part|chapter)?\s*(\d{1,2})[.:)\-\s]+(.+)$/i);
      if (numMatch || layout === 'chapter_title') {
        const num = numMatch ? numMatch[1] : String(scene.sceneNumber || 1);
        const cleanHeading = (numMatch ? numMatch[2] : heading).trim();
        const words = cleanHeading.split(/\s+/);
        const mid = Math.ceil(words.length / 2);
        const lines =
          words.length > 3
            ? [words.slice(0, mid).join(' '), words.slice(mid).join(' ')]
            : [cleanHeading];
        chosen = 'numbered_title';
        props = {
          number: num,
          lines,
          palette: gsapPalette,
          seed: scene.sceneNumber || 7,
          durationSec,
        };
      }
    }

    prevComponent = chosen;
    if (!chosen) return scene;

    return {
      ...scene,
      customComponent: chosen,
      customComponentProps: props,
    };
  });
}
