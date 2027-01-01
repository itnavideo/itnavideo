import { SvgCategory, SvgAssetDef } from './types';
import { CurvedCalloutArrow } from './assets/arrows/curved-callout-arrow';
import { SpeechBubbleCallout } from './assets/shapes/speech-bubble-callout';
import { ThoughtBubble } from './assets/shapes/thought-bubble';
import { HandDrawnCircle } from './assets/highlights/hand-drawn-circle';
import { DoubleBrushUnderline } from './assets/highlights/double-brush-underline';
import { GrowthTrendArrow } from './assets/diagrams/growth-trend-arrow';
import { ProcessFlowSteps } from './assets/diagrams/process-flow-steps';
import { ComparisonBalanceScale } from './assets/diagrams/comparison-balance-scale';
import { TargetBullseye } from './assets/infographics/target-bullseye';
import { LightbulbIdea } from './assets/conceptual/lightbulb-idea';
import { ChecklistCard } from './assets/infographics/checklist-card';
import { WarningAlertTriangle } from './assets/highlights/warning-alert-triangle';
import { CurvedLoopPointer } from './assets/arrows/curved-loop-pointer';
import { CurlyBracketCallout } from './assets/highlights/curly-bracket-callout';
import { TimelineMilestoneTrack } from './assets/diagrams/timeline-milestone-track';
import { DonutPercentageRing } from './assets/infographics/donut-percentage-ring';
import { FunnelConversionDiagram } from './assets/diagrams/funnel-conversion-diagram';
import { PyramidHierarchy } from './assets/diagrams/pyramid-hierarchy';
import { VennOverlapDiagram } from './assets/diagrams/venn-overlap-diagram';
import { CycleLoopDiagram } from './assets/diagrams/cycle-loop-diagram';
import { RadialHubSpoke } from './assets/diagrams/radial-hub-spoke';
import { BarChartGrowth } from './assets/infographics/bar-chart-growth';
import { ClockTimeTimer } from './assets/conceptual/clock-time-timer';
import { SplitComparisonFrame } from './assets/diagrams/split-comparison-frame';
import { CurvedBidirectionalConnector } from './assets/arrows/curved-bidirectional-connector';
import { SparkleBurstAccent } from './assets/highlights/sparkle-burst-accent';
import { NumberedStepBadge } from './assets/infographics/numbered-step-badge';
import { CornerBracketFrame } from './assets/shapes/corner-bracket-frame';
import { QuoteMarkCallout } from './assets/highlights/quote-mark-callout';
import { StaircaseProgressSteps } from './assets/diagrams/staircase-progress-steps';
import { ShieldProtectionBadge } from './assets/conceptual/shield-protection-badge';
import { TrophyAchievement } from './assets/conceptual/trophy-achievement';
import { RocketLaunch } from './assets/conceptual/rocket-launch';
import { MindsetNetworkBrain } from './assets/conceptual/mindset-network-brain';
import { MagnifyingGlassDiscovery } from './assets/conceptual/magnifying-glass-discovery';
import { FoldedRibbonBanner } from './assets/shapes/folded-ribbon-banner';
import { RejectionCrossMark } from './assets/highlights/rejection-cross-mark';
import { VerifiedCheckmarkSeal } from './assets/highlights/verified-checkmark-seal';
import { CurvedDownwardArrow } from './assets/arrows/curved-downward-arrow';
import { PieChartBreakdown } from './assets/infographics/pie-chart-breakdown';
import { MatrixQuadrantGrid } from './assets/diagrams/matrix-quadrant-grid';
import { SystemGearsSync } from './assets/conceptual/system-gears-sync';
import { DecisionForkDiagram } from './assets/diagrams/decision-fork-diagram';
import { CurvedLeftCalloutArrow } from './assets/arrows/curved-left-callout-arrow';
import { GaugeMeterDial } from './assets/infographics/gauge-meter-dial';
import { HierarchyTreeDiagram } from './assets/diagrams/hierarchy-tree-diagram';
import { MagnetAttraction } from './assets/conceptual/magnet-attraction';
import { PuzzleConnection } from './assets/conceptual/puzzle-connection';
import { PadlockSecurity } from './assets/conceptual/padlock-security';
import { MegaphoneAnnouncement } from './assets/marketing/megaphone-announcement';
import { CalendarSchedule } from './assets/business/calendar-schedule';
import { CoinStackFinance } from './assets/finance/coin-stack-finance';
import { DocumentPageBrief } from './assets/business/document-page-brief';
import { GlobeNetwork } from './assets/geography/globe-network';
import { HourglassTime } from './assets/conceptual/hourglass-time';
import { BookOpenKnowledge } from './assets/education/book-open-knowledge';
import { BatteryEnergyLevel } from './assets/health/battery-energy-level';
import { KeyUnlockSolution } from './assets/conceptual/key-unlock-solution';
import { CalloutDotLeader } from './assets/arrows/callout-dot-leader';
import { StickyNoteCallout } from './assets/shapes/sticky-note-callout';
import { HighlighterMarkerSwipe } from './assets/highlights/highlighter-marker-swipe';
import { HandDrawnBoxHighlight } from './assets/highlights/hand-drawn-box-highlight';
import { CauseEffectFlow } from './assets/diagrams/cause-effect-flow';
import { StatCalloutFrame } from './assets/infographics/stat-callout-frame';
import { AudioWaveformBars } from './assets/general/audio-waveform-bars';
import { BeforeAfterBridge } from './assets/diagrams/before-after-bridge';
import { ProVsConCards } from './assets/diagrams/pro-vs-con-cards';
import { PodiumRankingSteps } from './assets/infographics/podium-ranking-steps';
import { NotificationAlertPill } from './assets/shapes/notification-alert-pill';
import { SegmentedProgressBar } from './assets/infographics/segmented-progress-bar';
import { SocialHookFrame } from './assets/marketing/social-hook-frame';
import { RoadmapWindingPath } from './assets/diagrams/roadmap-winding-path';
import { HabitStreakGrid } from './assets/infographics/habit-streak-grid';
import { SpotlightFocusBeam } from './assets/highlights/spotlight-focus-beam';
import { DoubleChevronBoost } from './assets/arrows/double-chevron-boost';
import { ChatDialogueExchange } from './assets/shapes/chat-dialogue-exchange';
import { MountainPeakSummit } from './assets/conceptual/mountain-peak-summit';
import { StarRatingFive } from './assets/infographics/star-rating-five';
import { ExponentialJCurve } from './assets/diagrams/exponential-j-curve';
import { HandDrawnStrikethrough } from './assets/highlights/hand-drawn-strikethrough';
import { ToggleSwitchState } from './assets/conceptual/toggle-switch-state';
import { CompassDirection } from './assets/conceptual/compass-direction';
import { PriceTagLabel } from './assets/marketing/price-tag-label';
import { DualLineChart } from './assets/infographics/dual-line-chart';
import { AppWindowFrame } from './assets/shapes/app-window-frame';
import { MicrophoneVoiceover } from './assets/general/microphone-voiceover';
import { LinkChainConnection } from './assets/conceptual/link-chain-connection';
import { CrownAuthorityBadge } from './assets/marketing/crown-authority-badge';
import { IcebergDepthDiagram } from './assets/diagrams/iceberg-depth-diagram';
import { CurvedRightDownArrow } from './assets/arrows/curved-right-down-arrow';
import { SmartphoneReelFrame } from './assets/shapes/smartphone-reel-frame';
import { CloudSyncNetwork } from './assets/technology/cloud-sync-network';
import { StampApprovedSeal } from './assets/highlights/stamp-approved-seal';
import { BeforeAfterSlider } from './assets/diagrams/before-after-slider';
import { SpiralFocusVortex } from './assets/highlights/spiral-focus-vortex';
import { DiagonalArrowUpRight } from './assets/arrows/diagonal-arrow-up-right';
import { BookmarkSaveFlag } from './assets/highlights/bookmark-save-flag';
import { IsometricLayersStack } from './assets/diagrams/isometric-layers-stack';
import { StopwatchSpeedTimer } from './assets/conceptual/stopwatch-speed-timer';
import { CelebrationConfettiBurst } from './assets/highlights/celebration-confetti-burst';
import { TwoColumnComparisonTable } from './assets/diagrams/two-column-comparison-table';

