import { BarChart } from '@/svg-hub/charts/charts/BarChart';
import { DonutChart } from '@/svg-hub/charts/charts/DonutChart';
import { LineChart } from '@/svg-hub/charts/charts/LineChart';
import { BeforeAfter } from '@/svg-hub/charts/comparisons/BeforeAfter';
import { ProsCons } from '@/svg-hub/charts/comparisons/ProsCons';
import { RankingList } from '@/svg-hub/charts/comparisons/RankingList';
import { Splitscreen } from '@/svg-hub/charts/comparisons/Splitscreen';
import { CycleDiagram } from '@/svg-hub/charts/diagrams/CycleDiagram';
import { Flowchart } from '@/svg-hub/charts/diagrams/Flowchart';
import { MindMap } from '@/svg-hub/charts/diagrams/MindMap';
import { QuoteLayout } from '@/svg-hub/charts/editorial/QuoteLayout';
import { BreakingNewsBanner } from '@/svg-hub/charts/editorial/BreakingNewsBanner';
import { Newspaper } from '@/svg-hub/charts/editorial/Newspaper';
import { IcebergDiagram } from '@/svg-hub/charts/graphics/IcebergDiagram';
import { MagnifyingGlass } from '@/svg-hub/charts/graphics/MagnifyingGlass';
import { MountainClimb } from '@/svg-hub/charts/graphics/MountainClimb';
import { ProblemSolutionVisual } from '@/svg-hub/charts/graphics/ProblemSolutionVisual';
import { SpotlightReveal } from '@/svg-hub/charts/graphics/SpotlightReveal';
import { StaircaseGrowth } from '@/svg-hub/charts/graphics/StaircaseGrowth';
import { Counter } from '@/svg-hub/charts/statistics/Counter';
import { KPIWidget } from '@/svg-hub/charts/statistics/KPIWidget';
import { Percentage } from '@/svg-hub/charts/statistics/Percentage';
import { ProgressBar } from '@/svg-hub/charts/statistics/ProgressBar';
import { StatCard } from '@/svg-hub/charts/statistics/StatCard';
import { Milestone } from '@/svg-hub/charts/timelines/Milestone';
import { ProcessSteps } from '@/svg-hub/charts/timelines/ProcessSteps';
import { Roadmap } from '@/svg-hub/charts/timelines/Roadmap';
import { Timeline } from '@/svg-hub/charts/timelines/Timeline';
import { ChatBubble } from '@/svg-hub/charts/ui-mockups/ChatBubble';
import { Notification } from '@/svg-hub/charts/ui-mockups/Notification';
import { SearchBar } from '@/svg-hub/charts/ui-mockups/SearchBar';

// Shared Itnavideo Motion Graphics & Infographics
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
import { CurvedRoadmapInfographic } from '../shared/infographics/CurvedRoadmapInfographic';
import { CircularOrgChartInfographic } from '../shared/infographics/CircularOrgChartInfographic';
import { HorizontalShelvesInfographic } from '../shared/infographics/HorizontalShelvesInfographic';
import { ScorecardDashboardInfographic } from '../shared/infographics/ScorecardDashboardInfographic';
import { TableOfContentsInfographic } from '../shared/infographics/TableOfContentsInfographic';
import { MissionVisionInfographic } from '../shared/infographics/MissionVisionInfographic';
import { MedicalInfographic } from '../shared/infographics/MedicalInfographic';

import { type AssetManifest9x16, register9x16Assets } from './register9x16';
import { adaptCuratedComponentProps } from '../16x9/curatedPropsAdapters';

let registered9x16 = false;

/**
 * Registers shared curated visual components, motion graphics, and infographics
 * for 9:16 vertical video studios (Shorts, Whiteboard, Compare, Split Screen, Clips, Promo).
 */
