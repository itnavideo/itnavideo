import { FunnelChart } from '@/svg-hub/charts/business/FunnelChart';
import { GaugeChart } from '@/svg-hub/charts/business/GaugeChart';
import { PyramidChart } from '@/svg-hub/charts/business/PyramidChart';
import { WaterfallChart } from '@/svg-hub/charts/business/WaterfallChart';
import { AreaChart } from '@/svg-hub/charts/charts/AreaChart';
import { BarChart } from '@/svg-hub/charts/charts/BarChart';
import { DonutChart } from '@/svg-hub/charts/charts/DonutChart';
import { LineChart } from '@/svg-hub/charts/charts/LineChart';
import { PieChart } from '@/svg-hub/charts/charts/PieChart';
import { RadarChart } from '@/svg-hub/charts/charts/RadarChart';
import { BeforeAfter } from '@/svg-hub/charts/comparisons/BeforeAfter';
import { ComparisonTable } from '@/svg-hub/charts/comparisons/ComparisonTable';
import { ProsCons } from '@/svg-hub/charts/comparisons/ProsCons';
import { RankingList } from '@/svg-hub/charts/comparisons/RankingList';
import { Splitscreen } from '@/svg-hub/charts/comparisons/Splitscreen';
import { CycleDiagram } from '@/svg-hub/charts/diagrams/CycleDiagram';
import { Flowchart } from '@/svg-hub/charts/diagrams/Flowchart';
import { MindMap } from '@/svg-hub/charts/diagrams/MindMap';
import { NetworkDiagram } from '@/svg-hub/charts/diagrams/NetworkDiagram';
import { OrgChart } from '@/svg-hub/charts/diagrams/OrgChart';
import { TreeDiagram } from '@/svg-hub/charts/diagrams/TreeDiagram';
import { ArticleCards } from '@/svg-hub/charts/editorial/ArticleCards';
import { BreakingNewsBanner } from '@/svg-hub/charts/editorial/BreakingNewsBanner';
import { Newspaper } from '@/svg-hub/charts/editorial/Newspaper';
import { QuoteLayout } from '@/svg-hub/charts/editorial/QuoteLayout';
import { IcebergDiagram } from '@/svg-hub/charts/graphics/IcebergDiagram';
import { MagnifyingGlass } from '@/svg-hub/charts/graphics/MagnifyingGlass';
import { MountainClimb } from '@/svg-hub/charts/graphics/MountainClimb';
import { ProblemSolutionVisual } from '@/svg-hub/charts/graphics/ProblemSolutionVisual';
import { SpotlightReveal } from '@/svg-hub/charts/graphics/SpotlightReveal';
import { StaircaseGrowth } from '@/svg-hub/charts/graphics/StaircaseGrowth';
import { HierarchyGraph } from '@/svg-hub/charts/network/HierarchyGraph';
import { NetworkMap } from '@/svg-hub/charts/network/NetworkMap';
import { NodeGraph } from '@/svg-hub/charts/network/NodeGraph';
import { CircularProgress } from '@/svg-hub/charts/radial/CircularProgress';
import { DonutProgress } from '@/svg-hub/charts/radial/DonutProgress';
import { RadialChart } from '@/svg-hub/charts/radial/RadialChart';
import { RadialDiagram } from '@/svg-hub/charts/radial/RadialDiagram';
import { Counter } from '@/svg-hub/charts/statistics/Counter';
import { KPIWidget } from '@/svg-hub/charts/statistics/KPIWidget';
import { Percentage } from '@/svg-hub/charts/statistics/Percentage';
import { ProgressBar } from '@/svg-hub/charts/statistics/ProgressBar';
import { StatCard } from '@/svg-hub/charts/statistics/StatCard';
import { HistoryTimeline } from '@/svg-hub/charts/timelines/HistoryTimeline';
import { Milestone } from '@/svg-hub/charts/timelines/Milestone';
import { ProcessSteps } from '@/svg-hub/charts/timelines/ProcessSteps';
import { Roadmap } from '@/svg-hub/charts/timelines/Roadmap';
import { Timeline } from '@/svg-hub/charts/timelines/Timeline';
import { BrowserWindow } from '@/svg-hub/charts/ui-mockups/BrowserWindow';
import { ChatBubble } from '@/svg-hub/charts/ui-mockups/ChatBubble';
import { CodeEditor } from '@/svg-hub/charts/ui-mockups/CodeEditor';
import { Dashboard } from '@/svg-hub/charts/ui-mockups/Dashboard';
import { MobileMockup } from '@/svg-hub/charts/ui-mockups/MobileMockup';
import { Notification } from '@/svg-hub/charts/ui-mockups/Notification';
import { PricingCard } from '@/svg-hub/charts/ui-mockups/PricingCard';
import { SearchBar } from '@/svg-hub/charts/ui-mockups/SearchBar';
import { Terminal } from '@/svg-hub/charts/ui-mockups/Terminal';

