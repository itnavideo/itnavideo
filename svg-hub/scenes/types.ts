import type { MainPipelineVisualContext } from '@/video-components/core/mainPipelineBridge';
import type { Placement } from './foundation';

export type Tone = 'up' | 'down' | 'neutral';
export type Stat = {
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  sign?: boolean;
  tone?: Tone;
};

export type MicroTemplateId =
  | 'hero-stat-reveal'
  | 'key-highlight-beat'
  | 'step-progress-beat'
  | 'callout-arrow-beat'
  | 'heading-editorial-marker'
  | 'heading-mask-line-reveal'
  | 'dual-highlight-headline'
  | 'heading-left-accent-bar'
  | 'three-tile-icon-showcase'
  | 'heading-split-weight'
  | 'heading-outline-to-fill'
  | 'versus-split-cards'
  | 'checklist-reveal-beat'
  | 'stat-bar-comparison'
  | 'heading-inverted-box'
  | 'heading-numbered-chapter'
  | 'heading-kinetic-skew'
  | 'kinetic-waveform-quote'
  | 'three-d-card-showcase'
  | 'timeline-milestone-beat'
  | 'before-after-metric-card'
  | 'question-hook-card'
  | 'donut-percentage-beat'
  | 'minimal-quote-card'
  | 'warning-alert-beat'
  | 'ranking-podium-beat'
  | 'social-proof-notification'
  | 'callout-badge-pill'
  | 'curved-accent-underline'
  | 'action-button-cta'
  | 'status-chip-badge'
  | 'heading-terminal-cursor'
  | 'heading-bracket-frame'
  | 'heading-strikethrough-pivot'
  | 'heading-gradient-shimmer'
  | 'sparkline-trend-card'
  | 'multi-stat-kpi-row'
  | 'radial-speedometer-gauge'
  | 'pro-con-scorecard'
  | 'funnel-stage-flow'
  | 'pyramid-tier-stack'
  | 'calendar-streak-card'
  | 'versus-table-matrix'
  | 'document-highlight-card'
  | 'browser-search-bar'
  | 'chat-bubble-exchange'
  | 'podcast-speaker-badge'
  | 'floating-chip-cluster'
  | 'progress-ring-timer'
  | 'star-rating-reveal'
  | 'bookmark-save-pill'
  | 'math-equation-breakdown'
  | 'pillar-shelf-grid'
  | 'quadrant-matrix-2x2'
  | 'offer-ladder-tiers'
  | 'phone-revenue-mockup'
  | 'ai-prompt-chat-mockup'
  | 'floating-file-icon-badge'
  | 'who-problem-solution-triad'
  | 'risk-reversal-guarantee-seal'
  | 'service-vs-product-tiers'
  | 'editorial-serif-callout'
  | 'time-budget-allocation-bar'
  | 'friction-curve-diagram'
  | 'quest-season-board'
  | 'ai-vs-human-split-meter'
  | 'before-after-visual-transform'
  | 'tool-stack-pill-chain'
  | 'mentor-lesson-callout'
  | 'venn-overlap-diagram'
  | 'power-law-outlier-card'
  | 'concept-mashup-synthesis'
  | 'mode-isolation-rooms'
  | 'surface-vs-mechanism-card'
  | 'j-curve-growth-chart'
  | 'valuation-multiple-card'
  | 'anthology-lesson-marker'
  | 'proportional-scale-bubbles'
  | 'stack-rank-cutoff-bar'
  | 'numbered-rule-banner'
  | 'expected-value-odds-card'
  | 'decision-door-contrast'
  | 'study-citation-stat-card'
  | 'era-wave-progression'
  | 'dialogue-rewrite-contrast'
  | 'book-citation-card'
  | 'kinetic-phrase'
  | 'kinetic-typography'
  | 'animated-number-counter'
  | 'timeline-journey'
  | 'process-flow-diagram'
  | 'before-after-transformation'
  | 'animated-bar-chart'
  | 'donut-pie-chart'
  | 'funnel-visualization'
  | 'pyramid-hierarchy'
  | 'cinematic-quote-highlight'
  | 'geographic-map-routes'
  | 'ranking-podium'
  | 'animated-checklist'
  | 'pros-cons-comparison'
  | 'editorial-lower-third';

