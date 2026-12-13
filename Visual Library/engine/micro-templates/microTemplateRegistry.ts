import type { MicroTemplateDefinition, MicroTemplateId } from './types';

export const MICRO_TEMPLATES: Record<MicroTemplateId, MicroTemplateDefinition> = {
  'hero-stat-reveal': {
    id: 'hero-stat-reveal',
    name: 'Hero Stat / Number Reveal',
    description: 'Bold hero number reveal (e.g. $5,000) with optional frameless alpha icon, supporting caption, and internal SFX cue.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: {
      background: '#111315',
      text: '#F8FAFC',
      accent: '#22C55E',
    },
    defaults: {
      headline: '$5,000',
      sublabel: 'Monthly Recurring Revenue',
      badgeText: '+142% GROWTH',
    },
  },
  'key-highlight-beat': {
    id: 'key-highlight-beat',
    name: 'Key Highlight Beat',
    description: 'Focused 2–5 word statement with animated accent underline for high-retention story beats.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0F172A',
      text: '#F8FAFC',
      accent: '#38BDF8',
    },
    defaults: {
      headline: 'ZERO EDITING HOURS',
      sublabel: 'Automated timeline & visual matching',
      badgeText: 'KEY TAKEAWAY',
    },
  },
  'step-progress-beat': {
    id: 'step-progress-beat',
    name: 'Step Progress Beat',
    description: 'Clean numbered step indicator with animated progress bar and supporting line.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.0,
    defaultColors: {
      background: '#111827',
      text: '#F9FAFB',
      accent: '#A78BFA',
    },
    defaults: {
      headline: 'Upload Your Voiceover',
      sublabel: '',
      badgeText: 'STEP 01',
      stepNumber: 1,
      totalSteps: 3,
    },
  },
  'callout-arrow-beat': {
    id: 'callout-arrow-beat',
    name: 'Callout Arrow Beat',
    description: 'Curved SVG callout arrow pointing directly to a focal stat card or highlight.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: {
      background: '#11141B',
      text: '#F8FAFC',
      accent: '#FBBF24',
    },
    defaults: {
      headline: '3.4× Retention',
      sublabel: 'Dynamic pacing keeps viewers watching',
      badgeText: 'LOOK HERE',
    },
  },
  'heading-editorial-marker': {
    id: 'heading-editorial-marker',
    name: 'Heading · Editorial Marker Sweep',
    description: 'Creator-grade display headline with slanted highlighter tape sweep behind the focal phrase.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#111315',
      text: '#F8FAFC',
      accent: '#FACC15',
    },
    defaults: {
      headline: 'THE HIDDEN GROWTH LEVER',
      sublabel: '',
      badgeText: 'FEATURED',
    },
  },
  'heading-mask-line-reveal': {
    id: 'heading-mask-line-reveal',
    name: 'Heading · Mask Line Reveal',
    description: 'Cinematic display headline with line-by-line upward clip-mask curtain reveal.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0F1419',
      text: '#F8FAFC',
      accent: '#38BDF8',
    },
    defaults: {
      headline: 'STOP EDITING LIKE IT IS 2019',
      sublabel: '',
      badgeText: 'CHAPTER',
    },
  },
  'dual-highlight-headline': {
    id: 'dual-highlight-headline',
    name: 'Dual Highlight Headline',
    description: 'Two-line uppercase editorial headline with sweeping highlight box on line 1 and bold blue focal phrase on line 2.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0B0F17',
      text: '#F8FAFC',
      accent: '#3B82F6',
    },
    defaults: {
      headline: 'THERE ARE SO MANY NEW OPPORTUNITIES | WITH DIGITAL PRODUCTS',
      sublabel: '',
      badgeText: 'INSIGHT',
    },
  },
  'heading-left-accent-bar': {
    id: 'heading-left-accent-bar',
    name: 'Heading · Left Accent Bar',
    description: 'Vox-style vertical accent bar grow with crisp horizontal editorial clip wipe.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#101318',
      text: '#F8FAFC',
      accent: '#38BDF8',
    },
    defaults: {
      headline: 'WHY MOST CREATORS QUIT EARLY',
      sublabel: '',
      badgeText: 'BREAKDOWN',
    },
  },
  'three-tile-icon-showcase': {
    id: 'three-tile-icon-showcase',
    name: 'Three Tile Icon Showcase',
    description: 'Staggered 3-card dark icon showcase paired with multi-line kinetic caption and green/red emphasis.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: {
      background: '#071430',
      text: '#F8FAFC',
      accent: '#22C55E',
    },
    defaults: {
      headline: "I'VE ACTUALLY LEARNED | WHICH DIGITAL PRODUCTS ARE ACTUALLY WORTH IT | AND WHICH ONES AREN'T",
      sublabel: '',
      badgeText: 'INSIGHT',
    },
  },
  'heading-split-weight': {
    id: 'heading-split-weight',
    name: 'Heading · Split Weight Contrast',
    description: 'Deliberate light 300 editorial copy paired with ultra-bold 900 focal punch phrase.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#111315',
      text: '#F8FAFC',
      accent: '#38BDF8',
    },
    defaults: {
      headline: 'STOP WORKING HARDER | START BUILDING SYSTEMS',
      sublabel: '',
      badgeText: 'MINDSET',
    },
  },
  'heading-outline-to-fill': {
    id: 'heading-outline-to-fill',
    name: 'Heading · Outline to Fill',
    description: 'Hollow stroke display typography that wipes smoothly into crisp solid fill.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0E1117',
      text: '#F8FAFC',
      accent: '#F59E0B',
    },
    defaults: {
      headline: 'BREAK THE ALGORITHM',
      sublabel: '',
      badgeText: 'HOOK',
    },
  },
  'versus-split-cards': {
    id: 'versus-split-cards',
    name: 'Versus Split Cards',
    description: 'Opposing Old vs New / Before vs After comparison cards with center VS badge.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0F172A',
      text: '#F8FAFC',
      accent: '#22C55E',
    },
    defaults: {
      headline: 'OLD WAY: 6 Hours Manual | NEW WAY: 30 Sec Automated',
      sublabel: '',
      badgeText: 'COMPARISON',
    },
  },
  'checklist-reveal-beat': {
    id: 'checklist-reveal-beat',
    name: 'Checklist Reveal Beat',
    description: 'Sequential 3-item checklist cards with animated SVG checkmark draw.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: {
      background: '#111827',
      text: '#F9FAFB',
      accent: '#10B981',
    },
    defaults: {
      headline: 'CREATOR LAUNCH CHECKLIST | Hook Written Clearly | Clean Voiceover Audio | Crisp Kinetic Captions',
      sublabel: '',
      badgeText: 'CHECKLIST',
    },
  },
  'stat-bar-comparison': {
    id: 'stat-bar-comparison',
    name: 'Stat Bar Comparison',
    description: 'Animated horizontal comparison bars with tabular-nums count-up and winner highlight.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0F172A',
      text: '#F8FAFC',
      accent: '#22C55E',
    },
    defaults: {
      headline: 'VIEWER RETENTION | Static Slides: 24% | Kinetic Visuals: 82%',
      sublabel: '',
      badgeText: 'DATA',
    },
  },
  'heading-inverted-box': {
    id: 'heading-inverted-box',
    name: 'Heading · Inverted Box Punch',
    description: 'Solid high-contrast rectangle punch behind the focal phrase with crisp ink inversion.',
    status: 'approved',
    defaultSfxHint: 'hit',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0D1017',
      text: '#F8FAFC',
      accent: '#22D3EE',
    },
    defaults: {
      headline: 'MOST VIDEOS FAIL IN 3 SECONDS',
      sublabel: '',
      badgeText: 'HOOK',
    },
  },
  'heading-numbered-chapter': {
    id: 'heading-numbered-chapter',
    name: 'Heading · Numbered Chapter',
    description: 'Oversized tabular chapter index, animated hairline rule, and stacked documentary title.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0F131A',
      text: '#F8FAFC',
      accent: '#F59E0B',
    },
    defaults: {
      headline: '01 | THE ATTENTION SHIFT',
      sublabel: '',
      badgeText: 'CHAPTER',
      stepNumber: 1,
    },
  },
  'heading-kinetic-skew': {
    id: 'heading-kinetic-skew',
    name: 'Heading · Kinetic Skew Slam',
    description: 'High-energy horizontal velocity slam with skew settle and accent streak for Shorts hooks.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 2.8,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0C0F16',
      text: '#F8FAFC',
      accent: '#10B981',
    },
    defaults: {
      headline: 'NEVER DO THIS ON CAMERA',
      sublabel: '',
      badgeText: 'ALERT',
    },
  },
  'kinetic-waveform-quote': {
    id: 'kinetic-waveform-quote',
    name: 'Kinetic Waveform Quote',
    description: 'Canvas 2D animated audio waveform paired with bold editorial voiceover statement.',
    status: 'approved',
    defaultSfxHint: 'none',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0B111E',
      text: '#F8FAFC',
      accent: '#38BDF8',
    },
    defaults: {
      headline: '"CONSISTENCY BEATS VIRALITY EVERY SINGLE TIME"',
      sublabel: 'Creator Audio Note',
      badgeText: 'AUDIO',
    },
  },
  'three-d-card-showcase': {
    id: 'three-d-card-showcase',
    name: '3D Perspective Card Showcase',
    description: 'Opt-in Three.js WebGL 3D perspective card with deterministic orbit & clean 2D fallback.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: {
      background: '#090D16',
      text: '#F8FAFC',
      accent: '#3B82F6',
    },
    defaults: {
      headline: 'BUILT FOR MODERN CREATORS | 3D Depth Scene',
      sublabel: '',
      badgeText: '3D SCENE',
    },
  },
  'timeline-milestone-beat': {
    id: 'timeline-milestone-beat',
    name: 'Timeline Milestone Beat',
    description: 'Sequential milestone progression with animated connector line and tabular-nums nodes.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0D131F',
      text: '#F8FAFC',
      accent: '#38BDF8',
    },
    defaults: {
      headline: 'CREATOR ROADMAP | 01 Script Hook | 02 Visual Match | 03 Publish Daily',
      sublabel: '',
      badgeText: 'ROADMAP',
    },
  },
  'before-after-metric-card': {
    id: 'before-after-metric-card',
    name: 'Before / After Metric Card',
    description: 'Transformation metric beat animating from Before value to After value with animated arrow & growth delta.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0F131A',
      text: '#F8FAFC',
      accent: '#22C55E',
    },
    defaults: {
      headline: 'AVERAGE VIEWS | BEFORE: 1,200 | AFTER: 48,500 | +3,940%',
      sublabel: '',
      badgeText: 'RESULTS',
    },
  },
  'question-hook-card': {
    id: 'question-hook-card',
    name: 'Question Hook Card',
    description: 'High-retention opening question hook with oversized animated ? mark and bold contrast.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0D1119',
      text: '#F8FAFC',
      accent: '#38BDF8',
    },
    defaults: {
      headline: 'WHY DO 90% OF CREATORS QUIT BEFORE MONTH 3?',
      sublabel: '',
      badgeText: 'HOOK',
    },
  },
  'donut-percentage-beat': {
    id: 'donut-percentage-beat',
    name: 'Donut Percentage Beat',
    description: 'Animated SVG circular ring gauge with tabular-nums count-up and clean supporting label.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0F141D',
      text: '#F8FAFC',
      accent: '#10B981',
    },
    defaults: {
      headline: '78% | HIGHER WATCH TIME',
      sublabel: '',
      badgeText: 'METRIC',
    },
  },
  'minimal-quote-card': {
    id: 'minimal-quote-card',
    name: 'Minimal Editorial Quote',
    description: 'Oversized stylized quote mark paired with crisp editorial statement and optional attribution.',
    status: 'approved',
    defaultSfxHint: 'none',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: {
      background: '#121318',
      text: '#F8FAFC',
      accent: '#F59E0B',
    },
    defaults: {
      headline: 'CLARITY ALWAYS BEATS COMPLEXITY | — Top Creator Rule',
      sublabel: '',
      badgeText: 'QUOTE',
    },
  },
  'warning-alert-beat': {
    id: 'warning-alert-beat',
    name: 'Warning / Mistake Alert Beat',
    description: 'Crisp animated alert icon paired with bold mistake-to-avoid callout for retention hooks.',
    status: 'approved',
    defaultSfxHint: 'hit',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#131015',
      text: '#F8FAFC',
      accent: '#F59E0B',
    },
    defaults: {
      headline: 'STOP USING FLAT STATIC SLIDES',
      sublabel: '',
      badgeText: 'MISTAKE',
    },
  },
  'ranking-podium-beat': {
    id: 'ranking-podium-beat',
    name: 'Ranking Leaderboard Beat',
    description: 'Staggered #1/#2/#3 ranked list with gold #1 highlight and tabular-nums rank badges.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0E121B',
      text: '#F8FAFC',
      accent: '#FBBF24',
    },
    defaults: {
      headline: 'TOP 3 RETENTION DRIVERS | #1 Pattern Interrupts | #2 Crisp Subtitles | #3 Tight Audio Cuts',
      sublabel: '',
      badgeText: 'TOP 3',
    },
  },
  'social-proof-notification': {
    id: 'social-proof-notification',
    name: 'Creator Milestone Notification',
    description: 'Sleek glassmorphic milestone card with live accent pulse and clean typography.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0B101B',
      text: '#F8FAFC',
      accent: '#22C55E',
    },
    defaults: {
      headline: 'MILESTONE UNLOCKED | +10,000 Subscribers This Month',
      sublabel: '',
      badgeText: 'LIVE',
    },
  },
  'callout-badge-pill': {
    id: 'callout-badge-pill',
    name: 'Callout Badge Pill',
    description: 'Animated eyebrow pill with pulse dot paired with bold kinetic statement.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.0,
    defaultShowBadge: true,
    defaultColors: {
      background: '#0F141D',
      text: '#F8FAFC',
      accent: '#38BDF8',
    },
    defaults: {
      headline: 'PRO TIP | Hook Viewers in the First 2 Seconds',
      sublabel: '',
      badgeText: 'PRO TIP',
    },
  },
  'curved-accent-underline': {
    id: 'curved-accent-underline',
    name: 'Curved Brush Underline',
    description: 'Editorial statement with hand-drawn SVG brush stroke sweeping under the focal phrase.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: {
      background: '#111318',
      text: '#F8FAFC',
      accent: '#F59E0B',
    },
    defaults: {
      headline: 'RETENTION IS BUILT IN THE EDIT',
      sublabel: '',
      badgeText: 'CRAFT',
    },
  },
  'action-button-cta': {
    id: 'action-button-cta',
    name: 'Action Button CTA',
    description: 'Flutter-inspired standalone CTA pill button with ink-ripple press, sheen sweep, and trailing arrow.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: {
      background: '#0F141D',
      text: '#F8FAFC',
      accent: '#2563EB',
    },
    defaults: {
      headline: 'WATCH FULL GUIDE',
      sublabel: '',
      badgeText: 'CTA',
    },
  },
  'status-chip-badge': {
    id: 'status-chip-badge',
    name: 'Status Toggle Chip',
    description: 'Flutter-inspired animated toggle switch & status chip snapping cleanly from off to active.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 2.8,
    defaultShowBadge: false,
    defaultColors: {
      background: '#10141C',
      text: '#F8FAFC',
      accent: '#10B981',
    },
    defaults: {
      headline: 'AUTO CAPTIONS ON',
      sublabel: '',
      badgeText: 'STATUS',
    },
  },
  'heading-terminal-cursor': {
    id: 'heading-terminal-cursor',
    name: 'Heading · Terminal Cursor',
    description: 'Monospace prompt typewriter reveal with deterministic blinking cursor.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: { background: '#0B0F17', text: '#F8FAFC', accent: '#22C55E' },
    defaults: { headline: 'npm run automate-video', sublabel: '', badgeText: 'CLI' },
  },
  'heading-bracket-frame': {
    id: 'heading-bracket-frame',
    name: 'Heading · Bracket Frame',
    description: 'Viewfinder corner brackets snapping around a bold uppercase statement.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: { background: '#0F131A', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: { headline: 'FRAME EVERY SECOND', sublabel: '', badgeText: 'FOCUS' },
  },
  'heading-strikethrough-pivot': {
    id: 'heading-strikethrough-pivot',
    name: 'Heading · Strikethrough Pivot',
    description: 'Crosses out the old myth with an animated stroke and reveals the truth below.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.3,
    defaultShowBadge: false,
    defaultColors: { background: '#111318', text: '#F8FAFC', accent: '#22C55E' },
    defaults: { headline: 'POST EVERY DAY | POST WITH RETENTION', sublabel: '', badgeText: 'MYTH' },
  },
  'heading-gradient-shimmer': {
    id: 'heading-gradient-shimmer',
    name: 'Heading · Gradient Shimmer',
    description: 'High-impact display headline with deterministic light-sweep shimmer across text.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: { background: '#0B0E14', text: '#F8FAFC', accent: '#60A5FA' },
    defaults: { headline: 'BUILT FOR SCALE', sublabel: '', badgeText: 'PRO' },
  },
  'sparkline-trend-card': {
    id: 'sparkline-trend-card',
    name: 'Sparkline Trend Card',
    description: 'Animated SVG growth curve with glowing end-node and tabular-nums peak metric.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#0D121B', text: '#F8FAFC', accent: '#10B981' },
    defaults: { headline: 'WATCH TIME GROWTH | +240%', sublabel: '', badgeText: 'TREND' },
  },
  'multi-stat-kpi-row': {
    id: 'multi-stat-kpi-row',
    name: 'Multi-Stat KPI Strip',
    description: 'Dynamic 2–5 metric KPI strip with staggered tabular-nums count-up.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141D', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: { headline: 'VIEWS: 1.2M | CTR: 9.4% | SUBS: +42K', sublabel: '', badgeText: 'KPI' },
  },
  'radial-speedometer-gauge': {
    id: 'radial-speedometer-gauge',
    name: 'Radial Score Gauge',
    description: 'Half-circle SVG speedometer arc sweeping smoothly to the target score.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#0D1119', text: '#F8FAFC', accent: '#22C55E' },
    defaults: { headline: '94/100 | RETENTION SCORE', sublabel: '', badgeText: 'SCORE' },
  },
  'pro-con-scorecard': {
    id: 'pro-con-scorecard',
    name: 'Pros & Cons Scorecard',
    description: 'Dynamic two-column Pros vs Cons breakdown with animated check and cross icons.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F131A', text: '#F8FAFC', accent: '#22C55E' },
    defaults: { headline: '+Fast Setup | +Clean Output | -Zero Manual Editing | -No Steep Learning Curve', sublabel: '', badgeText: 'VERDICT' },
  },
  'funnel-stage-flow': {
    id: 'funnel-stage-flow',
    name: 'Funnel Stage Flow',
    description: 'Sequential narrowing funnel stages showing conversion from top to bottom.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0C111C', text: '#F8FAFC', accent: '#3B82F6' },
    defaults: { headline: 'CONVERSION FUNNEL | 100K Views | 8.2K Clicks | 420 Signups', sublabel: '', badgeText: 'FUNNEL' },
  },
  'pyramid-tier-stack': {
    id: 'pyramid-tier-stack',
    name: 'Pyramid Tier Stack',
    description: 'Layered hierarchy tiers revealing bottom-up with clear priority labels.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#10141D', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: { headline: 'CONTENT PYRAMID | Viral Hook | Deep Story | Clear CTA', sublabel: '', badgeText: 'TIERS' },
  },
  'calendar-streak-card': {
    id: 'calendar-streak-card',
    name: 'Consistency Streak Grid',
    description: 'Animated 7-day habit/publishing streak grid lighting up day by day.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#0E131B', text: '#F8FAFC', accent: '#10B981' },
    defaults: { headline: '30-DAY PUBLISHING STREAK', sublabel: '', badgeText: 'STREAK' },
  },
  'versus-table-matrix': {
    id: 'versus-table-matrix',
    name: 'Comparison Matrix Table',
    description: 'Dynamic feature comparison rows with animated check and cross indicators.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141C', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: { headline: 'AUTO SYNC | 1080P EXPORT | ZERO TIMELINE', sublabel: '', badgeText: 'MATRIX' },
  },
  'document-highlight-card': {
    id: 'document-highlight-card',
    name: 'Document Excerpt Highlight',
    description: 'Editorial paper/doc card with animated highlighter sweep across the key sentence.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#11141B', text: '#F8FAFC', accent: '#FACC15' },
    defaults: { headline: 'SOURCE REPORT | Viewers decide in the first 3 seconds.', sublabel: '', badgeText: 'DOC' },
  },
  'browser-search-bar': {
    id: 'browser-search-bar',
    name: 'Search Bar Query Beat',
    description: 'Clean search input typing out the viewer question with magnifying glass pulse.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#0D1119', text: '#F8FAFC', accent: '#3B82F6' },
    defaults: { headline: 'how to edit 3x faster with ai', sublabel: '', badgeText: 'SEARCH' },
  },
  'chat-bubble-exchange': {
    id: 'chat-bubble-exchange',
    name: 'Chat Bubble Exchange',
    description: 'Sequential conversational message bubbles synced to voiceover timing.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0B101A', text: '#F8FAFC', accent: '#3B82F6' },
    defaults: { headline: 'How long did this edit take? | Honestly, under 2 minutes.', sublabel: '', badgeText: 'CHAT' },
  },
  'podcast-speaker-badge': {
    id: 'podcast-speaker-badge',
    name: 'Speaker Audio Card',
    description: 'Clean speaker attribution card with live animated EQ bars and role label.',
    status: 'approved',
    defaultSfxHint: 'none',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#0F131C', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: { headline: 'ALEX RIVERA | Creative Director', sublabel: '', badgeText: 'SPEAKER' },
  },
  'floating-chip-cluster': {
    id: 'floating-chip-cluster',
    name: 'Floating Keyword Chips',
    description: 'Dynamic 2–6+ topic pill tags popping in cleanly with staggered motion.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#0E121B', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: { headline: 'HOOKS | PACING | CAPTIONS | SOUND | COLOR', sublabel: '', badgeText: 'TAGS' },
  },
  'progress-ring-timer': {
    id: 'progress-ring-timer',
    name: 'Circular Countdown Ring',
    description: 'Crisp SVG radial countdown timer with tabular-nums seconds readout.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#0D1118', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: { headline: '3s | HOOK WINDOW', sublabel: '', badgeText: 'TIMER' },
  },
  'star-rating-reveal': {
    id: 'star-rating-reveal',
    name: 'Star Rating Reveal',
    description: 'Animated 5-star SVG rating fill lighting up sequentially with bold review text.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#0F131A', text: '#F8FAFC', accent: '#FBBF24' },
    defaults: { headline: '4.9 / 5.0 | RATED BY 12,000+ CREATORS', sublabel: '', badgeText: 'RATING' },
  },
  'bookmark-save-pill': {
    id: 'bookmark-save-pill',
    name: 'Bookmark Save Pill',
    description: 'Flutter-inspired standalone Save/Bookmark pill with animated icon fill & bounce.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 2.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141D', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: { headline: 'SAVE THIS FOR LATER', sublabel: '', badgeText: 'SAVE' },
  },
  'math-equation-breakdown': {
    id: 'math-equation-breakdown',
    name: 'Revenue Math Breakdown',
    description: 'Ali Abdaal-style visual equation turning a big goal into simple unit math.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#11141B', text: '#F8FAFC', accent: '#10B981' },
    defaults: { headline: '100 Clients | × $100/mo | = $10,000/mo', sublabel: '', badgeText: 'MATH' },
  },
  'pillar-shelf-grid': {
    id: 'pillar-shelf-grid',
    name: 'Editorial Pillar Shelves',
    description: 'Clean Notion-style numbered pillar cards expanding dynamically across 16:9 and 9:16.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#12141A', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: { headline: '4 BUSINESS PILLARS | 01 Audience | 02 Offer | 03 Distribution | 04 Systems', sublabel: '', badgeText: 'PILLARS' },
  },
  'quadrant-matrix-2x2': {
    id: 'quadrant-matrix-2x2',
    name: 'Strategic 2×2 Matrix',
    description: 'Clean 2×2 positioning quadrant highlighting the high-leverage Sweet Spot.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141D', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: { headline: 'LEVERAGE MATRIX | Low Skill | High Demand | Hobby | Sweet Spot', sublabel: '', badgeText: 'MATRIX' },
  },
  'offer-ladder-tiers': {
    id: 'offer-ladder-tiers',
    name: 'Value / Offer Ladder',
    description: 'Ascending 3–5 tier offer ladder with dynamic pricing tags and staggered climb.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#10141C', text: '#F8FAFC', accent: '#22C55E' },
    defaults: { headline: 'Free Guide | $49 Workshop | $299 Course | $2,000 Coaching', sublabel: '', badgeText: 'LADDER' },
  },
};