// ── Itnavideo Motion Graphics — components/graphics ──
import { AnimatedBarChart, DonutBreakdown } from '../shared/graphics/DataCharts';
import { StickyNoteCard, NumberedStepsCard } from '../shared/graphics/EditorialCards';
import { SocialPostMockup, ChatConversation } from '../shared/graphics/StorytellingFrames';
import { TypingSearchBar } from '../shared/graphics/MockupFrames';
import {
  IPhoneNotificationCard,
  VsBattleCard,
  MetricGrowthPill,
  NewspaperHeadlineCard,
  StampBadge,
  VerticalRoadmapDiagram,
  SupportingNoteCard,
} from '../shared/graphics/ViralMotionCards';

// ── Itnavideo Infographics — components/infographics ──
import { CurvedRoadmapInfographic } from '../shared/infographics/CurvedRoadmapInfographic';
import { CircularOrgChartInfographic } from '../shared/infographics/CircularOrgChartInfographic';
import { HorizontalShelvesInfographic } from '../shared/infographics/HorizontalShelvesInfographic';
import { ScorecardDashboardInfographic } from '../shared/infographics/ScorecardDashboardInfographic';
import { TableOfContentsInfographic } from '../shared/infographics/TableOfContentsInfographic';
import { MissionVisionInfographic } from '../shared/infographics/MissionVisionInfographic';
import { MedicalInfographic } from '../shared/infographics/MedicalInfographic';

import { type AssetManifest16x9, register16x9Assets } from './register16x9';
import { adaptCuratedComponentProps } from './curatedPropsAdapters';

let registered = false;

/**
 * Registers the curated, high-reuse 16:9 visual components from remotion/library/
 * into CREATIVE ASSETS.
 */
