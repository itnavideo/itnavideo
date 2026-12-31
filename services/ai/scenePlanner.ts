/**
 * VideoPlanner — Single Unified Main Planner
 */
export * from './video-planner/videoTypesPlanner';
export * from './video-planner/visualPlanner';

import { z } from 'zod';
import { searchApprovedIcons } from '@/lib/icons/iconRegistry';
import { searchTransparentPngCatalog } from '@/services/ai/whiteboard2dCatalog';
import { extractTranscriptSignals } from './transcriptIntelligence';
import {
  searchS3AssetCatalog,
  formatAssetCatalogForPrompt,
  getCatalogAssetById,
  type S3CatalogAsset,
} from '@/services/ai/assetCatalogMatcher';
import { deriveSceneComposition } from '@/services/ai/compositionDeriver';
import {
  NarrativeSceneType,
  VisualLayoutType,
  MotionAnimationPreset,
  SceneBlueprintItem,
  FullVideoSceneBlueprint,
} from './sceneBlueprintTypes';
import { planVisualAssetsForSentence, generateCleanConceptHeading, generateCleanTakeaway } from './assetPlanner';
import {
  analyzeTypographyContent,
} from '../typography/responsiveLayoutEngine';
import {
  buildDeterministicSentenceTimeline,
} from './sentenceTimelineBuilder';
import { matchComponentForScene } from './componentMatcher';
import { getGroqApiKeys, fetchGroqWithFailover } from './groqKeyPool';
import { callVertexGemini } from '@/services/ai/googleCloudService';
import { getBackgroundPalette } from '@/video-components/backgrounds/BackgroundCatalog';
import {
  CANONICAL_ENABLED_LAYOUTS,
  LAYOUT_CATALOG,
  resolveCanonicalLayoutId,
  type LayoutPurposeGroup,
} from './layoutCatalog';
import { toDisplayText, toDisplayTextArray, stripLeadingStepLabel } from '@/lib/utils/toDisplayText';
import { runBlueprintTextQaGate } from './textQaGate';
import { CREATOR_STYLE_FOLDERS } from '@/video-components/creators';
import { hasHindiUrduScript, hasRomanHinglish } from './hinglishTranscript';

export type TranscriptChunk = {
  text: string;
  start: number;
  end: number;
  words?: Array<{ word: string; start: number; end: number }>;
};

export type ScenePlannerOptions = {
  title?: string;
  fontFamily?: string;
  accentFont?: string;
  headingFont?: string;
  bodyFont?: string;
  backgroundTheme?: string;
  aspectRatio?: '16:9' | '9:16';
  videoType?: 'facelessVideo' | 'facelessShorts';
  creatorStyle?: string;
  englishSemanticTranscript?: string;
  assetMode?: 'library' | 'upload' | 'mix';
};

const OPENER_LAYOUT_POOL: VisualLayoutType[] = [
  'hook',
  'big_typography',
  'stat_card',
  'story_character_desk',
  'three_globe',
  'chapter_title',
];

const CLOSER_LAYOUT_POOL: VisualLayoutType[] = [
  'creator_celebration',
  'big_typography',
  'quote',
  'before_after_transformation',
  'goal_target',
];

const STRUCTURED_LAYOUT_SET = new Set<VisualLayoutType>([
  'stat_card',
  'data_visualization',
  'donut_breakdown',
  'scorecard_dashboard',
  'goal_target',
  'comparison',
  'before_after_transformation',
  'horizontal_process',
  'milestone_ladder',
  'curved_roadmap',
  'calendar_grid',
  'numbered_steps',
  'ecosystem',
  'circular_org_chart',
  'horizontal_shelves',
  'product_mockup_flow',
  'code_diff',
  'library_overlay',
]);

const MOTION_ANIMATION_PRESETS: MotionAnimationPreset[] = [
  'slow_zoom_in',
  'slow_zoom_out',
  'pan_right',
  'scale_pop',
  'number_count_up',
  'pop_in',
  'slide',
  'fade',
  'spring',
];

export function normalizeAnimationPreset(raw?: string): MotionAnimationPreset {
  const norm = String(raw || '').toLowerCase().trim().replace(/[\s-]+/g, '_');
  if ((MOTION_ANIMATION_PRESETS as string[]).includes(norm)) {
    return norm as MotionAnimationPreset;
  }
  if (norm.includes('zoom_in') || norm === 'ken_burns') return 'slow_zoom_in';
  if (norm.includes('zoom_out')) return 'slow_zoom_out';
  if (norm.includes('pan')) return 'pan_right';
  if (norm.includes('count')) return 'number_count_up';
  if (norm.includes('scale') || norm.includes('pulse')) return 'scale_pop';
  if (norm.includes('bounce') || norm.includes('elastic')) return 'spring';
  if (norm.includes('slide') || norm.includes('wipe')) return 'slide';
  if (norm.includes('fade') || norm.includes('dissolve')) return 'fade';
  if (norm.includes('pop')) return 'pop_in';
  return 'slow_zoom_in';
}

export function hasRequiredFieldsForLayout(
  scene: Partial<SceneBlueprintItem>,
  layoutId: string
): boolean {
  const entry = LAYOUT_CATALOG.find((l) => l.id === layoutId);
  if (!entry || entry.status !== 'enabled') return false;
  for (const field of entry.requiredFields) {
    if (field === 'heading' && !String(scene.heading || '').trim()) return false;
    if (field === 'supportingText' && !String(scene.supportingText || '').trim()) return false;
    if (field === 'highlightedWords' && (!Array.isArray(scene.highlightedWords) || scene.highlightedWords.length === 0)) return false;
    if (field === 'statValue' && !String(scene.statValue || '').trim()) return false;
    if (field === 'statLabel' && !String(scene.statLabel || '').trim()) return false;
    if (field === 'quoteAuthor' && !String(scene.quoteAuthor || '').trim()) return false;
    if (field === 'comparisonItems.left' && !String(scene.comparisonItems?.left || '').trim()) return false;
    if (field === 'comparisonItems.right' && !String(scene.comparisonItems?.right || '').trim()) return false;
    if (field === 'timelineSteps' && (!Array.isArray(scene.timelineSteps) || scene.timelineSteps.length < 2)) return false;
    if (field === 'listItems' && (!Array.isArray(scene.listItems) || scene.listItems.length < 2)) return false;
    if (field === 'chartItems' && (!Array.isArray(scene.chartItems) || scene.chartItems.length < 2 || !scene.chartItems.every((c) => c.value > 0))) return false;
    if (field === 'donutSlices' && (!Array.isArray(scene.donutSlices) || scene.donutSlices.length < 2 || !scene.donutSlices.every((s) => s.value > 0))) return false;
    if (field === 'chatMessages' && (!Array.isArray(scene.chatMessages) || scene.chatMessages.length < 2)) return false;
    if (field === 'searchQuery' && !String(scene.searchQuery || scene.heading || '').trim()) return false;
    if (field === 'bodyText' && !String(scene.bodyText || '').trim()) return false;
    if (field === 'assetUrl' && !String(scene.assetUrl || scene.assignedAssetId || '').trim()) return false;
    if (field === 'brollUrl' && !String(scene.brollUrl || scene.assetUrl || '').trim()) return false;
    if (field === 'overlayComponent.componentId' && !scene.overlayComponent?.componentId) return false;
  }
  return true;
}

function formatLayoutCatalogByPurpose(): string {
  const groups = new Map<LayoutPurposeGroup, typeof CANONICAL_ENABLED_LAYOUTS>();
  for (const entry of CANONICAL_ENABLED_LAYOUTS) {
    const arr = groups.get(entry.purposeGroup) || [];
    arr.push(entry);
    groups.set(entry.purposeGroup, arr);
  }
  const lines: string[] = [];
  for (const [group, entries] of groups.entries()) {
    lines.push(`[${group.toUpperCase()}]`);
    for (const e of entries) {
      lines.push(`- "${e.id}": ${e.purpose} (needs: ${e.requiredFields.join(', ')})`);
    }
  }
  return lines.join('\n');
}

export const ALL_VISUAL_LAYOUTS: VisualLayoutType[] = [
  'full_bleed_visual',
  'chapter_title',
  'card_concept',
  'big_typography',
  'stat_card',
  'split_screen',
  'image_text',
  'screenshot_highlight',
  'comparison',
  'timeline',
  'checklist',
  'quote',
  'numbered_point',
  'fullscreen_statement',
  'data_visualization',
  'donut_breakdown',
  'sticky_note',
  'numbered_steps',
  'social_post',
  'chat_dialogue',
  'vector_concept',
  'drawing_story',
  'search_discovery',
  'broll_overlay',
  'prompt_window',
  'calendar_grid',
  'milestone_ladder',
  'script_bubble',
  'roadmap',
  'vertical_roadmap',
  'horizontal_process',
  'process_steps',
  'workflow',
  'goal_target',
  'ecosystem',
  'vs_battle',
  'metric_pill',
  'newspaper_headline',
  'stamp_badge',
  'supporting_note',
  'story_character_desk',
  'product_mockup_flow',
  'before_after_transformation',
  'creator_celebration',
  'curved_roadmap',
  'circular_org_chart',
  'horizontal_shelves',
  'scorecard_dashboard',
  'table_of_contents',
  'mission_vision',
  'medical_infographic',
  'rough_notation',
  'lottie_motion',
  'code_diff',
  'three_globe',
  'map_flyover',
  'kinetic_kit',
  'hook',
];

export function normalizeVisualLayout(input?: string): VisualLayoutType {
  if (!input) return 'card_concept';
  const clean = input.trim();
  const norm = clean.toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Direct Canonical PascalCase (01_LAYOUT_CATALOG.md)
  if (norm.includes('curvedroadmap') || norm === 'curvedroadmap') return 'curved_roadmap';
  if (norm.includes('orgchart') || norm.includes('circularorg') || norm === 'circularorgchart') return 'circular_org_chart';
  if (norm.includes('horizontalshelves') || norm.includes('shelves') || norm.includes('tierstack') || norm === 'horizontalshelves') return 'horizontal_shelves';
  if (norm.includes('scorecard') || norm.includes('kpidashboard') || norm === 'scorecarddashboard') return 'scorecard_dashboard';
  if (norm.includes('tableofcontent') || norm.includes('agenda') || norm === 'tableofcontents') return 'table_of_contents';
  if (norm.includes('missionvision') || norm.includes('visionmission') || norm === 'missionvision') return 'mission_vision';
  if (norm.includes('medical') || norm.includes('clinical') || norm.includes('clinicalvitals') || norm === 'medicalinfographic') return 'medical_infographic';
  if (norm.includes('roughnotation') || norm.includes('handdrawn') || norm === 'rough') return 'rough_notation';
  if (norm.includes('lottiemotion') || norm === 'lottie') return 'lottie_motion';
  if (norm.includes('codediff') || norm.includes('codeupgrade') || norm === 'diff') return 'code_diff';
  if (norm.includes('threeglobe') || norm.includes('globe3d') || norm === 'globe') return 'three_globe';
  if (norm.includes('mapflyover') || norm.includes('routemap') || norm === 'flyover') return 'map_flyover';
  if (norm.includes('kinetickit') || norm.includes('kineticword') || norm === 'kinetic') return 'kinetic_kit';
  if (norm.includes('statscene') || norm === 'stat' || norm === 'statcard' || norm === 'metricpill' || norm === 'metricstat') return 'stat_card';
  if (norm.includes('comparisonscene') || norm === 'comparison' || norm === 'vsbattle' || norm === 'battlecard' || norm === 'vs') return 'comparison';
  if (norm.includes('horizontalprocess') || norm.includes('processsteps') || norm === '5stepprocess' || norm === 'steps' || norm === 'numberedsteps') return 'horizontal_process';
  if (norm.includes('workflowscene') || norm === 'workflow' || norm === 'pipeline' || norm === 'automation' || norm === 'productmockupflow') return 'workflow';
  if (norm.includes('roadmapscene') || norm === 'roadmap' || norm === 'timeline' || norm === 'milestoneladder') return 'roadmap';
  if (norm.includes('cardconceptscene') || norm === 'cardconcept' || norm === 'cardiconkeyword' || norm === 'card') return 'card_concept';
  if (norm.includes('listscene') || norm === 'checklist' || norm === 'iconlist' || norm === 'list') return 'checklist';
  if (norm.includes('chartscene') || norm === 'datavisualization' || norm === 'chart' || norm === 'diagram') return 'data_visualization';
  if (norm.includes('hooktypographyscene') || norm === 'hookscene' || norm === 'hook') return 'hook';
  if (norm.includes('quotescene') || norm === 'quote') return 'quote';
  if (norm.includes('chaptertitlescene') || norm === 'chaptertitle' || norm === 'chapter') return 'chapter_title';
  if (norm.includes('drawingstoryscene') || norm === 'drawingstory' || norm === 'sketchstory') return 'drawing_story';
  if (norm.includes('definitionscene') || norm === 'definition' || norm === 'supportingnote' || norm === 'notecard') return 'supporting_note';
  if (norm.includes('outroscene') || norm === 'outro' || norm === 'conclusion' || norm === 'creatorcelebration') return 'creator_celebration';
  if (norm.includes('typographyscene') || norm === 'bigtypography' || norm === 'fullscreenstatement') return 'big_typography';
  if (norm.includes('uimockup') || norm === 'screenshothighlight' || norm === 'webmockup') return 'screenshot_highlight';
  if (norm.includes('beforeafter') || norm === 'transformation') return 'before_after_transformation';
  if (norm.includes('donubreakdown') || norm.includes('donut')) return 'donut_breakdown';
  if (norm.includes('goaltarget') || norm === 'allocation') return 'goal_target';
  if (norm.includes('calendargrid') || norm === 'calendar') return 'calendar_grid';
  if (norm.includes('promptwindow') || norm === 'prompt') return 'prompt_window';

  switch (clean) {
    case 'hook':
      return 'hook';
    case 'fullImage':
    case 'fullClip':
    case 'full_bleed_visual':
      return 'full_bleed_visual';
    case 'broll_overlay':
      return 'broll_overlay';
    case 'fullscreen_statement':
      return 'fullscreen_statement';
    case 'splitImageText':
    case 'side_by_side':
    case 'split_screen':
      return 'split_screen';
    case 'image_text':
      return 'image_text';
    case 'cardIconKeyword':
    case 'card_concept':
      return 'card_concept';
    case 'sticky_note':
    case 'note':
    case 'memo':
      return 'sticky_note';
    case 'numbered_steps':
    case 'steps':
      return 'numbered_steps';
    case 'horizontal_process':
    case 'process_steps':
    case '5_step_process':
      return 'horizontal_process';
    case 'social_post':
    case 'tweet':
    case 'post_card':
      return 'social_post';
    case 'chat_dialogue':
    case 'chat':
    case 'dialogue':
    case 'conversation':
      return 'chat_dialogue';
    case 'vector_concept':
    case 'vector_drawing':
    case 'illustration':
      return 'vector_concept';
    case 'drawing_story':
    case 'sketch_story':
      return 'drawing_story';
    case 'search_discovery':
    case 'search_bar':
    case 'typing_search':
      return 'search_discovery';
    case 'donut_breakdown':
    case 'donut_chart':
    case 'pareto':
      return 'donut_breakdown';
    case 'bigKeyword':
    case 'big_typography':
      return 'big_typography';
    case 'quote':
      return 'quote';
    case 'iconList':
    case 'checklist':
      return 'checklist';
    case 'stat':
    case 'stat_card':
      return 'stat_card';
    case 'chart':
    case 'diagram':
    case 'data_visualization':
      return 'data_visualization';
    case 'comparison':
      return 'comparison';
    case 'timeline':
      return 'timeline';
    case 'roadmap':
      return 'roadmap';
    case 'chapterTitle':
    case 'chapter_title':
      return 'chapter_title';
    case 'screenshot_highlight':
    case 'web_mockup':
      return 'screenshot_highlight';
    case 'workflow':
    case 'pipeline':
    case 'automation':
      return 'workflow';
    case 'goal_target':
    case 'allocation':
    case 'salary_target':
      return 'goal_target';
    case 'ecosystem':
    case 'framework':
      return 'ecosystem';
    case 'prompt':
    case 'prompt_window':
    case 'code_prompt':
    case 'ai_prompt':
      return 'prompt_window';
    case 'calendar':
    case 'calendar_grid':
    case 'time_block':
    case 'schedule':
      return 'calendar_grid';
    case 'milestone':
    case 'milestone_ladder':
    case 'ladder':
    case 'staircase':
    case 'progression':
      return 'milestone_ladder';
    case 'script_bubble':
    case 'script':
    case 'message':
    case 'outreach':
      return 'script_bubble';
    case 'vs_battle':
    case 'comparison_battle':
    case 'battle_card':
    case 'vs':
      return 'vs_battle';
    case 'metric_pill':
    case 'growth_stat':
    case 'metric_stat':
      return 'metric_pill';
    case 'newspaper_headline':
    case 'breaking_news':
    case 'headline_card':
      return 'newspaper_headline';
    case 'stamp_badge':
    case 'verified_badge':
    case 'stamp':
      return 'stamp_badge';
    case 'supporting_note':
    case 'note_card':
    case 'editorial_note':
      return 'supporting_note';
    case 'vertical_roadmap':
      return 'vertical_roadmap';
    case 'story_character_desk':
    case 'character_desk':
      return 'story_character_desk';
    case 'product_mockup_flow':
    case 'interface_mockup':
      return 'product_mockup_flow';
    case 'before_after_transformation':
    case 'before_after':
    case 'transformation':
      return 'before_after_transformation';
    case 'creator_celebration':
    case 'celebration':
      return 'creator_celebration';
    case 'curved_roadmap':
      return 'curved_roadmap';
    case 'circular_org_chart':
      return 'circular_org_chart';
    case 'horizontal_shelves':
      return 'horizontal_shelves';
    case 'scorecard_dashboard':
      return 'scorecard_dashboard';
    case 'table_of_contents':
      return 'table_of_contents';
    case 'mission_vision':
      return 'mission_vision';
    case 'medical_infographic':
      return 'medical_infographic';
    default:
      return 'card_concept';
  }
}

