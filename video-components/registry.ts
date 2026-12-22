export type VideoComponentCategory =
  | 'Titles'
  | 'Overlays'
  | 'Data'
  | 'Lists'
  | 'Compare'
  | 'Quotes'
  | 'Charts'
  | '3D & Maps';

export type ThumbnailVariantKey =
  | 'numbered'
  | 'lowerThird'
  | 'statCounter'
  | 'stepList'
  | 'comparison'
  | 'quoteCard'
  | 'calloutBox'
  | 'sectionTransition'
  | 'barChart'
  | 'globe3d'
  | 'codeDiff'
  | 'drawingStory';

export interface VideoComponentCatalogItem {
  id: string;
  name: string;
  cat: VideoComponentCategory;
  th: ThumbnailVariantKey;
  status: 'Ready' | 'Soon';
  desc: string;
  when: string[];
  avoid: string[];
  benefits: string[];
  props: Array<[string, string]>;
  meta: string;
  tags?: string[];
  sourcePath: string;
  sampleCode: string;
}

export const VIDEO_COMPONENTS_REGISTRY: VideoComponentCatalogItem[] = [
  {
    id: 'numbered-title',
    name: 'Numbered Title',
    cat: 'Titles',
    th: 'numbered',
    status: 'Ready',
    desc: 'A number tile slides in and bold words blur-reveal beside it, with sparkle and a light sweep.',
    when: [
      'List-style videos: "3 ways to...", "Tip #2"',
      'Introducing each point of a list',
      'Chapter-like section openers',
    ],
    avoid: ['Long sentences (max 3 lines of 28 characters)'],
    benefits: [
      'Gives lists a clear, consistent rhythm',
      'Text auto-fits, never cuts off',
      'Seeded variants: no two points look identical by accident',
    ],
    props: [
      ['number', '1-2 digits'],
      ['lines', 'up to 3 text lines (max 28 chars each)'],
      ['palette', 'blue, emerald, sunset, mono'],
      ['variant', 'auto, 0, 1, 2'],
      ['seed', 'number (deterministic auto variant)'],
      ['durationSec', '2 to 10'],
    ],
    meta: '3 variants · 4 palettes · 2-10 s',
    sourcePath: 'video-components/components/NumberedTitle.tsx',
    sampleCode: `<NumberedTitle
  number={3}
  lines={["Niche Mini Guides", "and Ebooks"]}
  palette="blue"
  variant="auto"
  seed={7}
  durationSec={4.2}
/>`,
  },
  {
    id: 'lower-third',
    name: 'Lower Third',
    cat: 'Overlays',
    th: 'lowerThird',
    status: 'Ready',
    desc: 'Name and title bar that slides over the video, holds, then exits. Overlay only, no background.',
    when: [
      'Introducing a speaker or a guest',
      'Face-cam videos (placed in the safe area)',
      'Labelling a person, brand or place',
    ],
    avoid: ['Full-screen scenes with no video behind it'],
    benefits: [
      'Works on dark, light and face-cam footage',
      'Left or right aligned',
      'Intro and exit stay fixed, only the hold stretches',
    ],
    props: [
      ['name', 'max 32 chars'],
      ['title', 'max 44 chars'],
      ['tag', 'optional small label'],
      ['align', 'left or right'],
      ['palette', 'blue, emerald, sunset, light'],
      ['variant', 'auto, 0, 1, 2'],
      ['seed', 'number (deterministic auto variant)'],
      ['durationSec', '2 to 8'],
    ],
    meta: '3 variants · 4 palettes · 2-8 s',
    sourcePath: 'video-components/components/LowerThird.tsx',
    sampleCode: `<LowerThird
  name="Rahul Sharma"
  title="Founder, ItnaVideo"
  tag="Speaker"
  align="left"
  palette="blue"
  variant="auto"
  seed={7}
  durationSec={4}
/>`,
  },
  {
    id: 'stat-counter',
    name: 'Stat Counter',
    cat: 'Data',
    th: 'statCounter',
    status: 'Ready',
    desc: 'A big number counts up from zero, with label and a trend pill. Handles $, %, commas, decimals, M, K and x.',
    when: [
      'Revenue, growth, percentages, view counts',
      'One strong number per scene',
      'Before and after results',
    ],
    avoid: ['More than one number per scene (use Comparison instead)'],
    benefits: [
      'No broken numbers: "$18,500" stays whole',
      'Number never jumps sideways while counting',
      'Correct value even when seeking frame by frame',
    ],
    props: [
      ['value', 'e.g. $18,500, 85%, 2.5x, 1.2M'],
      ['label', 'max 40 chars'],
      ['delta', 'optional, e.g. +825%'],
      ['trend', 'up, down, none'],
      ['ring', 'variant 2 fill %'],
      ['palette', 'blue, emerald, sunset, mono'],
      ['variant', 'auto, 0, 1, 2'],
      ['seed', 'number (deterministic auto variant)'],
      ['durationSec', '3 to 10'],
    ],
    meta: '3 variants · 4 palettes · 3-10 s',
    sourcePath: 'video-components/components/StatCounter.tsx',
    sampleCode: `<StatCounter
  value="$18,500"
  label="Monthly revenue"
  delta="+825%"
  trend="up"
  palette="blue"
  variant="auto"
  seed={7}
  durationSec={4.5}
/>`,
  },
  {
    id: 'step-list',
    name: 'Step List',
    cat: 'Lists',
    th: 'stepList',
    status: 'Ready',
    desc: 'Three to five steps appear one by one: vertical rail, horizontal cards or stacked pills.',
    when: [
      'How-it-works, processes, checklists',
      'Roadmaps with 3 to 5 stages',
    ],
    avoid: ['More than 5 steps (split into two scenes)'],
    benefits: [
      'Cleans "Step one —" labels and [object Object]',
      'Accepts a single long sentence and splits it',
      'Gap between steps adapts to duration',
    ],
    props: [
      ['title', 'optional heading'],
      ['steps', 'array, objects or one sentence'],
      ['palette', 'blue, emerald, sunset, mono'],
      ['variant', 'auto, 0, 1, 2'],
      ['seed', 'number (deterministic auto variant)'],
      ['durationSec', '3 to 12'],
    ],
    meta: '3 variants · 4 palettes · 3-12 s',
    sourcePath: 'video-components/components/StepList.tsx',
    sampleCode: `<StepList
  title="Launch in 4 steps"
  steps={[
    "Validate audience pain",
    "Build your templates",
    "Automate distribution",
    "Track and improve",
  ]}
  palette="blue"
  variant="auto"
  seed={7}
  durationSec={6}
/>`,
  },
  {
    id: 'comparison',
    name: 'Comparison',
    cat: 'Compare',
    th: 'comparison',
    status: 'Ready',
    desc: 'A versus B with a VS badge, up to four points per side and an optional winner highlight.',
    when: [
      'Old way vs new way, before vs after',
      'Product or approach comparisons',
    ],
    avoid: ['Three or more options (use a list instead)'],
    benefits: [
      'Uneven point counts stay balanced',
      'Winner gets a frame, loser fades back',
      "Accepts your planner's comparisonItems shape directly",
    ],
    props: [
      ['left / right', 'titles, max 26 chars'],
      ['leftPoints / rightPoints', 'up to 4 each (or comparisonItems)'],
      ['winner', 'left, right, none'],
      ['palette', 'blue, emerald, sunset, mono'],
      ['variant', 'auto, 0, 1, 2'],
      ['seed', 'number (deterministic auto variant)'],
      ['durationSec', '4 to 14'],
    ],
    meta: '3 variants · 4 palettes · 4-14 s',
    sourcePath: 'video-components/components/Comparison.tsx',
    sampleCode: `<Comparison
  left="Traditional Grind"
  right="Modern System"
  leftPoints={["Manual editing for hours", "Inconsistent quality", "Burnout in 90 days"]}
  rightPoints={["Automated in minutes", "Consistent every time", "Sustainable growth"]}
  winner="right"
  palette="blue"
  variant="auto"
  seed={7}
  durationSec={7}
/>`,
  },
  {
    id: 'quote-card',
    name: 'Quote Card',
    cat: 'Quotes',
    th: 'quoteCard',
    status: 'Ready',
    desc: 'Large quotation mark, word-by-word quote reveal, highlighted keywords and the author line.',
    when: [
      'Testimonials, expert quotes, key sentences',
      'Emphasising one powerful line',
    ],
    avoid: ['Quotes longer than 160 characters'],
    benefits: [
      'Highlight words get an animated underline',
      'Light "Paper" palette for white-background videos',
      'Works with Hindi & English text',
    ],
    props: [
      ['quote', 'max 160 chars'],
      ['author', 'max 30 chars'],
      ['role', 'optional'],
      ['highlight', 'words to emphasise (array or CSV)'],
      ['palette', 'blue, emerald, sunset, paper'],
      ['variant', 'auto, 0, 1, 2'],
      ['seed', 'number (deterministic auto variant)'],
      ['durationSec', '4 to 12'],
    ],
    meta: '3 variants · 4 palettes · 4-12 s',
    sourcePath: 'video-components/components/QuoteCard.tsx',
    sampleCode: `<QuoteCard
  quote="Consistency beats intensity, every single time."
  author="Rahul Sharma"
  role="Founder, ItnaVideo"
  highlight={["consistency"]}
  palette="blue"
  variant="auto"
  seed={7}
  durationSec={6}
/>`,
  },
  {
    id: 'chart-scene',
    name: 'Animated Charts',
    cat: 'Charts',
    th: 'barChart',
    status: 'Ready',
    desc: 'Animated bar, line, area, donut, funnel and pyramid charts synced to voiceover timing.',
    when: [
      'Market share, revenue curves, funnel conversion',
      'Explaining trends visually in 16:9 explainers',
    ],
    avoid: ['More than 7 data bars on one chart'],
    benefits: [
      'Smooth spring bar & curve drawing',
      'Supports Bar, Line, Area, Donut, Funnel & Waterfall',
      'Auto-scales labels without clipping',
    ],
    props: [
      ['chartType', 'bar, line, donut, funnel, area'],
      ['data', 'array of { label, value }'],
      ['title', 'chart heading'],
      ['palette', 'theme color tokens'],
    ],
    meta: '6 chart types · 16:9 & 9:16',
    sourcePath: 'video-components/scenes/ChartScene.tsx',
    sampleCode: `<ChartScene
  chartType="bar"
  title="Creator Growth 2026"
  data={[{ label: "Q1", value: 40 }, { label: "Q2", value: 85 }]}
/>`,
  },
  {
    id: 'rotating-globe',
    name: '3D Globe & Map Flyover',
    cat: '3D & Maps',
    th: 'globe3d',
    status: 'Ready',
    desc: 'Three.js WebGL rotating Earth globe and animated flight/map flyover markers for documentary storytelling.',
    when: [
      'Geopolitics, travel, global business stories',
      'Documentary hooks like MagnatesMedia or Vox',
    ],
    avoid: ['Low-contrast tiny labels without pin callouts'],
    benefits: [
      'Real WebGL Three.js geometry',
      'Smooth camera arc between coordinates',
      'Preserved in CapCut Editor timeline',
    ],
    props: [
      ['location', 'city or country coordinates'],
      ['zoom', 'camera distance'],
      ['rotationSpeed', '0.2 to 2.0'],
    ],
    meta: 'WebGL Three.js · Documentary',
    sourcePath: 'Visual Library/engine/shared/graphics/RotatingGlobe.tsx',
    sampleCode: `<ThreeGlobeScene
  heading="Global Supply Chain"
  targetLat={35.6762}
  targetLng={139.6503}
/>`,
  },
  {
    id: 'animated-code-diff',
    name: 'Code Diff & Terminal',
    cat: 'Data',
    th: 'codeDiff',
    status: 'Ready',
    desc: 'Syntax-highlighted before/after code diff block with line-by-line reveal for tech tutorials.',
    when: [
      'Programming tutorials, AI agent demos, SaaS changelogs',
      'Highlighting 1–8 lines of code changes',
    ],
    avoid: ['Files longer than 15 lines at once'],
    benefits: [
      'Monospace JetBrains Mono crisp rendering',
      'Red/Green diff highlights draw attention',
    ],
    props: [
      ['beforeCode', 'string'],
      ['afterCode', 'string'],
      ['language', 'ts, py, bash, json'],
    ],
    meta: 'Tech & SaaS · 16:9',
    sourcePath: 'video-components/scenes/AnimatedCodeDiffScene.tsx',
    sampleCode: `<AnimatedCodeDiffScene
  language="ts"
  beforeCode="const speed = 'slow';"
  afterCode="const speed = '10x_faster';"
/>`,
  },
  {
    id: 'drawing-story',
    name: 'Whiteboard Drawing Story',
    cat: 'Lists',
    th: 'drawingStory',
    status: 'Ready',
    desc: 'Hand-drawn SVG stroke reveal with realistic drawing hand motion synced to narration.',
    when: [
      'Educational explainers, book summaries, storytelling',
      'Breaking down abstract concepts simply',
    ],
    avoid: ['Dense photo collages'],
    benefits: [
      'True SVG stroke-dashoffset animation',
      'High viewer retention on educational topics',
    ],
    props: [
      ['illustration', 'svg icon or scene key'],
      ['caption', 'short label'],
      ['strokeColor', 'hex color'],
    ],
    meta: 'SVG Stroke · Educational',
    sourcePath: 'video-components/scenes/DrawingStoryScene.tsx',
    sampleCode: `<DrawingStoryScene
  heading="Compound Growth"
  strokeColor="#ea580c"
/>`,
  },
  {
    id: 'callout-box',
    name: 'Callout Box',
    cat: 'Overlays',
    th: 'calloutBox',
    status: 'Soon',
    desc: 'Highlight box for a tip or a warning, with icon and short text.',
    when: ['Pro tips, warnings, key takeaways over footage'],
    avoid: ['Multi-paragraph notes'],
    benefits: ['Clean icon + accent bar', 'Auto-sizes to short text'],
    props: [
      ['type', 'tip, warning, info'],
      ['text', 'max 80 chars'],
    ],
    meta: 'Next up · Overlay',
    tags: ['Next up'],
    sourcePath: 'Visual Library/engine/shared/overlays/MultiLayerCalloutOverlay.tsx',
    sampleCode: `<MultiLayerCalloutOverlay type="tip" text="Keep hooks under 3 seconds." />`,
  },
  {
    id: 'section-transition',
    name: 'Section Transition',
    cat: 'Titles',
    th: 'sectionTransition',
    status: 'Soon',
    desc: 'Wipe or shape transition that separates two sections.',
    when: ['Moving between chapters in long-form videos'],
    avoid: ['Every 2-second cut (use sparingly)'],
    benefits: ['Smooth GPU-friendly clip-path wipes', 'Audio whoosh sync'],
    props: [
      ['style', 'wipe, iris, slide'],
      ['durationSec', '0.4 to 1.2'],
    ],
    meta: 'Planned · Transition',
    tags: ['Planned'],
    sourcePath: 'Visual Library/engine/shared/overlays/MultiLayerTransitionOverlay.tsx',
    sampleCode: `<MultiLayerTransitionOverlay style="wipe" durationSec={0.6} />`,
  },
];