export function registerCurated16x9Library(): void {
  if (registered) return;
  registered = true;

  const curated: AssetManifest16x9<any>[] = [
    // Numbers / Statistics
    { id: 'number:counter', category: 'number', label: 'Animated Counter', description: 'Spring count-up stat number', intents: ['stat', 'metric', 'hook'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: Counter },
    { id: 'number:kpi-widget', category: 'number', label: 'KPI Widget', description: 'Metric KPI card with delta', intents: ['stat', 'metric'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: KPIWidget },
    { id: 'number:percentage', category: 'number', label: 'Percentage Highlight', description: 'Large animated percentage display', intents: ['stat', 'metric'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: Percentage },
    { id: 'number:progress-bar', category: 'number', label: 'Progress Bar', description: 'Animated horizontal progress bar', intents: ['stat', 'process'], visualWeight: 'light', constraints: { requiresNumber: true }, component: ProgressBar },
    { id: 'card:stat-card', category: 'card', label: 'Stat Card', description: 'Structured metric summary card', intents: ['stat', 'metric'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: StatCard },
    { id: 'number:circular-progress', category: 'number', label: 'Circular Progress', description: 'Radial percentage ring', intents: ['stat', 'metric'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: CircularProgress },
    { id: 'number:donut-progress', category: 'number', label: 'Donut Progress', description: 'Segmented donut progress ring', intents: ['stat', 'metric'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: DonutProgress },

    // Charts
    { id: 'chart:bar', category: 'chart', label: 'Bar Chart', description: 'Animated vertical or horizontal bar chart', intents: ['stat', 'comparison', 'metric'], visualWeight: 'heavy', constraints: { allowedDensities: ['split', 'dense'] }, component: BarChart },
    { id: 'chart:line', category: 'chart', label: 'Line Chart', description: 'Trend line chart over time', intents: ['stat', 'metric', 'story'], visualWeight: 'heavy', constraints: { allowedDensities: ['split', 'dense'] }, component: LineChart },
    { id: 'chart:area', category: 'chart', label: 'Area Chart', description: 'Filled growth area chart', intents: ['stat', 'metric'], visualWeight: 'heavy', constraints: { allowedDensities: ['split', 'dense'] }, component: AreaChart },
    { id: 'chart:donut', category: 'chart', label: 'Donut Chart', description: 'Proportional breakdown donut chart', intents: ['stat', 'comparison'], visualWeight: 'heavy', constraints: { allowedDensities: ['split', 'dense'] }, component: DonutChart },
    { id: 'chart:pie', category: 'chart', label: 'Pie Chart', description: 'Share breakdown pie chart', intents: ['stat', 'comparison'], visualWeight: 'heavy', constraints: { allowedDensities: ['split', 'dense'] }, component: PieChart },
    { id: 'chart:radar', category: 'chart', label: 'Radar Chart', description: 'Multi-axis capability radar', intents: ['comparison', 'tech'], visualWeight: 'heavy', constraints: { allowedDensities: ['split', 'dense'] }, component: RadarChart },
    { id: 'chart:radial', category: 'chart', label: 'Radial Chart', description: 'Concentric radial metric bars', intents: ['stat', 'metric'], visualWeight: 'heavy', component: RadialChart },
    { id: 'chart:funnel', category: 'chart', label: 'Funnel Chart', description: 'Conversion & stage drop-off funnel', intents: ['process', 'stat'], visualWeight: 'heavy', component: FunnelChart },
    { id: 'chart:gauge', category: 'chart', label: 'Gauge Chart', description: 'Speedometer-style KPI gauge', intents: ['stat', 'metric'], visualWeight: 'medium', component: GaugeChart },
    { id: 'chart:pyramid', category: 'chart', label: 'Pyramid Chart', description: 'Hierarchical tier pyramid', intents: ['concept', 'process'], visualWeight: 'heavy', component: PyramidChart },
    { id: 'chart:waterfall', category: 'chart', label: 'Waterfall Chart', description: 'Cumulative delta waterfall', intents: ['stat', 'comparison'], visualWeight: 'heavy', component: WaterfallChart },

    // Comparisons
    { id: 'card:before-after', category: 'card', label: 'Before & After', description: 'Side-by-side transformation card', intents: ['comparison', 'story'], visualWeight: 'heavy', component: BeforeAfter },
    { id: 'diagram:comparison-table', category: 'diagram', label: 'Comparison Table', description: 'Feature-by-feature comparison matrix', intents: ['comparison'], visualWeight: 'heavy', component: ComparisonTable },
    { id: 'card:pros-cons', category: 'card', label: 'Pros & Cons', description: 'Two-column advantage vs risk card', intents: ['comparison', 'editorial'], visualWeight: 'heavy', component: ProsCons },
    { id: 'card:ranking-list', category: 'card', label: 'Ranking List', description: 'Ordered top-N ranking list', intents: ['comparison', 'stat'], visualWeight: 'medium', component: RankingList },
    { id: 'card:splitscreen', category: 'card', label: 'Splitscreen Duel', description: 'A vs B split visual panel', intents: ['comparison'], visualWeight: 'heavy', component: Splitscreen },

    // Diagrams & Timelines & Network
    { id: 'diagram:flowchart', category: 'diagram', label: 'Flowchart', description: 'Step-by-step decision flowchart', intents: ['process', 'tech'], visualWeight: 'heavy', component: Flowchart },
    { id: 'diagram:cycle', category: 'diagram', label: 'Cycle Diagram', description: 'Looping feedback cycle diagram', intents: ['process', 'concept'], visualWeight: 'heavy', component: CycleDiagram },
    { id: 'diagram:mind-map', category: 'diagram', label: 'Mind Map', description: 'Central concept branching map', intents: ['concept', 'story'], visualWeight: 'heavy', component: MindMap },
    { id: 'diagram:network', category: 'diagram', label: 'Network Diagram', description: 'Connected system nodes diagram', intents: ['tech', 'concept'], visualWeight: 'heavy', component: NetworkDiagram },
    { id: 'diagram:org-chart', category: 'diagram', label: 'Org Chart', description: 'Structured hierarchy org chart', intents: ['process', 'concept'], visualWeight: 'heavy', component: OrgChart },
    { id: 'diagram:tree', category: 'diagram', label: 'Tree Diagram', description: 'Branching breakdown tree', intents: ['concept', 'process'], visualWeight: 'heavy', component: TreeDiagram },
    { id: 'diagram:radial', category: 'diagram', label: 'Radial Diagram', description: 'Hub-and-spoke radial diagram', intents: ['concept', 'tech'], visualWeight: 'heavy', component: RadialDiagram },
    { id: 'diagram:hierarchy-graph', category: 'diagram', label: 'Hierarchy Graph', description: 'Tiered network hierarchy', intents: ['tech', 'concept'], visualWeight: 'heavy', component: HierarchyGraph },
    { id: 'diagram:network-map', category: 'diagram', label: 'Network Map', description: 'Distributed network topology', intents: ['tech'], visualWeight: 'heavy', component: NetworkMap },
    { id: 'diagram:node-graph', category: 'diagram', label: 'Node Graph', description: 'Interactive node connection graph', intents: ['tech', 'concept'], visualWeight: 'heavy', component: NodeGraph },
    { id: 'diagram:timeline', category: 'diagram', label: 'Timeline', description: 'Chronological event timeline', intents: ['chapter', 'process', 'story'], visualWeight: 'heavy', component: Timeline },
    { id: 'diagram:history-timeline', category: 'diagram', label: 'History Timeline', description: 'Era & year milestone timeline', intents: ['story', 'chapter'], visualWeight: 'heavy', component: HistoryTimeline },
    { id: 'diagram:milestone', category: 'diagram', label: 'Milestone Track', description: 'Key milestone checkpoint track', intents: ['process', 'chapter'], visualWeight: 'medium', component: Milestone },
    { id: 'diagram:process-steps', category: 'diagram', label: 'Process Steps', description: 'Sequential numbered process steps', intents: ['process'], visualWeight: 'heavy', component: ProcessSteps },
    { id: 'diagram:roadmap', category: 'diagram', label: 'Roadmap', description: 'Phased execution roadmap', intents: ['process', 'chapter'], visualWeight: 'heavy', component: Roadmap },

    // UI Mockups
    { id: 'ui-mockup:browser', category: 'ui-mockup', label: 'Browser Window', description: 'macOS Chrome browser mockup', intents: ['tech', 'concept'], visualWeight: 'heavy', component: BrowserWindow },
    { id: 'ui-mockup:mobile', category: 'ui-mockup', label: 'Mobile Mockup', description: 'Smartphone Dynamic Island frame', intents: ['tech', 'concept'], visualWeight: 'heavy', component: MobileMockup },
    { id: 'ui-mockup:dashboard', category: 'ui-mockup', label: 'SaaS Dashboard', description: 'Multi-card analytics UI mockup', intents: ['tech', 'stat'], visualWeight: 'heavy', component: Dashboard },
    { id: 'ui-mockup:code-editor', category: 'ui-mockup', label: 'Code Editor', description: 'Syntax-highlighted IDE window', intents: ['tech'], visualWeight: 'heavy', component: CodeEditor },
    { id: 'ui-mockup:terminal', category: 'ui-mockup', label: 'Terminal', description: 'Shell terminal command output', intents: ['tech', 'process'], visualWeight: 'medium', component: Terminal },
    { id: 'ui-mockup:notification', category: 'ui-mockup', label: 'Notification Toast', description: 'Glassmorphism push notification', intents: ['hook', 'story', 'tech'], visualWeight: 'light', component: Notification },
    { id: 'ui-mockup:chat-bubble', category: 'ui-mockup', label: 'Chat Bubble', description: 'Messaging / AI conversation UI', intents: ['story', 'tech'], visualWeight: 'medium', component: ChatBubble },
    { id: 'ui-mockup:search-bar', category: 'ui-mockup', label: 'Search Bar', description: 'Animated query search pill', intents: ['hook', 'tech'], visualWeight: 'light', component: SearchBar },
    { id: 'ui-mockup:pricing-card', category: 'ui-mockup', label: 'Pricing Card', description: 'SaaS pricing tier comparison card', intents: ['comparison', 'cta'], visualWeight: 'medium', component: PricingCard },

    // Editorial & Curated Graphics
    { id: 'card:newspaper', category: 'card', label: 'Newspaper Clipping', description: 'Broadsheet masthead & marker highlight', intents: ['editorial', 'story', 'hook'], visualWeight: 'heavy', component: Newspaper },
    { id: 'card:article-cards', category: 'card', label: 'Article Cards', description: 'Modern publication snippet card', intents: ['editorial', 'story'], visualWeight: 'medium', component: ArticleCards },
    { id: 'card:quote-layout', category: 'card', label: 'Quote Layout', description: 'Editorial pull-quote card', intents: ['quote', 'editorial'], visualWeight: 'medium', component: QuoteLayout },
    { id: 'overlay:breaking-news', category: 'overlay', label: 'Breaking News Banner', description: 'Broadcast lower-third ticker', intents: ['hook', 'editorial'], visualWeight: 'medium', component: BreakingNewsBanner },
    { id: 'graphic:iceberg', category: 'graphic', label: 'Iceberg Diagram', description: '10% visible vs 90% hidden mental model', intents: ['concept', 'story'], visualWeight: 'heavy', component: IcebergDiagram },
    { id: 'graphic:mountain-climb', category: 'graphic', label: 'Mountain Climb', description: 'Summit expedition checkpoints graphic', intents: ['story', 'process'], visualWeight: 'heavy', component: MountainClimb },
    { id: 'graphic:staircase-growth', category: 'graphic', label: 'Staircase Growth', description: 'Step-by-step ascending progression', intents: ['process', 'stat'], visualWeight: 'medium', component: StaircaseGrowth },
    { id: 'graphic:magnifying-glass', category: 'graphic', label: 'Magnifying Glass', description: 'Forensic inspection visual', intents: ['concept', 'tech'], visualWeight: 'medium', component: MagnifyingGlass },
    { id: 'graphic:spotlight-reveal', category: 'graphic', label: 'Spotlight Reveal', description: 'Light-cone focus reveal', intents: ['hook', 'concept'], visualWeight: 'medium', component: SpotlightReveal },
    { id: 'graphic:problem-solution', category: 'graphic', label: 'Problem vs Solution', description: 'High-contrast problem/solution duel', intents: ['comparison', 'concept'], visualWeight: 'heavy', component: ProblemSolutionVisual },

    // ── Itnavideo Motion Graphics (components/graphics) ──
    { id: 'graphic:animated-bar-chart', category: 'graphic', label: 'Animated Bar Chart', description: 'Kinetic horizontal bar chart with spring animations', intents: ['stat', 'comparison', 'metric'], visualWeight: 'heavy', component: AnimatedBarChart },
    { id: 'graphic:donut-breakdown', category: 'graphic', label: 'Donut Breakdown', description: 'Animated donut chart with percentage labels', intents: ['stat', 'comparison'], visualWeight: 'heavy', component: DonutBreakdown },
    { id: 'card:sticky-note', category: 'card', label: 'Sticky Note Card', description: 'Handwritten-style sticky note annotation card', intents: ['concept', 'editorial', 'kicker'], visualWeight: 'light', component: StickyNoteCard },
    { id: 'card:numbered-steps', category: 'card', label: 'Numbered Steps Card', description: 'Animated numbered step-by-step breakdown card', intents: ['process', 'concept'], visualWeight: 'medium', component: NumberedStepsCard },
    { id: 'card:social-post-mockup', category: 'card', label: 'Social Post Mockup', description: 'Instagram/Twitter post frame with engagement metrics', intents: ['story', 'hook', 'editorial'], visualWeight: 'medium', component: SocialPostMockup },
    { id: 'card:chat-conversation', category: 'card', label: 'Chat Conversation', description: 'Messenger-style dialogue with animated bubbles', intents: ['story', 'concept', 'tech'], visualWeight: 'medium', component: ChatConversation },
    { id: 'graphic:typing-search-bar', category: 'graphic', label: 'Typing Search Bar', description: 'Animated search bar with typing query effect', intents: ['hook', 'tech', 'concept'], visualWeight: 'light', component: TypingSearchBar },
    { id: 'card:iphone-notification', category: 'card', label: 'iPhone Notification', description: 'iOS Dynamic Island notification banner', intents: ['hook', 'story', 'tech'], visualWeight: 'light', component: IPhoneNotificationCard },
    { id: 'card:vs-battle', category: 'card', label: 'VS Battle Card', description: 'High-energy A vs B comparison duel card', intents: ['comparison', 'hook'], visualWeight: 'heavy', component: VsBattleCard },
    { id: 'graphic:metric-growth-pill', category: 'graphic', label: 'Metric Growth Pill', description: 'Bold metric pill with animated count-up and trend arrow', intents: ['stat', 'metric', 'hook'], visualWeight: 'medium', component: MetricGrowthPill },
    { id: 'card:newspaper-headline', category: 'card', label: 'Newspaper Headline', description: 'Broadsheet-style newspaper headline card', intents: ['editorial', 'hook', 'story'], visualWeight: 'heavy', component: NewspaperHeadlineCard },
    { id: 'graphic:stamp-badge', category: 'graphic', label: 'Stamp Badge', description: 'Rotated stamp approval badge with ink-press animation', intents: ['hook', 'cta', 'kicker'], visualWeight: 'light', component: StampBadge },
    { id: 'diagram:vertical-roadmap', category: 'diagram', label: 'Vertical Roadmap', description: 'Animated vertical milestone progression roadmap', intents: ['process', 'chapter', 'story'], visualWeight: 'heavy', component: VerticalRoadmapDiagram },
    { id: 'card:supporting-note', category: 'card', label: 'Supporting Note', description: 'Clean editorial note card with accent highlight', intents: ['concept', 'editorial', 'context'], visualWeight: 'light', component: SupportingNoteCard },

    // ── Itnavideo Infographics (components/infographics) ──
    { id: 'graphic:curved-roadmap', category: 'graphic', label: 'Curved Roadmap', description: 'Animated curved path milestone roadmap infographic', intents: ['process', 'story', 'chapter'], visualWeight: 'heavy', component: CurvedRoadmapInfographic },
    { id: 'diagram:circular-org-chart', category: 'diagram', label: 'Circular Org Chart', description: 'Hub-and-satellite circular organization chart', intents: ['concept', 'process', 'tech'], visualWeight: 'heavy', component: CircularOrgChartInfographic },
    { id: 'diagram:horizontal-shelves', category: 'diagram', label: 'Horizontal Shelves', description: 'Tiered horizontal shelves framework infographic', intents: ['concept', 'process'], visualWeight: 'heavy', component: HorizontalShelvesInfographic },
    { id: 'graphic:scorecard-dashboard', category: 'graphic', label: 'Scorecard Dashboard', description: 'Multi-KPI scorecard metric dashboard', intents: ['stat', 'metric', 'tech'], visualWeight: 'heavy', component: ScorecardDashboardInfographic },
    { id: 'graphic:table-of-contents', category: 'graphic', label: 'Table of Contents', description: 'Animated chapter agenda / table of contents', intents: ['chapter', 'editorial', 'story'], visualWeight: 'medium', component: TableOfContentsInfographic },
    { id: 'graphic:mission-vision', category: 'graphic', label: 'Mission & Vision', description: 'Dual-panel mission and vision strategic infographic', intents: ['concept', 'editorial'], visualWeight: 'heavy', component: MissionVisionInfographic },
    { id: 'graphic:medical-infographic', category: 'graphic', label: 'Medical Infographic', description: 'Clinical vitals monitor and protocol steps infographic', intents: ['concept', 'stat', 'tech'], visualWeight: 'heavy', component: MedicalInfographic },
  ];

  register16x9Assets(
    curated.map((item) => ({
      ...item,
      adaptProps: item.adaptProps || ((req) => adaptCuratedComponentProps(item.id, req)),
    }))
  );
}

registerCurated16x9Library();