// Common stop words to exclude when picking kinetic emphasis keywords
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'is', 'was', 'are', 'were', 'been', 'be', 'has', 'have', 'had', 'do', 'does', 'did',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
  'that', 'this', 'these', 'those', 'it', 'its', 'you', 'your', 'we', 'our', 'he',
  'his', 'she', 'her', 'they', 'their', 'them', 'who', 'which', 'what', 'where', 'when',
  'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'some', 'such',
  'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's', 't',
  // Hinglish common stop words
  'mein', 'ka', 'ki', 'ke', 'se', 'ko', 'par', 'aur', 'yeh', 'woh', 'hai', 'hain',
  'tha', 'the', 'thi', 'kar', 'raha', 'rahe', 'rahi', 'nahi', 'na', 'toh', 'bhi',
  'ab', 'jab', 'tab', 'kya', 'kyu', 'kaise', 'hum', 'aap', 'tum', 'unka', 'inka',
  'apna', 'apne', 'apni', 'hoga', 'hogi', 'hoge', 'karo', 'kare', 'karein'
]);

/**
 * Extracts 1-2 punchy kinetic keywords from a narration phrase for word emphasis
 */
export function extractKeywordEmphasis(text: string, count: number = 2): string[] {
  if (!text) return [];
  const rawWords = text
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}$%₹]/gu, '').trim())
    .filter(Boolean);

  if (rawWords.length === 0) return [];
  if (rawWords.length <= count) return rawWords;

  const candidates = rawWords.map((word) => {
    const lower = word.toLowerCase();
    let score = 0;
    if (STOP_WORDS.has(lower)) {
      score -= 100;
    }
    if (/[0-9$%₹]/.test(word)) score += 50;
    if (/^[A-Z][a-z]+/.test(word)) score += 20;
    score += Math.min(15, word.length * 2);

    return { word, score };
  });

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, count).map((c) => c.word);
}

const FALLBACK_VECTOR_DRAWING_ROTATION = [
  'dream_big_vision',
  'story_home_workspace',
  'character_journey_walking',
  'mindset_focus_lane',
  'concept_zero_to_one',
  'character_business_leader',
  'story_journey_road',
  'character_burning_passion',
  'business_target_bullseye',
  'character_thinking',
];

export function resolveVectorDrawingIdFromText(
  text: string,
  sceneIndex: number,
  explicitId?: string,
  prevDrawingId?: string
): string {
  if (explicitId && explicitId.trim() && explicitId !== prevDrawingId) {
    return explicitId.trim();
  }
  const rawText = (text || '').toLowerCase();
  let matched = '';
  if (/restaurant|kitchen|food|cooking|chef|dining|meal/i.test(rawText)) {
    matched = 'character_business_leader';
  } else if (/delivery|driver|drivers|scooter|fleet|courier/i.test(rawText)) {
    matched = 'story_journey_road';
  } else if (/website|app|online|channel|direct/i.test(rawText)) {
    matched = 'story_home_workspace';
  } else if (/zero|shunya|start|shuruat|kadam|first step|scratch|zero se|beginning/i.test(rawText)) {
    matched = 'concept_zero_to_one';
  } else if (/money|paisa|paise|rupee|capital|resource|fund|salary|investment|kharcha|wealth/i.test(rawText)) {
    matched = 'money_growth_coins';
  } else if (/passion|junoon|fire|drive|energy|grit|mehnat|hard work|consistency|aage badhte|moving forward/i.test(rawText)) {
    matched = 'character_burning_passion';
  } else if (/compare|comparison|tulna|focus|distraction|apni tulna|others|lane/i.test(rawText)) {
    matched = 'mindset_focus_lane';
  } else if (/dream|sapna|vision|bada|reach|summit|mountain|star|hope|ambition/i.test(rawText)) {
    matched = 'dream_big_vision';
  } else if (/struggle|burden|challenge|hardship|mushkil|obstacle|heavy|tough|effort|fail|failure|asafalta|bar bar/i.test(rawText)) {
    matched = 'character_struggling_burden';
  } else if (/village|cottage|roots|childhood|rural|basti|gao/i.test(rawText)) {
    matched = 'story_village_house';
  } else if (/city|skyline|building|corporate|downtown|shahar/i.test(rawText)) {
    matched = 'story_city_buildings';
  } else if (/road|highway|path|journey|future|rasta|safar|direction/i.test(rawText)) {
    matched = 'story_journey_road';
  } else if (/walk|traveler|moving|alone|stride|chalna|began|started|hustle/i.test(rawText)) {
    matched = 'character_journey_walking';
  } else if (/desk|laptop|study|late night|workspace|writing|code|skills|learning|seekhna/i.test(rawText)) {
    matched = 'story_home_workspace';
  } else if (/win|celebrat|success|victory|taraqqi|result|growth|achieve|safalta/i.test(rawText)) {
    matched = 'character_celebration';
  } else if (/doctor|medical|clinic|hospital|dawa|cure/i.test(rawText)) {
    matched = 'character_doctor';
  } else if (/business|founder|ceo|leader|pitch|deal|entrepreneur|company/i.test(rawText)) {
    matched = 'character_business_leader';
  } else if (/chart|profit|sales|revenue|scale|metric/i.test(rawText)) {
    matched = 'business_growth_chart';
  } else if (/target|goal|aim|mission|manzil/i.test(rawText)) {
    matched = 'business_target_bullseye';
  } else if (/deal|partner|agreement|trust|handshake/i.test(rawText)) {
    matched = 'business_handshake';
  }

  if (matched && matched !== prevDrawingId) {
    return matched;
  }

  // Rotate through diverse storytelling illustrations so the same character is never repeated back-to-back
  for (let offset = 0; offset < FALLBACK_VECTOR_DRAWING_ROTATION.length; offset++) {
    const candidate = FALLBACK_VECTOR_DRAWING_ROTATION[(sceneIndex + offset) % FALLBACK_VECTOR_DRAWING_ROTATION.length];
    if (candidate !== prevDrawingId) {
      return candidate;
    }
  }
  return 'dream_big_vision';
}

export function extractComparisonItemsFromText(
  text: string,
  heading?: string,
  supportingText?: string
): { left: string; right: string } | undefined {
  const source = (text || '').trim();

  // 1. "Instead of X, Y" pattern
  const insteadMatch = source.match(/^instead\s+of\s+(.+?),\s*(?:restaurants\s+can|businesses\s+can|you\s+can|we\s+can|they\s+can|simply)?\s*(.+)$/i);
  if (insteadMatch) {
    const leftText = insteadMatch[1].replace(/[.!?]+$/g, '').trim();
    const rightText = insteadMatch[2].replace(/[.!?]+$/g, '').trim();
    const leftTitle = deriveFactualHeadingFromSentence(leftText) || 'Traditional Method';
    const rightTitle = deriveFactualHeadingFromSentence(rightText) || 'Modern Approach';
    return {
      left: `${leftTitle} • ${leftText}`,
      right: `${rightTitle} • ${rightText}`,
    };
  }

  // 3. Explicit "X versus Y" / "X vs Y" / "rather than"
  const vsParts = source.split(/\b(?:versus|vs\.?|compared to|compared with|rather than)\b/i);
  if (vsParts.length >= 2 && vsParts[0].trim().length >= 3) {
    const left = deriveFactualHeadingFromSentence(vsParts[0]) || 'Option A';
    const right = deriveFactualHeadingFromSentence(vsParts.slice(1).join(' ')) || 'Option B';
    return { left, right };
  }

  const fromTo = source.match(/\bfrom\s+(.{2,45}?)\s+to\s+(.{2,45}?)(?=[.!?,;]|$)/i);
  if (fromTo) {
    return {
      left: deriveFactualHeadingFromSentence(fromTo[1]) || 'Before',
      right: deriveFactualHeadingFromSentence(fromTo[2]) || 'After',
    };
  }

  if (heading && supportingText && heading !== supportingText) {
    return {
      left: deriveFactualHeadingFromSentence(heading),
      right: deriveFactualHeadingFromSentence(supportingText),
    };
  }
  return undefined;
}

export function extractStructuredStepsFromText(text: string, fallbackHeading?: string): string[] {
  const source = (text || '').trim();
  if (!source) return [];

  // Try splitting on sequence markers (numeric or word-number steps) or sentence/clause boundaries
  const rawParts = source
    .split(/(?:\b(?:first|second|third|fourth|next|then|finally|step\s+(?:\d+|one|two|three|four|five|six))\b[:,.\-–—]*|[.!?;•]|,\s+(?=(?:and|then|next|step)\b)|\s+aur\s+|\s+phir\s+)/i)
    .map((p) => stripLeadingStepLabel(p).replace(/[.!?]+$/g, '').trim())
    .filter((p) => p.split(/\s+/).length >= 2);

  if (rawParts.length >= 2) {
    return rawParts.slice(0, 4).map((p) => {
      const cleanP = p.replace(/^(?:this means|means|which means|namely|such as|including)\s+/i, '').trim();
      const words = cleanP.split(/\s+/).slice(0, 7).join(' ');
      return words.charAt(0).toUpperCase() + words.slice(1);
    });
  }

  // Fallback: split sentence into 3 concise phrase beats
  const words = source.split(/\s+/).filter(Boolean);
  if (words.length >= 6) {
    const chunkSize = Math.ceil(words.length / 3);
    const chunks: string[] = [];
    for (let i = 0; i < words.length; i += chunkSize) {
      const slice = words.slice(i, i + chunkSize).join(' ').replace(/[.!?]+$/g, '');
      if (slice) chunks.push(slice.charAt(0).toUpperCase() + slice.slice(1));
    }
    if (chunks.length >= 2) return chunks.slice(0, 4);
  }

  return fallbackHeading ? [fallbackHeading, source] : [source];
}