export type MicroPayload =
  | { kind: 'j-curve'; title: string; dipLabel: string; scaleLabel: string }
  | { kind: 'stat-card'; badge?: string; source?: string; meta?: string; stats: Stat[] }
  | { kind: 'valuation'; sde: number; multiple: number; drivers: string[] }
  | { kind: 'ev'; winPct: number; upside: number; lossPct: number; downside: number; unit?: string }
  | { kind: 'stack-rank'; title: string; keepPct: number; keepLabel: string; cutLabel: string }
  | { kind: 'scale-bubbles'; title: string; mode: 'area' | 'log'; items: { label: string; value: number; display: string }[] }
  | { kind: 'kinetic'; text: string; highlight?: string[]; wordTimes?: number[] }
  | {
      kind: 'kinetic-typography';
      lines: string[];
      emphasisWords?: string[];
      wordTimes?: number[];
      alignment?: 'left' | 'center';
    }
  | {
      kind: 'animated-number-counter';
      title: string;
      value: number;
      prefix?: string;
      suffix?: string;
      duration?: number;
      decimals?: number;
      subtitle?: string;
      delta?: string;
      accent?: string;
    }
  | {
      kind: 'timeline-journey';
      title: string;
      orientation?: 'auto' | 'horizontal' | 'vertical';
      milestones: Array<{ date: string; label: string; detail?: string; highlight?: boolean }>;
    }
  | {
      kind: 'process-flow-diagram';
      title: string;
      steps: Array<{ id: string; label: string; sub?: string; branchLabel?: string }>;
    }
  | {
      kind: 'before-after-transformation';
      title?: string;
      beforeLabel: string;
      beforeValue: string;
      beforeDetail?: string;
      afterLabel: string;
      afterValue: string;
      afterDetail?: string;
    }
  | {
      kind: 'animated-bar-chart';
      title: string;
      orientation?: 'vertical' | 'horizontal';
      unit?: string;
      seriesNames?: [string, string];
      bars: Array<{ label: string; value: number; secondaryValue?: number; highlight?: boolean }>;
    }
  | {
      kind: 'donut-pie-chart';
      title: string;
      centerValue: string;
      centerLabel: string;
      segments: Array<{ label: string; percentage: number; color?: string }>;
    }
  | {
      kind: 'funnel-visualization';
      title: string;
      stages: Array<{ label: string; countDisplay: string; percentage: number; dropOffPct?: number }>;
    }
  | {
      kind: 'pyramid-hierarchy';
      title: string;
      levels: Array<{ label: string; detail?: string; active?: boolean }>;
    }
  | {
      kind: 'cinematic-quote-highlight';
      quote: string;
      author: string;
      role?: string;
      emphasisPhrase?: string;
    }
  | {
      kind: 'geographic-map-routes';
      title: string;
      nodes: Array<{ label: string; xPct: number; yPct: number; metric?: string }>;
      routes: Array<[number, number]>;
    }
  | {
      kind: 'ranking-podium';
      title: string;
      entries: Array<{ rank: 1 | 2 | 3; name: string; valueDisplay: string; badge?: string }>;
    }
  | {
      kind: 'animated-checklist';
      title?: string;
      numbered?: boolean;
      items: Array<{ label: string; detail?: string }>;
    }
  | {
      kind: 'pros-cons-comparison';
      title?: string;
      prosTitle?: string;
      consTitle?: string;
      pros: string[];
      cons: string[];
    }
  | {
      kind: 'editorial-lower-third';
      name: string;
      designation: string;
      company?: string;
      location?: string;
    };

export type { Placement };

export type MicroTemplateStatus = 'draft' | 'approved';

export type MicroTemplateSfxHint = 'pop' | 'whoosh' | 'ding' | 'hit' | 'none';

export type MicroTemplateCategory =
  | 'typography'
  | 'data-viz'
  | 'diagrams'
  | 'comparison'
  | 'editorial';

export interface MicroTemplateDefinition {
  id: MicroTemplateId;
  name: string;
  description: string;
  category?: MicroTemplateCategory;
  batch?: 1 | 2;
  status: MicroTemplateStatus;
  defaultSfxHint: MicroTemplateSfxHint;
  defaultDurationSec: number;
  defaultShowBadge?: boolean;
  defaultColors?: {
    background: string;
    text: string;
    accent: string;
  };
  samplePayload?: MicroPayload;
  defaults: {
    headline: string;
    sublabel: string;
    badgeText: string;
    stepNumber?: number;
    totalSteps?: number;
  };
}

export interface MicroTemplateRenderProps {
  templateId: MicroTemplateId;
  aspectRatio: '16:9' | '9:16';
  timeSeconds: number;
  durationSeconds?: number;
  visualContext: MainPipelineVisualContext;
  headline: string;
  sublabel?: string;
  badgeText?: string;
  showBadge?: boolean;
  sfxHint?: MicroTemplateSfxHint;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  fontFamily?: string;
  scale?: number;
  showAccentElement?: boolean;
  alphaIconUrl?: string;
  tileCount?: number;
  tileIconUrls?: string[];
  stepNumber?: number;
  totalSteps?: number;
  items?: string[];
  itemTimestampsSec?: number[];
  wordTimestamps?: Array<{ word: string; start: number; end: number }>;
  beatStartSec?: number;
  respectUserTheme?: boolean;
  payload?: MicroPayload;
  placement?: Placement;
}