export function registerCurated9x16Library(): void {
  if (registered9x16) return;
  registered9x16 = true;

  const curated9x16: AssetManifest9x16<any>[] = [
    // Numbers / Statistics
    { id: 'number:counter', category: 'number', label: 'Animated Counter', description: 'Spring count-up stat number', intents: ['stat', 'metric', 'hook'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: Counter },
    { id: 'number:kpi-widget', category: 'number', label: 'KPI Widget', description: 'Metric KPI card with delta', intents: ['stat', 'metric'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: KPIWidget },
    { id: 'number:percentage', category: 'number', label: 'Percentage Highlight', description: 'Large animated percentage display', intents: ['stat', 'metric'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: Percentage },
    { id: 'number:progress-bar', category: 'number', label: 'Progress Bar', description: 'Animated horizontal progress bar', intents: ['stat', 'process'], visualWeight: 'light', constraints: { requiresNumber: true }, component: ProgressBar },
    { id: 'card:stat-card', category: 'card', label: 'Stat Card', description: 'Structured metric summary card', intents: ['stat', 'metric'], visualWeight: 'medium', constraints: { requiresNumber: true }, component: StatCard },

    // Charts
    { id: 'chart:bar', category: 'chart', label: 'Bar Chart', description: 'Animated bar chart', intents: ['stat', 'comparison', 'metric'], visualWeight: 'heavy', component: BarChart },
    { id: 'chart:line', category: 'chart', label: 'Line Chart', description: 'Trend line chart over time', intents: ['stat', 'metric', 'story'], visualWeight: 'heavy', component: LineChart },
    { id: 'chart:donut', category: 'chart', label: 'Donut Chart', description: 'Proportional breakdown donut chart', intents: ['stat', 'comparison'], visualWeight: 'heavy', component: DonutChart },

    // Comparisons
    { id: 'card:before-after', category: 'card', label: 'Before & After', description: 'Side-by-side transformation card', intents: ['comparison', 'story'], visualWeight: 'heavy', component: BeforeAfter },
    { id: 'card:pros-cons', category: 'card', label: 'Pros & Cons', description: 'Two-column advantage vs risk card', intents: ['comparison', 'editorial'], visualWeight: 'heavy', component: ProsCons },
    { id: 'card:ranking-list', category: 'card', label: 'Ranking List', description: 'Ordered top-N ranking list', intents: ['comparison', 'stat'], visualWeight: 'medium', component: RankingList },
    { id: 'card:splitscreen', category: 'card', label: 'Splitscreen Duel', description: 'A vs B split visual panel', intents: ['comparison'], visualWeight: 'heavy', component: Splitscreen },

    // Diagrams & Timelines
    { id: 'diagram:flowchart', category: 'diagram', label: 'Flowchart', description: 'Step-by-step decision flowchart', intents: ['process', 'tech'], visualWeight: 'heavy', component: Flowchart },
    { id: 'diagram:cycle', category: 'diagram', label: 'Cycle Diagram', description: 'Looping feedback cycle diagram', intents: ['process', 'concept'], visualWeight: 'heavy', component: CycleDiagram },
    { id: 'diagram:mind-map', category: 'diagram', label: 'Mind Map', description: 'Central concept branching map', intents: ['concept', 'story'], visualWeight: 'heavy', component: MindMap },
    { id: 'diagram:timeline', category: 'diagram', label: 'Timeline', description: 'Chronological event timeline', intents: ['chapter', 'process', 'story'], visualWeight: 'heavy', component: Timeline },
    { id: 'diagram:milestone', category: 'diagram', label: 'Milestone Track', description: 'Key milestone checkpoint track', intents: ['process', 'chapter'], visualWeight: 'medium', component: Milestone },
    { id: 'diagram:process-steps', category: 'diagram', label: 'Process Steps', description: 'Sequential numbered process steps', intents: ['process'], visualWeight: 'heavy', component: ProcessSteps },
    { id: 'diagram:roadmap', category: 'diagram', label: 'Roadmap', description: 'Phased execution roadmap', intents: ['process', 'chapter'], visualWeight: 'heavy', component: Roadmap },

    // UI Mockups & Editorial
    { id: 'ui-mockup:notification', category: 'ui-mockup', label: 'Notification Toast', description: 'Glassmorphism push notification', intents: ['hook', 'story', 'tech'], visualWeight: 'light', component: Notification },
    { id: 'ui-mockup:chat-bubble', category: 'ui-mockup', label: 'Chat Bubble', description: 'Messaging / AI conversation UI', intents: ['story', 'tech'], visualWeight: 'medium', component: ChatBubble },
    { id: 'ui-mockup:search-bar', category: 'ui-mockup', label: 'Search Bar', description: 'Animated query search pill', intents: ['hook', 'tech'], visualWeight: 'light', component: SearchBar },
    { id: 'card:newspaper', category: 'card', label: 'Newspaper Clipping', description: 'Broadsheet masthead & marker highlight', intents: ['editorial', 'story', 'hook'], visualWeight: 'heavy', component: Newspaper },
    { id: 'card:quote-layout', category: 'card', label: 'Quote Layout', description: 'Editorial pull-quote card', intents: ['quote', 'editorial'], visualWeight: 'medium', component: QuoteLayout },
    { id: 'overlay:breaking-news', category: 'overlay', label: 'Breaking News Banner', description: 'Broadcast lower-third ticker', intents: ['hook', 'editorial'], visualWeight: 'medium', component: BreakingNewsBanner },

    // Thematic Graphics
    { id: 'graphic:iceberg', category: 'graphic', label: 'Iceberg Diagram', description: '10% visible vs 90% hidden mental model', intents: ['concept', 'story'], visualWeight: 'heavy', component: IcebergDiagram },
    { id: 'graphic:mountain-climb', category: 'graphic', label: 'Mountain Climb', description: 'Summit expedition checkpoints graphic', intents: ['story', 'process'], visualWeight: 'heavy', component: MountainClimb },
    { id: 'graphic:staircase-growth', category: 'graphic', label: 'Staircase Growth', description: 'Step-by-step ascending progression', intents: ['process', 'stat'], visualWeight: 'medium', component: StaircaseGrowth },
    { id: 'graphic:magnifying-glass', category: 'graphic', label: 'Magnifying Glass', description: 'Forensic inspection visual', intents: ['concept', 'tech'], visualWeight: 'medium', component: MagnifyingGlass },
    { id: 'graphic:spotlight-reveal', category: 'graphic', label: 'Spotlight Reveal', description: 'Light-cone focus reveal', intents: ['hook', 'concept'], visualWeight: 'medium', component: SpotlightReveal },
    { id: 'graphic:problem-solution', category: 'graphic', label: 'Problem vs Solution', description: 'High-contrast problem/solution duel', intents: ['comparison', 'concept'], visualWeight: 'heavy', component: ProblemSolutionVisual },

    // Shared Motion Graphics & Infographics
    { id: 'graphic:animated-bar-chart', category: 'graphic', label: 'Animated Bar Chart', description: 'Kinetic horizontal bar chart', intents: ['stat', 'comparison', 'metric'], visualWeight: 'heavy', component: AnimatedBarChart },
    { id: 'graphic:donut-breakdown', category: 'graphic', label: 'Donut Breakdown', description: 'Animated donut chart', intents: ['stat', 'comparison'], visualWeight: 'heavy', component: DonutBreakdown },
    { id: 'card:sticky-note', category: 'card', label: 'Sticky Note Card', description: 'Handwritten-style sticky note card', intents: ['concept', 'editorial', 'kicker'], visualWeight: 'light', component: StickyNoteCard },
    { id: 'card:numbered-steps', category: 'card', label: 'Numbered Steps Card', description: 'Animated numbered step breakdown', intents: ['process', 'concept'], visualWeight: 'medium', component: NumberedStepsCard },
    { id: 'card:social-post-mockup', category: 'card', label: 'Social Post Mockup', description: 'Social post frame with metrics', intents: ['story', 'hook', 'editorial'], visualWeight: 'medium', component: SocialPostMockup },
    { id: 'card:chat-conversation', category: 'card', label: 'Chat Conversation', description: 'Messenger-style dialogue bubbles', intents: ['story', 'concept', 'tech'], visualWeight: 'medium', component: ChatConversation },
    { id: 'graphic:typing-search-bar', category: 'graphic', label: 'Typing Search Bar', description: 'Animated search bar with typing query', intents: ['hook', 'tech', 'concept'], visualWeight: 'light', component: TypingSearchBar },
    { id: 'card:iphone-notification', category: 'card', label: 'iPhone Notification', description: 'iOS notification banner', intents: ['hook', 'story', 'tech'], visualWeight: 'light', component: IPhoneNotificationCard },
    { id: 'card:vs-battle', category: 'card', label: 'VS Battle Card', description: 'High-energy A vs B comparison card', intents: ['comparison', 'hook'], visualWeight: 'heavy', component: VsBattleCard },
    { id: 'graphic:metric-growth-pill', category: 'graphic', label: 'Metric Growth Pill', description: 'Bold metric pill with count-up', intents: ['stat', 'metric', 'hook'], visualWeight: 'medium', component: MetricGrowthPill },
    { id: 'card:newspaper-headline', category: 'card', label: 'Newspaper Headline', description: 'Broadsheet newspaper headline card', intents: ['editorial', 'hook', 'story'], visualWeight: 'heavy', component: NewspaperHeadlineCard },
    { id: 'graphic:stamp-badge', category: 'graphic', label: 'Stamp Badge', description: 'Rotated stamp approval badge', intents: ['hook', 'cta', 'kicker'], visualWeight: 'light', component: StampBadge },
    { id: 'diagram:vertical-roadmap', category: 'diagram', label: 'Vertical Roadmap', description: 'Vertical milestone progression roadmap', intents: ['process', 'chapter', 'story'], visualWeight: 'heavy', component: VerticalRoadmapDiagram },
    { id: 'card:supporting-note', category: 'card', label: 'Supporting Note', description: 'Editorial note card with accent', intents: ['concept', 'editorial', 'context'], visualWeight: 'light', component: SupportingNoteCard },
    { id: 'graphic:curved-roadmap', category: 'graphic', label: 'Curved Roadmap', description: 'Curved path milestone roadmap', intents: ['process', 'story', 'chapter'], visualWeight: 'heavy', component: CurvedRoadmapInfographic },
    { id: 'diagram:circular-org-chart', category: 'diagram', label: 'Circular Org Chart', description: 'Hub-and-satellite org chart', intents: ['concept', 'process', 'tech'], visualWeight: 'heavy', component: CircularOrgChartInfographic },
    { id: 'diagram:horizontal-shelves', category: 'diagram', label: 'Horizontal Shelves', description: 'Tiered horizontal shelves', intents: ['concept', 'process'], visualWeight: 'heavy', component: HorizontalShelvesInfographic },
    { id: 'graphic:scorecard-dashboard', category: 'graphic', label: 'Scorecard Dashboard', description: 'Multi-KPI scorecard dashboard', intents: ['stat', 'metric', 'tech'], visualWeight: 'heavy', component: ScorecardDashboardInfographic },
    { id: 'graphic:table-of-contents', category: 'graphic', label: 'Table of Contents', description: 'Animated chapter agenda', intents: ['chapter', 'editorial', 'story'], visualWeight: 'medium', component: TableOfContentsInfographic },
    { id: 'graphic:mission-vision', category: 'graphic', label: 'Mission & Vision', description: 'Dual-panel mission and vision', intents: ['concept', 'editorial'], visualWeight: 'heavy', component: MissionVisionInfographic },
    { id: 'graphic:medical-infographic', category: 'graphic', label: 'Medical Infographic', description: 'Clinical vitals and protocol steps', intents: ['concept', 'stat', 'tech'], visualWeight: 'heavy', component: MedicalInfographic },
  ];

  register9x16Assets(
    curated9x16.map((item) => ({
      ...item,
      adaptProps: item.adaptProps || ((req) => adaptCuratedComponentProps(item.id, req)),
    }))
  );
}

registerCurated9x16Library();
