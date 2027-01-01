import React from 'react';
import { FrameSequence, lerp, springMotion } from '../engine/nativePrimitives';
import { VectorDrawingIcon } from '../components/graphics/VectorDrawingIcon';
import { RotatingGlobe } from '../components/graphics/RotatingGlobe';
import { WatercolorMap } from '../components/graphics/WatercolorMap';
import { NewsArticleHighlight } from '../components/graphics/NewsArticleHighlight';
import { SpinningTextWheel } from '../components/graphics/SpinningTextWheel';
import {
  AnimatedLineChart,
  BrowserWindowFrame,
  ProgressRingKPI,
  SoftBlurReveal,
  TerminalSimulator,
} from '../components/graphics/RemocnPack';
import { HelloZoom } from '../animations/motion-kits/hello-zoom';
import { TextReveal } from '../animations/motion-kits/text-reveal';
import { TextHighlight } from '../animations/motion-kits/text-highlight';
import { TextSwap } from '../animations/motion-kits/text-swap';
import { PunchLines } from '../animations/motion-kits/punch-lines';
import { AnnounceTitle } from '../animations/motion-kits/announce-title';
import { SpecSweep } from '../animations/motion-kits/spec-sweep';
import { AnswerHighlight } from '../animations/motion-kits/answer-highlight';
import { AgentSteps } from '../animations/motion-kits/agent-steps';
import { CountGrid } from '../animations/motion-kits/count-grid';
import { SnapCnUIProvider } from '../../../lib/snap-cn-ui';
import { VirtualCameraLayer, type VirtualCameraConfig } from '../layers/overlays/VirtualCameraLayer';
import { MOTION_CURVES } from '../config/designSystem';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';
import { safeResolveMediaSrc } from '../../utils/safeMedia';
import { toDisplayText, toDisplayTextArray, stripLeadingStepLabel } from '../../../lib/utils/toDisplayText';

import type { BackgroundColorPalette } from '../backgrounds/BackgroundCatalog';
import { CustomComponentRenderer } from '../components/CustomComponentRenderer';
import type { CustomComponentId } from '@/services/ai/narrationComponentSync';
import { HookScene } from './HookScene';
import { OutroScene } from './OutroScene';
import { TypographyScene } from './TypographyScene';
import { SplitScreenLayout } from '../components/SplitScreenLayout';
import { StatScene } from './StatScene';
import { ComparisonScene } from './ComparisonScene';
import { QuoteScene } from './QuoteScene';
import { ConclusionScene } from './ConclusionScene';
import { ListScene } from './ListScene';
import { FullBleedVisualScene } from './FullBleedVisualScene';
import { FacelessGraphicScene } from './FacelessGraphicScene';
import { ChapterTitleScene } from './ChapterTitleScene';
import { CardConceptScene } from './CardConceptScene';
import { EcosystemScene } from './EcosystemScene';
import { RoadmapScene } from './RoadmapScene';
import { WorkflowScene } from './WorkflowScene';
import { GoalTargetScene } from './GoalTargetScene';
import { PromptWindowScene } from './PromptWindowScene';
import { CalendarGridScene } from './CalendarGridScene';
import { MilestoneLadderScene } from './MilestoneLadderScene';
import { ScriptBubbleScene } from './ScriptBubbleScene';
import { DrawingStoryScene } from './DrawingStoryScene';
import { HorizontalProcessStepsScene } from './HorizontalProcessStepsScene';
import { StoryCharacterDeskScene } from './StoryCharacterDeskScene';
import { ProductMockupFlowScene } from './ProductMockupFlowScene';
import { BeforeAfterTransformationScene } from './BeforeAfterTransformationScene';
import { InfographicScene } from './InfographicScene';
import { RoughNotationScene } from './RoughNotationScene';
import { LottieScene } from './LottieScene';
import { AnimatedCodeDiffScene } from './AnimatedCodeDiffScene';
import { ThreeGlobeScene } from './ThreeGlobeScene';
import { MapFlyoverScene } from './MapFlyoverScene';
import { KineticKitScene } from './KineticKitScene';
import { DynamicLibraryHost } from '../../components/DynamicLibraryHost';
import { AdaptiveCard } from '../components/graphics/AdaptiveCard';
import { TypingSearchBar } from '../components/graphics/MockupFrames';
import { AnimatedBarChart, DonutBreakdown } from '../components/graphics/DataCharts';
import { StickyNoteCard } from '../components/graphics/EditorialCards';
import { SocialPostMockup, ChatConversation } from '../components/graphics/StorytellingFrames';
import {
  IPhoneNotificationCard,
  VsBattleCard,
  MetricGrowthPill,
  NewspaperHeadlineCard,
  StampBadge,
  SupportingNoteCard,
} from '../components/graphics/ViralMotionCards';

import { resolveSceneBrollUrl } from '../helpers/mediaResolver';
import { getSceneTiming, type TransitionPairResult } from '../helpers/transitionEngine';

const LAYOUT_ALIAS_MAP: Record<string, string> = {
  curvedroadmap: 'curved_roadmap',
  curvedroad: 'curved_roadmap',
  orgchart: 'circular_org_chart',
  circularorg: 'circular_org_chart',
  circularorgchart: 'circular_org_chart',
  radialorbit: 'circular_org_chart',
  horizontalshelves: 'horizontal_shelves',
  shelves: 'horizontal_shelves',
  tierstack: 'horizontal_shelves',
  scorecard: 'scorecard_dashboard',
  scorecarddashboard: 'scorecard_dashboard',
  kpidashboard: 'scorecard_dashboard',
  tableofcontent: 'table_of_contents',
  tableofcontents: 'table_of_contents',
  agenda: 'table_of_contents',
  toc: 'table_of_contents',
  missionvision: 'mission_vision',
  visionmission: 'mission_vision',
  medical: 'medical_infographic',
  medicalinfographic: 'medical_infographic',
  clinical: 'medical_infographic',
  vitalsmonitor: 'medical_infographic',
  roughnotation: 'rough_notation',
  handdrawn: 'rough_notation',
  rough: 'rough_notation',
  lottiemotion: 'lottie_motion',
  lottie: 'lottie_motion',
  codediff: 'code_diff',
  codeupgrade: 'code_diff',
  diff: 'code_diff',
  threeglobe: 'three_globe',
  globe3d: 'three_globe',
  globe: 'three_globe',
  mapflyover: 'map_flyover',
  routemap: 'map_flyover',
  flyover: 'map_flyover',
  kinetickit: 'kinetic_kit',
  kineticword: 'kinetic_kit',
  kinetic: 'kinetic_kit',
  statscene: 'stat_card',
  stat: 'stat_card',
  statcard: 'stat_card',
  metricpill: 'stat_card',
  comparisonscene: 'comparison',
  comparison: 'comparison',
  vsbattle: 'comparison',
  battlecard: 'comparison',
  horizontalprocess: 'horizontal_process',
  processsteps: 'horizontal_process',
  '5stepprocess': 'horizontal_process',
  numberedsteps: 'horizontal_process',
  workflowscene: 'workflow',
  workflow: 'workflow',
  pipeline: 'workflow',
  automation: 'workflow',
  roadmapscene: 'roadmap',
  roadmap: 'roadmap',
  timeline: 'roadmap',
  cardconceptscene: 'card_concept',
  cardconcept: 'card_concept',
  splitimage: 'card_concept',
  splitscreen: 'card_concept',
  listscene: 'checklist',
  checklist: 'checklist',
  iconlist: 'checklist',
  chartscene: 'data_visualization',
  datavisualization: 'data_visualization',
  chart: 'data_visualization',
  hooktypographyscene: 'hook',
  hookscene: 'hook',
  hook: 'hook',
  quotescene: 'quote',
  quote: 'quote',
  chaptertitlescene: 'chapter_title',
  chaptertitle: 'chapter_title',
  drawingstoryscene: 'drawing_story',
  drawingstory: 'drawing_story',
  typographyscene: 'big_typography',
  bigtypography: 'big_typography',
  beforeafter: 'before_after_transformation',
  beforeaftertransformation: 'before_after_transformation',
  creatorcelebration: 'creator_celebration',
  outro: 'creator_celebration',
};