export function deriveCategoryPillForScene(layoutType: VisualLayoutType, sceneType: NarrativeSceneType): string {
  switch (layoutType) {
    case 'hook':
      return 'CORE HOOK';
    case 'chapter_title':
      return 'NEW CHAPTER';
    case 'comparison':
    case 'vs_battle':
    case 'before_after_transformation':
      return 'HEAD TO HEAD';
    case 'stat_card':
    case 'metric_pill':
    case 'data_visualization':
    case 'donut_breakdown':
      return 'DATA INSIGHT';
    case 'roadmap':
    case 'vertical_roadmap':
    case 'horizontal_process':
    case 'process_steps':
    case 'numbered_steps':
    case 'milestone_ladder':
      return 'STEP BY STEP';
    case 'workflow':
    case 'product_mockup_flow':
      return 'SYSTEM FLOW';
    case 'checklist':
    case 'ecosystem':
      return 'KEY PILLARS';
    case 'quote':
      return 'MINDSET SHIFT';
    case 'goal_target':
      return 'TARGET PLAN';
    case 'curved_roadmap':
      return 'EXECUTION ROADMAP';
    case 'circular_org_chart':
      return 'ORGANIZATIONAL ORBIT';
    case 'horizontal_shelves':
      return 'ARCHITECTURE STACK';
    case 'scorecard_dashboard':
      return 'EXECUTIVE SCORECARD';
    case 'table_of_contents':
      return 'AGENDA ROADMAP';
    case 'mission_vision':
      return 'STRATEGIC COMPASS';
    case 'medical_infographic':
      return 'CLINICAL MONITOR';
    default:
      return sceneType === 'example_stat' ? 'REAL EXAMPLE' : 'KEY INSIGHT';
  }
}

/**
 * Derives the core communicative job ("Script ka Kaam") of a given segment.
 * Ensures every scene explains a deliberate rhetorical mental model.
 */
export function deriveRhetoricalPurpose(text: string, layout: VisualLayoutType, sceneNum: number): string {
  if (sceneNum === 1) return 'High-Impact Hook & Curiosity Trap';
  if (layout === 'comparison' || layout === 'vs_battle' || layout === 'before_after_transformation') {
    return 'Dichotomy / Contrasting Competing Paradigms';
  }
  if (layout === 'stat_card' || layout === 'scorecard_dashboard' || layout === 'data_visualization') {
    return 'Quantifiable Proof / Financial Impact Metric';
  }
  if (layout === 'horizontal_process' || layout === 'workflow' || layout === 'process_steps') {
    return 'Sequential Multi-Step Execution Pipeline';
  }
  if (layout === 'curved_roadmap' || layout === 'roadmap' || layout === 'vertical_roadmap') {
    return 'Long-Term Horizon / Multi-Phase Evolution';
  }
  if (layout === 'horizontal_shelves' || layout === 'circular_org_chart' || layout === 'ecosystem') {
    return 'Layered System Architecture / Hub Network';
  }
  if (layout === 'quote') {
    return 'Mindset Axiom / First-Principles Philosophy';
  }
  if (layout === 'checklist') {
    return 'Actionable Rule Checklist / Tactical Pillars';
  }
  if (layout === 'search_discovery' || layout === 'prompt_window') {
    return 'Root Cause Inquiry / Direct Search Exploration';
  }
  return 'Mental Model / Conceptual Framework Explanation';
}

// ── ZOD SCHEMAS FOR STRICT GEMINI BLUEPRINT VALIDATION ──
const NarrativeSceneTypeSchema = z.enum([
  'hook',
  'context',
  'main_point',
  'explanation',
  'example_stat',
  'emphasis',
  'transition',
  'next_point',
]);

export const VisualLayoutTypeSchema = z.enum([
  'full_bleed_visual',
  'chapter_title',
  'card_concept',
  'big_typography',
  'stat_card',
  'split_screen',
  'image_text',
  'screenshot_highlight',
  'comparison',
  'timeline',
  'checklist',
  'quote',
  'numbered_point',
  'fullscreen_statement',
  'data_visualization',
  'donut_breakdown',
  'sticky_note',
  'numbered_steps',
  'social_post',
  'chat_dialogue',
  'vector_concept',
  'drawing_story',
  'search_discovery',
  'broll_overlay',
  'prompt_window',
  'calendar_grid',
  'milestone_ladder',
  'script_bubble',
  'roadmap',
  'vertical_roadmap',
  'horizontal_process',
  'process_steps',
  'workflow',
  'goal_target',
  'ecosystem',
  'vs_battle',
  'metric_pill',
  'newspaper_headline',
  'stamp_badge',
  'supporting_note',
  'story_character_desk',
  'product_mockup_flow',
  'before_after_transformation',
  'creator_celebration',
  'curved_roadmap',
  'circular_org_chart',
  'horizontal_shelves',
  'scorecard_dashboard',
  'table_of_contents',
  'mission_vision',
  'medical_infographic',
  'library_overlay',
  'hook',
]);

const SceneBlueprintItemSchema = z.object({
  sceneNumber: z.number().int().positive().optional().default(1),
  sceneType: NarrativeSceneTypeSchema.optional().default('main_point'),
  layoutType: VisualLayoutTypeSchema.optional().default('vector_concept'),
  rhetoricalPurpose: z.string().optional(),
  duration: z.number().positive(),
  narrationSegment: z.object({
    text: z.string(),
    startSeconds: z.number(),
    endSeconds: z.number().optional(),
  }),
  heading: z.string().optional().default('KEY INSIGHT'),
  supportingText: z.string().optional().default(''),
  highlightedWords: z.array(z.string()).optional().default([]),
  visualAssetRequirement: z.string().optional().default(''),
  visualIntent: z.string().optional().default(''),
  englishMeaning: z.string().optional().default(''),
  brollSearchQuery: z.string().optional().default(''),
  background: z.string().optional().default('studio-white'),
  fontHierarchy: z
    .object({
      headingFont: z.string().optional().default('Montserrat'),
      bodyFont: z.string().optional().default('Montserrat'),
    })
    .optional()
    .default({ headingFont: 'Montserrat', bodyFont: 'Montserrat' }),
  animation: z.string().optional().default('slow_zoom_in'),
  variant: z.number().int().min(0).max(9).optional(),
  SFX: z.enum(['pop', 'woosh', 'whoosh', 'chime', 'rise', 'hit', 'ding', 'none']).optional().default('none'),
  transition: z.enum(['cut', 'dissolve', 'crossfade', 'zoom', 'wipe', 'slide', 'whip', 'fade_to_black']).optional().default('cut'),
  categoryPill: z.string().optional(),
  statValue: z.string().optional(),
  statLabel: z.string().optional(),
  statTrend: z.enum(['up', 'down', 'neutral']).optional(),
  quoteAuthor: z.string().optional(),
  comparisonItems: z.object({
    left: z.string(),
    right: z.string(),
  }).optional(),
  listItems: z.array(z.string()).optional(),
  timelineSteps: z.array(z.string()).optional(),
  checklistItems: z.array(z.string()).optional(),
  chartValuePercent: z.number().optional(),
  numberBadge: z.union([z.number(), z.string()]).optional(),

  // S3 Curated Asset Assignment Metadata (server-side enriched, not AI-generated)
  assignedAssetId: z.string().optional().default(''),
  assetUrl: z.string().optional().default(''),
  assetTitle: z.string().optional().default(''),
  assetStyle: z.string().optional().default(''),

  // Visual Graphics Metadata
  chartItems: z.array(z.object({
    label: z.string(),
    value: z.number(),
    formattedValue: z.string().optional(),
    color: z.string().optional(),
  })).optional(),
  donutSlices: z.array(z.object({
    label: z.string(),
    value: z.number(),
    color: z.string().optional(),
  })).optional(),
  chatMessages: z.array(z.object({
    sender: z.enum(['left', 'right']),
    text: z.string(),
  })).optional(),
  searchQuery: z.string().optional(),
  vectorDrawingId: z.string().optional(),

  // Autonomous Motion Graphic Library Component Overlay
  overlayComponent: z.object({
    componentId: z.string(),
    name: z.string().optional(),
    category: z.string().optional(),
    props: z.record(z.string(), z.any()).optional(),
    cinematic: z.boolean().optional(),
    scale: z.number().optional(),
    placement: z.enum(['center', 'lower-third', 'split-right', 'split-left']).optional(),
  }).optional(),
});

export const FullVideoBlueprintSchema = z.object({
  title: z.string().optional().default('Professional Faceless Video'),
  overallNarrativeMood: z.string().optional().default('High Engagement Dynamic Presentation'),
  totalDurationSeconds: z.number().positive().optional().default(60),
  totalScenes: z.number().int().positive().optional().default(1),
  scenes: z.array(SceneBlueprintItemSchema).min(1),
});

/**
 * Scene-by-Scene Blueprint Validator & Enricher:
 * - Preserves natural sentence-by-sentence scene boundaries (NO arbitrary 4s/7s mid-sentence chopping).
 * - Ensures every scene has complete structured data for its chosen layoutType.
 * - Prevents consecutive repetition of the exact same layout or vector illustration.
 */
