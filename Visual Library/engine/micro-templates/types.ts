import type { MainPipelineVisualContext } from '../core/mainPipelineBridge';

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
  | 'offer-ladder-tiers';

export type MicroTemplateStatus = 'draft' | 'approved';

export type MicroTemplateSfxHint = 'pop' | 'whoosh' | 'ding' | 'hit' | 'none';

export interface MicroTemplateDefinition {
  id: MicroTemplateId;
  name: string;
  description: string;
  status: MicroTemplateStatus;
  defaultSfxHint: MicroTemplateSfxHint;
  defaultDurationSec: number;
  defaultShowBadge?: boolean;
  defaultColors?: {
    background: string;
    text: string;
    accent: string;
  };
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
}