const ICON_KEYWORD_MAP: Record<string, string> = {
  lightbulb: 'idea lightbulb',
  idea: 'idea lightbulb',
  rocket: 'rocket growth',
  growth: 'trending growth',
  check: 'check verified',
  trending: 'trending chart',
  warning: 'warning alert',
  decline: 'warning alert',
  money: 'money bank',
  time: 'clock time',
  people: 'people team',
};

const loggedUnsupportedLayouts = new Set<string>();

function computeSafeCardScale(baseScale: number, textLength = 0, itemCount = 0): number {
  let factor = 1.0;
  if (textLength > 220) factor *= 0.72;
  else if (textLength > 130) factor *= 0.84;
  if (itemCount > 5) factor *= 0.76;
  else if (itemCount > 3) factor *= 0.88;
  return Number(Math.max(1.0, baseScale * factor).toFixed(2));
}

function normalizeSceneData(rawScene: SceneBlueprintItem): SceneBlueprintItem {
  return {
    ...rawScene,
    heading: toDisplayText(rawScene.heading),
    supportingText: toDisplayText(rawScene.supportingText),
    ...(rawScene.bodyText !== undefined ? { bodyText: toDisplayText(rawScene.bodyText) } : {}),
    ...(rawScene.statValue !== undefined ? { statValue: toDisplayText(rawScene.statValue) } : {}),
    ...(rawScene.statLabel !== undefined ? { statLabel: toDisplayText(rawScene.statLabel) } : {}),
    ...(rawScene.timelineSteps ? { timelineSteps: rawScene.timelineSteps.map(stripLeadingStepLabel).filter(Boolean) } : {}),
    ...(rawScene.listItems ? { listItems: rawScene.listItems.map(stripLeadingStepLabel).filter(Boolean) } : {}),
    ...(rawScene.checklistItems ? { checklistItems: rawScene.checklistItems.map(stripLeadingStepLabel).filter(Boolean) } : {}),
    ...(rawScene.chartItems
      ? { chartItems: rawScene.chartItems.map((ci) => ({ ...ci, label: toDisplayText(ci.label) })) }
      : {}),
    ...(rawScene.comparisonItems
      ? {
          comparisonItems: {
            left: toDisplayText(rawScene.comparisonItems.left),
            right: toDisplayText(rawScene.comparisonItems.right),
            ...(rawScene.comparisonItems.leftPoints
              ? { leftPoints: toDisplayTextArray(rawScene.comparisonItems.leftPoints) }
              : {}),
            ...(rawScene.comparisonItems.rightPoints
              ? { rightPoints: toDisplayTextArray(rawScene.comparisonItems.rightPoints) }
              : {}),
          },
        }
      : {}),
  };
}

export interface SceneRendererProps {
  frame: number;
  fps: number;
  width: number;
  height: number;
  durationSeconds: number;
  creatorHandle?: string;
  backgroundTheme?: string;
  palette: BackgroundColorPalette;
  headingFont: string;
  subheadingFont: string;
  typographyFont: string;
  resolvedAccentFont: string;
  headingKerning: string;
  bodyKerning: string;
  sceneBlueprint: SceneBlueprintItem[];
  currentScene: SceneBlueprintItem | undefined;
  currentSceneIdx: number;
  previousScene: SceneBlueprintItem | undefined;
  prevSceneIdx: number;
  currentFramesSinceSceneStart: number;
  sceneTotalFrames: number;
  activeTiming: ReturnType<typeof getSceneTiming>;
  showOutgoingTransition: boolean;
  transitionOverlapFrames: number;
  transitionPair: TransitionPairResult;
  captionSafeZoneStyle: React.CSSProperties;
  cameraConfig?: VirtualCameraConfig;
  brollUrls?: Record<number, string> | string[];
  allBrollList: string[];
  matchedBrollUrl: string;
}