export function enforceEditorialPacingRules(
  blueprint: FullVideoSceneBlueprint,
  options: ScenePlannerOptions = {}
): FullVideoSceneBlueprint {
  if (!blueprint || !Array.isArray(blueprint.scenes) || blueprint.scenes.length === 0) {
    return blueprint;
  }

  const processedScenes: SceneBlueprintItem[] = [];
  let prevDrawingId: string | undefined;
  let overlayAssignedCount = 0;
  const maxOverlayCount = Math.max(2, Math.ceil(blueprint.scenes.length * 0.22));

  for (let i = 0; i < blueprint.scenes.length; i++) {
    const scene = { ...blueprint.scenes[i] };
    const text = scene.narrationSegment?.text || '';
    const duration = Math.max(
      1,
      scene.duration ||
      (scene.narrationSegment?.endSeconds
        ? scene.narrationSegment.endSeconds - scene.narrationSegment.startSeconds
        : 4)
    );

    scene.sceneNumber = i + 1;
    scene.duration = Math.round(duration * 100) / 100;
    scene.layoutType = resolveCanonicalLayoutId(scene.layoutType || 'card_concept') as VisualLayoutType;

    // 1. Meaning-driven scene role & keyword emphasis (never force opener/closer templates over real narration)
    if (i === 0) {
      scene.sceneType = 'hook';
      if (!hasRequiredFieldsForLayout(scene, scene.layoutType)) {
        scene.layoutType = 'hook';
      }
      if (!scene.highlightedWords || scene.highlightedWords.length === 0) {
        scene.highlightedWords = extractKeywordEmphasis(text || scene.heading, 2);
      }
    } else if (i === blueprint.scenes.length - 1 && blueprint.scenes.length >= 3) {
      const isOutroSubscribe = /\b(subscribe|channel|follow|like this video|bell icon)\b/i.test(text);
      if (isOutroSubscribe) {
        scene.layoutType = 'creator_celebration';
      } else if (!hasRequiredFieldsForLayout(scene, scene.layoutType)) {
        scene.layoutType = 'card_concept';
      }
      scene.sceneType = 'next_point';
    } else if (!scene.highlightedWords || scene.highlightedWords.length === 0) {
      scene.highlightedWords = extractKeywordEmphasis(text || scene.heading, 2);
    }

    // 2. Anti-Repetition & Visual Rhythm:
    // - Never allow consecutive identical text/stat/card/diagram layouts.
    // - Allow image_text at most 2x in a row ONLY when both have real assets, flipping left-half/right-half.
    // - Never leave image_text or full_bleed_visual without a real assetUrl/assignedAssetId.
    if ((scene.layoutType === 'image_text' || scene.layoutType === 'full_bleed_visual') && !scene.assetUrl && !scene.assignedAssetId) {
      scene.layoutType = i % 2 === 0 ? 'card_concept' : 'drawing_story';
    }

    if (i >= 1) {
      const prev = processedScenes[i - 1];
      const prev2 = i >= 2 ? processedScenes[i - 2] : undefined;
      if (scene.layoutType === 'image_text' && prev?.layoutType === 'image_text') {
        if (prev2?.layoutType === 'image_text') {
          scene.layoutType = scene.assetUrl ? 'full_bleed_visual' : 'card_concept';
        } else {
          scene.imagePlacement = prev.imagePlacement === 'left-half' ? 'right-half' : 'left-half';
        }
      } else if (prev?.layoutType === scene.layoutType) {
        if (scene.assetUrl && scene.layoutType !== 'full_bleed_visual') {
          scene.layoutType = 'image_text';
          scene.imagePlacement = prev.imagePlacement === 'left-half' ? 'right-half' : 'left-half';
        } else {
          scene.layoutType = scene.layoutType === 'card_concept' ? 'drawing_story' : 'card_concept';
        }
      }
    }

    // 3. Validate Chart, Stat & Step/Infographic evidence — NEVER render empty or fake hardcoded data
    const hasRealStepsOrList =
      (Array.isArray(scene.timelineSteps) && scene.timelineSteps.length >= 2) ||
      (Array.isArray(scene.listItems) && scene.listItems.length >= 2);
    const hasRealComparison = Boolean(scene.comparisonItems?.left && scene.comparisonItems?.right);

    if (scene.layoutType === 'data_visualization' || scene.layoutType === 'scorecard_dashboard') {
      const hasValidChart =
        scene.chartItems && scene.chartItems.length >= 2 && scene.chartItems.every((c) => c.value > 0);
      if (!hasValidChart) {
        scene.layoutType = scene.statValue ? 'stat_card' : (scene.assetUrl ? 'image_text' : 'drawing_story');
      }
    } else if (scene.layoutType === 'donut_breakdown') {
      const hasValidDonut =
        scene.donutSlices && scene.donutSlices.length >= 2 && scene.donutSlices.every((s) => s.value > 0);
      if (!hasValidDonut) {
        scene.layoutType = scene.statValue ? 'stat_card' : (scene.assetUrl ? 'image_text' : 'drawing_story');
      }
    } else if (
      scene.layoutType === 'horizontal_process' ||
      scene.layoutType === 'workflow' ||
      scene.layoutType === 'roadmap' ||
      scene.layoutType === 'curved_roadmap' ||
      scene.layoutType === 'milestone_ladder' ||
      scene.layoutType === 'checklist' ||
      scene.layoutType === 'numbered_steps' ||
      scene.layoutType === 'circular_org_chart' ||
      scene.layoutType === 'horizontal_shelves' ||
      scene.layoutType === 'table_of_contents' ||
      scene.layoutType === 'mission_vision'
    ) {
      if (!hasRealStepsOrList) {
        // Keep the visual diversity — degrade to image_text or full_bleed_visual, not always card_concept
        scene.layoutType = scene.assetUrl ? 'image_text' : (i % 2 === 0 ? 'full_bleed_visual' : 'drawing_story');
      }
    } else if (
      scene.layoutType === 'comparison' ||
      scene.layoutType === 'before_after_transformation' ||
      scene.layoutType === 'vs_battle'
    ) {
      if (!hasRealComparison) {
        scene.layoutType = scene.assetUrl ? 'image_text' : 'big_typography';
      }
    } else if (scene.layoutType === 'sticky_note') {
      const noteLength = (scene.supportingText || scene.heading || '').split(/\s+/).length;
      if (noteLength > 25) {
        scene.layoutType = 'supporting_note';
      }
    }

    // 3B. Script-Driven Component Matching (runs alongside S3 assets; foreground overlay + optional asset background)
    if (
      i > 0 &&
      i < blueprint.scenes.length - 1 &&
      !scene.overlayComponent &&
      !(Array.isArray(scene.listItems) && scene.listItems.length >= 2) &&
      !scene.statValue &&
      !scene.comparisonItems &&
      overlayAssignedCount < maxOverlayCount &&
      processedScenes[i - 1]?.layoutType !== 'library_overlay' &&
      (scene.layoutType === 'card_concept' ||
        scene.layoutType === 'vector_concept' ||
        scene.layoutType === 'big_typography' ||
        scene.layoutType === 'supporting_note' ||
        scene.layoutType === 'drawing_story' ||
        scene.layoutType === 'image_text' ||
        scene.layoutType === 'rough_notation' ||
        scene.layoutType === 'stamp_badge')
    ) {
      const semanticQuery = `${text} ${scene.englishMeaning || ''} ${scene.supportingText || ''}`.trim();
      const match = matchComponentForScene(semanticQuery, scene.heading, 2.2, {
        heading: scene.heading,
        supportingText: scene.supportingText,
        listItems: scene.listItems,
        timelineSteps: scene.timelineSteps,
        comparisonItems: scene.comparisonItems,
        chartItems: scene.chartItems,
        statValue: scene.statValue,
        statLabel: scene.statLabel,
      });
      if (match) {
        scene.overlayComponent = {
          componentId: match.componentId,
          name: match.name,
          category: match.category,
          props: match.props,
          cinematic: true,
          scale: 1.0,
          placement: 'center',
        };
        scene.layoutType = 'library_overlay';
        overlayAssignedCount++;
      }
    }

    // 4. Populate structured layout fields if missing
    if (
      (scene.layoutType === 'comparison' ||
        scene.layoutType === 'vs_battle' ||
        scene.layoutType === 'before_after_transformation') &&
      !scene.comparisonItems
    ) {
      scene.comparisonItems = extractComparisonItemsFromText(text, scene.heading, scene.supportingText);
    }

    if (
      scene.layoutType === 'roadmap' ||
      scene.layoutType === 'vertical_roadmap' ||
      scene.layoutType === 'horizontal_process' ||
      scene.layoutType === 'process_steps' ||
      scene.layoutType === 'numbered_steps' ||
      scene.layoutType === 'checklist' ||
      scene.layoutType === 'milestone_ladder' ||
      scene.layoutType === 'workflow'
    ) {
      const existingSteps =
        (scene.listItems && scene.listItems.length >= 2 ? scene.listItems : undefined) ||
        (scene.timelineSteps && scene.timelineSteps.length >= 2 ? scene.timelineSteps : undefined) ||
        (scene.checklistItems && scene.checklistItems.length >= 2 ? scene.checklistItems : undefined);
      const resolvedSteps = existingSteps || extractStructuredStepsFromText(text, scene.heading);
      scene.listItems = resolvedSteps;
      scene.timelineSteps = scene.timelineSteps || resolvedSteps;
      scene.checklistItems = scene.checklistItems || resolvedSteps;
    }

    // 5. Ensure distinct vectorDrawingId so illustrations never repeat back-to-back
    scene.vectorDrawingId = resolveVectorDrawingIdFromText(
      `${scene.heading || ''} ${scene.supportingText || ''} ${text}`,
      i,
      scene.vectorDrawingId,
      prevDrawingId
    );
    prevDrawingId = scene.vectorDrawingId;

    // 5b. Guard against weak generic boilerplate headings or verbatim transcript echoes
    const rawH = String(scene.heading || '').trim();
    if (!rawH || /^(?:key insight|important point|summary|overview|note|point|concept|strategy|tip|conclusion)$/i.test(rawH) || rawH.split(/\s+/).length < 2) {
      scene.heading = deriveFactualHeadingFromSentence(text);
    }
    const rawS = String(scene.supportingText || '').trim();
    if (rawS && rawS.toLowerCase() === text.toLowerCase()) {
      scene.supportingText = generateCleanTakeaway(text, scene.heading);
    }

    // 6. Category Pill
    if (!scene.categoryPill) {
      scene.categoryPill = deriveCategoryPillForScene(scene.layoutType, scene.sceneType);
    }

    // 6b. Always derive (or re-derive) composition AFTER layout has been normalised/mutated by rules 2-4.
    // Unconditional so that anti-repetition layout swaps don't leave a stale composition.
    scene.composition = deriveSceneComposition(
      scene.layoutType,
      Boolean(scene.assetUrl || scene.assignedAssetId)
    );

    // 7. Transitions & Mood-Aware SFX polish
    const isCalmOrSerious = scene.mood === 'serious' || scene.mood === 'calm';
    if (i === 0) {
      scene.transition = 'zoom';
      scene.SFX = isCalmOrSerious ? 'none' : 'rise';
    } else if (scene.layoutType === 'chapter_title' || scene.sceneType === 'transition') {
      scene.transition = 'zoom';
      scene.SFX = isCalmOrSerious ? 'woosh' : 'rise';
    } else if (
      scene.layoutType === 'stat_card' ||
      scene.layoutType === 'metric_pill' ||
      scene.layoutType === 'data_visualization' ||
      scene.layoutType === 'comparison' ||
      scene.layoutType === 'vs_battle'
    ) {
      scene.transition = 'cut';
      scene.SFX = isCalmOrSerious ? 'none' : 'hit';
    } else if (
      scene.layoutType === 'checklist' ||
      scene.layoutType === 'numbered_steps' ||
      scene.layoutType === 'roadmap' ||
      scene.layoutType === 'horizontal_process'
    ) {
      scene.transition = 'slide';
      scene.SFX = isCalmOrSerious ? 'none' : 'pop';
    } else if (i === blueprint.scenes.length - 1) {
      scene.transition = 'fade_to_black';
      scene.SFX = 'none';
    } else {
      scene.transition = i % 3 === 0 ? 'dissolve' : 'cut';
      if (i % 3 === 0 && scene.SFX === 'none' && !isCalmOrSerious) {
        scene.SFX = 'woosh';
      }
    }

    scene.animation = normalizeAnimationPreset(scene.animation);
    const catalogEntry = LAYOUT_CATALOG.find((l) => l.id === scene.layoutType);
    scene.variant =
      typeof scene.variant === 'number'
        ? Math.abs(Math.floor(scene.variant)) % Math.max(1, catalogEntry?.visualVariants ?? 3)
        : (i * 7 + (scene.heading || '').length) % Math.max(1, catalogEntry?.visualVariants ?? 3);

    processedScenes.push(scene);
  }

  // Enforce min 40% structured scenes (steps/compare/stat/chart/diagram) without breaking 10-scene <=2x cap
  const totalCount = processedScenes.length;
  if (totalCount >= 5) {
    const minStructured = Math.ceil(totalCount * 0.4);
    let structuredCount = processedScenes.filter((s) => STRUCTURED_LAYOUT_SET.has(s.layoutType)).length;
    const upgradePool: VisualLayoutType[] = [
      'horizontal_process',
      'milestone_ladder',
      'curved_roadmap',
      'horizontal_shelves',
      'ecosystem',
      'comparison',
      'before_after_transformation',
      'numbered_steps',
      'calendar_grid',
      'circular_org_chart',
    ];
    for (let idx = 1; idx < totalCount - 1 && structuredCount < minStructured; idx++) {
      const sc = processedScenes[idx];
      if (STRUCTURED_LAYOUT_SET.has(sc.layoutType)) continue;
      if (sc.layoutType === 'chapter_title' || sc.overlayComponent) continue;
      const segText = sc.narrationSegment?.text || sc.supportingText || sc.heading || '';
      if (!sc.timelineSteps || sc.timelineSteps.length < 2) {
        sc.timelineSteps = extractStructuredStepsFromText(segText, sc.heading);
      }
      if (!sc.listItems || sc.listItems.length < 2) {
        sc.listItems = sc.timelineSteps;
      }
      if (!sc.comparisonItems?.left || !sc.comparisonItems?.right) {
        sc.comparisonItems = extractComparisonItemsFromText(segText, sc.heading, sc.supportingText);
      }
      const win10 = processedScenes.slice(Math.max(0, idx - 9), idx + 1);
      const counts = new Map<string, number>();
      win10.forEach((w) => counts.set(w.layoutType, (counts.get(w.layoutType) || 0) + 1));
      const prevL = processedScenes[idx - 1]?.layoutType;
      const nextL = processedScenes[idx + 1]?.layoutType;
      const candidate = upgradePool.find(
        (cand, cIdx) =>
          upgradePool[(idx + cIdx) % upgradePool.length] &&
          (() => {
            const pick = upgradePool[(idx + cIdx) % upgradePool.length];
            return pick !== prevL && pick !== nextL && (counts.get(pick) || 0) < 2 && hasRequiredFieldsForLayout(sc, pick);
          })()
      );
      const picked = candidate
        ? upgradePool.find((pick, cIdx) => {
            const actual = upgradePool[(idx + cIdx) % upgradePool.length];
            return actual !== prevL && actual !== nextL && (counts.get(actual) || 0) < 2 && hasRequiredFieldsForLayout(sc, actual);
          })
        : undefined;
      if (picked) {
        sc.layoutType = picked;
        sc.composition = deriveSceneComposition(picked, Boolean(sc.assetUrl || sc.assignedAssetId));
        structuredCount++;
      }
    }
  }

  // Cap any single animation preset at 25% of scenes (when >= 4 scenes)
  if (totalCount >= 4) {
    const maxPresetCount = Math.max(1, Math.ceil(totalCount * 0.25));
    const presetCounts = new Map<MotionAnimationPreset, number>();
    for (const sc of processedScenes) {
      const cur = normalizeAnimationPreset(sc.animation);
      const curCount = presetCounts.get(cur) || 0;
      if (curCount >= maxPresetCount) {
        const isStat = sc.layoutType === 'stat_card' || sc.layoutType === 'data_visualization';
        const allowed = MOTION_ANIMATION_PRESETS.filter((p) => p !== 'number_count_up' || isStat);
        allowed.sort((a, b) => (presetCounts.get(a) || 0) - (presetCounts.get(b) || 0));
        const replacement = allowed[0] || cur;
        sc.animation = replacement;
        presetCounts.set(replacement, (presetCounts.get(replacement) || 0) + 1);
      } else {
        sc.animation = cur;
        presetCounts.set(cur, curCount + 1);
      }
    }
  }

  const finalDuration = processedScenes.reduce((acc, s) => acc + s.duration, 0);

  return runBlueprintTextQaGate({
    title: blueprint.title || options.title || 'Professional Faceless Video',
    overallNarrativeMood: blueprint.overallNarrativeMood || 'High Engagement Dynamic Presentation',
    totalDurationSeconds: Number(finalDuration.toFixed(3)),
    totalScenes: processedScenes.length,
    scenes: processedScenes,
  }).blueprint;
}

/**
 * Deterministic local parser that converts transcript chunks into a structured
 * Scene-by-Scene Blueprint JSON fallback using the natural sentence timeline engine.
 *
 * Guarantee: "Time code decide kare, AI nahi."
 */