export type { SvgCategory, SvgAssetDef };

/**
 * Curated SVG asset registry — each entry lives in its own file under lib/svg-library/assets/.
 */
export const SVG_ASSET_REGISTRY: SvgAssetDef[] = [
  {
    id: 'curved-callout-arrow',
    name: 'Curved Callout Arrow',
    category: 'arrows',
    component: CurvedCalloutArrow,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['arrow', 'pointer', 'callout', 'annotation', 'direction', 'curve'],
  },
  {
    id: 'speech-bubble-callout',
    name: 'Speech Bubble Callout',
    category: 'shapes',
    component: SpeechBubbleCallout,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['speech', 'bubble', 'callout', 'dialogue', 'quote', 'annotation'],
  },
  {
    id: 'thought-bubble',
    name: 'Thought Bubble',
    category: 'shapes',
    component: ThoughtBubble,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['thought', 'bubble', 'idea', 'imagine', 'cloud', 'mindset'],
  },
  {
    id: 'hand-drawn-circle',
    name: 'Hand-Drawn Highlight Circle',
    category: 'highlights',
    component: HandDrawnCircle,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['circle', 'highlight', 'ring', 'marker', 'emphasis', 'annotation'],
  },
  {
    id: 'double-brush-underline',
    name: 'Double Brush Underline',
    category: 'highlights',
    component: DoubleBrushUnderline,
    defaultProps: { color: '#EA580C', strokeWidth: 3 },
    keywords: ['underline', 'highlight', 'marker', 'emphasis', 'brush', 'stroke'],
  },
  {
    id: 'growth-trend-arrow',
    name: 'Growth Trend Arrow',
    category: 'diagrams',
    component: GrowthTrendArrow,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['growth', 'chart', 'trend', 'upward', 'profit', 'progress', 'finance'],
  },
  {
    id: 'process-flow-steps',
    name: '3-Step Process Flow',
    category: 'diagrams',
    component: ProcessFlowSteps,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['process', 'steps', 'workflow', 'flow', 'diagram', 'sequence'],
  },
  {
    id: 'comparison-balance-scale',
    name: 'Comparison Balance Scale',
    category: 'diagrams',
    component: ComparisonBalanceScale,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['compare', 'balance', 'scale', 'versus', 'tradeoff', 'pros', 'cons'],
  },
  {
    id: 'target-bullseye',
    name: 'Target Bullseye',
    category: 'infographics',
    component: TargetBullseye,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['target', 'goal', 'bullseye', 'strategy', 'focus', 'success', 'aim'],
  },
  {
    id: 'lightbulb-idea',
    name: 'Lightbulb Idea',
    category: 'conceptual',
    component: LightbulbIdea,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['idea', 'lightbulb', 'insight', 'innovation', 'aha', 'creativity', 'tip'],
  },
  {
    id: 'checklist-card',
    name: 'Checklist Card',
    category: 'infographics',
    component: ChecklistCard,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['checklist', 'list', 'habits', 'rules', 'tasks', 'verified', 'steps'],
  },
  {
    id: 'warning-alert-triangle',
    name: 'Warning Alert Triangle',
    category: 'highlights',
    component: WarningAlertTriangle,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['warning', 'alert', 'mistake', 'trap', 'risk', 'caution', 'avoid'],
  },
  {
    id: 'curved-loop-pointer',
    name: 'Curved Loop Pointer',
    category: 'arrows',
    component: CurvedLoopPointer,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['arrow', 'loop', 'pointer', 'annotation', 'callout', 'curl'],
  },
  {
    id: 'curly-bracket-callout',
    name: 'Curly Bracket Callout',
    category: 'highlights',
    component: CurlyBracketCallout,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['bracket', 'brace', 'group', 'summary', 'annotation', 'callout'],
  },
  {
    id: 'timeline-milestone-track',
    name: 'Timeline Milestone Track',
    category: 'diagrams',
    component: TimelineMilestoneTrack,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['timeline', 'roadmap', 'milestone', 'history', 'phases', 'progress'],
  },
  {
    id: 'donut-percentage-ring',
    name: 'Donut Percentage Ring',
    category: 'infographics',
    component: DonutPercentageRing,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5, percentage: 75 },
    keywords: ['donut', 'percentage', 'stat', 'gauge', 'metric', 'ratio', 'chart'],
  },
  {
    id: 'funnel-conversion-diagram',
    name: 'Funnel Conversion Diagram',
    category: 'diagrams',
    component: FunnelConversionDiagram,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['funnel', 'conversion', 'marketing', 'sales', 'filter', 'stages'],
  },
  {
    id: 'pyramid-hierarchy',
    name: 'Pyramid Hierarchy',
    category: 'diagrams',
    component: PyramidHierarchy,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5, tiers: 3 },
    keywords: ['pyramid', 'hierarchy', 'levels', 'foundation', 'priority', 'tiers'],
  },
  {
    id: 'venn-overlap-diagram',
    name: 'Venn Overlap Diagram',
    category: 'diagrams',
    component: VennOverlapDiagram,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['venn', 'overlap', 'intersection', 'synergy', 'sweet spot', 'combine'],
  },
  {
    id: 'cycle-loop-diagram',
    name: 'Cycle Loop Diagram',
    category: 'diagrams',
    component: CycleLoopDiagram,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['cycle', 'loop', 'flywheel', 'habit', 'feedback', 'compounding', 'repeat'],
  },
  {
    id: 'radial-hub-spoke',
    name: 'Radial Hub & Spoke',
    category: 'diagrams',
    component: RadialHubSpoke,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['hub', 'spoke', 'ecosystem', 'mindmap', 'pillars', 'network', 'core'],
  },
  {
    id: 'bar-chart-growth',
    name: 'Bar Chart Growth',
    category: 'infographics',
    component: BarChartGrowth,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['bar', 'chart', 'graph', 'revenue', 'growth', 'stats', 'data'],
  },
  {
    id: 'clock-time-timer',
    name: 'Clock Time Timer',
    category: 'conceptual',
    component: ClockTimeTimer,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['clock', 'time', 'timer', 'productivity', 'minutes', 'hours', 'deadline'],
  },
  {
    id: 'split-comparison-frame',
    name: 'Split Comparison Frame',
    category: 'diagrams',
    component: SplitComparisonFrame,
    defaultProps: { color: '#EA580C', strokeWidth: 1.8 },
    keywords: ['split', 'compare', 'versus', 'before', 'after', 'contrast', 'two'],
  },
  {
    id: 'curved-bidirectional-connector',
    name: 'Curved Bidirectional Connector',
    category: 'arrows',
    component: CurvedBidirectionalConnector,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['arrow', 'bidirectional', 'two-way', 'sync', 'connection', 'feedback'],
  },
  {
    id: 'sparkle-burst-accent',
    name: 'Sparkle Burst Accent',
    category: 'highlights',
    component: SparkleBurstAccent,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['sparkle', 'star', 'accent', 'highlight', 'tip', 'magic', 'new'],
  },
  {
    id: 'numbered-step-badge',
    name: 'Numbered Step Badge',
    category: 'infographics',
    component: NumberedStepBadge,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['badge', 'step', 'number', 'chapter', 'milestone', 'hexagon', 'callout'],
  },
  {
    id: 'corner-bracket-frame',
    name: 'Corner Bracket Frame',
    category: 'shapes',
    component: CornerBracketFrame,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['frame', 'corner', 'bracket', 'focus', 'quote', 'viewfinder'],
  },
  {
    id: 'quote-mark-callout',
    name: 'Quote Mark Callout',
    category: 'highlights',
    component: QuoteMarkCallout,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['quote', 'citation', 'book', 'author', 'lesson', 'testimonial'],
  },
  {
    id: 'staircase-progress-steps',
    name: 'Staircase Progress Steps',
    category: 'diagrams',
    component: StaircaseProgressSteps,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['stairs', 'progress', 'level up', 'steps', 'growth', 'career', 'ladder'],
  },
  {
    id: 'shield-protection-badge',
    name: 'Shield Protection Badge',
    category: 'conceptual',
    component: ShieldProtectionBadge,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['shield', 'security', 'protect', 'trust', 'safety', 'privacy', 'guard'],
  },
  {
    id: 'trophy-achievement',
    name: 'Trophy Achievement',
    category: 'conceptual',
    component: TrophyAchievement,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['trophy', 'winner', 'success', 'award', 'achievement', 'top', 'reward'],
  },
  {
    id: 'rocket-launch',
    name: 'Rocket Launch',
    category: 'conceptual',
    component: RocketLaunch,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['rocket', 'launch', 'startup', 'growth', 'takeoff', 'boost', 'speed'],
  },
  {
    id: 'mindset-network-brain',
    name: 'Mindset Network Brain',
    category: 'conceptual',
    component: MindsetNetworkBrain,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['brain', 'mindset', 'psychology', 'ai', 'learning', 'focus', 'mental'],
  },
  {
    id: 'magnifying-glass-discovery',
    name: 'Magnifying Glass Discovery',
    category: 'conceptual',
    component: MagnifyingGlassDiscovery,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['search', 'research', 'audit', 'discover', 'analyze', 'inspect', 'zoom'],
  },
  {
    id: 'folded-ribbon-banner',
    name: 'Folded Ribbon Banner',
    category: 'shapes',
    component: FoldedRibbonBanner,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['banner', 'ribbon', 'title', 'chapter', 'header', 'label', 'callout'],
  },
  {
    id: 'rejection-cross-mark',
    name: 'Rejection Cross Mark',
    category: 'highlights',
    component: RejectionCrossMark,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['cross', 'wrong', 'myth', 'no', 'avoid', 'mistake', 'reject'],
  },
  {
    id: 'verified-checkmark-seal',
    name: 'Verified Checkmark Seal',
    category: 'highlights',
    component: VerifiedCheckmarkSeal,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['check', 'verified', 'right', 'correct', 'approved', 'yes', 'success'],
  },
  {
    id: 'curved-downward-arrow',
    name: 'Curved Downward Arrow',
    category: 'arrows',
    component: CurvedDownwardArrow,
    defaultProps: { color: '#EA580C', strokeWidth: 2.5 },
    keywords: ['arrow', 'down', 'below', 'result', 'next', 'pointer', 'drop'],
  },
  {
    id: 'pie-chart-breakdown',
    name: 'Pie Chart Breakdown',
    category: 'infographics',
    component: PieChartBreakdown,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['pie', 'chart', 'allocation', 'budget', 'share', '80/20', 'split'],
  },
  {
    id: 'matrix-quadrant-grid',
    name: '2x2 Matrix Quadrant',
    category: 'diagrams',
    component: MatrixQuadrantGrid,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['matrix', 'quadrant', 'grid', 'eisenhower', '2x2', 'priority', 'framework'],
  },
  {
    id: 'system-gears-sync',
    name: 'System Gears Sync',
    category: 'conceptual',
    component: SystemGearsSync,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['gears', 'system', 'automation', 'workflow', 'engine', 'mechanism', 'settings'],
  },
  {
    id: 'decision-fork-diagram',
    name: 'Decision Fork Diagram',
    category: 'diagrams',
    component: DecisionForkDiagram,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['decision', 'choice', 'fork', 'split', 'path', 'crossroads', 'flowchart'],
  },
  {
    id: 'curved-left-callout-arrow',
    name: 'Curved Left Callout Arrow',
    category: 'arrows',
    component: CurvedLeftCalloutArrow,
    defaultProps: { color: '#EA580C', strokeWidth: 2.4 },
    keywords: ['arrow', 'left', 'pointer', 'callout', 'annotation', 'curve'],
  },
  {
    id: 'gauge-meter-dial',
    name: 'Gauge Meter Dial',
    category: 'infographics',
    component: GaugeMeterDial,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['gauge', 'meter', 'speedometer', 'score', 'performance', 'level', 'kpi'],
  },
  {
    id: 'hierarchy-tree-diagram',
    name: 'Hierarchy Tree Diagram',
    category: 'diagrams',
    component: HierarchyTreeDiagram,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['tree', 'hierarchy', 'org', 'branches', 'pillars', 'structure', 'breakdown'],
  },
  {
    id: 'magnet-attraction',
    name: 'Magnet Attraction',
    category: 'conceptual',
    component: MagnetAttraction,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['magnet', 'attract', 'lead', 'hook', 'audience', 'pull', 'marketing'],
  },
  {
    id: 'puzzle-connection',
    name: 'Puzzle Connection',
    category: 'conceptual',
    component: PuzzleConnection,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['puzzle', 'fit', 'integration', 'synergy', 'solution', 'connect', 'match'],
  },
  {
    id: 'padlock-security',
    name: 'Padlock Security',
    category: 'conceptual',
    component: PadlockSecurity,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['lock', 'padlock', 'security', 'privacy', 'secret', 'unlock', 'vault'],
  },
  {
    id: 'megaphone-announcement',
    name: 'Megaphone Announcement',
    category: 'marketing',
    component: MegaphoneAnnouncement,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['megaphone', 'marketing', 'announce', 'broadcast', 'reach', 'cta', 'viral'],
  },
  {
    id: 'calendar-schedule',
    name: 'Calendar Schedule',
    category: 'business',
    component: CalendarSchedule,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['calendar', 'schedule', 'date', 'deadline', 'consistency', 'plan', 'month'],
  },
  {
    id: 'coin-stack-finance',
    name: 'Coin Stack Finance',
    category: 'finance',
    component: CoinStackFinance,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['coins', 'money', 'finance', 'revenue', 'savings', 'profit', 'roi', 'wealth'],
  },
  {
    id: 'document-page-brief',
    name: 'Document Page Brief',
    category: 'business',
    component: DocumentPageBrief,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['document', 'page', 'report', 'case study', 'sop', 'contract', 'notes', 'file'],
  },
  {
    id: 'globe-network',
    name: 'Globe Network',
    category: 'geography',
    component: GlobeNetwork,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['globe', 'world', 'global', 'internet', 'network', 'scale', 'worldwide'],
  },
  {
    id: 'hourglass-time',
    name: 'Hourglass Time',
    category: 'conceptual',
    component: HourglassTime,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['hourglass', 'time', 'deadline', 'urgency', 'patience', 'countdown', 'sand'],
  },
  {
    id: 'book-open-knowledge',
    name: 'Book Open Knowledge',
    category: 'education',
    component: BookOpenKnowledge,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['book', 'reading', 'knowledge', 'education', 'learn', 'study', 'summary', 'course'],
  },
  {
    id: 'battery-energy-level',
    name: 'Battery Energy Level',
    category: 'health',
    component: BatteryEnergyLevel,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['battery', 'energy', 'charge', 'focus', 'burnout', 'power', 'productivity'],
  },
  {
    id: 'key-unlock-solution',
    name: 'Key Unlock Solution',
    category: 'conceptual',
    component: KeyUnlockSolution,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['key', 'unlock', 'secret', 'solution', 'access', 'breakthrough', 'tip'],
  },
  {
    id: 'callout-dot-leader',
    name: 'Callout Dot Leader',
    category: 'arrows',
    component: CalloutDotLeader,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['callout', 'leader', 'pointer', 'annotation', 'hud', 'label', 'dot', 'line'],
  },
  {
    id: 'sticky-note-callout',
    name: 'Sticky Note Callout',
    category: 'shapes',
    component: StickyNoteCallout,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['sticky note', 'note', 'reminder', 'tip', 'takeaway', 'card', 'callout'],
  },
  {
    id: 'highlighter-marker-swipe',
    name: 'Highlighter Marker Swipe',
    category: 'highlights',
    component: HighlighterMarkerSwipe,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['highlight', 'marker', 'swipe', 'brush', 'emphasis', 'keyword', 'text'],
  },
  {
    id: 'hand-drawn-box-highlight',
    name: 'Hand-Drawn Box Highlight',
    category: 'highlights',
    component: HandDrawnBoxHighlight,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['box', 'frame', 'highlight', 'rectangle', 'callout', 'emphasis', 'sketch'],
  },
  {
    id: 'cause-effect-flow',
    name: 'Cause & Effect Flow',
    category: 'diagrams',
    component: CauseEffectFlow,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['cause', 'effect', 'flow', 'input', 'output', 'result', 'arrow', 'before after'],
  },
  {
    id: 'stat-callout-frame',
    name: 'Stat Callout Frame',
    category: 'infographics',
    component: StatCalloutFrame,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['stat', 'metric', 'kpi', 'number', 'percentage', 'card', 'hud', 'badge'],
  },
  {
    id: 'audio-waveform-bars',
    name: 'Audio Waveform Bars',
    category: 'general',
    component: AudioWaveformBars,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['audio', 'waveform', 'voice', 'podcast', 'sound', 'music', 'speech'],
  },
  {
    id: 'before-after-bridge',
    name: 'Before & After Bridge',
    category: 'diagrams',
    component: BeforeAfterBridge,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['before', 'after', 'transformation', 'bridge', 'upgrade', 'change', 'growth'],
  },
  {
    id: 'pro-vs-con-cards',
    name: 'Pro vs Con Cards',
    category: 'diagrams',
    component: ProVsConCards,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['pro', 'con', 'pros', 'cons', 'do', 'dont', 'comparison', 'right', 'wrong'],
  },
  {
    id: 'podium-ranking-steps',
    name: 'Podium Ranking 1-2-3',
    category: 'infographics',
    component: PodiumRankingSteps,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['podium', 'rank', 'top 3', 'winner', 'first', 'leaderboard', 'best'],
  },
  {
    id: 'notification-alert-pill',
    name: 'Notification Alert Pill',
    category: 'shapes',
    component: NotificationAlertPill,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['notification', 'alert', 'toast', 'banner', 'popup', 'ping', 'ui', 'bell'],
  },
  {
    id: 'segmented-progress-bar',
    name: 'Segmented Progress Bar',
    category: 'infographics',
    component: SegmentedProgressBar,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['progress', 'bar', 'loading', 'level', 'percentage', 'steps', 'completion'],
  },
  {
    id: 'social-hook-frame',
    name: 'Social Hook Frame',
    category: 'marketing',
    component: SocialHookFrame,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['social', 'viral', 'reel', 'video', 'post', 'engagement', 'like', 'share'],
  },
  {
    id: 'roadmap-winding-path',
    name: 'Roadmap Winding Path',
    category: 'diagrams',
    component: RoadmapWindingPath,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['roadmap', 'journey', 'path', 'milestones', 'strategy', 'route', '0 to 1'],
  },
  {
    id: 'habit-streak-grid',
    name: 'Habit Streak Grid',
    category: 'infographics',
    component: HabitStreakGrid,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['habit', 'streak', 'consistency', 'daily', 'tracker', 'grid', 'discipline'],
  },
  {
    id: 'spotlight-focus-beam',
    name: 'Spotlight Focus Beam',
    category: 'highlights',
    component: SpotlightFocusBeam,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['spotlight', 'focus', 'highlight', 'key point', 'reveal', 'beam', 'stage'],
  },
  {
    id: 'double-chevron-boost',
    name: 'Double Chevron Boost',
    category: 'arrows',
    component: DoubleChevronBoost,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['boost', '2x', '10x', 'level up', 'fast', 'accelerate', 'upgrade', 'arrow'],
  },
  {
    id: 'chat-dialogue-exchange',
    name: 'Chat Dialogue Exchange',
    category: 'shapes',
    component: ChatDialogueExchange,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['chat', 'dialogue', 'q&a', 'conversation', 'reply', 'message', 'objection'],
  },
  {
    id: 'mountain-peak-summit',
    name: 'Mountain Peak Summit',
    category: 'conceptual',
    component: MountainPeakSummit,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['mountain', 'summit', 'goal', 'peak', 'climb', 'success', 'challenge'],
  },
  {
    id: 'star-rating-five',
    name: 'Five-Star Rating',
    category: 'infographics',
    component: StarRatingFive,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['stars', 'rating', 'review', 'trust', 'quality', '5 star', 'social proof'],
  },
  {
    id: 'exponential-j-curve',
    name: 'Exponential J-Curve',
    category: 'diagrams',
    component: ExponentialJCurve,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['exponential', 'compounding', 'hockey stick', 'curve', 'viral', 'scale'],
  },
  {
    id: 'hand-drawn-strikethrough',
    name: 'Hand-Drawn Strikethrough',
    category: 'highlights',
    component: HandDrawnStrikethrough,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['strikethrough', 'cross out', 'myth', 'old price', 'wrong', 'cancel'],
  },
  {
    id: 'toggle-switch-state',
    name: 'Toggle Switch Active',
    category: 'conceptual',
    component: ToggleSwitchState,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['toggle', 'switch', 'enable', 'activate', 'mindset shift', 'on', 'feature'],
  },
  {
    id: 'compass-direction',
    name: 'Compass Direction',
    category: 'conceptual',
    component: CompassDirection,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['compass', 'direction', 'clarity', 'strategy', 'vision', 'north star', 'guide'],
  },
  {
    id: 'price-tag-label',
    name: 'Price Tag Label',
    category: 'marketing',
    component: PriceTagLabel,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['price', 'tag', 'offer', 'discount', 'value', 'cost', 'label', 'deal'],
  },
  {
    id: 'dual-line-chart',
    name: 'Dual Line Comparison Chart',
    category: 'infographics',
    component: DualLineChart,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['chart', 'line', 'comparison', 'trend', 'organic vs paid', 'gap', 'growth'],
  },
  {
    id: 'app-window-frame',
    name: 'Browser App Window Frame',
    category: 'shapes',
    component: AppWindowFrame,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['browser', 'window', 'app', 'saas', 'dashboard', 'website', 'screen', 'frame'],
  },
  {
    id: 'microphone-voiceover',
    name: 'Studio Microphone',
    category: 'general',
    component: MicrophoneVoiceover,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['microphone', 'podcast', 'voice', 'speak', 'audio', 'recording', 'storytelling'],
  },
  {
    id: 'link-chain-connection',
    name: 'Link Chain Connection',
    category: 'conceptual',
    component: LinkChainConnection,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['link', 'chain', 'connect', 'partnership', 'backlink', 'habit', 'bond'],
  },
  {
    id: 'crown-authority-badge',
    name: 'Crown Authority Badge',
    category: 'marketing',
    component: CrownAuthorityBadge,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['crown', 'king', 'leader', 'premium', 'authority', 'vip', 'winner', '#1'],
  },
  {
    id: 'iceberg-depth-diagram',
    name: 'Iceberg Depth Model',
    category: 'diagrams',
    component: IcebergDepthDiagram,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['iceberg', 'hidden', 'effort', '90%', 'surface', 'success', 'depth', 'truth'],
  },
  {
    id: 'curved-right-down-arrow',
    name: 'Curved Right-to-Down Arrow',
    category: 'arrows',
    component: CurvedRightDownArrow,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['arrow', 'curve', 'down', 'right', 'pointer', 'flow', 'callout'],
  },
  {
    id: 'smartphone-reel-frame',
    name: 'Smartphone Reel Frame',
    category: 'shapes',
    component: SmartphoneReelFrame,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['phone', 'mobile', 'shorts', 'reels', 'tiktok', 'vertical', 'screen'],
  },
  {
    id: 'cloud-sync-network',
    name: 'Cloud Sync Network',
    category: 'technology',
    component: CloudSyncNetwork,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['cloud', 'sync', 'ai', 'saas', 'upload', 'backup', 'online', 'server'],
  },
  {
    id: 'stamp-approved-seal',
    name: 'Stamp Approved Frame',
    category: 'highlights',
    component: StampApprovedSeal,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['stamp', 'approved', 'verified', 'certified', 'official', 'seal', 'passed'],
  },
  {
    id: 'before-after-slider',
    name: 'Split Comparison Slider',
    category: 'diagrams',
    component: BeforeAfterSlider,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['slider', 'split', 'before after', 'compare', 'ai vs manual', 'drag'],
  },
  {
    id: 'spiral-focus-vortex',
    name: 'Spiral Focus Loop',
    category: 'highlights',
    component: SpiralFocusVortex,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['spiral', 'loop', 'overthinking', 'trap', 'focus', 'vortex', 'swirl'],
  },
  {
    id: 'diagonal-arrow-up-right',
    name: 'Breakout Up-Right Arrow',
    category: 'arrows',
    component: DiagonalArrowUpRight,
    defaultProps: { color: '#EA580C', strokeWidth: 2.2 },
    keywords: ['arrow', 'diagonal', 'skyrocket', 'breakout', 'momentum', '10x', 'upward'],
  },
  {
    id: 'bookmark-save-flag',
    name: 'Bookmark Save Flag',
    category: 'highlights',
    component: BookmarkSaveFlag,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['bookmark', 'save', 'remember', 'takeaway', 'favorite', 'key note'],
  },
  {
    id: 'isometric-layers-stack',
    name: 'Isometric Layers Stack',
    category: 'diagrams',
    component: IsometricLayersStack,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['layers', 'stack', 'tech stack', 'pillars', 'architecture', 'system', 'levels'],
  },
  {
    id: 'stopwatch-speed-timer',
    name: 'Stopwatch Speed Timer',
    category: 'conceptual',
    component: StopwatchSpeedTimer,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['stopwatch', 'fast', 'speed', '60 seconds', 'quick', 'sprint', 'timer'],
  },
  {
    id: 'celebration-confetti-burst',
    name: 'Celebration Confetti Burst',
    category: 'highlights',
    component: CelebrationConfettiBurst,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['celebration', 'confetti', 'win', 'milestone', 'success', '100%', 'launch'],
  },
  {
    id: 'two-column-comparison-table',
    name: 'Two-Column Comparison Table',
    category: 'diagrams',
    component: TwoColumnComparisonTable,
    defaultProps: { color: '#EA580C', strokeWidth: 2 },
    keywords: ['table', 'comparison', 'difference', '2 column', 'grid', 'rows', 'vs', 'matrix'],
  },
];