export const SceneRenderer: React.FC<SceneRendererProps> = ({
  frame,
  fps,
  width,
  height,
  durationSeconds,
  creatorHandle = '',
  backgroundTheme = 'solid-white',
  palette,
  headingFont,
  subheadingFont,
  typographyFont,
  resolvedAccentFont,
  headingKerning,
  bodyKerning,
  sceneBlueprint,
  currentScene,
  currentSceneIdx,
  previousScene,
  prevSceneIdx,
  currentFramesSinceSceneStart,
  sceneTotalFrames,
  activeTiming,
  showOutgoingTransition,
  transitionOverlapFrames,
  transitionPair,
  captionSafeZoneStyle,
  cameraConfig,
  brollUrls,
  allBrollList,
  matchedBrollUrl,
}) => {
  const normalizedSceneCache = React.useMemo(() => {
    const cache = new Map<SceneBlueprintItem, SceneBlueprintItem>();
    for (const sc of sceneBlueprint || []) {
      if (sc && !cache.has(sc)) cache.set(sc, normalizeSceneData(sc));
    }
    if (currentScene && !cache.has(currentScene)) {
      cache.set(currentScene, normalizeSceneData(currentScene));
    }
    if (previousScene && !cache.has(previousScene)) {
      cache.set(previousScene, normalizeSceneData(previousScene));
    }
    return cache;
  }, [sceneBlueprint, currentScene, previousScene]);

  // Render Vox/Johnny Harris Style Modular Scene Layout
  const SceneGenerator = (
    rawScene: SceneBlueprintItem,
    framesSinceSceneStart = currentFramesSinceSceneStart,
    sceneBrollUrl = matchedBrollUrl
  ) => {
    const scene = normalizedSceneCache.get(rawScene) ?? normalizeSceneData(rawScene);
    const rawLayout: string = typeof scene.layoutType === 'string' && scene.layoutType ? scene.layoutType : 'card_concept';
    const norm = rawLayout.toLowerCase().replace(/[^a-z0-9]/g, '');
    const layout = LAYOUT_ALIAS_MAP[norm] || rawLayout;

    const stype = scene.sceneType || 'main_point';
    const resolvedAssetUrl = sceneBrollUrl ? safeResolveMediaSrc(sceneBrollUrl, '16:9') : undefined;
    const sceneKey = `scene-${scene.sceneNumber || 0}`;

    // ── Narration-Synchronized Custom Video Components ──
    const customCompId = (scene as Record<string, unknown>).customComponent as CustomComponentId | undefined;
    if (customCompId) {
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          {resolvedAssetUrl && (
            <img
              src={resolvedAssetUrl}
              alt=""
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.22 }}
            />
          )}
          <CustomComponentRenderer
            key={sceneKey}
            componentId={customCompId}
            componentProps={(scene as Record<string, unknown>).customComponentProps as Record<string, unknown> | undefined}
            sceneFrame={framesSinceSceneStart}
            fps={fps}
            width={width}
            height={height}
            durationInFrames={sceneTotalFrames}
            palette={palette}
          />
        </div>
      );
    }

    // ── Motion Graphic Library Component Overlay ──
    if (scene.overlayComponent?.componentId || layout === 'library_overlay') {
      const compId = scene.overlayComponent?.componentId;
      if (compId) {
        return (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {resolvedAssetUrl && (
              <img
                src={resolvedAssetUrl}
                alt=""
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.22 }}
              />
            )}
            <DynamicLibraryHost
              key={sceneKey}
              componentId={compId}
              props={scene.overlayComponent?.props || {}}
              cinematic={scene.overlayComponent?.cinematic ?? true}
              sceneFrame={framesSinceSceneStart}
              sceneDurationFrames={Math.round((scene.duration || 5) * fps)}
              palette={palette}
              scale={scene.overlayComponent?.scale || 1.0}
              placement={scene.overlayComponent?.placement || 'center'}
            />
          </div>
        );
      }
    }

    // ── High-Impact 16:9 Widescreen Narrative Archetypes (Priority Dispatch) ──
    if (layout === 'story_character_desk' || layout === 'creator_desk' || layout === 'character_desk') {
      return (
        <StoryCharacterDeskScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'horizontal_process' || layout === 'process_steps' || layout === '5_step_process') {
      return (
        <HorizontalProcessStepsScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'product_mockup_flow' || layout === 'interface_mockup' || layout === 'workflow_flow') {
      return (
        <ProductMockupFlowScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'before_after_transformation' || layout === 'transformation' || layout === 'before_after') {
      return (
        <BeforeAfterTransformationScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'outro' || layout === 'conclusion_celebration' || layout === 'creator_celebration') {
      return (
        <OutroScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
          creatorHandle={creatorHandle}
        />
      );
    }

    // ── Modern PowerPoint/Keynote-Grade Infographic Presentation Suites ──
    if (
      layout === 'curved_roadmap' ||
      layout === 'circular_org_chart' ||
      layout === 'horizontal_shelves' ||
      layout === 'scorecard_dashboard' ||
      layout === 'table_of_contents' ||
      layout === 'mission_vision' ||
      layout === 'medical_infographic' ||
      layout === 'infographic'
    ) {
      return (
        <InfographicScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    const isGenericHookLayout = !layout || layout === 'card_concept' || layout === 'vector_concept';
    if ((layout === 'hook' || (stype === 'hook' && isGenericHookLayout)) && scene.sceneNumber <= 1) {
      return (
        <HookScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (layout === 'chapter_title' || (layout as string) === 'chapterTitle' || (stype === 'hook' && isGenericHookLayout && scene.sceneNumber > 1)) {
      return (
        <ChapterTitleScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // Explicit drawing_story layout from Scene-by-Scene JSON
    if (
      (layout === 'drawing_story' ||
        layout === 'sketch_story' ||
        (scene as Record<string, unknown>).explanationMode === 'drawing_story' ||
        Boolean((scene as Record<string, unknown>).drawingKeyword)) &&
      !resolvedAssetUrl
    ) {
      return (
        <DrawingStoryScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // Use FacelessGraphicScene strictly for multi-point allocation / time-series growth plans
    if (
      scene.graphicPlan &&
      (scene.graphicPlan.kind === 'allocation' || scene.graphicPlan.kind === 'growth') &&
      scene.graphicPlan.items.length >= 2
    ) {
      return (
        <FacelessGraphicScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // ── Dynamic Modular Layouts (Card Concept, Split Screen, Mockups, Stats, Charts) ──
    if (layout === 'card_concept') {
      return (
        <CardConceptScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          backgroundTheme={backgroundTheme}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'vs_battle' || layout === 'comparison_battle' || layout === 'battle_card') {
      const leftTitle = scene.comparisonItems?.left || scene.heading || 'Traditional Method';
      const rightTitle = scene.comparisonItems?.right || scene.supportingText || 'AI Advantage';
      const battleAccent = (scene as any).accentColor || palette.accent || '#EA580C';
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '50px 80px', zIndex: 12, gap: '36px' }}>
          {scene.heading && (
            <div style={{ textAlign: 'center', maxWidth: '1400px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                <span style={{ width: '28px', height: '3px', backgroundColor: battleAccent, borderRadius: '2px' }} />
                <span style={{ fontFamily: headingFont, fontSize: '14px', fontWeight: 900, letterSpacing: '0.22em', textTransform: 'uppercase', color: battleAccent }}>
                  HEAD TO HEAD
                </span>
                <span style={{ width: '28px', height: '3px', backgroundColor: battleAccent, borderRadius: '2px' }} />
              </div>
              <h2 style={{ fontFamily: headingFont, fontSize: '48px', fontWeight: 900, color: palette?.isDark ? '#FFFFFF' : '#0F172A', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.15 }}>
                {scene.heading}
              </h2>
              {scene.supportingText && (
                <p style={{ fontFamily: typographyFont, fontSize: '20px', color: palette?.isDark ? '#94A3B8' : '#64748B', margin: '8px 0 0', fontWeight: 500 }}>
                  {scene.supportingText}
                </p>
              )}
            </div>
          )}
          <div
            style={{
              opacity: (() => {
                const compSec = (scene as { elementTimings?: { comparisonRightAppearSec?: number } }).elementTimings?.comparisonRightAppearSec;
                const startSec = scene.narrationSegment?.startSeconds ?? 0;
                if (typeof compSec !== 'number') return 1;
                const delayF = Math.max(0, Math.round((compSec - startSec - 0.1) * fps));
                return Math.min(1, Math.max(0.15, (framesSinceSceneStart - delayF + 10) / 12));
              })(),
            }}
          >
            <VsBattleCard
              leftTitle={leftTitle}
              leftSubtitle={scene.comparisonItems?.left ? scene.supportingText : undefined}
              leftStatus="loser"
              rightTitle={rightTitle}
              rightSubtitle={scene.comparisonItems?.right ? scene.narrationSegment?.text : undefined}
              rightStatus="winner"
              theme={palette?.isDark ? 'dark' : 'light'}
              orientation="horizontal"
              width={1120}
            />
          </div>
        </div>
      );
    }

    if (layout === 'metric_pill' || layout === 'growth_stat' || layout === 'metric_stat') {
      const val = scene.statValue || (scene.chartValuePercent != null ? `+${scene.chartValuePercent}%` : '');
      const lbl = scene.statLabel || scene.heading || '';
      if (val) {
        const statSec = (scene as { elementTimings?: { statAppearSec?: number } }).elementTimings?.statAppearSec;
        const startSec = scene.narrationSegment?.startSeconds ?? 0;
        const statLeadFrames =
          typeof statSec === 'number' ? Math.max(0, Math.round((statSec - startSec - 0.1) * fps)) : 0;
        const statOpacity =
          typeof statSec === 'number'
            ? Math.min(1, Math.max(0, (framesSinceSceneStart - statLeadFrames) / 10))
            : 1;
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12, opacity: statOpacity }}>
            <MetricGrowthPill
              value={val}
              label={lbl}
              growthDelta={scene.chartValuePercent != null ? `+${scene.chartValuePercent}%` : ''}
              isPositive={true}
              theme={palette?.isDark ? 'dark' : 'light'}
            />
          </div>
        );
      }
    }

    if (layout === 'notification' || layout === 'iphone_alert' || layout === 'ios_notification') {
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <IPhoneNotificationCard
            title={scene.heading || 'Important Alert'}
            message={scene.supportingText || scene.narrationSegment?.text || ''}
            appName="Alert"
            appIcon="bell"
            theme={palette?.isDark ? 'dark' : 'light'}
            width={640}
          />
        </div>
      );
    }

    if (layout === 'newspaper_headline' || layout === 'breaking_news') {
      const headlineText = scene.heading || 'BREAKING INDUSTRY REPORT';
      const safeScale = computeSafeCardScale(1.42, headlineText.length);
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12, overflow: 'hidden' }}>
          <div style={{ transform: `scale(${safeScale})`, transformOrigin: 'center center', maxWidth: '100%' }}>
            <NewspaperHeadlineCard
              headline={headlineText}
              highlightWords={scene.highlightedWords || []}
              theme={palette?.isDark ? 'dark' : 'light'}
              width={880}
            />
          </div>
        </div>
      );
    }

    if (layout === 'stamp_badge' || layout === 'verified_badge') {
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <div style={{ fontFamily: headingFont, fontSize: '52px', fontWeight: 900, color: palette?.isDark ? '#FFFFFF' : '#0F172A', marginBottom: '32px', textAlign: 'center', maxWidth: '1000px', lineHeight: 1.2 }}>
            {scene.heading}
          </div>
          <StampBadge text={scene.supportingText || 'VERIFIED FACT'} color="#EF4444" />
        </div>
      );
    }

    if (layout === 'supporting_note' || layout === 'note_card' || layout === 'editorial_note') {
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12 }}>
          <div style={{ transform: 'scale(1.42)', transformOrigin: 'center center' }}>
            <SupportingNoteCard
              tag={scene.categoryPill || 'CORE CONCEPT'}
              title={scene.heading}
              content={scene.supportingText || scene.narrationSegment?.text || ''}
              bullets={scene.listItems}
              author={scene.quoteAuthor}
              colorHue={scene.sceneNumber % 2 === 0 ? 'yellow' : 'cyan'}
              width={820}
            />
          </div>
        </div>
      );
    }

    if (layout === 'data_visualization') {
      if (scene.chartItems && scene.chartItems.length >= 2 && scene.chartItems.every(c => c.value > 0)) {
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '50px 80px', zIndex: 12, gap: '32px' }}>
            {scene.heading && (
              <div style={{ textAlign: 'center', maxWidth: '1400px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                  <span style={{ width: '28px', height: '3px', backgroundColor: palette.accent, borderRadius: '2px' }} />
                  <span style={{ fontFamily: headingFont, fontSize: '14px', fontWeight: 900, letterSpacing: '0.22em', textTransform: 'uppercase', color: palette.accent }}>
                    DATA INTELLIGENCE
                  </span>
                  <span style={{ width: '28px', height: '3px', backgroundColor: palette.accent, borderRadius: '2px' }} />
                </div>
                <h2 style={{ fontFamily: headingFont, fontSize: '46px', fontWeight: 900, color: palette?.isDark ? '#FFFFFF' : '#0F172A', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.15 }}>
                  {scene.heading}
                </h2>
                {scene.supportingText && (
                  <p style={{ fontFamily: typographyFont, fontSize: '20px', color: palette?.isDark ? '#94A3B8' : '#64748B', margin: '8px 0 0', fontWeight: 500 }}>
                    {scene.supportingText}
                  </p>
                )}
              </div>
            )}
            <div style={{ transform: `scale(${computeSafeCardScale(1.38, 0, scene.chartItems.length)})`, transformOrigin: 'top center', maxWidth: '100%' }}>
              <AdaptiveCard theme={palette?.isDark ? 'dark' : 'light'} style={{ width: 840, maxWidth: '100%', padding: '32px 40px' }}>
                <AnimatedBarChart
                  title=""
                  items={scene.chartItems}
                  theme={palette?.isDark ? 'dark' : 'light'}
                />
              </AdaptiveCard>
            </div>
          </div>
        );
      }
      // Context-preserving fallback: Preserve text & concept via SplitScreenLayout (never full-screen stock footage)
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'donut_breakdown') {
      if (scene.donutSlices && scene.donutSlices.length >= 2 && scene.donutSlices.every(s => s.value > 0)) {
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12, overflow: 'hidden' }}>
            <div style={{ transform: `scale(${computeSafeCardScale(1.75, 0, scene.donutSlices.length)})`, transformOrigin: 'center center', maxWidth: '100%' }}>
              <AdaptiveCard theme={palette?.isDark ? 'dark' : 'light'} style={{ width: 580, maxWidth: '100%' }}>
                <DonutBreakdown
                  slices={scene.donutSlices}
                  centerValue={scene.statValue || (scene.donutSlices[0] ? `${scene.donutSlices[0].value}%` : undefined)}
                  centerLabel={scene.heading}
                  theme={palette?.isDark ? 'dark' : 'light'}
                />
              </AdaptiveCard>
            </div>
          </div>
        );
      }
      // Context-preserving fallback: Preserve text & concept via SplitScreenLayout (never full-screen stock footage)
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'sticky_note') {
      const noteText = scene.supportingText || scene.narrationSegment?.text || '';
      if (!noteText.trim()) {
        return (
          <SplitScreenLayout
            scene={scene}
            mediaUrl={resolvedAssetUrl}
            headingFont={headingFont}
            bodyFont={typographyFont}
            sceneFrame={framesSinceSceneStart}
            palette={palette}
          />
        );
      }
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12, overflow: 'hidden' }}>
          <div style={{ transform: `scale(${computeSafeCardScale(1.85, noteText.length)})`, transformOrigin: 'center center', maxWidth: '100%' }}>
            <StickyNoteCard
              title={scene.heading}
              text={noteText}
              colorHue="yellow"
              width={480}
            />
          </div>
        </div>
      );
    }

    if (layout === 'numbered_steps') {
      // Fallback: If no distinct sequential steps exist, render SplitScreenLayout
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'social_post') {
      const postContent = scene.supportingText || scene.narrationSegment?.text || '';
      if (!postContent.trim()) {
        return (
          <SplitScreenLayout
            scene={scene}
            mediaUrl={resolvedAssetUrl}
            headingFont={headingFont}
            bodyFont={typographyFont}
            sceneFrame={framesSinceSceneStart}
            palette={palette}
          />
        );
      }
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12, overflow: 'hidden' }}>
          <div style={{ transform: `scale(${computeSafeCardScale(1.75, postContent.length)})`, transformOrigin: 'center center', maxWidth: '100%' }}>
            <SocialPostMockup
              postText={postContent}
              authorName={scene.quoteAuthor}
              theme={palette?.isDark ? 'dark' : 'light'}
              width={580}
            />
          </div>
        </div>
      );
    }

    if (layout === 'chat_dialogue') {
      if (scene.chatMessages && scene.chatMessages.length >= 2) {
        const totalChatChars = scene.chatMessages.reduce((s, m) => s + String(m.text || '').length, 0);
        return (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', zIndex: 12, overflow: 'hidden' }}>
            <div style={{ transform: `scale(${computeSafeCardScale(1.75, totalChatChars, scene.chatMessages.length)})`, transformOrigin: 'center center', maxWidth: '100%' }}>
              <ChatConversation
                messages={scene.chatMessages}
                theme={palette?.isDark ? 'dark' : 'light'}
                width={520}
              />
            </div>
          </div>
        );
      }
      // Fallback: Single message bubble or SplitScreenLayout (never fabricated dialogue)
      return (
        <ScriptBubbleScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'vector_concept') {
      return (
        <DrawingStoryScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'search_discovery') {
      const query = scene.searchQuery || scene.heading;
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 100px', gap: '48px', zIndex: 12 }}>
          {scene.heading && (
            <h2 style={{ fontFamily: headingFont, fontSize: '52px', fontWeight: 900, color: palette?.isDark ? '#FFFFFF' : '#0F172A', margin: 0, textAlign: 'center', letterSpacing: '-0.02em' }}>
              {scene.heading}
            </h2>
          )}
          <div style={{ transform: 'scale(1.85)', transformOrigin: 'center center' }}>
            <TypingSearchBar
              title={query}
              theme={palette?.isDark ? 'dark' : 'light'}
            />
          </div>
        </div>
      );
    }

    if (layout === 'rough_notation') {
      const rnKeyPhrase = (scene as any).keyTakeaway || scene.heading || (scene as any).title || 'Key Principle';
      const rnHeading = (scene as any).keyTakeaway ? (scene.heading || (scene as any).title || 'Key Principle') : 'KEY PRINCIPLE';
      return (
        <RoughNotationScene
          heading={rnHeading}
          keyPhrase={rnKeyPhrase}
          supportingText={scene.supportingText || scene.narrationSegment?.text}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }
    if (layout === 'lottie_motion') {
      return (
        <LottieScene
          heading={scene.heading || (scene as any).title || 'Animated Concept'}
          supportingText={scene.supportingText || (scene as any).keyTakeaway || scene.narrationSegment?.text}
          lottieUrl={(scene as any).lottieUrl}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }
    if (layout === 'code_diff') {
      return (
        <AnimatedCodeDiffScene
          heading={scene.heading || (scene as any).title || 'Code Comparison'}
          filename={(scene as any).filename}
          language={(scene as any).language}
          lines={(scene as any).diffLines}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }
    if (layout === 'three_globe') {
      // Rendered via persistent WebGL host below so the GL context stays alive across scenes
      return null;
    }
    if (layout === 'hello_zoom') {
      const headingWords = String(scene.heading || 'Watch This Now').split(/\s+/).filter(Boolean);
      const leadWord = headingWords[0] || 'Hello';
      const restLine = headingWords.slice(1).join(' ') || 'world.';
      const flickerWords =
        Array.isArray(scene.highlightedWords) && scene.highlightedWords.length > 0
          ? scene.highlightedWords
          : headingWords;
      return (
        <HelloZoom
          words={flickerWords}
          lead={leadWord}
          rest={restLine}
          nextWord={scene.categoryPill || 'Next'}
          fontFamily={headingFont}
          inkColor={palette.isDark ? '#0F172A' : palette.textPrimary}
          paperColor={palette.isDark ? '#F8FAFC' : palette.bg}
        />
      );
    }

    const snapMode = palette.isDark ? 'dark' : 'light';
    const snapTheme = {
      primary: palette.accent || '#EA580C',
      background: palette.bg,
      foreground: palette.textPrimary,
    };

    if (layout === 'snap_text_reveal') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <TextReveal
            text={scene.heading || scene.narrationSegment?.text || ''}
            mode={snapMode}
            theme={snapTheme}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_text_highlight') {
      const hlTarget = (scene.highlightedWords && scene.highlightedWords[0]) || '';
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <TextHighlight
            {...({
              text: scene.heading || scene.narrationSegment?.text || '',
              highlight: hlTarget,
              mode: snapMode,
              theme: snapTheme,
            } as React.ComponentProps<typeof TextHighlight>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_text_swap') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <TextSwap
            {...({
              from: scene.heading || 'Old Way',
              to: scene.supportingText || 'New System',
              mode: snapMode,
              theme: snapTheme,
            } as unknown as React.ComponentProps<typeof TextSwap>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_punch_lines') {
      const script = [scene.heading, scene.supportingText].filter(Boolean).join('\n') || 'Key Insight';
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <PunchLines script={script} mode={snapMode} theme={snapTheme} />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_announce_title') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <AnnounceTitle
            {...({
              title: scene.heading || 'Announcement',
              subtitle: scene.supportingText,
              paperColor: palette.bg,
              titleColor: palette.textPrimary,
              voidColor: palette.accent || '#EA580C',
            } as React.ComponentProps<typeof AnnounceTitle>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_spec_sweep') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <SpecSweep
            {...({
              text: scene.heading || scene.supportingText || 'Core Specification',
              mode: snapMode,
              theme: snapTheme,
            } as React.ComponentProps<typeof SpecSweep>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_answer_highlight') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <AnswerHighlight
            {...({
              answer: scene.supportingText || scene.narrationSegment?.text || scene.heading || '',
              highlight: scene.highlightedWords?.[0] || '',
              mode: snapMode,
              theme: snapTheme,
            } as React.ComponentProps<typeof AnswerHighlight>)}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_agent_steps') {
      const stepsStr = Array.isArray(scene.listItems) && scene.listItems.length > 0
        ? scene.listItems.map((it) => (typeof it === 'string' ? it : String((it as { title?: string })?.title || ''))).join('\n')
        : scene.heading || 'Step 1\nStep 2\nStep 3';
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <AgentSteps steps={stepsStr} mode={snapMode} theme={snapTheme} />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'snap_count_grid') {
      return (
        <SnapCnUIProvider theme={snapTheme} mode={snapMode}>
          <CountGrid
            noun={scene.statLabel || scene.heading || 'Items'}
            to={String(Number(String(scene.statValue || '100').replace(/[^0-9]/g, '')) || 100)}
            mode={snapMode}
            theme={snapTheme}
          />
        </SnapCnUIProvider>
      );
    }

    if (layout === 'terminal_simulator') {
      const cmds = Array.isArray(scene.listItems) && scene.listItems.length > 0
        ? scene.listItems.map((it) => (typeof it === 'string' ? it : String((it as { title?: string })?.title || '')))
        : [scene.heading || 'echo "Ready"', scene.supportingText || '✓ Pipeline verified'].filter(Boolean);
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <TerminalSimulator commands={cmds} accentColor={palette.accent || '#10B981'} sceneFrame={framesSinceSceneStart} />
        </div>
      );
    }

    if (layout === 'browser_window') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <BrowserWindowFrame
            headline={scene.heading || 'Key Highlight'}
            subtext={scene.supportingText}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'line_chart_animated') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <AnimatedLineChart
            label={scene.heading || 'Trend'}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'progress_ring_kpi' && scene.chartValuePercent != null) {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ProgressRingKPI
            percent={Number(scene.chartValuePercent)}
            label={scene.heading || scene.statLabel || ''}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'soft_blur_reveal') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <SoftBlurReveal
            text={scene.heading || scene.narrationSegment?.text || ''}
            fontFamily={headingFont}
            color={palette.textPrimary}
            sceneFrame={framesSinceSceneStart}
          />
        </div>
      );
    }

    if (layout === 'spinning_text_wheel') {
      const wheelItems =
        Array.isArray(scene.listItems) && scene.listItems.length >= 2
          ? scene.listItems.map((it) => (typeof it === 'string' ? it : String((it as { title?: string })?.title || '')))
          : [scene.heading || 'Focus', ...(scene.highlightedWords || []), 'Clarity', 'Speed', 'Craft'].filter(Boolean);
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '20px',
          }}
        >
          <SpinningTextWheel
            items={wheelItems}
            accentColor={palette.accent || '#EA580C'}
            textColor={palette.textPrimary}
            fontFamily={headingFont}
            fontSize={68}
            width={960}
            height={240}
            sceneFrame={framesSinceSceneStart}
          />
          {scene.supportingText && (
            <div
              style={{
                fontFamily: typographyFont,
                fontSize: '28px',
                color: palette.textSecondary,
                textAlign: 'center',
                maxWidth: '72%',
              }}
            >
              {scene.supportingText}
            </div>
          )}
        </div>
      );
    }

    if (layout === 'news_article_highlight') {
      return (
        <NewsArticleHighlight
          category={scene.categoryPill || 'EDITORIAL BRIEF'}
          headline={scene.heading || scene.narrationSegment?.text || 'Key Story'}
          summary={scene.supportingText}
          highlightedWords={scene.highlightedWords}
          accentColor={palette.accent || '#A0432D'}
          highlightColor={palette.highlightBg || 'rgba(255, 224, 76, 0.62)'}
          headingFont={headingFont}
          isDark={palette.isDark}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'watercolor_map') {
      const mapCfg = (scene as {
        mapFlyover?: {
          origin?: [number, number];
          destination?: [number, number];
          originLabel?: string;
          destinationLabel?: string;
        };
      })?.mapFlyover;
      return (
        <WatercolorMap
          origin={mapCfg?.origin}
          destination={mapCfg?.destination}
          originLabel={mapCfg?.originLabel || scene.heading || 'Origin'}
          destinationLabel={mapCfg?.destinationLabel || scene.supportingText || 'Destination'}
          routeColor={palette.accent || '#EA580C'}
          sceneFrame={framesSinceSceneStart}
        />
      );
    }

    if (layout === 'rotating_globe') {
      const globeCfg = (scene as {
        globeConfig?: { speed?: number; initialLongitude?: number; shadingIntensity?: number };
      })?.globeConfig;
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '24px',
          }}
        >
          <RotatingGlobe
            speed={globeCfg?.speed ?? 1}
            initialLongitude={globeCfg?.initialLongitude ?? -20}
            shadingIntensity={globeCfg?.shadingIntensity ?? 0.75}
            accentColor={palette.accent || '#EA580C'}
            isDark={palette.isDark}
            size={520}
            sceneFrame={framesSinceSceneStart}
          />
          {scene.heading && (
            <div
              style={{
                fontFamily: headingFont,
                fontSize: '54px',
                fontWeight: 800,
                color: palette.textPrimary,
                textAlign: 'center',
                maxWidth: '80%',
              }}
            >
              {scene.heading}
            </div>
          )}
        </div>
      );
    }

    if (layout === 'map_flyover') {
      return (
        <MapFlyoverScene
          heading={scene.heading || (scene as any).title || 'Route Flyover'}
          originLabel={(scene as any).originLabel || 'Origin'}
          destinationLabel={(scene as any).destinationLabel || 'Destination'}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }
    if (layout === 'kinetic_kit') {
      if (resolvedAssetUrl) {
        return (
          <CardConceptScene
            scene={scene}
            mediaUrl={resolvedAssetUrl}
            headingFont={headingFont}
            bodyFont={typographyFont}
            sceneFrame={framesSinceSceneStart}
            palette={palette}
          />
        );
      }
      return (
        <KineticKitScene
          heading={scene.heading || (scene as any).title || ''}
          supportingText={scene.supportingText || scene.narrationSegment?.text}
          badgeText={(scene as any).keyTakeaway ? 'KEY INSIGHT' : 'HIGHLIGHT'}
          metricValue={(scene as any).statValue || ''}
          accentColor={(scene as any).accentColor || palette.accent}
          headingFont={headingFont}
          typographyFont={typographyFont}
          palette={palette}
        />
      );
    }

    if (layout === 'split_screen' || (layout as string) === 'side_by_side' || (layout as string) === 'splitImageText') {
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    const visualApproach = (scene as { visualApproach?: string }).visualApproach;
    if ((layout === 'full_bleed_visual' || visualApproach === 'cinematic_broll') && Boolean(resolvedAssetUrl)) {
      return (
        <FullBleedVisualScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (layout === 'stat_card' || (layout as string) === 'stat' || stype === 'example_stat') {
      const statSec = (scene as { elementTimings?: { statAppearSec?: number } }).elementTimings?.statAppearSec;
      const startSec = scene.narrationSegment?.startSeconds ?? 0;
      const statSyncFrame =
        typeof statSec === 'number'
          ? Math.max(0, framesSinceSceneStart - Math.max(0, Math.round((statSec - startSec - 0.1) * fps)))
          : framesSinceSceneStart;
      return (
        <StatScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={statSyncFrame}
          palette={palette}
        />
      );
    }
    if (layout === 'screenshot_highlight' || (layout as string) === 'web_mockup') {
      return (
        <FullBleedVisualScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (layout === 'comparison') {
      return <ComparisonScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }

    if (layout === 'quote') {
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <QuoteScene
            scene={scene}
            headingFont={headingFont}
            bodyFont={typographyFont}
            sceneFrame={framesSinceSceneStart}
            palette={palette}
          />
        </div>
      );
    }
    if (layout === 'ecosystem' || layout === 'framework') {
      return <EcosystemScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    const isRoadmapContext =
      layout === 'roadmap' ||
      layout === 'timeline' ||
      /roadmap|milestone|step by step|stage|timeline|fastest way|progression|career path/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isRoadmapContext) {
      return <RoadmapScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }

    const isProcessStepsContext =
      layout === 'horizontal_process' ||
      layout === 'process_steps' ||
      layout === '5_step_process' ||
      layout === 'numbered_steps' ||
      /5 step|5-step|five step|process|step 1|steps to|strategy steps|simple steps|how to start|turn your idea/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isProcessStepsContext) {
      return (
        <HorizontalProcessStepsScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    const isGenericLayout =
      layout === 'card_concept' ||
      layout === 'supporting_note' ||
      layout === 'image_text' ||
      (layout as string) === 'text_card';
    const sceneContextText = `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`;

    const isWorkflowContext =
      layout === 'workflow' ||
      (isGenericLayout &&
        /\b(workflow|ai employee|voice agent|automation|pipeline|inbound|call agent|phone agent|booking agent)\b/i.test(
          sceneContextText
        ));
    if (isWorkflowContext) {
      return <WorkflowScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    const isGoalTargetContext =
      layout === 'goal_target' ||
      (isGenericLayout &&
        /\b(salary|emergency fund|lakh|crore|50\/30\/20|allocation|sip|savings rate|target fund|monthly expenses)\b/i.test(
          sceneContextText
        ));
    if (isGoalTargetContext) {
      return <GoalTargetScene scene={scene} headingFont={headingFont} bodyFont={typographyFont} sceneFrame={framesSinceSceneStart} palette={palette} />;
    }
    const isCalendarContext =
      layout === 'calendar_grid' ||
      layout === 'calendar' ||
      layout === 'time_block' ||
      (isGenericLayout &&
        /\b(calendar|schedule|time block|time-block|weekly plan|daily plan)\b/i.test(
          sceneContextText
        ));
    if (isCalendarContext) {
      return (
        <CalendarGridScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    const isPromptContext =
      layout === 'prompt_window' ||
      layout === 'code_prompt' ||
      layout === 'ai_prompt' ||
      (isGenericLayout &&
        /\b(prompt|chatgpt|claude|llm|socratic tutor|terminal|query template)\b/i.test(
          sceneContextText
        ));
    if (isPromptContext) {
      return (
        <PromptWindowScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    const isMilestoneLadderContext =
      layout === 'milestone_ladder' ||
      layout === 'milestone' ||
      /ladder|milestone|staircase|progression|mission 1|mission 2|mission 3|1k ladder/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isMilestoneLadderContext) {
      return (
        <MilestoneLadderScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    const isScriptBubbleContext =
      layout === 'script_bubble' ||
      /outreach script|text message|script template|message bubble|dm script/i.test(
        `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`
      );
    if (isScriptBubbleContext) {
      return (
        <ScriptBubbleScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (layout === 'checklist' || (layout as string) === 'iconList' || scene.typographyTreatment === 'list' || (scene.listItems && scene.listItems.length >= 2)) {
      return (
        <ListScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }
    if (stype === 'next_point') {
      return (
        <ConclusionScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (layout === 'big_typography' || layout === 'bold_headline' || layout === 'headline' || layout === 'fullscreen_statement') {
      if (resolvedAssetUrl) {
        return (
          <CardConceptScene
            scene={scene}
            mediaUrl={resolvedAssetUrl}
            headingFont={headingFont}
            bodyFont={typographyFont}
            sceneFrame={framesSinceSceneStart}
            palette={palette}
          />
        );
      }
      return (
        <TypographyScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if ((layout as string) === 'image_text' && resolvedAssetUrl) {
      return (
        <SplitScreenLayout
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    if (resolvedAssetUrl) {
      return (
        <FullBleedVisualScene
          scene={scene}
          mediaUrl={resolvedAssetUrl}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // Default Flagship 16:9 Explanatory Visual Fallback (2026 Engine):
    // Prioritize high-end CardConceptScene or ListScene (never default to stickman drawing!)
    if (scene.listItems && scene.listItems.length >= 2) {
      return (
        <ListScene
          scene={scene}
          headingFont={headingFont}
          bodyFont={typographyFont}
          sceneFrame={framesSinceSceneStart}
          palette={palette}
        />
      );
    }

    // Log unsupported layoutType once per scene/layout so silent TypographyScene fallbacks are visible
    const warnKey = `${scene.sceneNumber || 0}:${rawLayout}`;
    if (!loggedUnsupportedLayouts.has(warnKey)) {
      loggedUnsupportedLayouts.add(warnKey);
      console.warn('[FACELESS_SCENE_FALLBACK_TO_TYPOGRAPHY]', {
        sceneNumber: scene.sceneNumber || 0,
        rawLayout,
        normalizedLayout: layout,
        hasAsset: Boolean(resolvedAssetUrl),
      });
    }

    // No matching visual asset -> fall back cleanly to editorial text (TypographyScene)
    return (
      <TypographyScene
        scene={scene}
        headingFont={headingFont}
        bodyFont={typographyFont}
        sceneFrame={framesSinceSceneStart}
        palette={palette}
      />
    );
  };

  const sceneAccent = palette.accent || '#EA580C';
  const arrowDrawProgress = lerp(currentFramesSinceSceneStart, [4, 22], [120, 0], {
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.easeOutExpo,
  });
  const stickerScale = springMotion({
    frame: Math.max(0, currentFramesSinceSceneStart - 4),
    fps,
    config: { damping: 12, mass: 0.7, stiffness: 190 },
  });
  const buildSceneNode = (
    targetScene: SceneBlueprintItem | undefined,
    targetIdx: number,
    localFrame: number,
    _targetDurationFrames: number,
    showAnnotations: boolean,
    _isIncomingTransition = false
  ) => {
    if (!targetScene) return null;
    const allowFloatingStickers =
      (targetScene as { graphicZonePlan?: { allowFloatingStickers?: boolean } })
        ?.graphicZonePlan?.allowFloatingStickers !== false;
    const targetStickerId = allowFloatingStickers
      ? ((targetScene as any)?.conceptSticker as string | undefined)
      : undefined;
    const targetHasArrow = allowFloatingStickers && Boolean((targetScene as any)?.highlightArrow);
    const targetIconKeyword =
      targetStickerId && targetStickerId !== 'none'
        ? (ICON_KEYWORD_MAP[targetStickerId] || targetStickerId)
        : undefined;
    const targetBroll = resolveSceneBrollUrl(brollUrls, targetScene, targetIdx);

    const needsStageScale = width !== 1920 || height !== 1080;
    const stageScaleX = width / 1920;
    const stageScaleY = height / 1080;
    const stageScale = Math.min(stageScaleX, stageScaleY);

    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <div
          style={
            needsStageScale
              ? {
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  width: 1920,
                  height: 1080,
                  transform: `translate(-50%, -50%) scale(${stageScale})`,
                  transformOrigin: 'center center',
                }
              : { position: 'absolute', inset: 0 }
          }
        >
          {SceneGenerator(targetScene, localFrame, targetBroll)}
        </div>
        {showAnnotations && targetHasArrow && (
          <svg
            width="110"
            height="90"
            viewBox="0 0 110 90"
            fill="none"
            style={{
              position: 'absolute',
              top: '112px',
              right: '128px',
              zIndex: 24,
              pointerEvents: 'none',
            }}
          >
            <path
              d="M12 14 C 48 12, 76 34, 84 72"
              stroke={sceneAccent}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray="120"
              strokeDashoffset={arrowDrawProgress}
            />
            <path
              d="M68 62 L84 74 L94 56"
              stroke={sceneAccent}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={currentFramesSinceSceneStart > 16 ? 1 : 0}
            />
          </svg>
        )}
        {showAnnotations && targetIconKeyword && (
          <div
            style={{
              position: 'absolute',
              top: '84px',
              right: '128px',
              zIndex: 24,
              width: '84px',
              height: '84px',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: palette.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)',
              border: `2px solid ${sceneAccent}`,
              boxShadow: '0 10px 28px rgba(0, 0, 0, 0.14)',
              transform: `scale(${stickerScale})`,
              pointerEvents: 'none',
            }}
          >
            <VectorDrawingIcon
              keyword={targetIconKeyword}
              size={46}
              color={sceneAccent}
              strokeWidth={2.2}
              animated={true}
              drawDurationFrames={15}
              frameOverride={localFrame}
              theme={palette.isDark ? 'dark' : 'light'}
            />
          </div>
        )}
      </div>
    );
  };

  const incomingNode = buildSceneNode(
    currentScene,
    currentSceneIdx,
    currentFramesSinceSceneStart,
    sceneTotalFrames,
    true,
    currentSceneIdx > 0
  );

  const prevTiming =
    previousScene && prevSceneIdx >= 0
      ? getSceneTiming(previousScene, prevSceneIdx, fps, sceneBlueprint.length, durationSeconds)
      : null;
  const outgoingLocalFrame = prevTiming ? Math.max(0, frame - prevTiming.startFrame) : 0;
  const outgoingNode =
    showOutgoingTransition && previousScene && prevTiming
      ? buildSceneNode(previousScene, prevSceneIdx, outgoingLocalFrame, prevTiming.totalFrames, false)
      : null;

  const sceneStage = (
    <>
      {outgoingNode && prevTiming && (
        <FrameSequence
          key={`seq-out-${previousScene?.sceneNumber || prevSceneIdx}`}
          from={prevTiming.startFrame}
          durationInFrames={Math.max(1, (activeTiming.startFrame + transitionOverlapFrames) - prevTiming.startFrame)}
          layout="none"
        >
          <div
            key={`scene-outgoing-${previousScene?.sceneNumber || prevSceneIdx}`}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 14,
              pointerEvents: 'none',
              boxSizing: 'border-box',
              ...captionSafeZoneStyle,
              ...transitionPair.outgoing,
            }}
          >
            {outgoingNode}
          </div>
        </FrameSequence>
      )}
      <FrameSequence
        key={`seq-in-${currentScene?.sceneNumber || currentSceneIdx}`}
        from={activeTiming.startFrame}
        durationInFrames={Math.max(sceneTotalFrames, currentFramesSinceSceneStart + 1)}
        layout="none"
      >
        <div
          key={`scene-wrap-${currentScene?.sceneNumber || currentSceneIdx}`}
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 15,
            boxSizing: 'border-box',
            ...captionSafeZoneStyle,
            ...transitionPair.incoming,
          }}
        >
          {incomingNode}
        </div>
      </FrameSequence>
    </>
  );

  const isGlobe = (s: { layoutType?: string } | undefined) => {
    const norm = String(s?.layoutType || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
    return norm === 'three_globe' || norm === 'threeglobe' || norm === 'globe' || norm === 'globe3d';
  };
  const globeScene = isGlobe(currentScene)
    ? currentScene
    : sceneBlueprint.find((s) => isGlobe(s));
  const isGlobeActive = isGlobe(currentScene);

  return (
    <>
      {cameraConfig ? <VirtualCameraLayer config={cameraConfig}>{sceneStage}</VirtualCameraLayer> : sceneStage}
      {globeScene && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: isGlobeActive ? 12 : -1,
            opacity: isGlobeActive ? 1 : 0,
            visibility: isGlobeActive ? 'visible' : 'hidden',
            pointerEvents: 'none',
          }}
        >
          <ThreeGlobeScene
            heading={globeScene.heading || (globeScene as any).title || ''}
            supportingText={globeScene.supportingText || globeScene.narrationSegment?.text}
            statLabel={(globeScene as any).statLabel || ''}
            statValue={(globeScene as any).statValue || (globeScene as any).keyTakeaway || ''}
            accentColor={(globeScene as any).accentColor || palette.accent}
            headingFont={headingFont}
            typographyFont={typographyFont}
            sceneFrame={isGlobeActive ? currentFramesSinceSceneStart : 0}
            palette={palette}
          />
        </div>
      )}
    </>
  );
};