export function buildDeterministicSceneBlueprint(
  transcript: TranscriptChunk[],
  options: ScenePlannerOptions = {}
): FullVideoSceneBlueprint {
  if (!transcript || transcript.length === 0) {
    return {
      title: options.title || 'Untitled Video',
      overallNarrativeMood: 'Professional Explainer',
      totalDurationSeconds: 0,
      totalScenes: 0,
      scenes: [],
    };
  }

  const isShorts = options.aspectRatio === '9:16' || options.videoType === 'facelessShorts';
  const lockedCreator = options.creatorStyle ? CREATOR_STYLE_FOLDERS.find((cr) => cr.id === options.creatorStyle) : undefined;
  const primaryFont = options.fontFamily || options.headingFont || lockedCreator?.typography.headingFont || options.bodyFont || 'Montserrat';
  const headingFont = options.headingFont || lockedCreator?.typography.headingFont || primaryFont;
  const bodyFont = options.bodyFont || lockedCreator?.typography.bodyFont || primaryFont;
  const backgroundTheme = options.backgroundTheme || lockedCreator?.palette.background || 'studio-white';
  const timelineSegments = buildDeterministicSentenceTimeline(transcript, {
    minDurationSeconds: isShorts ? 2.0 : 2.5,
    maxDurationSeconds: isShorts ? 10.0 : 18.0,
  });

  // Pre-search cloud asset catalog so deterministic fallback also gets real assets
  const targetAspectRatio: '16:9' | '9:16' = options.aspectRatio || (isShorts ? '9:16' : '16:9');
  const fullText = transcript.map((t) => t.text).join(' ');
  const deterministicAssets = searchS3AssetCatalog(fullText, {
    maxResults: isShorts ? 20 : 36,
    aspectRatio: targetAspectRatio,
    preferRaster: !isShorts,
    allowFallback: !isShorts,
  });
  const deterministicUsedIds = new Set<string>();
  const usedTransparentPngIds = new Set<string>();

  const scenes: SceneBlueprintItem[] = [];
  let prevDrawingId: string | undefined;

  for (let i = 0; i < timelineSegments.length; i++) {
    const seg = timelineSegments[i];
    const text = seg.text.trim();
    const assetPlan = planVisualAssetsForSentence(text);
    const typographyAnalysis = analyzeTypographyContent(text);

    let layoutType: VisualLayoutType = 'vector_concept';
    let sceneType: NarrativeSceneType = 'main_point';
    let sfx: 'pop' | 'woosh' | 'whoosh' | 'chime' | 'rise' | 'hit' | 'ding' | 'none' = 'none';

    const signals = extractTranscriptSignals(text);
      const hasRealMetric = signals.realMetrics.length > 0;

    if (i === 0) {
      layoutType = 'hook';
      sceneType = 'hook';
      sfx = 'rise';
    } else if (seg.isChapterStart && seg.id > 1) {
      layoutType = 'chapter_title';
      sceneType = 'transition';
      sfx = 'rise';
    } else if (hasRealMetric && typographyAnalysis.statData?.value) {
      layoutType = i % 2 === 0 ? 'stat_card' : 'metric_pill';
      sceneType = 'example_stat';
      sfx = 'hit';
    } else if (/\b(?:versus|vs\.?|compared to|instead of|rather than)\b/i.test(text)) {
      layoutType = i % 2 === 0 ? 'comparison' : 'vs_battle';
      sceneType = 'explanation';
      sfx = 'hit';
    } else if (/\b(?:from\s+.+\s+to\s+|before\s+and\s+after|transformation)\b/i.test(text)) {
      layoutType = isShorts ? 'comparison' : 'before_after_transformation';
      sceneType = 'explanation';
      sfx = 'hit';
    } else if (signals.narrativeArc === 'cause_effect') {
      layoutType = isShorts ? 'workflow' : 'horizontal_process';
      sceneType = 'explanation';
      sfx = 'pop';
    } else if (signals.narrativeArc === 'problem_solution') {
      layoutType = i % 2 === 0 ? 'comparison' : 'vs_battle';
      sceneType = 'explanation';
      sfx = 'hit';
    } else if (/salary|emergency fund|50\/30\/20|allocation|sip|savings rate|budget/i.test(text)) {
      layoutType = 'goal_target';
      sceneType = 'example_stat';
      sfx = 'pop';
    } else if (/roadmap|milestone|step by step|timeline|career path|progression/i.test(text)) {
      layoutType = isShorts ? 'vertical_roadmap' : 'roadmap';
      sceneType = 'explanation';
      sfx = 'pop';
    } else if (/workflow|pipeline|automation|system|funnel|process/i.test(text)) {
      layoutType = isShorts ? 'workflow' : 'horizontal_process';
      sceneType = 'explanation';
      sfx = 'pop';
    } else if (typographyAnalysis.layoutMode === 'list' && typographyAnalysis.listItems && typographyAnalysis.listItems.length >= 2) {
      layoutType = i % 2 === 0 ? 'checklist' : 'numbered_steps';
      sceneType = 'main_point';
      sfx = 'pop';
    } else if (typographyAnalysis.layoutMode === 'quote') {
      layoutType = 'quote';
      sceneType = 'emphasis';
      sfx = 'chime';
    } else {
      const variedCadence: VisualLayoutType[] = isShorts
        ? ['card_concept', 'big_typography', 'supporting_note', 'quote', 'drawing_story']
        : [
            'image_text',
            'full_bleed_visual',
            'card_concept',
            'drawing_story',
            'big_typography',
            'quote',
            'supporting_note',
            'image_text',
            'full_bleed_visual',
            'drawing_story',
          ];
      layoutType = variedCadence[i % variedCadence.length];
      sceneType = i === timelineSegments.length - 1 ? 'next_point' : 'main_point';
      sfx = 'woosh';
    }

    // Only attach library_overlay in deterministic fallback when script has strong domain/structural fit
    const compMatch = i > 0 ? matchComponentForScene(text, undefined, 5.5) : null;
    const overlayComponent = compMatch ? {
      componentId: compMatch.componentId,
      name: compMatch.name,
      category: compMatch.category,
      props: compMatch.props,
      cinematic: true,
      scale: 1.0,
      placement: 'center' as const,
    } : undefined;

    if (overlayComponent) {
      layoutType = 'library_overlay';
    }

    const keywords =
      assetPlan.highlightedWords && assetPlan.highlightedWords.length > 0
        ? assetPlan.highlightedWords
        : extractKeywordEmphasis(text, 2);

    const heading = generateCleanConceptHeading(text);
    let rawTakeaway =
      (typographyAnalysis as any).suggestedSupportingText ||
      assetPlan.suggestedSupportingText ||
      generateCleanTakeaway(text, '');

    // Rule 7: Never duplicate the narration sentence in the supporting text card
    const supportingText =
      rawTakeaway && rawTakeaway.toLowerCase() !== text.toLowerCase() && rawTakeaway.length <= 65
        ? rawTakeaway
        : undefined;

    const comparisonItems =
      layoutType === 'comparison' || layoutType === 'vs_battle' || layoutType === 'before_after_transformation'
        ? extractComparisonItemsFromText(text, heading, supportingText)
        : undefined;

    const structuredSteps =
      layoutType === 'roadmap' ||
        layoutType === 'vertical_roadmap' ||
        layoutType === 'horizontal_process' ||
        layoutType === 'workflow' ||
        layoutType === 'checklist' ||
        layoutType === 'numbered_steps'
        ? typographyAnalysis.listItems && typographyAnalysis.listItems.length >= 2
          ? typographyAnalysis.listItems
          : extractStructuredStepsFromText(text, heading)
        : typographyAnalysis.listItems;

    const vectorDrawingId = resolveVectorDrawingIdFromText(text, i, undefined, prevDrawingId);
    prevDrawingId = vectorDrawingId;

    // S3 asset assignment for deterministic path (matches visible-asset layouts)
    let deterministicAssetUrl: string | undefined;
    let deterministicAssetId: string | undefined;
    let deterministicAssetTitle: string | undefined;
    let deterministicAssetStyle: string | undefined;
    if (
      layoutType === 'hook' ||
      layoutType === 'card_concept' ||
      layoutType === 'image_text' ||
      layoutType === 'full_bleed_visual' ||
      layoutType === 'split_screen' ||
      layoutType === 'drawing_story'
    ) {
      const candidate = deterministicAssets.find((a) => !deterministicUsedIds.has(a.id));
      if (candidate) {
        deterministicUsedIds.add(candidate.id);
        deterministicAssetId = candidate.id;
        deterministicAssetUrl = candidate.absoluteUrl;
        deterministicAssetTitle = candidate.title;
        deterministicAssetStyle = candidate.style;
      }
    }

    if (
      !deterministicAssetUrl &&
      (layoutType === 'hook' ||
        layoutType === 'card_concept' ||
        layoutType === 'image_text' ||
        layoutType === 'full_bleed_visual' ||
        layoutType === 'split_screen' ||
        layoutType === 'drawing_story')
    ) {
      const pngMatches = searchTransparentPngCatalog(`${heading} ${text}`, {
        excludeIds: usedTransparentPngIds,
        limit: 1,
        minScore: 10,
      });
      if (pngMatches[0]) {
        usedTransparentPngIds.add(pngMatches[0].id);
        deterministicAssetId = pngMatches[0].id;
        deterministicAssetUrl = pngMatches[0].absoluteUrl;
        deterministicAssetTitle = pngMatches[0].title;
        deterministicAssetStyle = '2d';
      }
    }

    if (!deterministicAssetUrl && (layoutType === 'image_text' || layoutType === 'full_bleed_visual')) {
      layoutType = 'drawing_story';
    }
    const iconCandidates = searchApprovedIcons({
      concept: heading,
      keywords: [...keywords, signals.domain],
      style: 'outline',
      limit: 3,
    });
    const resolvedIconId = iconCandidates[0]?.iconId;

    // Derive canvas composition plan
    const deterministicComposition = deriveSceneComposition(layoutType, Boolean(deterministicAssetUrl));

    scenes.push({
      sceneNumber: seg.id,
      sceneType,
      layoutType,
      rhetoricalPurpose: deriveRhetoricalPurpose(text, layoutType, seg.id),
      duration: seg.duration,
      narrationSegment: {
        text,
        startSeconds: seg.start,
        endSeconds: seg.end,
      },
      heading,
      supportingText,
      categoryPill: deriveCategoryPillForScene(layoutType, sceneType),
      highlightedWords: keywords,
      visualAssetRequirement: assetPlan.brollSearchQuery || '',
      visualIntent: assetPlan.visualIntent || 'cinematic visual',
      brollSearchQuery: assetPlan.brollSearchQuery || '',
      background: backgroundTheme,
      fontHierarchy: {
        headingFont,
        bodyFont,
      },
      animation: (assetPlan.motion as MotionAnimationPreset) || 'slow_zoom_in',
      SFX: sfx,
      transition: seg.isChapterStart ? 'zoom' : i % 3 === 0 ? 'dissolve' : 'cut',
      typographyTreatment: typographyAnalysis.layoutMode as any,
      listItems: structuredSteps,
      timelineSteps: structuredSteps,
      checklistItems: structuredSteps,
      comparisonItems,
      vectorDrawingId,
      iconId: resolvedIconId,
      assignedAssetId: deterministicAssetId,
      assetUrl: deterministicAssetUrl,
      assetTitle: deterministicAssetTitle,
      assetStyle: deterministicAssetStyle,
      composition: deterministicComposition,
      overlayComponent,
      statValue:
        hasRealMetric && typographyAnalysis.statData?.value
          ? typographyAnalysis.statData.value
          : (/\bthousands?\s+of\s+dollars\b/i.test(text) ? '$0' : (/\bsave\s+money\b/i.test(text) ? '100%' : (/\bcosts?\b/i.test(text) ? 'LOW RISK' : undefined))),
      statLabel:
        hasRealMetric && typographyAnalysis.statData?.value
          ? typographyAnalysis.statData.label || (typographyAnalysis as any).suggestedHeading
          : (/\bthousands?\s+of\s+dollars\b/i.test(text) ? 'DRIVER SALARIES' : (/\bsave\s+money\b/i.test(text) ? 'ON-DEMAND ACCESS' : (/\bcosts?\b/i.test(text) ? 'PREDICTABLE MARGINS' : undefined))),
      statTrend: (typographyAnalysis.statData as any)?.trend,
      quoteAuthor: (typographyAnalysis as any).quoteData?.author || undefined,
      numberBadge: seg.chapterNumber,
      chartValuePercent: Math.min(95, 60 + ((i * 7) % 35)),
    });
  }

  const rawBlueprint: FullVideoSceneBlueprint = {
    title: options.title || 'Professional Faceless Video',
    overallNarrativeMood: 'High Engagement Dynamic Presentation',
    totalDurationSeconds: Number((timelineSegments[timelineSegments.length - 1].end - timelineSegments[0].start).toFixed(3)),
    totalScenes: scenes.length,
    scenes,
  };

  const enforced = enforceEditorialPacingRules(rawBlueprint, options);
  return normalizeSceneBlueprintColors(enforced, options.backgroundTheme || 'solid-white');
}

/**
 * Main AI Scene-by-Scene Planner function.
 *
 * Strict Architecture:
 * 1. Natural sentence-by-sentence timeline is constructed 100% deterministically in code (zero AI for timecodes, no forced 4s/7s mid-sentence splits).
 * 2. Tailors visual layout selection to either 16:9 Long-Form Widescreen (`facelessVideo`, up to 5 min) or 9:16 Vertical Shorts (`facelessShorts`, up to 90s).
 * 3. Generates a rich, detailed Scene-by-Scene JSON blueprint (headings, takeaways, comparison pairs, step lists, charts, vector drawing IDs, category pills, SFX).
 * 4. Maps AI decisions directly onto exact frame-accurate sentence timestamps.
 */
const VIDEO_GENERATION_QUALITY_RULES = `
VIDEO GENERATION QUALITY RULES (apply to every video):
1. DATA INTEGRITY: Every text field must be a plain string (never "[object Object]", "undefined", "null", or placeholder text). Never include generator brand names or internal labels like "Scene X/Y". Match title numbers to visual item counts. Use inline SVGs only (never emoji glyphs). Fit script to target duration (~140 wpm) with a complete closing CTA.
2. CONTENT MATCH: Derive each scene heading from the spoken narration line. Pick one concrete visual noun per scene (never abstract "money" or "growth"). Prefer hands, screens, and product mockups over human faces.
3. PACING & DESIGN: Sync visual transitions and reveals to the user's real spoken transcript beats; hold final animation state cleanly. No fake countdowns. Keep one consistent theme with semantic emphasis (positive, warning, keyword). Minimum readable fonts (headings 64px+, body 32px+, chips 24px+), max ~8 words on screen, reserve bottom safe zone for 4-7 word natural captions.
4. COMPLIANCE: Include "Results not typical" on any scene with income/earnings claims.
`.trim();

/**
 * Shared LLM JSON Caller (Groq primary -> Gemini fallback)
 * Used by both Stage 1 (Scene Structure Outline) and Stage 2 (Independent Per-Scene Visual Plan).
 */
