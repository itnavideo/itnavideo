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
  'phone-revenue-mockup': {
    id: 'phone-revenue-mockup',
    name: 'Phone Analytics Mockup',
    description: 'Clean smartphone dashboard mockup with animated sparkline & tabular-nums revenue readout.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F131C', text: '#F8FAFC', accent: '#3B82F6' },
    defaults: { headline: 'ANALYTICS | $12,480 | Net: $10,920', sublabel: '', badgeText: 'DASHBOARD' },
  },
  'ai-prompt-chat-mockup': {
    id: 'ai-prompt-chat-mockup',
    name: 'AI Prompt Chat UI Mockup',
    description: 'Realistic AI chat window typing out the exact spoken prompt with send pulse.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141D', text: '#F8FAFC', accent: '#2563EB' },
    defaults: { headline: 'Help me create a 30-day savings challenge for beginners', sublabel: '', badgeText: 'PROMPT' },
  },
  'floating-file-icon-badge': {
    id: 'floating-file-icon-badge',
    name: 'Floating Deliverable Badge',
    description: 'Crisp rounded PDF / Sheet / Kit deliverable icon badge with title & pop-in.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: { background: '#10131A', text: '#F8FAFC', accent: '#EF4444' },
    defaults: { headline: 'PDF | 30-Day Challenge Workbook', sublabel: '', badgeText: 'FILE' },
  },
  'who-problem-solution-triad': {
    id: 'who-problem-solution-triad',
    name: 'Who / Problem / Solution Triad',
    description: '3-stage validation & offer clarity framework synced to spoken beats.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#10141D', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: { headline: 'WHO: Busy Creators | PROBLEM: 12h Editing | SOLUTION: Automated Pipeline', sublabel: '', badgeText: 'FRAMEWORK' },
  },
  'risk-reversal-guarantee-seal': {
    id: 'risk-reversal-guarantee-seal',
    name: 'Risk Reversal Guarantee',
    description: 'Authoritative inline SVG shield badge paired with bold risk-reversal promise.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#10B981' },
    defaults: { headline: '30-DAY GUARANTEE | Zero Risk If It Does Not Work', sublabel: '', badgeText: 'TRUST' },
  },
  'service-vs-product-tiers': {
    id: 'service-vs-product-tiers',
    name: 'Delivery Tiers Spectrum',
    description: 'DIY vs Done-With-You vs Done-For-You delivery & pricing tiers.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0E121B', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: { headline: 'DIY: $99 | Done-With-You: $990 | Done-For-You: $3,000', sublabel: '', badgeText: 'TIERS' },
  },
  'editorial-serif-callout': {
    id: 'editorial-serif-callout',
    name: 'Editorial Serif Contrast',
    description: 'Clean sans eyebrow paired with expressive serif display typography & underline.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#111318', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: { headline: 'CORE PRINCIPLE | Sell the outcome, not the hours.', sublabel: '', badgeText: 'ESSAY' },
  },
  'time-budget-allocation-bar': {
    id: 'time-budget-allocation-bar',
    name: 'Time & Budget Allocation Bar',
    description: 'Proportional segmented bar breaking a total (e.g. 168h/week) into weighted blocks.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0F1419', text: '#F8FAFC', accent: '#0EA5E9' },
    defaults: {
      headline: '168h Weekly Budget | Sleep & Basics: 68 | Deep Work: 50 | Life & Rest: 50',
      sublabel: '',
      badgeText: 'ALLOCATION',
    },
  },
  'friction-curve-diagram': {
    id: 'friction-curve-diagram',
    name: 'Friction Hump Curve Diagram',
    description: 'Annotated conceptual SVG curve illustrating the initial friction hump into momentum.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#10141B', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: {
      headline: 'The Procrastination Hump | Friction | Momentum',
      sublabel: '',
      badgeText: 'CONCEPT',
    },
  },
  'quest-season-board': {
    id: 'quest-season-board',
    name: '90-Day Season Quest Board',
    description: 'Hero Main Quest focus card paired with dynamic Side Quest pills for 90-day planning.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F1512', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: '90-DAY SEASON | Main Quest: Ship Flagship Product | Side: 3 Workouts/wk | Side: Weekly Essay',
      sublabel: '',
      badgeText: 'SEASON',
    },
  },
  'ai-vs-human-split-meter': {
    id: 'ai-vs-human-split-meter',
    name: 'AI vs. Human Split Scorecard',
    description: 'Dual AI/Human workload ratio bar paired with dynamic startup cost, learning curve & competition pills.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0E131A', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: {
      headline: 'AI 85% vs Human 15% | Startup Cost: $0 | Learning Curve: Low | Tools: 2 | Competition: Medium',
      sublabel: '',
      badgeText: 'SCORECARD',
    },
  },
  'before-after-visual-transform': {
    id: 'before-after-visual-transform',
    name: 'Before / After Wipe Showcase',
    description: 'Animated split-wipe transformation card (e.g. Room Stager or AI Ad upgrade) with frameless media support.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#10141C', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: 'AI Room Stager | Empty Space → Luxury Staged Room',
      sublabel: '',
      badgeText: 'TRANSFORM',
    },
  },
  'tool-stack-pill-chain': {
    id: 'tool-stack-pill-chain',
    name: 'Connected Tool Stack Chain',
    description: 'Directional multi-tool workflow chain (2 to 5+ tools) synced to spoken beats.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#A78BFA' },
    defaults: {
      headline: '3-Tool AI Stack | Meta Ad Library | AI Image Gen | Short-Form Editor',
      sublabel: '',
      badgeText: 'STACK',
    },
  },
  'mentor-lesson-callout': {
    id: 'mentor-lesson-callout',
    name: 'Mentor / Founder Lesson Card',
    description: 'Attributed founder/mentor insight card with monogram or frameless portrait & accent rail.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#10131A', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: {
      headline: 'Daymond John | FUBU Founder | Do not succeed at the wrong thing.',
      sublabel: '',
      badgeText: 'MENTOR',
    },
  },
  'venn-overlap-diagram': {
    id: 'venn-overlap-diagram',
    name: '3-Circle Venn Overlap Diagram',
    description: 'Animated 2- or 3-circle SVG Venn diagram highlighting the center sweet spot.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: {
      headline: 'Sweet Spot | Skill | Passion | Demand',
      sublabel: '',
      badgeText: 'OVERLAP',
    },
  },
  'power-law-outlier-card': {
    id: 'power-law-outlier-card',
    name: 'Power-Law Outlier Spotlight',
    description: 'Exponential distribution bars spotlighting the #1 / Top 0.01% outlier over the baseline.',
    status: 'approved',
    defaultSfxHint: 'hit',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0E1219', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: 'Top 0.01% | #1 Takes All vs Baseline Zero',
      sublabel: '',
      badgeText: 'OUTLIER',
    },
  },
  'concept-mashup-synthesis': {
    id: 'concept-mashup-synthesis',
    name: 'Concept Mashup Synthesis',
    description: 'Combines 2–3 distinct ingredients (+ operator) into one synthesized breakthrough card.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: {
      headline: 'Star Wars | Samurai Film + Western + Space Opera',
      sublabel: '',
      badgeText: 'MASHUP',
    },
  },
  'mode-isolation-rooms': {
    id: 'mode-isolation-rooms',
    name: 'Separated Creative Rooms',
    description: 'Distinct separated mode/role rooms (e.g. Writer vs Editor) with clean boundary dividers.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#10141C', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: {
      headline: '3 Separate Rooms | Dreamer: Generate | Builder: Draft | Editor: Cut',
      sublabel: '',
      badgeText: 'ROOMS',
    },
  },
  'surface-vs-mechanism-card': {
    id: 'surface-vs-mechanism-card',
    name: 'Surface vs. Mechanism X-Ray',
    description: 'Layered reveal contrasting what amateurs copy on the surface vs. the real mechanism underneath.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0E1319', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: 'Surface: 30-Min Delivery | Mechanism: Remove All Uncertainty',
      sublabel: '',
      badgeText: 'MECHANISM',
    },
  },
  'j-curve-growth-chart': {
    id: 'j-curve-growth-chart',
    name: 'J-Curve Dip & Scale Chart',
    description: 'Animated SVG J-curve dipping below breakeven before compounding into exponential scale.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0E131A', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: 'The J-Curve of Scale | Reinvestment Dip | Exponential Scale',
      sublabel: '',
      badgeText: 'J-CURVE',
    },
  },
  'valuation-multiple-card': {
    id: 'valuation-multiple-card',
    name: 'Exit Valuation & Multiple Drivers',
    description: 'SDE × Multiple = Exit Value equation paired with dynamic multiple-boosting driver pills.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: {
      headline: '$500K SDE × 4x = $2.0M Exit | Recurring Revenue | Low Owner Reliance | Clean Books | Growth',
      sublabel: '',
      badgeText: 'VALUATION',
    },
  },
  'anthology-lesson-marker': {
    id: 'anthology-lesson-marker',
    name: 'Anthology Lesson Marker',
    description: 'Face-safe anthology chapter card (e.g. Lesson 01/15) with progress rail, person name & hook.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#0E121A', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: {
      headline: '01/15 | Daymond John | What You Trade for the $1.3B Deal',
      sublabel: '',
      badgeText: 'LESSON',
      stepNumber: 1,
      totalSteps: 15,
    },
  },
  'proportional-scale-bubbles': {
    id: 'proportional-scale-bubbles',
    name: 'Proportional Scale Bubbles',
    description: 'Visual area-contrast circles comparing small thinking/problems vs. massive asymmetric outcomes.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: {
      headline: 'Size of Problem = Outcome | Small Problem: $10K | Big Problem: $1B+',
      sublabel: '',
      badgeText: 'SCALE',
    },
  },
  'stack-rank-cutoff-bar': {
    id: 'stack-rank-cutoff-bar',
    name: '80/20 Stack-Rank Cutoff Bar',
    description: 'Segmented performance bar highlighting the top 80% retained vs. the cut bottom 20%.',
    status: 'approved',
    defaultSfxHint: 'hit',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: 'Cut Bottom 20% | Top 80% Retained | Bottom 20% Cut',
      sublabel: '',
      badgeText: '80/20',
    },
  },
  'numbered-rule-banner': {
    id: 'numbered-rule-banner',
    name: 'Numbered Playbook Rule Banner',
    description: 'Editorial numbered rule stamp (e.g. RULE 04) with left accent stripe for rule-by-rule videos.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#0E1219', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: {
      headline: 'RULE 04 | Reputation Is Your Most Valuable Asset',
      sublabel: 'Guard it above short-term wins',
      badgeText: 'RULE',
    },
  },
  'expected-value-odds-card': {
    id: 'expected-value-odds-card',
    name: 'Expected Value (+EV) Odds Card',
    description: '2-branch probability tree comparing Win % × Upside vs. Loss % × Downside into Net +EV.',
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0E131A', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: 'Expected Value (+EV) | 60% Win × +$100 | 40% Loss × -$20 | Net +$52 / Bet',
      sublabel: '',
      badgeText: '+EV MATH',
    },
  },
  'decision-door-contrast': {
    id: 'decision-door-contrast',
    name: 'One-Way vs. Two-Way Decision Doors',
    description: 'Reversible fast-action door vs. irreversible high-stakes door with SVG direction icons.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: {
      headline: 'Decision Speed | Two-Way Door: Reversible · Move Fast | One-Way Door: Irreversible · Slow Down',
      sublabel: '',
      badgeText: 'DECISION',
    },
  },
  'study-citation-stat-card': {
    id: 'study-citation-stat-card',
    name: 'Study Citation & Cohort Split',
    description: 'Credible research citation badge paired with positive/negative cohort divergence metrics.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0E131A', text: '#F8FAFC', accent: '#38BDF8' },
    defaults: {
      headline: 'Stanford Employment Study | Entry-Level (22–25): -16% | Experienced Workers: +9%',
      sublabel: '',
      badgeText: 'RESEARCH',
    },
  },
  'era-wave-progression': {
    id: 'era-wave-progression',
    name: 'Early-Mover Era Wave Strip',
    description: 'Ascending 3+ era progression (e.g. Internet → Social Media → AI) spotlighting the current wave.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: 'Early-Mover Wealth Waves | 1995: Internet | 2008: Social Media | 2026: AI Agents',
      sublabel: '',
      badgeText: 'WAVE',
    },
  },
  'dialogue-rewrite-contrast': {
    id: 'dialogue-rewrite-contrast',
    name: "Don't Say → Say Instead Card",
    description: 'Scenario-driven speech bubble contrast showing weak phrasing vs. high-EQ phrasing.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141B', text: '#F8FAFC', accent: '#10B981' },
    defaults: {
      headline: 'Feedback Framing | Why did you mess this up? | How can we fix this together?',
      sublabel: '',
      badgeText: 'SCRIPT',
    },
  },
  'book-citation-card': {
    id: 'book-citation-card',
    name: 'Book & Author Takeaway Card',
    description: 'Clean SVG book badge with author, publication year, and key principle takeaway.',
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#10131A', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: {
      headline: 'How to Win Friends | Dale Carnegie · 1936 | People care about what they want, not what you want.',
      sublabel: '',
      badgeText: 'BOOK',
    },
  },
  'kinetic-phrase': {
    id: 'kinetic-phrase',
    name: 'Kinetic Spoken Phrase',
    description: 'Borderless oversized display phrase landing word-by-word with highlighter sweep.',
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.0,
    defaultShowBadge: false,
    defaultColors: { background: '#0E121A', text: '#F8FAFC', accent: '#F59E0B' },
    defaults: {
      headline: 'FOCUS ON WHAT ACTUALLY SCALES',
      sublabel: '',
      badgeText: 'KINETIC',
    },
  },
  'kinetic-typography': {
    id: 'kinetic-typography',
    name: 'Kinetic Typography',
    description: 'Full-frame expressive display typography with word-by-word kinetic spring reveals, weight contrast, and animated emphasis underline.',
    category: 'typography',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#0D1017', text: '#F8FAFC', accent: '#38BDF8' },
    samplePayload: {
      kind: 'kinetic-typography',
      lines: ['ATTENTION IS THE', 'NEW CURRENCY'],
      emphasisWords: ['CURRENCY'],
      alignment: 'center',
    },
    defaults: {
      headline: 'ATTENTION IS THE|NEW CURRENCY',
      sublabel: '',
      badgeText: 'TYPOGRAPHY',
    },
  },
  'animated-number-counter': {
    id: 'animated-number-counter',
    name: 'Animated Number Counter',
    description: 'Monumental 1080p hero counter with tabular-nums, precision SVG progress ring, prefix/suffix formatting, and settle pulse.',
    category: 'data-viz',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.2,
    defaultShowBadge: false,
    defaultColors: { background: '#0F1318', text: '#F8FAFC', accent: '#F59E0B' },
    samplePayload: {
      kind: 'animated-number-counter',
      title: 'Annual Revenue Run Rate',
      value: 2.5,
      prefix: '$',
      suffix: 'M',
      duration: 2.0,
      decimals: 1,
      subtitle: 'Year-over-year expansion',
      delta: '+148% YoY',
      accent: '#F59E0B',
    },
    defaults: {
      headline: 'Annual Revenue Run Rate|$2.5M|Year-over-year expansion',
      sublabel: '',
      badgeText: 'METRIC',
    },
  },
  'timeline-journey': {
    id: 'timeline-journey',
    name: 'Timeline Journey',
    description: 'Progressive horizontal (16:9) and vertical (9:16) SVG spine timeline with animated milestone nodes and date callouts.',
    category: 'diagrams',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0E131B', text: '#F8FAFC', accent: '#22C55E' },
    samplePayload: {
      kind: 'timeline-journey',
      title: 'How Compounding Takes Hold',
      orientation: 'auto',
      milestones: [
        { date: 'Month 1', label: 'First Video', detail: 'Zero traction yet' },
        { date: 'Month 4', label: '10K Views', detail: 'Format clicks' },
        { date: 'Month 8', label: '100K Subs', detail: 'Algorithm flywheel' },
        { date: 'Year 1', label: '$25K / mo', detail: 'Durable brand', highlight: true },
      ],
    },
    defaults: {
      headline: 'How Compounding Takes Hold|Month 1: First Video|Month 4: 10K Views|Month 8: 100K Subs|Year 1: $25K / mo',
      sublabel: '',
      badgeText: 'TIMELINE',
    },
  },
  'process-flow-diagram': {
    id: 'process-flow-diagram',
    name: 'Process Flow Diagram',
    description: 'Sequential vector node-and-arrow architecture with animated Bezier connectors and step labels.',
    category: 'diagrams',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F141C', text: '#F8FAFC', accent: '#38BDF8' },
    samplePayload: {
      kind: 'process-flow-diagram',
      title: 'High-Retention Video Engine',
      steps: [
        { id: 'hook', label: 'Curiosity Hook', sub: 'First 3 seconds', branchLabel: 'retains' },
        { id: 'proof', label: 'Visual Proof', sub: 'Data & story', branchLabel: 'builds trust' },
        { id: 'payoff', label: 'Clear Payoff', sub: 'Actionable insight' },
      ],
    },
    defaults: {
      headline: 'High-Retention Video Engine|Curiosity Hook: First 3s|Visual Proof: Data & story|Clear Payoff: Actionable insight',
      sublabel: '',
      badgeText: 'WORKFLOW',
    },
  },
  'before-after-transformation': {
    id: 'before-after-transformation',
    name: 'Before / After Transformation',
    description: 'Split-screen state transformation with animated strikethrough wipe and contrast shift from old state to new outcome.',
    category: 'comparison',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#111318', text: '#F8FAFC', accent: '#2EE59D' },
    samplePayload: {
      kind: 'before-after-transformation',
      title: 'Thumbnail & Hook Redesign',
      beforeLabel: 'BEFORE',
      beforeValue: '2.1%',
      beforeDetail: 'Average Click-Through Rate',
      afterLabel: 'AFTER',
      afterValue: '9.6%',
      afterDetail: '4.5× More Views Per Upload',
    },
    defaults: {
      headline: 'Thumbnail & Hook Redesign|2.1%|9.6%',
      sublabel: '',
      badgeText: 'TRANSFORM',
    },
  },
  'animated-bar-chart': {
    id: 'animated-bar-chart',
    name: 'Animated Bar Chart',
    description: 'Multi-series vertical and horizontal SVG bar chart with staggered bar growth and live counting data labels.',
    category: 'data-viz',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0E1218', text: '#F8FAFC', accent: '#F59E0B' },
    samplePayload: {
      kind: 'animated-bar-chart',
      title: 'Audience Retention by Format',
      orientation: 'vertical',
      unit: '%',
      seriesNames: ['With Motion Graphics', 'Static Talking Head'],
      bars: [
        { label: '0:30', value: 84, secondaryValue: 62 },
        { label: '2:00', value: 71, secondaryValue: 41 },
        { label: '5:00', value: 64, secondaryValue: 28, highlight: true },
        { label: '10:00', value: 58, secondaryValue: 19, highlight: true },
      ],
    },
    defaults: {
      headline: 'Audience Retention by Format',
      sublabel: '',
      badgeText: 'CHART',
    },
  },
  'donut-pie-chart': {
    id: 'donut-pie-chart',
    name: 'Donut & Pie Chart',
    description: 'Precision SVG segmented ring with progressive sweep animation, central hero metric, and editorial legend.',
    category: 'data-viz',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: '#0F131A', text: '#F8FAFC', accent: '#38BDF8' },
    samplePayload: {
      kind: 'donut-pie-chart',
      title: 'Where Top Creators Earn Revenue',
      centerValue: '78%',
      centerLabel: 'Recurring',
      segments: [
        { label: 'Digital Products', percentage: 46, color: '#38BDF8' },
        { label: 'Sponsorships', percentage: 32, color: '#2EE59D' },
        { label: 'Ad Revenue', percentage: 22, color: '#F59E0B' },
      ],
    },
    defaults: {
      headline: 'Where Top Creators Earn Revenue',
      sublabel: '',
      badgeText: 'BREAKDOWN',
    },
  },
  'funnel-visualization': {
    id: 'funnel-visualization',
    name: 'Funnel Visualization',
    description: 'Pure SVG tapered conversion funnel showing stage-by-stage narrowing and drop-off percentages.',
    category: 'data-viz',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0E1217', text: '#F8FAFC', accent: '#F59E0B' },
    samplePayload: {
      kind: 'funnel-visualization',
      title: 'Video-to-Customer Funnel',
      stages: [
        { label: 'Impressions', countDisplay: '250K', percentage: 100, dropOffPct: 78 },
        { label: 'Video Views', countDisplay: '55K', percentage: 68, dropOffPct: 82 },
        { label: 'Site Visits', countDisplay: '9.9K', percentage: 46, dropOffPct: 74 },
        { label: 'Paid Users', countDisplay: '2.5K', percentage: 28 },
      ],
    },
    defaults: {
      headline: 'Video-to-Customer Funnel',
      sublabel: '',
      badgeText: 'FUNNEL',
    },
  },
  'pyramid-hierarchy': {
    id: 'pyramid-hierarchy',
    name: 'Pyramid Hierarchy',
    description: 'Layered SVG geometric pyramid revealing bottom-to-top with active peak highlight and side callouts.',
    category: 'diagrams',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0F1319', text: '#F8FAFC', accent: '#F59E0B' },
    samplePayload: {
      kind: 'pyramid-hierarchy',
      title: 'The Authority Stack',
      levels: [
        { label: 'Category Ownership', detail: 'You become the default reference', active: true },
        { label: 'Owned Audience', detail: 'Direct email & community reach' },
        { label: 'Consistent Formats', detail: 'Repeatable weekly video systems' },
        { label: 'Core Craft', detail: 'Sharp research & storytelling' },
      ],
    },
    defaults: {
      headline: 'The Authority Stack',
      sublabel: '',
      badgeText: 'HIERARCHY',
    },
  },
  'cinematic-quote-highlight': {
    id: 'cinematic-quote-highlight',
    name: 'Cinematic Quote Highlight',
    description: 'Documentary editorial quote with sculpted SVG quote glyph, clip-mask serif reveal, and author attribution.',
    category: 'editorial',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#101216', text: '#F8FAFC', accent: '#FBBF24' },
    samplePayload: {
      kind: 'cinematic-quote-highlight',
      quote: 'Great videos are not edited at the end—they are structured before a single frame renders.',
      author: 'Ali Abdaal',
      role: 'Creator & Author',
      emphasisPhrase: 'structured before a single frame renders',
    },
    defaults: {
      headline: 'Great videos are structured before a single frame renders.|Ali Abdaal',
      sublabel: '',
      badgeText: 'QUOTE',
    },
  },
  'geographic-map-routes': {
    id: 'geographic-map-routes',
    name: 'Geographic Map Routes',
    description: 'Pure-SVG stylized world map with pulsing city beacons and animated curved Bezier expansion routes.',
    category: 'diagrams',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.8,
    defaultShowBadge: false,
    defaultColors: { background: '#0B1018', text: '#F8FAFC', accent: '#38BDF8' },
    samplePayload: {
      kind: 'geographic-map-routes',
      title: 'Global Creator Distribution',
      nodes: [
        { label: 'New York', xPct: 24, yPct: 35, metric: '42% Traffic' },
        { label: 'London', xPct: 49, yPct: 28, metric: '28% Traffic' },
        { label: 'Singapore', xPct: 78, yPct: 52, metric: '30% Traffic' },
      ],
      routes: [
        [0, 1],
        [1, 2],
      ],
    },
    defaults: {
      headline: 'Global Creator Distribution',
      sublabel: '',
      badgeText: 'MAP',
    },
  },
  'ranking-podium': {
    id: 'ranking-podium',
    name: 'Ranking Podium',
    description: 'Architectural 1st / 2nd / 3rd stepped podium pedestals rising in suspense order (3rd → 2nd → 1st).',
    category: 'comparison',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'ding',
    defaultDurationSec: 3.6,
    defaultShowBadge: false,
    defaultColors: { background: '#0E1218', text: '#F8FAFC', accent: '#F59E0B' },
    samplePayload: {
      kind: 'ranking-podium',
      title: 'Highest-ROI Content Formats',
      entries: [
        { rank: 1, name: 'Deep Explainers', valueDisplay: '68% Ret.', badge: 'Top ROI' },
        { rank: 2, name: 'Case Studies', valueDisplay: '54% Ret.' },
        { rank: 3, name: 'Quick Tips', valueDisplay: '46% Ret.' },
      ],
    },
    defaults: {
      headline: 'Highest-ROI Content Formats',
      sublabel: '',
      badgeText: 'PODIUM',
    },
  },
  'animated-checklist': {
    id: 'animated-checklist',
    name: 'Animated Checklist',
    description: 'Floating editorial checklist rows with sequential SVG checkmark stroke draws synced to timeline timestamps.',
    category: 'editorial',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0E1318', text: '#F8FAFC', accent: '#2EE59D' },
    samplePayload: {
      kind: 'animated-checklist',
      title: 'Pre-Publish Retention Check',
      numbered: true,
      items: [
        { label: 'Visual pattern interrupt every 4 seconds', detail: 'Prevents mid-roll drop-off' },
        { label: 'One core idea per visual beat', detail: 'Zero cluttered text blocks' },
        { label: 'Tight audio pacing with dead air trimmed', detail: 'Crisp studio voice clarity' },
      ],
    },
    defaults: {
      headline: 'Pre-Publish Retention Check|Visual pattern interrupt every 4s|One core idea per beat|Dead air trimmed',
      sublabel: '',
      badgeText: 'CHECKLIST',
    },
  },
  'pros-cons-comparison': {
    id: 'pros-cons-comparison',
    name: 'Pros & Cons Comparison',
    description: 'Open two-sided editorial comparison separated by an animated center divider with green check and red cross vectors.',
    category: 'comparison',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'pop',
    defaultDurationSec: 3.5,
    defaultShowBadge: false,
    defaultColors: { background: '#0F1218', text: '#F8FAFC', accent: '#38BDF8' },
    samplePayload: {
      kind: 'pros-cons-comparison',
      title: 'Bootstrapped vs. Venture-Backed',
      prosTitle: 'BOOTSTRAPPED',
      consTitle: 'TRADEOFFS',
      pros: ['Keep 100% equity & control', 'Profitable from month one', 'Zero board pressure'],
      cons: ['Slower initial hiring speed', 'Self-funded R&D budget', 'Smaller launch marketing'],
    },
    defaults: {
      headline: 'Bootstrapped vs. Venture-Backed',
      sublabel: '',
      badgeText: 'PROS & CONS',
    },
  },
  'editorial-lower-third': {
    id: 'editorial-lower-third',
    name: 'Editorial Lower Third',
    description: 'Transparent broadcast documentary lower-third with vertical accent wipe, clipped name reveal, and clean exit.',
    category: 'editorial',
    batch: 2,
    status: 'approved',
    defaultSfxHint: 'whoosh',
    defaultDurationSec: 3.4,
    defaultShowBadge: false,
    defaultColors: { background: 'transparent', text: '#F8FAFC', accent: '#F59E0B' },
    samplePayload: {
      kind: 'editorial-lower-third',
      name: 'Dr. Elena Rostova',
      designation: 'Principal AI Researcher',
      company: 'Horizon Labs',
      location: 'San Francisco',
    },
    defaults: {
      headline: 'Dr. Elena Rostova|Principal AI Researcher|Horizon Labs|San Francisco',
      sublabel: '',
      badgeText: 'LOWER THIRD',
    },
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

type BeatRoutingRule = {
  id: MicroTemplateId;
  trigger: RegExp[];
  must?: RegExp;
  weight?: number;
};

const ENTITY_GATED_RULES: BeatRoutingRule[] = [
  { id: 'anthology-lesson-marker', trigger: [/\b(lesson|story|chapter)\s*\d+\b/i], must: /\b\d{1,2}\s*(\/|of)\s*\d{1,2}\b/i, weight: 3 },
  { id: 'numbered-rule-banner', trigger: [/\b(rule|principle|law)\s*#?\d+\b/i], must: /\d+/, weight: 3 },
  { id: 'valuation-multiple-card', trigger: [/\b(sde|ebitda|exit value|valuation)\b/i], must: /\$?\d[\d.,]*\s*(k|m|b|x)\b/i, weight: 3 },
  { id: 'expected-value-odds-card', trigger: [/\b(expected value|\+ev|odds|probability)\b/i], must: /\d+\s*%/, weight: 3 },
  { id: 'study-citation-stat-card', trigger: [/\b(study|survey|report|research)\b/i, /\b(stanford|harvard|mit|anthropic|mckinsey|pew)\b/i], must: /\d+\s*%/, weight: 2 },
  { id: 'book-citation-card', trigger: [/\b(book|author)\b/i], must: /\b(by|written by)\s+[A-Z][a-z]+\s+[A-Z][a-z]+|[“"][^”"]+[”"]|\b(19|20)\d{2}\b/, weight: 2 },
  { id: 'stack-rank-cutoff-bar', trigger: [/\b(bottom\s*20|top\s*80|pareto|stack[- ]rank|cutoff)\b/i], must: /\b\d{1,2}\s*%/, weight: 3 },
  { id: 'j-curve-growth-chart', trigger: [/\b(j[- ]curve|valley of death|reinvestment dip|breakeven)\b/i], weight: 3 },
  { id: 'decision-door-contrast', trigger: [/\b(one[- ]way door|two[- ]way door|reversible|irreversible)\b/i], weight: 3 },
  { id: 'era-wave-progression', trigger: [/\b(early[- ]mover|wealth waves?|internet.*social|social media.*ai)\b/i], weight: 3 },
  { id: 'dialogue-rewrite-contrast', trigger: [/\b(say instead|don'?t say|instead of saying|avoid saying)\b/i], weight: 3 },
  { id: 'proportional-scale-bubbles', trigger: [/\b(size of problem|small thinking|think big)\b/i], weight: 3 },
];

/**
 * Scored, entity-gated beat router that prevents false positives ("book a call", "24/7", "multiple times")
 * and applies a variety penalty to avoid repeating the same template back-to-back.
 */
export function routeBeat(
  source: string,
  recentIds: string[] = [],
  threshold = 3
): { id: MicroTemplateId; score: number } | null {
  let best: { id: MicroTemplateId; score: number } | null = null;
  for (const r of ENTITY_GATED_RULES) {
    if (r.must && !r.must.test(source)) continue;
    const hits = r.trigger.filter((rx) => rx.test(source)).length;
    if (!hits) continue;
    let score = hits * (r.weight ?? 1);
    if (recentIds.slice(-2).includes(r.id)) score -= 2;
    if (score >= threshold && (!best || score > best.score)) {
      best = { id: r.id, score };
    }
  }
  return best;
}

/**
 * Deterministically maps a spoken/planned scene beat to an approved Micro-Template
 * so Main Pipeline and studios actually wire and render micro-templates in real videos.
 */
export function resolveApprovedMicroTemplateForBeat(params: {
  text?: string;
  layoutType?: string;
  previousTemplateId?: MicroTemplateId;
  recentTemplateIds?: MicroTemplateId[];
  beatIndex?: number;
}): MicroTemplateDefinition {
  const rawText = params.text || '';
  const source = `${params.layoutType || ''} ${rawText}`.toLowerCase();
  const recent = params.recentTemplateIds || (params.previousTemplateId ? [params.previousTemplateId] : []);

  const gatedHit = routeBeat(`${params.layoutType || ''} ${rawText}`, recent, 3);
  if (gatedHit && MICRO_TEMPLATES[gatedHit.id]?.status === 'approved') {
    return MICRO_TEMPLATES[gatedHit.id];
  }

  let candidate: MicroTemplateId = 'kinetic-phrase';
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
  } else if (/\b(guarantee|risk reversal|refund|money back|risk-free)\b/.test(source)) {
    candidate = 'risk-reversal-guarantee-seal';
  } else if (/\b(who|problem|solution|validation)\b/.test(source) && source.includes(':')) {
    candidate = 'who-problem-solution-triad';
  } else if (/\b(done-for-you|done for you|diy|service vs|delivery tier)\b/.test(source)) {
    candidate = 'service-vs-product-tiers';
  } else if (/\b(mashup|combine|ingredient|blend of|\+)\b/.test(source) && source.includes('+')) {
    candidate = 'concept-mashup-synthesis';
  } else if (/\b(mechanism|surface|underneath|domino|what people copy)\b/.test(source)) {
    candidate = 'surface-vs-mechanism-card';
  } else if (/\b(3 rooms|writer vs editor|separate rooms|dreamer|critic)\b/.test(source)) {
    candidate = 'mode-isolation-rooms';
  } else if (/\b(venn|overlap|3[- ]circle|three circles|sweet spot)\b/.test(source)) {
    candidate = 'venn-overlap-diagram';
  } else if (/\b(top\s*0\.01|power law|outlier|#1 vs|category of one)\b/.test(source)) {
    candidate = 'power-law-outlier-card';
  } else if (/\b(mentor|founder said|billionaire|taught me|lesson from)\b/.test(source)) {
    candidate = 'mentor-lesson-callout';
  } else if (/\b(ai vs human|human split|learning curve|startup cost|competition)\b/.test(source)) {
    candidate = 'ai-vs-human-split-meter';
  } else if (/\b(room stager|redesign|before\s*(?:->|→|to)\s*after|staged|makeover)\b/.test(source)) {
    candidate = 'before-after-visual-transform';
  } else if (/\b(tool stack|tools:|workflow chain|stack of)\b/.test(source)) {
    candidate = 'tool-stack-pill-chain';
  } else if (/\b(168\s*h|weekly budget|time budget|hours a week|allocation)\b/.test(source)) {
    candidate = 'time-budget-allocation-bar';
  } else if (/\b(procrastination|friction|hump|inertia|momentum curve)\b/.test(source)) {
    candidate = 'friction-curve-diagram';
  } else if (/\b(90[- ]day|main quest|side quest|season)\b/.test(source)) {
    candidate = 'quest-season-board';
  } else if (/\b(principle|essay|insight|truth)\b/.test(source)) {
    candidate = 'editorial-serif-callout';
  } else if (/\b(chatgpt|prompt|ai tool|ask ai|generate prompt)\b/.test(source)) {
    candidate = 'ai-prompt-chat-mockup';
  } else if (/\b(pdf|workbook|spreadsheet|excel|google sheet|template kit|downloadable)\b/.test(source)) {
    candidate = 'floating-file-icon-badge';
  } else if (/\b(analytics|dashboard|gross revenue|net revenue|stripe|phone mockup)\b/.test(source)) {
    candidate = 'phone-revenue-mockup';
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