export function getMicroTemplate(id: MicroTemplateId): MicroTemplateDefinition {
  return MICRO_TEMPLATES[id];
}

export function listMicroTemplates(): MicroTemplateDefinition[] {
  return Object.values(MICRO_TEMPLATES);
}

export function listApprovedMicroTemplates(): MicroTemplateDefinition[] {
  return Object.values(MICRO_TEMPLATES).filter((tpl) => tpl.status === 'approved');
}

/**
 * Deterministically maps a spoken/planned scene beat to an approved Micro-Template
 * so Main Pipeline and studios actually wire and render micro-templates in real videos.
 */
export function resolveApprovedMicroTemplateForBeat(params: {
  text?: string;
  layoutType?: string;
  previousTemplateId?: MicroTemplateId;
  beatIndex?: number;
}): MicroTemplateDefinition {
  const source = `${params.layoutType || ''} ${params.text || ''}`.toLowerCase();

  let candidate: MicroTemplateId = 'key-highlight-beat';
  if (/(\$|₹|\b\d[\d,]*[kx]\b|\b(salary|revenue|profit|earned|income)\b)/.test(source)) {
    candidate = 'hero-stat-reveal';
  } else if (/\b\d{1,3}%\b/.test(source) && !/\b(vs|versus|compare)\b/.test(source)) {
    candidate = 'donut-percentage-beat';
  } else if (/\?|\b(why|how|secret|question_hook)\b/.test(source)) {
    candidate = 'question-hook-card';
  } else if (/\b(mistake|avoid|warning|alert|danger|stop doing)\b/.test(source)) {
    candidate = 'warning-alert-beat';
  } else if (/\b(before|after|transform|views)\b/.test(source) && source.includes(':')) {
    candidate = 'before-after-metric-card';
  } else if (/\b(vs|versus|old way|new way|compare)\b/.test(source)) {
    candidate = 'versus-split-cards';
  } else if (/\b(checklist|check|requirements|steps to|launch)\b/.test(source)) {
    candidate = 'checklist-reveal-beat';
  } else if (/\b(retention|chart|bar|percentage|data|graph)\b/.test(source)) {
    candidate = 'stat-bar-comparison';
  } else if (/\b(equation|math|clients|customers|=)\b/.test(source)) {
    candidate = 'math-equation-breakdown';
  } else if (/\b(pillar|pillars|shelf|shelves)\b/.test(source)) {
    candidate = 'pillar-shelf-grid';
  } else if (/\b(quadrant|2x2|sweet spot|positioning)\b/.test(source)) {
    candidate = 'quadrant-matrix-2x2';
  } else if (/\b(ladder|pricing tier|workshop|coaching)\b/.test(source)) {
    candidate = 'offer-ladder-tiers';
  } else if (/\b(save|bookmark|remember this)\b/.test(source)) {
    candidate = 'bookmark-save-pill';
  } else if (/\b(rating|stars|review|5\/5|4\.\d)\b/.test(source)) {
    candidate = 'star-rating-reveal';
  } else if (/\b(search|google|how to|query)\b/.test(source)) {
    candidate = 'browser-search-bar';
  } else if (/\b(streak|daily|consistent|habit|days)\b/.test(source)) {
    candidate = 'calendar-streak-card';
  } else if (/\b(funnel|conversion|clicks|signups)\b/.test(source)) {
    candidate = 'funnel-stage-flow';
  } else if (/\b(score|\/100|gauge)\b/.test(source)) {
    candidate = 'radial-speedometer-gauge';
  } else if (/\b(trend|sparkline|skyrocket)\b/.test(source)) {
    candidate = 'sparkline-trend-card';
  } else if (/\b(cli|code|terminal|command|script)\b/.test(source)) {
    candidate = 'heading-terminal-cursor';
  } else if (/\b(follow|subscribe|download|click|link|watch full|try it|cta_layout)\b/.test(source)) {
    candidate = 'action-button-cta';
  } else if (/\b(enabled|disabled|toggle|switch|verified|status|turned on)\b/.test(source)) {
    candidate = 'status-chip-badge';
  } else if (/\b(pro tip|tip|note|key insight|takeaway)\b/.test(source)) {
    candidate = 'callout-badge-pill';
  } else if (/\b(retention|edit|craft|focus|important)\b/.test(source)) {
    candidate = 'curved-accent-underline';
  } else if (/\b(top\s?\d|ranking|rank|#1|#2|#3|leaderboard)\b/.test(source)) {
    candidate = 'ranking-podium-beat';
  } else if (/\b(milestone|notification|subscriber|follower|unlocked)\b/.test(source)) {
    candidate = 'social-proof-notification';
  } else if (/\b(roadmap|timeline|milestone|phase|journey)\b/.test(source)) {
    candidate = 'timeline-milestone-beat';
  } else if (/\b(step\s*\d|stage|process)\b/.test(source)) {
    candidate = 'step-progress-beat';
  } else if (/\b(audio|podcast|voice)\b/.test(source)) {
    candidate = 'kinetic-waveform-quote';
  } else if (/\b(quote|said|rule)\b/.test(source)) {
    candidate = 'minimal-quote-card';
  } else if (/\b(3d|showcase|product|device)\b/.test(source)) {
    candidate = 'three-d-card-showcase';
  } else if (/\b(chapter|part\s*\d)\b/.test(source)) {
    candidate = 'heading-numbered-chapter';
  }

  // Rotate cleanly if consecutive beats would otherwise repeat the exact same template
  if (params.previousTemplateId && candidate === params.previousTemplateId) {
    const rotationFallbacks: Partial<Record<MicroTemplateId, MicroTemplateId[]>> = {
      'key-highlight-beat': ['curved-accent-underline', 'heading-editorial-marker', 'heading-inverted-box'],
      'hero-stat-reveal': ['math-equation-breakdown', 'multi-stat-kpi-row'],
      'versus-split-cards': ['before-after-metric-card', 'pro-con-scorecard'],
      'step-progress-beat': ['timeline-milestone-beat', 'checklist-reveal-beat'],
    };
    const alts = rotationFallbacks[candidate];
    if (alts && alts.length > 0) {
      const idx = Math.abs(params.beatIndex ?? 0) % alts.length;
      candidate = alts[idx];
    }
  }

  const def = MICRO_TEMPLATES[candidate];
  return def?.status === 'approved' ? def : MICRO_TEMPLATES['key-highlight-beat'];
}