async function callPlannerLLMJson(
  prompt: string,
  systemPrompt: string,
  groqApiKey?: string,
  // geminiApiKey is kept in signature for backward-compat but Gemini now routes through Vertex AI
  _geminiApiKey?: string,
  callOptions?: { preferGemini?: boolean }
): Promise<any | null> {
  const enrichedSystemPrompt = `${systemPrompt}\n\n${VIDEO_GENERATION_QUALITY_RULES}`;
  const tryGroq = async (): Promise<string | null> => {
    if (!groqApiKey && getGroqApiKeys().length === 0) return null;
    try {
      const groqRes = await fetchGroqWithFailover(
        'https://api.groq.com/openai/v1/chat/completions',
        (key) => ({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${key}`,
          },
          body: JSON.stringify({
            model: 'openai/gpt-oss-120b',
            messages: [
              { role: 'system', content: enrichedSystemPrompt },
              { role: 'user', content: prompt },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.2,
          }),
        }),
        '[VideoPlanner]'
      );
      if (groqRes.ok) {
        const groqData = await groqRes.json();
        return groqData?.choices?.[0]?.message?.content || null;
      }
      console.warn('[VideoPlanner] All Groq keys failed with status:', groqRes.status);
    } catch (groqErr) {
      console.warn('[VideoPlanner] Groq failover exhausted:', groqErr);
    }
    return null;
  };

  const tryVertexGemini = async (): Promise<string | null> => {
    const vertexModel = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
    try {
      const vertexText = await callVertexGemini({
        prompt,
        systemPrompt: enrichedSystemPrompt,
        model: vertexModel,
        temperature: 0.2,
      });
      if (vertexText) return vertexText;

      const fallbackModel = (process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.5-flash-lite').trim();
      if (fallbackModel !== vertexModel) {
        const fallbackText = await callVertexGemini({
          prompt,
          systemPrompt: enrichedSystemPrompt,
          model: fallbackModel,
          temperature: 0.2,
        });
        if (fallbackText) return fallbackText;
      }
    } catch (vertexErr) {
      console.warn('[VideoPlanner] Vertex AI Gemini call failed:', vertexErr);
    }
    return null;
  };

  const parseScenesResponse = (text: string | null): any | null => {
    if (!text) return null;
    try {
      const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
        return parsed;
      }
      console.warn('[VideoPlanner] Provider returned JSON without non-empty "scenes" array, trying fallback...');
      return null;
    } catch {
      console.warn('[VideoPlanner] Provider returned non-JSON response, trying fallback...');
      return null;
    }
  };

  let parsedResult: any = null;
  if (callOptions?.preferGemini) {
    parsedResult = parseScenesResponse(await tryVertexGemini()) || parseScenesResponse(await tryGroq());
  } else {
    parsedResult = parseScenesResponse(await tryGroq()) || parseScenesResponse(await tryVertexGemini());
  }

  // — All providers exhausted: throw structured error (never return boilerplate/null) —
  if (!parsedResult) {
    throw new Error(
      'AI_PROVIDER_EXHAUSTED: All AI providers (Groq Key #1, Groq Key #2, Vertex AI Gemini) failed. ' +
      'Please click Retry — no credits were used.'
    );
  }

  return parsedResult;
}

function deriveFactualHeadingFromSentence(text: string): string {
  const stop = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'for', 'with', 'that', 'this', 'these', 'those',
    'here', 'heres', 'there', 'where', 'when', 'what', 'which', 'who', 'how', 'why',
    'can', 'could', 'will', 'would', 'should', 'have', 'has', 'had', 'are', 'is', 'was',
    'were', 'be', 'been', 'being', 'to', 'of', 'in', 'on', 'at', 'by', 'from', 'into',
    'their', 'your', 'our', 'they', 'you', 'we', 'it', 'its', 'just', 'simply', 'instead', 'means',
  ]);
  const words = String(text || '')
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/[^a-zA-Z0-9$€£₹%\s'.-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => (w.length > 2 || /[\d$€£₹%]/.test(w)) && !stop.has(w.toLowerCase().replace(/'/g, '')));
  const picked = words.slice(0, 3);
  return picked.length >= 2 ? picked.join(' ').toUpperCase() : 'KEY SCENE INSIGHT';
}

function resolveSubjectNaturalColors(
  text: string,
  backgroundTheme: string,
  aiPrimary?: string,
  aiSecondary?: string
): { primary: string; secondary: string } {
  const bg = (backgroundTheme || 'solid-white').toLowerCase();
  const isDarkBg =
    bg.includes('dark') ||
    bg.includes('black') ||
    bg.includes('navy') ||
    bg.includes('midnight') ||
    bg.includes('charcoal') ||
    bg.includes('purple-vignette') ||
    bg === '#000000' ||
    bg === '#0f172a' ||
    bg === '#18181b';

  const isValidHex = (c?: string) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.trim());
  if (isValidHex(aiPrimary) && isValidHex(aiSecondary)) {
    return { primary: aiPrimary!.trim(), secondary: aiSecondary!.trim() };
  }

  const lower = text.toLowerCase();
  if (/\b(plant|tree|leaf|forest|nature|garden|farm|soil|organic|eco|green)\b/.test(lower)) {
    return isDarkBg
      ? { primary: '#4ADE80', secondary: '#D97706' }
      : { primary: '#15803D', secondary: '#92400E' };
  }
  if (/\b(video|edit|timeline|premiere|render|camera|studio|software|code|terminal|app)\b/.test(lower)) {
    return isDarkBg
      ? { primary: '#38BDF8', secondary: '#FBBF24' }
      : { primary: '#1E293B', secondary: '#D97706' };
  }
  if (/\b(money|invest|wealth|gold|profit|revenue|bank|cash|coin|stock)\b/.test(lower)) {
    return isDarkBg
      ? { primary: '#FBBF24', secondary: '#34D399' }
      : { primary: '#B45309', secondary: '#047857' };
  }
  if (/\b(health|medical|brain|body|sleep|water|heart|science|lab)\b/.test(lower)) {
    return isDarkBg
      ? { primary: '#2DD4BF', secondary: '#60A5FA' }
      : { primary: '#0F766E', secondary: '#0369A1' };
  }
  if (/\b(warning|danger|mistake|risk|loss|avoid|error|fail)\b/.test(lower)) {
    return isDarkBg
      ? { primary: '#F87171', secondary: '#FBBF24' }
      : { primary: '#DC2626', secondary: '#B45309' };
  }
  return isDarkBg
    ? { primary: '#F59E0B', secondary: '#38BDF8' }
    : { primary: '#C2410C', secondary: '#0369A1' };
}

/**
 * Generates an elite, high-retention video blueprint using a 2-Stage Per-Scene Architecture:
 * 1. Builds a deterministic sentence-accurate timeline (zero artificial chopping).
 * 2. STAGE 1 (AI Content Structure Outline): Decides each scene's layoutType, itemCount, and rhetoricalPurpose.
 * 3. STAGE 2 (Independent Per-Scene Visual Plan in parallel batches): Generates small, focused JSON per scene.
 * 4. STAGE 3 (Deterministic Template Mapper): Maps each scene's AI decision dynamically onto Remotion templates.
 */
export async function generateStructuredSceneBlueprint(
  transcript: TranscriptChunk[],
  options: ScenePlannerOptions = {}
): Promise<FullVideoSceneBlueprint> {
  if (!transcript || transcript.length === 0) {
    throw new Error('AI_PLANNING_FAILED: Transcript is empty. Please retry — no credits were used.');
  }

  // 1. Build natural sentence-by-sentence timeline strictly in code (zero artificial 3-6s chopping)
  const isShorts = options.aspectRatio === '9:16' || options.videoType === 'facelessShorts';
  const timelineSegments = buildDeterministicSentenceTimeline(transcript, {
    minDurationSeconds: 2.5,
    maxDurationSeconds: isShorts ? 8.0 : 12.0,
    chapterDurationSeconds: isShorts ? 45.0 : 70.0,
  });

  if (timelineSegments.length === 0) {
    throw new Error('AI_PLANNING_FAILED: Could not segment spoken narration. Please retry — no credits were used.');
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;
  const groqApiKey = getGroqApiKeys()[0];
  if (!geminiApiKey && !groqApiKey) {
    console.warn('[VideoPlanner] No LLM API keys configured — running Transcript-Intelligence deterministic planner.');
  }

  const lockedCreator = options.creatorStyle ? CREATOR_STYLE_FOLDERS.find((cr) => cr.id === options.creatorStyle) : undefined;
  const primaryFont = options.fontFamily || options.headingFont || lockedCreator?.typography.headingFont || options.bodyFont || 'Montserrat';
  const headingFont = options.headingFont || lockedCreator?.typography.headingFont || primaryFont;
  const bodyFont = options.bodyFont || lockedCreator?.typography.bodyFont || primaryFont;
  const backgroundTheme = options.backgroundTheme || lockedCreator?.palette.background || 'studio-white';

  // 1.5. Pre-search Cloud Asset Catalog using internal English semantic transcript when available (GCS for 16:9, AWS S3 for 9:16)
  const targetAspectRatio: '16:9' | '9:16' = options.aspectRatio || (isShorts ? '9:16' : '16:9');
  const allTranscriptWords = transcript.flatMap((t) => (Array.isArray(t.words) ? t.words : []));
  const fullTranscriptText = transcript.map((t) => t.text).join(' ');
  let semanticSearchQuery = (options.englishSemanticTranscript || '').trim();
  const needsEnglishKeywords = !semanticSearchQuery && (hasHindiUrduScript(fullTranscriptText) || hasRomanHinglish(fullTranscriptText) || /[^\x00-\x7F]/.test(fullTranscriptText));
  if (needsEnglishKeywords) {
    try {
      const kwRes = await callPlannerLLMJson(
        `Extract 10 concrete English visual B-roll keywords (objects, places, actions) for this script. Return strict JSON: { "keywords": "space separated keywords" }.\nScript: ${fullTranscriptText.slice(0, 1200)}`,
        'Return valid JSON with a "keywords" string.',
        groqApiKey,
        geminiApiKey
      );
      if (kwRes && typeof kwRes.keywords === 'string' && kwRes.keywords.trim()) {
        semanticSearchQuery = kwRes.keywords.trim();
      }
    } catch { /* non-fatal fallback */ }
  }
  if (!semanticSearchQuery) semanticSearchQuery = fullTranscriptText;
  const allowLibraryAssets = options.assetMode !== 'upload';
  const availableS3Assets = allowLibraryAssets
    ? searchS3AssetCatalog(semanticSearchQuery, {
        maxResults: isShorts ? 20 : 36,
        aspectRatio: targetAspectRatio,
        preferRaster: !isShorts,
        allowFallback: !isShorts,
      })
    : [];
  const usedAssetIds = new Set<string>();

  // ═══════════════════════════════════════════════════════════════════════════
  // CHUNKED MULTI-PROVIDER SCENE PLANNING
  // Splits the timeline into small 5-scene chunks and balances them across
  // Groq and Vertex AI Gemini in parallel waves — avoiding both monolithic
  // 5-minute prompts and 35+ tiny 1-scene API calls.
  // ═══════════════════════════════════════════════════════════════════════════
  const formatLabel = isShorts
    ? '9:16 Vertical Shorts (1080x1920, fast-paced vertical storytelling)'
    : '16:9 Widescreen YouTube Explainer (1920x1080, Vox / Johnny Harris style)';

  const creatorDirective = lockedCreator ? `\nCREATOR STYLE LOCK (${lockedCreator.name} ${lockedCreator.handle}): ${lockedCreator.tagline}. Favor components: ${lockedCreator.recommendedComponents.join(', ')}. Accent: ${lockedCreator.palette.accent}.` : '';

  const MAX_CHUNK_DURATION_SEC = isShorts ? 30 : 48;
  const CHUNK_CONCURRENCY = 3;
  const INTER_WAVE_DELAY_MS = 50;

  // Bounded time + scene chunking: prevents oversized LLM prompts & JSON truncation on 3–5 min videos
  const sceneChunks: Array<{ chunkIndex: number; segments: typeof timelineSegments }> = [];
  let currentChunkSegs: typeof timelineSegments = [];
  let currentChunkDur = 0;
  for (const seg of timelineSegments) {
    const segDur = Math.max(1, Number(seg.duration || (seg.end - seg.start) || 4));
    if (
      currentChunkSegs.length > 0 &&
      ((Boolean(seg.isChapterStart) && currentChunkSegs.length >= 2) || currentChunkDur + segDur > MAX_CHUNK_DURATION_SEC)
    ) {
      sceneChunks.push({
        chunkIndex: sceneChunks.length,
        segments: currentChunkSegs,
      });
      currentChunkSegs = [];
      currentChunkDur = 0;
    }
    currentChunkSegs.push(seg);
    currentChunkDur += segDur;
  }
  if (currentChunkSegs.length > 0) {
    sceneChunks.push({
      chunkIndex: sceneChunks.length,
      segments: currentChunkSegs,
    });
  }

  const plannedScenes: SceneBlueprintItem[] = [];
  let prevLayouts: string[] = [];
  let prevDrawingId: string | undefined;
  let succeededChunksCount = 0;

  for (let wStart = 0; wStart < sceneChunks.length; wStart += CHUNK_CONCURRENCY) {
    if (wStart > 0) {
      await new Promise((resolve) => setTimeout(resolve, INTER_WAVE_DELAY_MS));
    }
    const waveChunks = sceneChunks.slice(wStart, wStart + CHUNK_CONCURRENCY);

    // Give each chunk in the wave a fresh slice of unused S3 assets so parallel chunks don't overlap
    const unusedAssets = availableS3Assets.filter((a) => !usedAssetIds.has(a.id));

    const waveResults = await Promise.all(
      waveChunks.map(async ({ chunkIndex, segments: chunkSegments }, wavePos) => {
        const chunkAssets = unusedAssets.slice(wavePos * 16, wavePos * 16 + 16);
        const chunkAssetPromptText = formatAssetCatalogForPrompt(chunkAssets.length > 0 ? chunkAssets : unusedAssets.slice(0, 12));

        const chunkPrompt = `You are planning Scenes #${chunkSegments[0].id}–#${chunkSegments[chunkSegments.length - 1].id} for ${formatLabel}.${creatorDirective}
Read each narration segment carefully and pick the SINGLE BEST layout from the 11 core layouts below:

1. "big_typography" — Bold kinetic hook/statement (no extra data needed)
2. "chapter_title" — Numbered chapter or section opener
3. "stat_card" — 1 big metric/number (data: { value, label, trend: "up"|"down"|"none" })
4. "comparison" — A vs B contrast (data: { left, right, leftPoints: [max 4], rightPoints: [max 4] })
5. "horizontal_process" — 3–5 sequential steps (data: { steps: ["...", "...", "..."] })
6. "checklist" — 3–5 bullet takeaways (data: { steps: ["...", "...", "..."] })
7. "quote" — Memorable quote + author (data: { author })
8. "data_visualization" — Bar/trend chart (data: { chartItems: [{ label, value }] })
9. "image_text" — Photo/B-roll + text split (set assignedAssetId + data: { imagePlacement: "right-half"|"left-half" })
10. "full_bleed_visual" — Full-screen photo/B-roll (set assignedAssetId)
11. "card_concept" / "drawing_story" — Illustrated concept card (no extra data needed)

Rules:
- Read the audio narration deeply as a film director: detect the speaker's intent (hook, stat/proof, comparison, process steps, story, warning) and emotional tone ("mood": "serious" | "excited" | "calm" | "warning").
- Keep 35%+ clean breathing space: ONE hero focal point per scene. Never dump full narration sentences into "heading" (strictly 2–5 punchy words) and keep "supportingText" to 1 short insight line.
- Vary layouts across consecutive scenes so it never feels like a repetitive PPT template (do NOT repeat the same layout back-to-back; if using "image_text", alternate "left-half" and "right-half").
- Asset-First Rule: ONLY pick "image_text" or "full_bleed_visual" when an asset in Available Unused Visual Assets genuinely matches the narration. If no asset fits, choose "big_typography", "stat_card", "comparison", "horizontal_process", "checklist", or "card_concept" instead — never force an unrelated image.
- Pick "anchorWord": the single most important spoken word in the segment where the hero visual/headline should land.
- Populate "data" ONLY with the fields for your chosen layoutType using real facts from the narration.
- Keep text in the narration's language, and ALWAYS provide 3–5 English keywords in "brollSearchQuery".
- Canvas Background: "${backgroundTheme}".

Segments:
${JSON.stringify(
  chunkSegments.map((s) => ({
    segmentId: s.id,
    durationSeconds: s.duration,
    isChapterStart: s.isChapterStart,
    text: s.text,
  })),
  null,
  2
)}

Available Unused Visual Assets:
${chunkAssetPromptText}

Return strict JSON:
{
  "scenes": [
    {
      "segmentId": ${chunkSegments[0].id},
      "layoutType": "stat_card",
      "mood": "excited",
      "anchorWord": "leverage",
      "heading": "BUILD REAL LEVERAGE",
      "supportingText": "Scalable systems outperform manual hours.",
      "highlightedWords": ["LEVERAGE"],
      "accentColor": "#2563EB",
      "assignedAssetId": "",
      "brollSearchQuery": "business growth laptop analytics",
      "data": { "value": "$18,500", "label": "Monthly Revenue", "trend": "up" }
    }
  ]
}`;

        // Distribute workload evenly across Groq (even chunks) & Vertex AI Gemini (odd chunks)
        const preferGemini = chunkIndex % 2 === 1;
        let parsed: any = null;
        try {
          if (geminiApiKey || groqApiKey) {
            parsed = await callPlannerLLMJson(
            chunkPrompt,
            'You are an expert motion graphics scene designer. Respond with valid JSON containing a "scenes" array.',
            groqApiKey,
            geminiApiKey,
            { preferGemini }
          );
          }
          if (parsed && Array.isArray(parsed.scenes)) {
            succeededChunksCount += 1;
          }
        } catch (chunkErr) {
          console.warn(`[VideoPlanner] Chunk #${chunkIndex} failed, using deterministic fallback for its ${chunkSegments.length} scenes:`, chunkErr);
        }

        const aiScenesList: any[] = Array.isArray(parsed?.scenes) ? parsed.scenes : [];
        const bySegmentId = new Map<number, any>();
        aiScenesList.forEach((item: any) => {
          if (item && item.segmentId !== undefined) {
            bySegmentId.set(Number(item.segmentId), item);
          }
        });

        return chunkSegments.map((seg, idxInChunk) => {
          const decision = bySegmentId.get(seg.id) || aiScenesList[idxInChunk] || null;
          const d = decision?.data && typeof decision.data === 'object' ? decision.data : {};
          const stepsArr = Array.isArray(d.steps)
            ? d.steps
            : Array.isArray(decision?.listItems)
            ? decision.listItems
            : [];
          return {
            seg,
            outline: decision
              ? {
                  layoutType: normalizeVisualLayout(decision.layoutType),
                  itemCount: stepsArr.length,
                  rhetoricalPurpose: String(decision.rhetoricalPurpose || '').trim(),
                }
              : undefined,
            decision: decision
              ? {
                  ...decision,
                  statValue: decision.statValue ?? d.value,
                  statLabel: decision.statLabel ?? d.label,
                  delta: decision.delta ?? d.delta,
                  statTrend: (decision.statTrend ?? d.trend) === 'neutral' ? 'none' : (decision.statTrend ?? d.trend),
                  listItems: decision.listItems ?? d.steps,
                  comparisonItems: decision.comparisonItems ?? (d.left || d.right ? {
                    left: d.left,
                    right: d.right,
                    leftPoints: d.leftPoints,
                    rightPoints: d.rightPoints,
                    winner: d.winner,
                  } : undefined),
                  quoteAuthor: decision.quoteAuthor ?? d.author,
                  chartItems: decision.chartItems ?? d.chartItems,
                  imagePlacement: decision.imagePlacement ?? d.imagePlacement,
                  imageEffect: decision.imageEffect ?? d.imageEffect,
                }
              : null,
          };
        });
      })
    );

    const batchDecisions = waveResults.flat();

    // ═════════════════════════════════════════════════════════════════════════
    // DETERMINISTIC TEMPLATE MAPPER & DYNAMIC INSTANCE CREATION
    // ═════════════════════════════════════════════════════════════════════════
    batchDecisions.forEach(({ seg, outline, decision }, sIdx) => {
      const bStart = seg.id - 1;
      const text = seg.text;
      const assetPlan = planVisualAssetsForSentence(text);
      const typographyAnalysis = analyzeTypographyContent(text);
      const hasRealMetric = /(\$|€|£|₹)\s*\d+|\b\d+(?:\.\d+)?\s*(%|percent|x|times|crore|lakh|million|billion)\b/i.test(text);

      let chosenLayout: VisualLayoutType = decision?.layoutType
        ? (resolveCanonicalLayoutId(normalizeVisualLayout(decision.layoutType)) as VisualLayoutType)
        : (resolveCanonicalLayoutId(outline?.layoutType || 'card_concept') as VisualLayoutType);

      const aiRhetoricalPurpose = String(decision?.rhetoricalPurpose || outline?.rhetoricalPurpose || '').trim();

      // Editorial Intelligence Guardrails
      if ((hasRealMetric || /metric|proof|revenue|profit|cost|numbers|roi|\bpercent\b/i.test(aiRhetoricalPurpose)) && (chosenLayout === 'vector_concept' || chosenLayout === 'card_concept' || chosenLayout === 'drawing_story' || !decision)) {
        chosenLayout = 'stat_card';
      } else if ((/\b(?:versus|vs\.?|compared to|instead of|rather than|better than|traditionally)\b/i.test(text) || /contrast|dichotomy|versus|vs|difference|compare/i.test(aiRhetoricalPurpose)) && (chosenLayout === 'vector_concept' || chosenLayout === 'card_concept' || !decision)) {
        chosenLayout = isShorts ? 'comparison' : 'before_after_transformation';
      } else if ((/\b(?:step\s*\d+|first|second|third|finally|workflow|process steps|roadmap)\b/i.test(text) || /process|sequence|workflow|steps|roadmap|pipeline/i.test(aiRhetoricalPurpose)) && (chosenLayout === 'vector_concept' || chosenLayout === 'card_concept' || !decision)) {
        chosenLayout = isShorts ? 'workflow' : 'horizontal_process';
      }

      // If the LLM populated multi-item list/steps/checklist items on a layout that cannot render lists,
      // promote it to horizontal_process (StepList) / workflow so the items are never silently dropped.
      const hasAiListPayload =
        (Array.isArray(decision?.listItems) && decision.listItems.length >= 2) ||
        (Array.isArray(decision?.timelineSteps) && decision.timelineSteps.length >= 2) ||
        (Array.isArray(decision?.checklistItems) && decision.checklistItems.length >= 2);
      if (
        hasAiListPayload &&
        (chosenLayout === 'rough_notation' ||
          chosenLayout === 'big_typography' ||
          chosenLayout === 'card_concept' ||
          chosenLayout === 'vector_concept' ||
          chosenLayout === 'supporting_note' ||
          chosenLayout === 'drawing_story' ||
          chosenLayout === 'stamp_badge')
      ) {
        chosenLayout = isShorts ? 'workflow' : 'horizontal_process';
      }

      if (!decision && !outline) {
        if (seg.isChapterStart && seg.id > 1) chosenLayout = 'chapter_title';
        else if (hasRealMetric && typographyAnalysis.statData?.value) chosenLayout = 'stat_card';
        else if (/\b(?:versus|vs\.?|compared to|instead of|rather than)\b/i.test(text)) chosenLayout = 'comparison';
        else if (typographyAnalysis.layoutMode === 'list' && typographyAnalysis.listItems && typographyAnalysis.listItems.length >= 2) chosenLayout = 'horizontal_shelves';
        else if (/\b(imagine|picture|world|city|office|person|people|market|home|road|team|phone|computer|money|build|create)\b/i.test(text)) chosenLayout = 'image_text';
        else chosenLayout = 'card_concept';
      }

      // Only avoid repeating heavy text-only/stat layouts back-to-back; story-driven image_text/card_concept can flow naturally
      const lastLayout = prevLayouts[prevLayouts.length - 1];
      if (lastLayout === chosenLayout && (chosenLayout === 'big_typography' || chosenLayout === 'stat_card' || chosenLayout === 'comparison')) {
        chosenLayout = 'image_text';
      }

      const resolvedRhetoricalPurpose = aiRhetoricalPurpose || deriveRhetoricalPurpose(text, chosenLayout, seg.id);
      const sceneType: NarrativeSceneType =
        seg.id === 1 ? 'hook' : seg.isChapterStart && seg.id > 1 ? 'transition' : (decision?.sceneType as NarrativeSceneType) || 'main_point';
      const safeStatVal = hasRealMetric && (decision?.statValue || typographyAnalysis.statData?.value)
        ? String(decision?.statValue || typographyAnalysis.statData?.value)
        : decision?.statValue ? String(decision.statValue) : undefined;
      const safeStatLbl = safeStatVal ? String(decision?.statLabel || typographyAnalysis.statData?.label || '') : undefined;
      // Layout-Data Integrity Guard: never leave a stat_card with no stat value
      if (chosenLayout === 'stat_card' && !safeStatVal) {
        chosenLayout = 'card_concept';
      }

      const rawHeading = String(decision?.heading || '').trim();
      const isWeakHeading =
        !rawHeading ||
        /^(?:key insight|important point|summary|overview|note|point|concept|strategy|tip|conclusion)$/i.test(rawHeading) ||
        rawHeading.split(/\s+/).length < 2;

      const heading = isWeakHeading
        ? deriveFactualHeadingFromSentence(text)
        : rawHeading.toUpperCase();

      let rawSupporting = String(
        decision?.supportingText ||
        (typographyAnalysis as any).suggestedSupportingText ||
        assetPlan.suggestedSupportingText ||
        ''
      ).trim();

      if (!rawSupporting || rawSupporting.toLowerCase() === text.toLowerCase()) {
        rawSupporting = generateCleanTakeaway(text, heading);
      }
      const supportingText = rawSupporting;

      const keywords =
        Array.isArray(decision?.highlightedWords) && decision.highlightedWords.length > 0
          ? toDisplayTextArray(decision.highlightedWords)
          : extractKeywordEmphasis(text, 2);

      // Respect AI-decided itemCount dynamically (clamped safely to 2..6 for multi-item templates)
      const rawListItems = Array.isArray(decision?.listItems) && decision.listItems.length >= 2
        ? toDisplayTextArray(decision.listItems)
        : Array.isArray(decision?.timelineSteps) && decision.timelineSteps.length >= 2
          ? toDisplayTextArray(decision.timelineSteps)
          : Array.isArray(decision?.checklistItems) && decision.checklistItems.length >= 2
            ? toDisplayTextArray(decision.checklistItems)
            : typographyAnalysis.listItems;

      const maxDynamicItems = outline?.itemCount && outline.itemCount >= 2 ? Math.min(6, outline.itemCount) : 5;
      const aiListItems = Array.isArray(rawListItems) ? rawListItems.slice(0, maxDynamicItems) : undefined;

      const compLeft = toDisplayText(decision?.comparisonItems?.left);
      const compRight = toDisplayText(decision?.comparisonItems?.right);
      const aiComparisonItems =
        compLeft && compRight
          ? {
            left: compLeft,
            right: compRight,
            ...(Array.isArray(decision.comparisonItems?.leftPoints) && decision.comparisonItems.leftPoints.length > 0
              ? { leftPoints: toDisplayTextArray(decision.comparisonItems.leftPoints).slice(0, 4) }
              : {}),
            ...(Array.isArray(decision.comparisonItems?.rightPoints) && decision.comparisonItems.rightPoints.length > 0
              ? { rightPoints: toDisplayTextArray(decision.comparisonItems.rightPoints).slice(0, 4) }
              : {}),
            ...(decision.comparisonItems?.winner === 'left' || decision.comparisonItems?.winner === 'right' || decision.comparisonItems?.winner === 'none'
              ? { winner: decision.comparisonItems.winner }
              : {}),
          }
          : (chosenLayout === 'comparison' || chosenLayout === 'vs_battle' || chosenLayout === 'before_after_transformation')
            ? extractComparisonItemsFromText(text, heading, supportingText)
            : undefined;

      const aiChartItems =
        Array.isArray(decision?.chartItems) && decision.chartItems.length >= 2
          ? decision.chartItems
            .map((ci: any) => ({
              label: toDisplayText(ci?.label),
              value: Number(ci?.value || 0),
              formattedValue: ci?.formattedValue ? toDisplayText(ci.formattedValue) : undefined,
              color: ci?.color ? String(ci.color) : undefined,
            }))
            .filter((ci: any) => ci.label && ci.value > 0)
            .slice(0, maxDynamicItems)
          : undefined;

      const aiDonutSlices =
        Array.isArray(decision?.donutSlices) && decision.donutSlices.length >= 2
          ? decision.donutSlices
            .map((ds: any) => ({
              label: String(ds?.label || ''),
              value: Number(ds?.value || 0),
              color: ds?.color ? String(ds.color) : undefined,
            }))
            .filter((ds: any) => ds.label && ds.value > 0)
          : undefined;

      const aiChatMessages =
        Array.isArray(decision?.chatMessages) && decision.chatMessages.length >= 2
          ? decision.chatMessages
            .map((cm: any) => ({
              sender: (cm?.sender === 'right' ? 'right' : 'left') as 'left' | 'right',
              text: String(cm?.text || ''),
            }))
            .filter((cm: any) => cm.text)
          : undefined;

      const resolvedDrawingId = resolveVectorDrawingIdFromText(
        `${heading} ${supportingText} ${text}`,
        plannedScenes.length,
        decision?.vectorDrawingId,
        prevDrawingId
      );
      prevDrawingId = resolvedDrawingId;

      let sfx = decision?.sfx || 'none';
      if (sfx === 'none') {
        if (seg.isChapterStart) sfx = 'rise';
        else if (chosenLayout === 'stat_card' || chosenLayout === 'comparison' || chosenLayout === 'vs_battle') sfx = 'hit';
        else if ((bStart + sIdx) % 3 === 0) sfx = 'woosh';
      }

      let assignedId = String(decision?.assignedAssetId || '').trim();
      let matchedAsset = assignedId && !usedAssetIds.has(assignedId)
        ? getCatalogAssetById(assignedId, targetAspectRatio)
        : null;

      const supportsVisualPhoto =
        chosenLayout === 'hook' ||
        chosenLayout === 'card_concept' ||
        chosenLayout === 'image_text' ||
        chosenLayout === 'full_bleed_visual' ||
        chosenLayout === 'split_screen' ||
        chosenLayout === 'kinetic_kit' ||
        chosenLayout === 'big_typography';

      // Multilingual semantic match first: search catalog using scene's English meaning/query
      if (!matchedAsset && supportsVisualPhoto) {
        const englishQuery = `${decision?.englishMeaning || ''} ${decision?.brollSearchQuery || ''} ${decision?.visualAssetRequirement || ''} ${heading}`.trim();
        if (englishQuery) {
          const englishMatches = searchS3AssetCatalog(englishQuery, {
            maxResults: 8,
            aspectRatio: targetAspectRatio,
            preferRaster: !isShorts,
            allowFallback: false,
          });
          const unusedMatch = englishMatches.find((a) => !usedAssetIds.has(a.id));
          if (unusedMatch) {
            matchedAsset = unusedMatch;
            assignedId = unusedMatch.id;
          }
        }
      }

      if (matchedAsset) {
        usedAssetIds.add(matchedAsset.id);
      } else if (chosenLayout === 'image_text' || chosenLayout === 'full_bleed_visual') {
        // Asset-First Graceful Degrade: never render an empty image box or force a random off-topic photo
        chosenLayout = safeStatVal
          ? 'stat_card'
          : aiComparisonItems
          ? 'comparison'
          : Array.isArray(aiListItems) && aiListItems.length >= 2
          ? (isShorts ? 'workflow' : 'horizontal_process')
          : (bStart + sIdx) % 2 === 0
          ? 'card_concept'
          : 'drawing_story';
      }

      const derivedComposition = deriveSceneComposition(
        chosenLayout,
        Boolean(matchedAsset),
        decision?.composition
      );

      const subjectPalette = lockedCreator ? { primary: lockedCreator.palette.accent, secondary: lockedCreator.palette.secondaryAccent } : resolveSubjectNaturalColors(`${heading} ${supportingText} ${text}`, backgroundTheme, decision?.accentColor, decision?.secondaryColor);

      const validPlacements = new Set(['right-half', 'left-half', 'full', 'top-half']);
      const fallbackPlacement: 'right-half' | 'left-half' | 'full' =
        chosenLayout === 'full_bleed_visual'
          ? 'full'
          : (bStart + sIdx) % 3 === 1
            ? 'left-half'
            : 'right-half';
      const resolvedImagePlacement =
        typeof decision?.imagePlacement === 'string' && validPlacements.has(decision.imagePlacement)
          ? (decision.imagePlacement as 'right-half' | 'left-half' | 'full' | 'top-half')
          : fallbackPlacement;

      const validEffects = ['focus-zoom', 'pan', 'parallax', 'mask-iris', 'wipe-left', 'match-cut', 'zoom'] as const;
      const resolvedImageEffect =
        typeof decision?.imageEffect === 'string' && (validEffects as readonly string[]).includes(decision.imageEffect)
          ? (decision.imageEffect as (typeof validEffects)[number])
          : validEffects[(bStart + sIdx) % validEffects.length];

      const segWords = allTranscriptWords.filter(
        (w) => Number(w.end) >= seg.start - 0.1 && Number(w.start) <= seg.end + 0.1
      );
      const resolvePhraseTime = (phrase: string, fallbackSec: number): number => {
        if (!segWords.length || !phrase) return +fallbackSec.toFixed(2);
        const toks = phrase.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((t) => t.length >= 3);
        for (const tok of toks) {
          const hit = segWords.find((w) => w.word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(tok));
          if (hit) return +(Number(hit.start) || fallbackSec).toFixed(2);
        }
        return +fallbackSec.toFixed(2);
      };
      const rawMood = String(decision?.mood || '').toLowerCase();
      const resolvedMood: 'serious' | 'excited' | 'calm' | 'warning' =
        rawMood === 'serious' || rawMood === 'excited' || rawMood === 'calm' || rawMood === 'warning'
          ? rawMood
          : /\b(mistake|warning|danger|lose|fail|trap|stop|avoid|galti|nuksan)\b/i.test(text)
          ? 'warning'
          : /\b(secret|shocking|massive|boom|win|growth|fast|incredible|amazing)\b/i.test(text)
          ? 'excited'
          : 'calm';

      const anchorPhrase = typeof decision?.anchorWord === 'string' && decision.anchorWord.trim()
        ? decision.anchorWord.trim()
        : keywords[0] || heading;
      const heroAppearSec = resolvePhraseTime(anchorPhrase, seg.start);

      const elementTimings = {
        heroAppearSec,
        ...(Array.isArray(aiListItems) && aiListItems.length > 0 ? {
          listItemAppearSecs: aiListItems.map((it, li) =>
            resolvePhraseTime(typeof it === 'string' ? it : String((it as { title?: string })?.title || ''), seg.start + ((li + 0.5) / (aiListItems.length + 1)) * seg.duration)
          ),
        } : {}),
        ...(safeStatVal ? { statAppearSec: resolvePhraseTime(safeStatVal + ' ' + (safeStatLbl || ''), seg.start + seg.duration * 0.28) } : {}),
        ...(aiComparisonItems?.right ? { comparisonRightAppearSec: resolvePhraseTime(aiComparisonItems.right, seg.start + seg.duration * 0.48) } : {}),
      };
      plannedScenes.push({
        sceneNumber: seg.id,
        sceneType,
        layoutType: chosenLayout,
        mood: resolvedMood,
        rhetoricalPurpose: resolvedRhetoricalPurpose,
        duration: seg.duration,
        accentColor: subjectPalette.primary,
        secondaryColor: subjectPalette.secondary,
        narrationSegment: {
          text: seg.text,
          startSeconds: seg.start,
          endSeconds: seg.end,
        },
        heading,
        supportingText,
        bodyText: typeof decision?.bodyText === 'string' && decision.bodyText.trim()
          ? decision.bodyText.trim()
          : undefined,
        imagePlacement: resolvedImagePlacement,
        imageEffect: resolvedImageEffect,
        categoryPill: decision?.categoryPill || deriveCategoryPillForScene(chosenLayout, sceneType),
        highlightedWords: keywords,
        visualAssetRequirement: decision?.visualAssetRequirement || assetPlan.brollSearchQuery || '',
        visualIntent: decision?.visualAssetRequirement || assetPlan.visualIntent || 'cinematic visual',
        englishMeaning: decision?.englishMeaning || '',
        brollSearchQuery: decision?.brollSearchQuery || decision?.visualAssetRequirement || assetPlan.brollSearchQuery || '',
        background: backgroundTheme,
        fontHierarchy: { headingFont, bodyFont },
        animation: normalizeAnimationPreset(decision?.animation),
        variant: (plannedScenes.length * 7 + heading.length) % 3,
        SFX: sfx,
        transition: lockedCreator ? (lockedCreator.motion.transition === 'hard-cut' ? 'cut' : 'dissolve') : (seg.isChapterStart ? 'zoom' : (bStart + sIdx) % 3 === 0 ? 'dissolve' : 'cut'),
        statValue: safeStatVal,
        statLabel: safeStatLbl,
        ...(decision?.delta ? { delta: String(decision.delta) } : {}),
        statTrend: (() => { const tr = decision?.statTrend || (typographyAnalysis.statData as any)?.trend; return tr === 'neutral' ? 'none' : tr; })(),
        quoteAuthor: decision?.quoteAuthor || (typographyAnalysis as any).quoteData?.author,
        comparisonItems: aiComparisonItems,
        listItems: aiListItems,
        timelineSteps: aiListItems,
        checklistItems: aiListItems,
        chartItems: aiChartItems,
        donutSlices: aiDonutSlices,
        chatMessages: aiChatMessages,
        searchQuery: decision?.searchQuery ? String(decision.searchQuery) : undefined,
        vectorDrawingId: resolvedDrawingId,
        assignedAssetId: assignedId || undefined,
        assetUrl: matchedAsset ? matchedAsset.absoluteUrl : undefined,
        assetTitle: matchedAsset ? matchedAsset.title : undefined,
        assetStyle: matchedAsset ? matchedAsset.style : undefined,
        composition: derivedComposition,
        chartValuePercent: decision?.chartValuePercent || Math.min(95, 60 + ((seg.id * 7) % 35)),
        numberBadge: seg.chapterNumber,
        elementTimings,
      });

      prevLayouts.push(chosenLayout);
      if (prevLayouts.length > 4) prevLayouts.shift();
    });
  }

  if (succeededChunksCount === 0) {
    console.warn(`[VideoPlanner] LLM chunks unavailable — returning Transcript-Intelligence deterministic blueprint (${plannedScenes.length} scenes).`);
    if (plannedScenes.length === 0) {
      throw new Error('AI_PLANNING_FAILED: Could not generate scenes from transcript.');
    }
  }

  const rawBlueprint: FullVideoSceneBlueprint = {
    title: options.title || 'Professional Faceless Video',
    overallNarrativeMood: 'High Engagement Dynamic Presentation',
    totalDurationSeconds: Number((timelineSegments[timelineSegments.length - 1].end - timelineSegments[0].start).toFixed(3)),
    totalScenes: plannedScenes.length,
    scenes: plannedScenes,
  };

  const enforced = enforceEditorialPacingRules(rawBlueprint, options);
  return normalizeSceneBlueprintColors(enforced, backgroundTheme);
}

function hexToRgbTuple(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function snapHexToPalette(rawHex: unknown, paletteHexes: string[], fallbackHex: string): string {
  if (typeof rawHex !== 'string') return fallbackHex;
  const target = hexToRgbTuple(rawHex);
  if (!target) return fallbackHex;
  let best = fallbackHex;
  let bestDist = Infinity;
  for (const candidate of paletteHexes) {
    const rgb = hexToRgbTuple(candidate);
    if (!rgb) continue;
    const dist =
      (target[0] - rgb[0]) ** 2 +
      (target[1] - rgb[1]) ** 2 +
      (target[2] - rgb[2]) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

/**
 * Normalizes every scene's accent/secondary/background colors to the video's locked palette
 * (accent, secondary, neutral) so scenes never introduce arbitrary free hex overrides.
 */
export function normalizeSceneBlueprintColors(
  blueprint: FullVideoSceneBlueprint,
  backgroundTheme = 'solid-white'
): FullVideoSceneBlueprint {
  const palette = getBackgroundPalette(backgroundTheme);
  const accent = palette.accent;
  const secondary = palette.accentSecondary || palette.accent;

  return {
    ...blueprint,
    scenes: blueprint.scenes.map((scene) => {
      const nextOverlay = scene.overlayComponent
        ? {
            ...scene.overlayComponent,
            props: scene.overlayComponent.props
              ? {
                  ...scene.overlayComponent.props,
                  ...(typeof scene.overlayComponent.props.accentColor === 'string'
                    ? { accentColor: accent }
                    : {}),
                  ...(typeof scene.overlayComponent.props.primaryColor === 'string'
                    ? { primaryColor: accent }
                    : {}),
                }
              : undefined,
          }
        : undefined;
      return {
        ...scene,
        background: backgroundTheme,
        accentColor: accent,
        secondaryColor: secondary,
        ...(nextOverlay ? { overlayComponent: nextOverlay } : {}),
      };
    }),
  };
}

export type FacelessStickerEvent = {
  id: string;
  stickerId: string;
  start: number;
  end: number;
  position?: 'top-right' | 'top-left' | 'center-right' | 'center-left' | 'bottom-right';
};

/**
 * Faceless videos strictly do NOT use 3D cartoon avatar presenters.
 * 3D cartoon avatars are reserved exclusively for Compare Explainer.
 */
export function generateFacelessStickerEvents(_scenes: SceneBlueprintItem[]): FacelessStickerEvent[] {
  return [];
}

export interface RenderChunkSegment {
  chunkIndex: number;
  startFrame: number;
  endFrame: number;
  sceneCount: number;
}

/**
 * Splits long 3–5 minute compositions into bounded 60-second (1,800-frame)
 * render segments so single-pass memory/duration caps are never exceeded.
 */
export function buildRenderChunkManifest(
  scenes: Array<{ visualStartFrame?: number; visualEndFrame?: number; duration?: number }>,
  fps: number = 30,
  maxFramesPerChunk: number = 1800
): RenderChunkSegment[] {
  if (!scenes || scenes.length === 0) return [];
  const chunks: RenderChunkSegment[] = [];
  let chunkStart = 0;
  let chunkEnd = 0;
  let chunkSceneCount = 0;
  let cursorFrame = 0;

  for (const sc of scenes) {
    const startF = Number.isFinite(sc.visualStartFrame) ? Number(sc.visualStartFrame) : cursorFrame;
    const endF = Number.isFinite(sc.visualEndFrame)
      ? Number(sc.visualEndFrame)
      : startF + Math.max(30, Math.round((sc.duration || 4) * fps));
    cursorFrame = endF;

    if (chunkSceneCount > 0 && endF - chunkStart > maxFramesPerChunk) {
      chunks.push({
        chunkIndex: chunks.length,
        startFrame: chunkStart,
        endFrame: chunkEnd,
        sceneCount: chunkSceneCount,
      });
      chunkStart = startF;
      chunkEnd = endF;
      chunkSceneCount = 1;
    } else {
      if (chunkSceneCount === 0) chunkStart = startF;
      chunkEnd = endF;
      chunkSceneCount++;
    }
  }

  if (chunkSceneCount > 0) {
    chunks.push({
      chunkIndex: chunks.length,
      startFrame: chunkStart,
      endFrame: chunkEnd,
      sceneCount: chunkSceneCount,
    });
  }
  return chunks;
}
