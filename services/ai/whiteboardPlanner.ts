/**
 * whiteboardPlanner.ts
 * Whiteboard Animation AI Planner — Groq Qwen 2.5/3.8 + Gemini Fallback + Semantic Rule Planner.
 *
 * KEY HIGHLIGHTS:
 *   - Strictly 9:16 vertical (1080×1920) reels up to 90 seconds.
 *   - AI Content Understanding: Analyzes audio transcription, identifies key conceptual milestones.
 *   - Scene Planning: Divides video into sequential boards (scenes) with max 3 points per board.
 *   - Spoken Timing Synchronization: Anchors each point to real speech timestamps via wordStartIndex / wordEndIndex.
 *   - Procedural Vector Drawings & Hand-Drawn Icons for authentic whiteboard storytelling.
 */

import { GoogleGenAI } from '@google/genai';
import { resolveVectorDrawing, WHITEBOARD_VECTOR_DRAWINGS } from '@/lib/whiteboard/vectorDrawings';
import { validateWhiteboardAsset } from '@/lib/whiteboard/whiteboardAssetCatalog';
import { WhiteboardAssetLedger, METAPHOR_MAP, WHITEBOARD_PALETTES } from './whiteboardLedger';
import {
  WB_MAX_POINTS_PER_BOARD,
  WB_MAX_WORDS_PER_POINT,
  WB_MAX_LINES_PER_POINT,
  WB_MAX_CHARS_PER_LINE,
  WB_REVEAL_LEAD_SECONDS,
  WB_MIN_DISPLAY_SECONDS,
} from '@/lib/whiteboard/whiteboardConstants';
import type { ReelWord } from './scenePlanner';
import { buildWhiteboardPrompt } from './prompts/whiteboard.prompt';
import { WHITEBOARD_2D_BY_ID, resolveBestWhiteboard2dAsset, inferPreferredCategories } from './whiteboard2dCatalog';
import { extractTranscriptSignals, detectEmotionalTone, detectTranscriptDomain } from './transcriptIntelligence';

// ── Public types ──────────────────────────────────────────────────────────────

export type WhiteboardPoint = {
  text: string;
  title?: string;
  /** Frame-exact start: when full text becomes visible (computed from word timestamps). */
  startTime: number;
  /** Frame-exact end: last word of this point finishes. */
  endTime: number;
  /** Spoken focus start (= startTime, synced to speech). */
  focusStartTime: number;
  /** Spoken focus end. */
  focusEndTime: number;
  wordStartIndex?: number;
  wordEndIndex?: number;
  markerColor: string;
  bulletType: 'number' | 'bullet' | 'check' | 'arrow' | 'star';
  isHighlight?: boolean;
  icon?: string;
  iconUrl?: string;
  drawingId?: string;
  boardIndex: number;
  focusType: 'circle' | 'underline' | 'box' | 'arrow' | 'highlight';
};

export type WhiteboardTableRow = {
  label: string;
  value: string;
  subValue?: string;
  iconUrl?: string;
  startTime: number;
  endTime: number;
};

export type WhiteboardQuiz = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  questionStart: number;
  timerStart: number;
  revealStart: number;
};

export interface InfographicBracketItem {
  label: string;
  icon: 'medical_emergency' | 'car_repairs' | 'graduation_cap' | 'future_house' | 'growth_chart' | 'lightbulb_idea' | 'handshake_deal' | string;
}

export interface InfographicBottomCard {
  label: string;
  icon: 'emergency_siren' | 'wealth_plant' | 'target_bullseye' | 'character_happy' | 'lightbulb_idea' | 'growth_chart' | string;
}

export interface WhiteboardStoryInfographicProps {
  titlePrefix?: string;
  titleAccent?: string;
  thoughtText?: string;
  bracketHeader?: string;
  bracketItems?: InfographicBracketItem[];
  centerStatement?: string;
  heroLabel?: string;
  heroType?: string;
  sideNote?: string;
  bottomSubhead?: string;
  bottomCards?: InfographicBottomCard[];
  showHand?: boolean;
}

export type WhiteboardArchetype =
  | 'split_story'          // side-by-side: drawing left, bold colored text right (Master Explainer)
  | 'hero_center'          // one big visual, title above, short label below
  | 'stat_callout'         // huge number plus 1-2 side notes
  | 'split_comparison'     // top vs bottom with VS marker
  | 'step_ladder'          // 3-5 steps alternating left and right
  | 'hub_spoke'            // center concept with 3-5 spokes
  | 'keyword_slam'         // one huge kinetic word with small doodle
  | 'before_after'         // two states with arrow between them
  | 'checklist'            // ticks drawn one by one
  | 'cycle_loop'           // 3-4 nodes with circular arrows
  | 'funnel_pyramid'       // stages narrowing down
  | 'character_bubble'     // character with speech/thought bubble
  | 'chart_scene';         // hand-drawn bar or line chart

export type HeroModality = 'kinetic_keyword' | 'illustrative_doodle' | 'structured_diagram' | 'hand_drawn_chart';

export interface VisualIntent {
  beatIndex: number;
  role: 'hook' | 'problem' | 'explain' | 'example' | 'comparison' | 'stat' | 'steps' | 'cta';
  takeaway: string;
  type: 'concept' | 'process' | 'comparison' | 'stat' | 'story' | 'quote';
  entities: string[];
  action: string;
  emotion: string;
  metaphors: string[];
  soundOffTest: string;
}

export interface WhiteboardExplanationLine {
  text: string;
  highlightWord?: string;
  highlightColor?: string;
}

export interface WhiteboardSceneAnimationPlan {
  drawOrder: Array<'headline' | 'character' | 'hero' | 'arrows' | 'highlights' | 'supporting'>;
  headlineAppearSec: number;
  characterAppearSec: number;
  heroDrawSec: number;
  arrowDrawSec: number;
  highlightAppearSec: number;
  transitionOut: 'erase_wipe' | 'element_exit' | 'camera_pan' | 'match_cut';
}

export interface WhiteboardScene {
  id: string;
  sceneIndex: number;
  wordStartIndex?: number;
  wordEndIndex?: number;
  startTime: number;
  endTime: number;
  duration: number;
  timeLabel?: string;
  explanationLines?: WhiteboardExplanationLine[];
  archetype: WhiteboardArchetype;
  modality: HeroModality;
  visualIntent: VisualIntent;
  headline: string;
  label?: string;
  characterDrawingId?: string;
  thoughtText?: string;
  thoughtAppearAtSec?: number;
  bracketHeader?: string;
  sideNote?: string;
  sideNoteAppearAtSec?: number;
  bottomSubhead?: string;
  bottomCards?: Array<{ label: string; drawingId: string; appearAtSec?: number; wordIndex?: number }>;
  heroVisual: {
    drawingId: string;
    label?: string;
    metaphor?: string;
    scale?: number;
    appearAtSec?: number;
    wordIndex?: number;
  };
  supportingItems?: Array<{
    id: string;
    text: string;
    drawingId?: string;
    subText?: string;
    isHighlight?: boolean;
    appearAtSec?: number;
    wordIndex?: number;
  }>;
  statData?: {
    number: string;
    metric: string;
    trend?: 'up' | 'down' | 'neutral';
    context: string;
  };
  comparisonData?: {
    leftTitle: string;
    leftItem: string;
    leftIcon?: string;
    rightTitle: string;
    rightItem: string;
    rightIcon?: string;
  };
  chartData?: {
    type: 'bar' | 'line';
    labels: string[];
    values: number[];
    unit?: string;
  };
  transition: 'erase_wipe' | 'element_exit' | 'camera_pan' | 'match_cut';
  accentColor: string;
  animationPlan?: WhiteboardSceneAnimationPlan;
}

export interface WhiteboardSceneIR {
  id: string;
  index: number;
  timeline: {
    startFrame: number;
    endFrame: number;
    wordStartIndex: number;
    wordEndIndex: number;
  };
  archetype: WhiteboardArchetype;
  content: {
    headline: string;
    explanationLines: string[];
  };
  assets: Array<{
    id: string;
    type: 'vector_drawing' | 'hand_gesture' | 'png_2d' | 'svg_component' | 'animated_chart';
    layer: number;
    animation: {
      startFrame: number;
      durationFrames: number;
      animationType: string;
    };
  }>;
  transition: {
    type: string;
    durationFrames: number;
  };
}

export type WhiteboardPlan = {
  title: string;
  titleColor: string;
  layoutType: 'cards' | 'table' | 'quiz' | 'hook' | 'infographic';
  infographicData?: WhiteboardStoryInfographicProps;
  showHand?: boolean;
  language: 'ur' | 'hi' | 'en';
  direction: 'rtl' | 'ltr';
  points: WhiteboardPoint[];
  tableRows?: WhiteboardTableRow[];
  quiz?: WhiteboardQuiz;
  conclusion: string;
  conclusionTime: number;
  source: 'groq-qwen' | 'gemini' | 'deterministic';
  aspectRatio: '9:16';
  scenes?: WhiteboardScene[];
  irManifest?: WhiteboardSceneIR[];
  renderManifest?: WhiteboardRenderManifest;
  assetLedgerSummary?: any;
};

export type WhiteboardPlanInput = {
  transcript: string;
  /** Sentence-level segments from buildWhiteboardSegments() */
  segments: Array<{ start: number; end: number; text: string }>;
  /** Word-level timestamps from Groq Whisper (required for real timing). */
  words: ReelWord[];
  durationSeconds: number;
  topicTitle?: string;
  boardStyle?: string;
  apiKey?: string;
  aspectRatio?: '9:16';
};

// ── Internal LLM point shape ──────────────────────────────────────────────────

type RawLLMPoint = {
  text: string;
  title?: string;
  boardIndex: number;
  wordStartIndex: number;
  wordEndIndex: number;
  icon?: string;
  drawingId?: string;
  focusType?: 'circle' | 'underline' | 'box' | 'arrow' | 'highlight';
  bulletType?: 'number' | 'bullet' | 'check' | 'arrow' | 'star';
  markerColor?: string;
  isHighlight?: boolean;
};

// ── Corporate Marker Colors ───────────────────────────────────────────────────

const COLORS = {
  title: '#0F172A',
  blue: '#1E3A8A',    // Executive Navy
  green: '#0F766E',   // Boardroom Emerald
  red: '#B91C1C',     // Vivid Crimson
  amber: '#D97706',   // Amber Gold
  grey: '#475569',
};
const POINT_COLORS = [COLORS.blue, COLORS.green, COLORS.red, COLORS.amber];

// ── Step 1: Dedicated sentence-boundary segment builder ───────────────────────

export function buildWhiteboardSegments(
  words: ReelWord[],
  durationSeconds: number
): Array<{ start: number; end: number; text: string; words: ReelWord[] }> {
  const cleaned = words
    .filter(w => typeof w.word === 'string' && w.word.trim() && Number.isFinite(w.start) && Number.isFinite(w.end))
    .map(w => ({ word: w.word.trim(), start: Math.max(0, Number(w.start)), end: Math.max(Number(w.start) + 0.08, Number(w.end)) }));

  if (!cleaned.length) return [];

  const PAUSE_GAP = 0.45; // seconds
  const MAX_SENTENCE_WORDS = 16;

  const result: Array<{ start: number; end: number; text: string; words: ReelWord[] }> = [];
  let group: typeof cleaned = [];

  const flush = () => {
    if (!group.length) return;
    result.push({
      start: group[0].start,
      end: Math.max(group[group.length - 1].end, group[0].start + 0.3),
      text: group.map(w => w.word).join(' '),
      words: group,
    });
    group = [];
  };

  for (const w of cleaned) {
    if (group.length) {
      const last = group[group.length - 1];
      const endsClause = /[.!?,;]$/.test(last.word);
      const pause = w.start - last.end;
      const tooLong = group.length >= MAX_SENTENCE_WORDS;

      if (endsClause || pause > PAUSE_GAP || tooLong) flush();
    }
    group.push(w);
  }
  flush();

  return result;
}

// ── Step 1.5: Segment script into narrative story beats (meaning & speech driven) ──
export function segmentScriptIntoBeats(
  words: ReelWord[],
  _durationSeconds: number
): Array<{ beatIndex: number; start: number; end: number; text: string; words: ReelWord[] }> {
  if (!words || !words.length) return [];

  const beats: Array<{ beatIndex: number; start: number; end: number; text: string; words: ReelWord[] }> = [];
  const TARGET_WORDS_PER_BEAT = 18;
  const MIN_WORDS_FOR_SENTENCE_BREAK = 4;
  const STORY_SHIFT_CUE = /^(however|but|meanwhile|first|second|third|next|finally|instead|therefore|because|remember|imagine)$/i;

  let currentWords: ReelWord[] = [];
  let beatIndex = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const nextW = words[i + 1];
    const cleanNext = nextW ? nextW.word.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') : '';

    currentWords.push(w);

    const isLastWord = i === words.length - 1;
    const hasEnoughWords = currentWords.length >= TARGET_WORDS_PER_BEAT;
    const isSentenceEnd = /[.!?।۔]$/.test(w.word.trim()) && currentWords.length >= MIN_WORDS_FOR_SENTENCE_BREAK;
    const isNarrativeShiftBeforeNext =
      Boolean(cleanNext && STORY_SHIFT_CUE.test(cleanNext)) && currentWords.length >= 6 && /[,;:.!?।۔]$/.test(w.word.trim());
    const nextWordPause = nextW ? Number(nextW.start) - Number(w.end) > 0.45 : false;

    if (
      isLastWord ||
      isSentenceEnd ||
      isNarrativeShiftBeforeNext ||
      (hasEnoughWords && nextWordPause) ||
      currentWords.length >= 28
    ) {
      const bStart = Number(currentWords[0].start);
      const bEnd = Number(currentWords[currentWords.length - 1].end);
      beats.push({
        beatIndex: beatIndex++,
        start: +(bStart.toFixed(3)),
        end: +(Math.max(bEnd, bStart + 1.2).toFixed(3)),
        text: currentWords.map(cw => cw.word).join(' '),
        words: [...currentWords],
      });
      currentWords = [];
    }
  }

  return beats;
}

export function formatSecondsToTimer(sec: number): string {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.floor(Math.max(0, sec) % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function extractExplanationLinesFromBeat(
  text: string,
  accentColor: string = '#2563EB'
): WhiteboardExplanationLine[] {
  if (!text || !text.trim()) return [];

  const cleaned = text.replace(/\s+/g, ' ').trim();
  const rawParts = cleaned
    .split(/(?<=[.!?])\s+|(?<=[,;])\s+(?=[A-Za-z0-9])/i)
    .map(p => p.trim())
    .filter(p => p.length >= 4);

  const lines: string[] = [];
  if (rawParts.length >= 2) {
    lines.push(rawParts[0]);
    lines.push(rawParts[1]);
    if (rawParts.length >= 3 && rawParts[2].length <= 40) {
      lines.push(rawParts[2]);
    }
  } else {
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length <= 6) {
      lines.push(words.join(' '));
    } else {
      const splitAt = Math.ceil(words.length / 2);
      lines.push(words.slice(0, splitAt).join(' '));
      lines.push(words.slice(splitAt).join(' '));
    }
  }

  const highlightColors = ['#DC2626', '#059669', '#D97706', accentColor];

  return lines.slice(0, 3).map((lineText, idx) => {
    const candidates = lineText
      .replace(/[^\p{L}\p{N}\s]/gu, '')
      .split(/\s+/)
      .filter(w => w.length >= 4 && !/^(with|from|that|this|have|been|they|will|what|when|your|more|some|also)$/i.test(w));

    candidates.sort((a, b) => b.length - a.length);
    const highlightWord = candidates[0] || '';
    const lineSemantic = resolveSemanticHighlightColor(lineText);
    const highlightColor = lineSemantic !== '#EA580C' ? lineSemantic : (accentColor || '#EA580C');

    return {
      text: lineText,
      highlightWord,
      highlightColor,
    };
  });
}

export interface WhiteboardConceptBreakdown {
  character?: string;
  place?: string;
  timeContext?: string;
  action?: string;
  frequency?: string;
}

export function extractConceptBreakdown(text: string): WhiteboardConceptBreakdown {
  const lower = text.toLowerCase();
  const breakdown: WhiteboardConceptBreakdown = {};

  if (/\b(boy|student|ladka|teen|kid|bacha|son|brother)\b/i.test(lower)) {
    breakdown.character = 'Boy (Student)';
  } else if (/\b(girl|ladki|daughter|sister|female|woman)\b/i.test(lower)) {
    breakdown.character = 'Girl (Student)';
  } else if (/\b(doctor|physician|surgeon|nurse|dr)\b/i.test(lower)) {
    breakdown.character = 'Doctor';
  } else if (/\b(ceo|founder|leader|businessman|manager|executive)\b/i.test(lower)) {
    breakdown.character = 'Executive Leader';
  }

  if (/\b(college|university|campus|school|classes)\b/i.test(lower)) {
    breakdown.place = 'College, Home';
  } else if (/\b(office|company|workplace|desk)\b/i.test(lower)) {
    breakdown.place = 'Office, Home';
  } else if (/\b(hospital|clinic)\b/i.test(lower)) {
    breakdown.place = 'Hospital, Clinic';
  } else if (/\b(home|house|ghar)\b/i.test(lower)) {
    breakdown.place = 'Home';
  }

  if (/\b(evening|shaam|after college|after work|sunset|pm|6pm)\b/i.test(lower)) {
    breakdown.timeContext = 'After College, Evening';
  } else if (/\b(morning|subah|early|sunrise|am)\b/i.test(lower)) {
    breakdown.timeContext = 'Early Morning';
  } else if (/\b(night|raat|late)\b/i.test(lower)) {
    breakdown.timeContext = 'Night';
  }

  if (/\b(study|studies|studying|padhai|padhna|read|learn|exam)\b/i.test(lower)) {
    breakdown.action = 'Study';
  } else if (/\b(work|working|job|mehnat|code|build)\b/i.test(lower)) {
    breakdown.action = 'Work / Build';
  } else if (/\b(save|invest|budget|savings)\b/i.test(lower)) {
    breakdown.action = 'Save / Invest';
  }

  if (/\b(every day|daily|rozana|har roz|har shaam|every evening|consistently)\b/i.test(lower)) {
    breakdown.frequency = 'Every Day (Daily Consistency)';
  }

  return breakdown;
}

// ── Step 1.6: Dynamic 2-Pass Visual Intent & Archetype Scene Builder ─────────
export function resolveSemanticHighlightColor(text: string, role?: string): string {
  return detectEmotionalTone(text, role).semanticColor;
}

export function selectProtagonistDrawingId(contextText: string): string {
  const domain = detectTranscriptDomain(contextText);
  if (domain === 'business-finance') {
    return WHITEBOARD_2D_BY_ID['working-professional']?.id || 'character_thinking';
  }
  if (domain === 'creator-media') {
    return WHITEBOARD_2D_BY_ID['explaining-character']?.id || 'character_thinking';
  }
  if (domain === 'fitness-health') {
    return WHITEBOARD_2D_BY_ID['gym-trainer']?.id || 'character_thinking';
  }
  return WHITEBOARD_2D_BY_ID['thinking-person']?.id || 'character_thinking';
}

export function buildDynamicWhiteboardScenes(
  words: ReelWord[],
  transcript: string,
  durationSeconds: number,
  topicTitle?: string
): { scenes: WhiteboardScene[]; ledgerSummary: any } {
  const cleanTopic = (topicTitle || 'Key Principles').trim();
  const effectiveTranscript =
    transcript && transcript.trim().length > 0
      ? transcript
      : durationSeconds >= 15
        ? `Understanding ${cleanTopic} starts with one clear mindset shift that separates consistent winners from everyone else today. First, focus deeply on the core daily habit behind ${cleanTopic} instead of chasing quick shortcuts. Next, apply ${cleanTopic} step by step with simple measurable checkpoints every single week. In short, ${cleanTopic} turns small focused actions into compounding, lasting results over time.`
        : `Understanding ${cleanTopic} starts with one clear idea. In short, ${cleanTopic} turns small actions into lasting results.`;

  const effectiveWords: ReelWord[] =
    words && words.length > 0
      ? words
      : (() => {
          const tokens = effectiveTranscript.trim().split(/\s+/).filter(Boolean);
          const step = Math.max(0.15, durationSeconds / Math.max(1, tokens.length));
          return tokens.map((word, idx) => ({
            word,
            start: +(idx * step).toFixed(2),
            end: +((idx + 1) * step).toFixed(2),
          }));
        })();
  const beats = segmentScriptIntoBeats(effectiveWords, durationSeconds);
  const ledger = new WhiteboardAssetLedger(effectiveWords.length + Math.round(durationSeconds));
  const used2dIds = new Set<string>();
  const preferredCategories = inferPreferredCategories(`${effectiveTranscript} ${topicTitle || ''}`);
  const protagonistDrawingId = selectProtagonistDrawingId(`${effectiveTranscript} ${topicTitle || ''}`);
  const scenes: WhiteboardScene[] = [];
  const totalBeats = Math.max(1, beats.length);
  const conceptBreakdown = extractConceptBreakdown(effectiveTranscript);

  beats.forEach((beat, bIdx) => {
    const lower = beat.text.toLowerCase();
    const duration = +(Math.max(3, beat.end - beat.start).toFixed(3));
    const timeLabel = `STEP ${bIdx + 1} (${formatSecondsToTimer(beat.start)} - ${formatSecondsToTimer(beat.end)})`;

    // 1. Role detection
    let role: VisualIntent['role'] = 'explain';
    if (bIdx === 0) role = 'hook';
    else if (bIdx === 1) role = 'problem';
    else if (bIdx === totalBeats - 1) role = 'cta';
    else if (/\b(vs|versus|instead of|compared to|difference|better than)\b/.test(lower)) role = 'comparison';
    else if (/\b(\d+|percent|%|million|billion|k|double|triple|rate)\b/.test(lower)) role = 'stat';
    else if (/\b(first|second|third|step|then|finally|phase|method)\b/.test(lower)) role = 'steps';
    else if (/\b(for example|like|instance|imagine|suppose|every day|after)\b/.test(lower)) role = 'example';

    const semanticSceneColor = resolveSemanticHighlightColor(beat.text, role);
    const explanationLines = extractExplanationLinesFromBeat(beat.text, semanticSceneColor);

    // 2. Concrete Metaphor & 2D Illustration Extraction
    let matchedMetaphorKey = '';
    let heroDrawingId = 'character_thinking';

    const matched2d = resolveBestWhiteboard2dAsset(`${beat.text} ${topicTitle || ''}`, used2dIds, 10, preferredCategories, effectiveTranscript);
    if (matched2d) {
      heroDrawingId = matched2d.entry.id;
      matchedMetaphorKey = matched2d.entry.category;
      used2dIds.add(matched2d.entry.id);
    } else {
      for (const [key, variants] of Object.entries(METAPHOR_MAP)) {
        if (lower.includes(key)) {
          matchedMetaphorKey = key;
          const candidateAssets = variants.map(v => ({ id: v, familyId: key, score: 90 }));
          heroDrawingId = ledger.selectBestAsset(candidateAssets, bIdx);
          break;
        }
      }

      if (!matchedMetaphorKey) {
        // Semantic fallback matching via vector drawings
        const matchedDef = resolveVectorDrawing(beat.text);
        heroDrawingId = ledger.selectBestAsset(
          [{ id: matchedDef.id, familyId: matchedDef.category, score: 75 }],
          bIdx
        );
      }
    }

    // 3. Archetype Selection with Pacing Rules
    let candidateArchetypes: WhiteboardArchetype[] = ['hero_center', 'hub_spoke'];
    let modality: HeroModality = 'illustrative_doodle';

    if (role === 'hook') {
      candidateArchetypes = ['keyword_slam', 'hero_center'];
      modality = 'kinetic_keyword';
    } else if (role === 'stat') {
      candidateArchetypes = ['stat_callout', 'chart_scene'];
      modality = 'hand_drawn_chart';
    } else if (role === 'comparison') {
      candidateArchetypes = ['split_comparison', 'before_after'];
      modality = 'structured_diagram';
    } else if (role === 'steps') {
      candidateArchetypes = ['step_ladder', 'checklist'];
      modality = 'structured_diagram';
    } else if (role === 'problem') {
      candidateArchetypes = ['character_bubble', 'hero_center', 'split_story'];
      modality = 'illustrative_doodle';
    } else if (role === 'cta') {
      candidateArchetypes = ['keyword_slam', 'hero_center', 'hub_spoke'];
      modality = 'kinetic_keyword';
    } else if (/\b(habit|loop|cycle|repeat|every day|daily)\b/.test(lower)) {
      candidateArchetypes = ['cycle_loop', 'split_story', 'hero_center'];
      modality = 'structured_diagram';
    } else {
      // Plain narrative/explanation beats use natural story layouts instead of forcing funnels/checklists
      const storyPool: WhiteboardArchetype[] = ['split_story', 'hero_center', 'character_bubble', 'hub_spoke'];
      candidateArchetypes = [
        storyPool[bIdx % storyPool.length],
        storyPool[(bIdx + 1) % storyPool.length],
      ];
    }

    const archetype = ledger.pickDiverseArchetype(candidateArchetypes, totalBeats, bIdx);
    ledger.recordUsage(heroDrawingId, matchedMetaphorKey || 'general', undefined, archetype);

    // 4. Headline generation (max 4-5 punchy words, never repeating subtitle verbatim)
    const headlineWords = beat.text.split(/\s+/).slice(0, 4).join(' ');
    const headline = condenseToWhiteboardPhrase(headlineWords) || `Key Step ${bIdx + 1}`;

    // 5. Stat data extraction ONLY if a real number exists in narration (never fabricate '85%')
    const numMatch = beat.text.match(/(\$?\d+[\d,.]*%?|\d+\s*(?:percent|x|k|m))/i);
    const bigStat = numMatch ? numMatch[1] : undefined;
    const effectiveArchetype: WhiteboardArchetype =
      (archetype === 'stat_callout' || archetype === 'chart_scene') && !bigStat
        ? 'split_story'
        : archetype;

    // 6. Smart story-driven transition selection
    const prevScene = bIdx > 0 ? scenes[bIdx - 1] : undefined;
    const transition: WhiteboardScene['transition'] =
      role === 'comparison' || role === 'problem'
        ? 'element_exit'
        : prevScene && prevScene.archetype === effectiveArchetype
          ? 'match_cut'
          : role === 'cta' || (bIdx > 0 && bIdx % 4 === 0)
            ? 'erase_wipe'
            : 'camera_pan';

    const visualIntent: VisualIntent = {
      beatIndex: bIdx,
      role,
      takeaway: headline,
      type: role === 'stat' ? 'stat' : role === 'comparison' ? 'comparison' : 'concept',
      entities: [matchedMetaphorKey || 'concept'],
      action: role === 'steps' ? 'progress' : role === 'comparison' ? 'contrast' : 'reveal',
      emotion: role === 'problem' ? 'tension' : 'clarity',
      metaphors: [matchedMetaphorKey || heroDrawingId],
      soundOffTest: `${headline} represented by ${heroDrawingId}`,
    };

    const beatStartIdx = effectiveWords.findIndex((w) => w.end >= beat.start - 0.05);
    const beatEndIdx = effectiveWords.findLastIndex((w) => w.start <= beat.end + 0.05);
    const sceneWordsSlice = effectiveWords.slice(
      Math.max(0, beatStartIdx),
      Math.max(1, (beatEndIdx >= 0 ? beatEndIdx : effectiveWords.length - 1) + 1)
    );

    const characterDrawingId = protagonistDrawingId;

    // Build 3 supporting visual items with distinct semantic 2D illustrations + spoken timestamps
    const clauseCandidates = beat.text
      .split(/[,;:.!?،۔]+/)
      .map((c) => c.trim())
      .filter((c) => c.length >= 4);
    const rawItemTexts = clauseCandidates.length >= 2
      ? clauseCandidates.slice(0, 3)
      : explanationLines.map((l) => l.text).slice(0, 3);
    const isSchoolStory = detectTranscriptDomain(effectiveTranscript) === 'education-school';
    const pickUnusedFallback = (labelText: string): string => {
      if (isSchoolStory) {
        const schoolPool = [
          'student-education', 'open-book', 'reading', 'taking-notes',
          'ideas-innovation', 'research-discovery', 'achievement',
          'college_building', 'boy_studying_desk', 'student_boy_walking',
        ];
        const unusedSchool = schoolPool.find((id) => !used2dIds.has(id));
        if (unusedSchool) {
          used2dIds.add(unusedSchool);
          return unusedSchool;
        }
      }
      const vec = resolveVectorDrawing(labelText);
      if (!used2dIds.has(vec.id)) {
        used2dIds.add(vec.id);
        return vec.id;
      }
      const unused2d = Object.keys(WHITEBOARD_2D_BY_ID).find((id) => !used2dIds.has(id));
      if (unused2d) {
        used2dIds.add(unused2d);
        return unused2d;
      }
      return vec.id;
    };

    const richSupportingItems = rawItemTexts.map((txt, li) => {
      const m2d = resolveBestWhiteboard2dAsset(txt, used2dIds, 8, preferredCategories, effectiveTranscript);
      let chosenId: string;
      if (m2d) {
        used2dIds.add(m2d.entry.id);
        chosenId = m2d.entry.id;
      } else {
        chosenId = pickUnusedFallback(txt);
      }
      const matchedTime = resolveSpokenAppearTime(txt, sceneWordsSlice, beat.start + ((li + 1) / (rawItemTexts.length + 2)) * duration);
      return {
        id: `item-${li}`,
        text: condenseToWhiteboardPhrase(txt) || txt.slice(0, 36),
        drawingId: chosenId,
        isHighlight: li === 0,
        appearAtSec: matchedTime.appearAtSec,
        wordIndex: matchedTime.wordIndex,
      };
    });

    const bottomCardLabels = (
      richSupportingItems.length >= 3
        ? richSupportingItems.map((i) => i.text)
        : [
            headline,
            explanationLines[0]?.highlightWord || 'Clear Focus',
            explanationLines[1]?.highlightWord || 'Daily Action',
          ]
    ).slice(0, 3);
    const richBottomCards = bottomCardLabels.map((lbl, ci) => {
      const m2d = resolveBestWhiteboard2dAsset(`${lbl} ${beat.text}`, used2dIds, 8, preferredCategories, effectiveTranscript);
      let chosenId: string;
      if (m2d) {
        used2dIds.add(m2d.entry.id);
        chosenId = m2d.entry.id;
      } else {
        chosenId = pickUnusedFallback(lbl);
      }
      const matchedTime = resolveSpokenAppearTime(lbl, sceneWordsSlice, beat.start + (0.68 + ci * 0.08) * duration);
      return {
        label: condenseToWhiteboardPhrase(lbl) || lbl.slice(0, 24),
        drawingId: chosenId,
        appearAtSec: matchedTime.appearAtSec,
        wordIndex: matchedTime.wordIndex,
      };
    });

    const heroTiming = resolveSpokenAppearTime(
      `${matchedMetaphorKey} ${headline}`,
      sceneWordsSlice,
      beat.start + duration * 0.34
    );

    scenes.push({
      id: `wb-scene-${bIdx}`,
      sceneIndex: bIdx,
      wordStartIndex: beatStartIdx >= 0 ? beatStartIdx : 0,
      wordEndIndex: beatEndIdx >= Math.max(0, beatStartIdx) ? beatEndIdx : Math.max(0, beatStartIdx),
      startTime: beat.start,
      endTime: beat.end,
      duration,
      timeLabel,
      explanationLines,
      archetype: effectiveArchetype,
      modality,
      visualIntent,
      headline,
      characterDrawingId,
      thoughtText: explanationLines[0]?.text || headline,
      thoughtAppearAtSec: +(beat.start + Math.min(0.4, duration * 0.12)).toFixed(2),
      bracketHeader: visualIntent.role === 'problem' ? 'Key Challenges...' : 'Key Points...',
      sideNote: explanationLines[1]?.text || `${headline} in action.`,
      sideNoteAppearAtSec: resolveSpokenAppearTime(explanationLines[1]?.text || headline, sceneWordsSlice, beat.start + duration * 0.55).appearAtSec,
      bottomSubhead: explanationLines[explanationLines.length - 1]?.text || headline,
      bottomCards: richBottomCards,
      heroVisual: {
        drawingId: heroDrawingId,
        label: headline,
        metaphor: matchedMetaphorKey,
        scale: 1,
        appearAtSec: heroTiming.appearAtSec,
        wordIndex: heroTiming.wordIndex,
      },
      supportingItems: richSupportingItems,
      statData: (effectiveArchetype === 'stat_callout' || effectiveArchetype === 'chart_scene') && bigStat ? {
        number: bigStat,
        metric: beat.text.split(/\s+/).slice(0, 3).join(' '),
        trend: 'up',
        context: beat.text.slice(0, 40),
      } : undefined,
      comparisonData: effectiveArchetype === 'split_comparison' || effectiveArchetype === 'before_after' ? {
        leftTitle: 'Traditional',
        leftItem: beat.text.split(/\s+/).slice(0, 4).join(' '),
        leftIcon: 'comparison_cross_error',
        rightTitle: 'With AI',
        rightItem: beat.text.split(/\s+/).slice(-4).join(' '),
        rightIcon: 'comparison_checkmark_success',
      } : undefined,
      chartData: undefined,
      transition,
      accentColor: semanticSceneColor,
      animationPlan: {
        drawOrder:
          effectiveArchetype === 'keyword_slam'
            ? ['headline', 'highlights', 'hero', 'arrows']
            : effectiveArchetype === 'character_bubble'
              ? ['character', 'headline', 'arrows', 'highlights', 'hero']
              : ['headline', 'character', 'arrows', 'hero', 'highlights', 'supporting'],
        headlineAppearSec: +beat.start.toFixed(2),
        characterAppearSec: +(beat.start + Math.min(0.4, duration * 0.12)).toFixed(2),
        heroDrawSec: heroTiming.appearAtSec,
        arrowDrawSec: +(beat.start + duration * 0.28).toFixed(2),
        highlightAppearSec: +(beat.start + duration * 0.22).toFixed(2),
        transitionOut: transition,
      },
    });
  });

  return { scenes, ledgerSummary: ledger.getSummary() };
}


// ── Step 2: Compute timing from word indices ──────────────────────────────────

function resolveSpokenAppearTime(
  phrase: string,
  sceneWords: ReelWord[],
  fallbackSec: number
): { appearAtSec: number; wordIndex?: number } {
  if (!sceneWords || sceneWords.length === 0) {
    return { appearAtSec: +fallbackSec.toFixed(2) };
  }
  const tokens = (phrase || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);
  for (const tok of tokens) {
    const idx = sceneWords.findIndex((w) =>
      w.word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(tok)
    );
    if (idx !== -1) {
      return {
        appearAtSec: +(Number(sceneWords[idx].start) || fallbackSec).toFixed(2),
        wordIndex: idx,
      };
    }
  }
  return { appearAtSec: +fallbackSec.toFixed(2) };
}

function computePointTiming(
  wordStartIndex: number,
  wordEndIndex: number,
  words: ReelWord[],
  durationSeconds: number
): { startTime: number; endTime: number; focusStartTime: number; focusEndTime: number } {
  if (!words.length) {
    return { startTime: 0, endTime: durationSeconds, focusStartTime: 0, focusEndTime: durationSeconds };
  }

  const safeStart = Math.max(0, Math.min(wordStartIndex, words.length - 1));
  const safeEnd = Math.max(safeStart, Math.min(wordEndIndex, words.length - 1));

  const firstWord = words[safeStart];
  const lastWord = words[safeEnd];

  const focusStart = Math.max(0, Number(firstWord?.start ?? 0) - WB_REVEAL_LEAD_SECONDS);
  const focusEnd = Math.min(durationSeconds, Math.max(Number(lastWord?.end ?? durationSeconds), focusStart + WB_MIN_DISPLAY_SECONDS));

  return {
    startTime: +(focusStart.toFixed(3)),
    endTime: +(focusEnd.toFixed(3)),
    focusStartTime: +(focusStart.toFixed(3)),
    focusEndTime: +(focusEnd.toFixed(3)),
  };
}

// ── Step 3: Text validation & cleanup ────────────────────────────────────────

export function condenseToWhiteboardPhrase(text: string): string {
  if (!text) return '';
  const cleaned = text
    .replace(/^(one of the|we need to|make sure to|you have to|it is important to|trying to|basically|actually|in order to|the first step is to|always remember to|so here is why|let's talk about)\s+/i, '')
    .trim();
  const words = cleaned.split(/\s+/);
  return words.length <= WB_MAX_WORDS_PER_POINT ? cleaned : words.slice(0, WB_MAX_WORDS_PER_POINT).join(' ');
}

function clampText(text: string, maxChars: number): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

function splitLongToken(token: string, charsPerLine: number): string[] {
  if (token.length <= charsPerLine) return [token];
  const parts: string[] = [];
  for (let i = 0; i < token.length; i += charsPerLine) parts.push(token.slice(i, i + charsPerLine));
  return parts;
}

export function wrapWhiteboardText(
  text: string,
  charsPerLine: number = WB_MAX_CHARS_PER_LINE,
  maxLines: number = WB_MAX_LINES_PER_POINT
): string {
  const words = clampText(text, charsPerLine * maxLines)
    .split(/\s+/)
    .filter(Boolean)
    .flatMap(w => splitLongToken(w, charsPerLine));
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= charsPerLine || !current) {
      current = next;
      continue;
    }
    lines.push(current);
    current = word;
    if (lines.length >= maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);

  return lines.join('\n') || clampText(text, charsPerLine);
}

function countLines(text: string): number {
  return text ? text.split('\n').length : 0;
}

// ── Step 4: Layout validation & fit check ─────────────────────────────────────

export type LayoutDiagnostic = {
  isValid: boolean;
  issues: string[];
  boardDiagnostics: Array<{
    boardIndex: number;
    pointCount: number;
    usedRows: number;
    exceedsLimit: boolean;
  }>;
};

export function validateWhiteboardLayout(
  title: string,
  points: WhiteboardPoint[],
  conclusion: string
): LayoutDiagnostic {
  const issues: string[] = [];
  const boardDiagnostics: LayoutDiagnostic['boardDiagnostics'] = [];
  let isValid = true;

  const pointsByBoard: Record<number, WhiteboardPoint[]> = {};
  points.forEach(p => {
    const idx = p.boardIndex ?? 0;
    if (!pointsByBoard[idx]) pointsByBoard[idx] = [];
    pointsByBoard[idx].push(p);
  });

  const maxBoardIndex = Math.max(0, ...points.map(p => p.boardIndex ?? 0));

  for (let bIdx = 0; bIdx <= maxBoardIndex; bIdx++) {
    const boardPoints = pointsByBoard[bIdx] || [];

    if (boardPoints.length > WB_MAX_POINTS_PER_BOARD) {
      isValid = false;
      issues.push(`Board ${bIdx}: ${boardPoints.length} points > max ${WB_MAX_POINTS_PER_BOARD}. Excess will be split.`);
    }

    const titleWrapped = wrapWhiteboardText(title, WB_MAX_CHARS_PER_LINE, 2);
    const titleRows = countLines(titleWrapped);
    const onLastBoard = bIdx === maxBoardIndex;
    const concRows = (onLastBoard && conclusion) ? countLines(wrapWhiteboardText(conclusion, WB_MAX_CHARS_PER_LINE, 2)) + 1 : 0;

    const pointRows = boardPoints.slice(0, WB_MAX_POINTS_PER_BOARD).reduce((sum, p) => {
      const wrapped = wrapWhiteboardText(p.text, WB_MAX_CHARS_PER_LINE, WB_MAX_LINES_PER_POINT);
      return sum + countLines(wrapped) + 1;
    }, 0);

    const maxRows = 12;
    const usedRows = titleRows + 1 + pointRows + concRows;
    const exceedsLimit = usedRows > maxRows;

    if (exceedsLimit) {
      isValid = false;
      issues.push(`Board ${bIdx}: ${usedRows} rows > ${maxRows}. Content will overflow.`);
    }

    boardDiagnostics.push({ boardIndex: bIdx, pointCount: boardPoints.length, usedRows, exceedsLimit });
  }

  return { isValid, issues, boardDiagnostics };
}

// ── Step 5: Auto-fix layout ───────────────────────────────────────────────────

export function autoFixWhiteboardLayout(
  title: string,
  points: WhiteboardPoint[],
  conclusion: string,
  durationSeconds: number
): { points: WhiteboardPoint[]; conclusionTime: number } {
  const condensed = points.map(p => ({
    ...p,
    text: condenseToWhiteboardPhrase(p.text),
  }));

  const totalBoards = Math.ceil(condensed.length / WB_MAX_POINTS_PER_BOARD);
  const fixed: WhiteboardPoint[] = condensed.map((p, idx) => {
    const newBoardIndex = Math.floor(idx / WB_MAX_POINTS_PER_BOARD);

    const timingValid =
      Number.isFinite(p.startTime) &&
      Number.isFinite(p.endTime) &&
      p.endTime > p.startTime + 0.1 &&
      p.focusStartTime >= 0 &&
      p.focusEndTime > p.focusStartTime;

    if (timingValid) {
      return { ...p, boardIndex: newBoardIndex };
    }

    const boardDuration = durationSeconds / Math.max(1, totalBoards);
    const boardStart = newBoardIndex * boardDuration;
    const orderInBoard = idx % WB_MAX_POINTS_PER_BOARD;
    const segDuration = boardDuration / WB_MAX_POINTS_PER_BOARD;
    const t0 = boardStart + orderInBoard * segDuration;
    const t1 = Math.min(durationSeconds, t0 + Math.max(WB_MIN_DISPLAY_SECONDS, segDuration - 0.2));

    return {
      ...p,
      boardIndex: newBoardIndex,
      startTime: +(t0.toFixed(3)),
      endTime: +(t1.toFixed(3)),
      focusStartTime: +(t0.toFixed(3)),
      focusEndTime: +(t1.toFixed(3)),
    };
  });

  const conclusionTime = +(Math.max(1, durationSeconds - 1.5).toFixed(3));
  return { points: fixed, conclusionTime };
}

// ── Step 5.5: Rich 2D Storyboard Infographic Data Generator ─────────────────

export function planWhiteboardInfographicData(
  transcript: string,
  topicTitle?: string,
  durationSeconds: number = 30
): WhiteboardStoryInfographicProps {
  const cleanTranscript = (transcript || '').trim();
  const rawTitle = (topicTitle || '').trim();

  // Helper to split a phrase or title into prefix + accent
  const splitTitle = (text: string, defaultPrefix: string, defaultAccent: string) => {
    if (!text) return { prefix: defaultPrefix, accent: defaultAccent };
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length <= 2) return { prefix: words[0] || defaultPrefix, accent: words.slice(1).join(' ') || defaultAccent };
    const midpoint = Math.max(1, Math.floor(words.length / 2));
    return {
      prefix: words.slice(0, midpoint).join(' '),
      accent: words.slice(midpoint).join(' '),
    };
  };

  // Extract real spoken sentences directly from user speech (Zero fake demo scripts)
  const spokenSentences = cleanTranscript
    .split(/[.!?\n]+/)
    .map((s) => s.trim().replace(/^[^a-zA-Z0-9]+/, ''))
    .filter((s) => s.length > 5);

  const fallbackTitle = spokenSentences[0]
    ? spokenSentences[0].slice(0, 36)
    : 'Key Insight';

  const titleData = splitTitle(rawTitle || fallbackTitle, 'Core', 'Takeaway');

  const thoughtText = spokenSentences[1]
    ? (spokenSentences[1].endsWith('?') ? spokenSentences[1] : `${spokenSentences[1]}?`)
    : 'What is the most critical principle to understand?';

  const bracketItems: InfographicBracketItem[] = [
    { label: (spokenSentences[2] || spokenSentences[0] || 'First Milestone').slice(0, 26), icon: 'lightbulb_idea' },
    { label: (spokenSentences[3] || spokenSentences[1] || 'Core Strategy').slice(0, 26), icon: 'growth_chart' },
    { label: (spokenSentences[4] || spokenSentences[2] || 'Key Outcome').slice(0, 26), icon: 'target_bullseye' },
  ];

  const centerStatement = spokenSentences[5]
    ? spokenSentences[5].slice(0, 52)
    : spokenSentences[0]
    ? spokenSentences[0].slice(0, 52)
    : 'Action and clarity compound into major results.';

  const sideNote = spokenSentences[6]
    ? spokenSentences[6].slice(0, 48)
    : 'Consistent progress creates undeniable breakthroughs.';

  const bottomCards: InfographicBottomCard[] = [
    { label: (spokenSentences[7] || 'Key Principle').slice(0, 20), icon: 'lightbulb_idea' },
    { label: (spokenSentences[8] || 'Daily Focus').slice(0, 20), icon: 'growth_chart' },
    { label: (spokenSentences[9] || 'Clear Execution').slice(0, 20), icon: 'target_bullseye' },
    { label: (spokenSentences[10] || 'Long-Term Impact').slice(0, 20), icon: 'character_happy' },
  ];

  const heroVisual = resolveVectorDrawing(cleanTranscript);

  return {
    titlePrefix: titleData.prefix,
    titleAccent: titleData.accent,
    thoughtText: thoughtText.slice(0, 55),
    bracketHeader: 'Key principles in this video...',
    bracketItems,
    centerStatement,
    heroLabel: ((heroVisual as { label?: string } | undefined)?.label || 'CORE IDEA').slice(0, 16),
    heroType: heroVisual?.id || 'lightbulb_idea',
    sideNote,
    bottomSubhead: 'Clear execution today... Real results tomorrow.',
    bottomCards,
    showHand: true,
  };
}

// ── Step 6: Semantic Deterministic Fallback Planner ───────────────────────────

export function planDeterministicWhiteboard(input: WhiteboardPlanInput): WhiteboardPlan {
  const duration = Math.max(8, Number(input.durationSeconds) || 30);
  const words = input.words || [];

  const scriptLang = input.transcript && /[\u0600-\u06FF]/.test(input.transcript)
    ? { language: 'ur' as const, direction: 'rtl' as const }
    : input.transcript && /[\u0900-\u097F]/.test(input.transcript)
    ? { language: 'hi' as const, direction: 'ltr' as const }
    : { language: 'en' as const, direction: 'ltr' as const };

  const segments = Array.isArray(input.segments) && input.segments.length > 0
    ? input.segments
    : [{ start: 0, end: duration, text: input.transcript || '' }];

  // Determine target board count: <= 30s -> 2 boards, > 30s -> 2-3 boards
  const maxBoards = duration <= 35 ? 2 : Math.min(3, Math.ceil(duration / 25));
  const pointsPerBoard = 2;
  const totalTargetPoints = Math.min(segments.length, maxBoards * pointsPerBoard);
  const stride = Math.max(1, Math.floor(segments.length / Math.max(1, totalTargetPoints)));

  const selectedSegments: typeof segments = [];
  for (let i = 0; i < segments.length && selectedSegments.length < totalTargetPoints; i += stride) {
    selectedSegments.push(segments[i]);
  }

  const title = input.topicTitle || (scriptLang.language === 'ur' ? 'اہم نکات' : 'Key Insights');

  const points: WhiteboardPoint[] = selectedSegments.map((seg, idx) => {
    const boardIndex = Math.min(maxBoards - 1, Math.floor(idx / pointsPerBoard));
    const iconName = ['lightbulb', 'chart', 'target', 'star', 'rocket', 'checkmark', 'brain', 'trophy'][idx % 8];
    const drawingDef = resolveVectorDrawing(seg.text);

    const segWords = words.filter(w => w.start >= seg.start - 0.1 && w.end <= seg.end + 0.1);
    const tStart = segWords.length > 0 ? Math.max(0, segWords[0].start - WB_REVEAL_LEAD_SECONDS) : seg.start;
    const tEnd = segWords.length > 0
      ? Math.min(duration, Math.max(segWords[segWords.length - 1].end, tStart + WB_MIN_DISPLAY_SECONDS))
      : Math.max(seg.end, seg.start + WB_MIN_DISPLAY_SECONDS);

    return {
      text: condenseToWhiteboardPhrase(seg.text),
      startTime: +(tStart.toFixed(3)),
      endTime: +(tEnd.toFixed(3)),
      focusStartTime: +(tStart.toFixed(3)),
      focusEndTime: +(tEnd.toFixed(3)),
      markerColor: POINT_COLORS[idx % POINT_COLORS.length],
      bulletType: (idx % 2 === 0 ? 'number' : 'check') as WhiteboardPoint['bulletType'],
      isHighlight: idx % 2 === 1,
      icon: iconName,
      drawingId: drawingDef.id,
      boardIndex,
      focusType: (idx % 2 === 0 ? 'highlight' : 'underline') as WhiteboardPoint['focusType'],
    };
  });

  const infographicData = planWhiteboardInfographicData(input.transcript, input.topicTitle, duration);
  const { scenes, ledgerSummary } = buildDynamicWhiteboardScenes(words, input.transcript, duration, input.topicTitle);

  const plan: WhiteboardPlan = {
    title,
    titleColor: COLORS.title,
    layoutType: 'infographic',
    infographicData,
    showHand: true,
    language: scriptLang.language,
    direction: scriptLang.direction,
    points,
    conclusion: scriptLang.language === 'ur' ? 'سبق مکمل ہوا۔' : 'Key takeaway unlocked.',
    conclusionTime: +(Math.max(1, duration - 1.5).toFixed(3)),
    source: 'deterministic',
    aspectRatio: '9:16',
    scenes,
    assetLedgerSummary: ledgerSummary,
  };

  const diag = validateWhiteboardLayout(plan.title, plan.points, plan.conclusion);
  if (!diag.isValid) {
    const fixed = autoFixWhiteboardLayout(plan.title, plan.points, plan.conclusion, duration);
    plan.points = fixed.points;
    plan.conclusionTime = fixed.conclusionTime;
  }

  return plan;
}

// ── Step 7: Master AI Planner (Groq Qwen/OSS -> Gemini -> Deterministic) ──────

export async function planWhiteboardVideo(input: WhiteboardPlanInput): Promise<WhiteboardPlan> {
  const duration = Math.max(8, Number(input.durationSeconds) || 30);
  // Sort & clamp Whisper word timestamps to [0, duration]
  const words = [...(input.words || [])]
    .filter((w) => Number.isFinite(Number(w.start)) && Number.isFinite(Number(w.end)))
    .map((w) => {
      const start = Math.max(0, Math.min(duration, Number(w.start)));
      const end = Math.max(start, Math.min(duration, Number(w.end)));
      return { ...w, start, end };
    })
    .sort((a, b) => a.start - b.start);
  const transcript = input.transcript || '';

  // Long-form (>60s) 3-Layer Hierarchical Manifest:
  // Layer 1 (GlobalVideoBible) -> Layer 2 (30-45s Chunked AI Planner) -> Layer 3 (Deterministic Compiler)
  if (duration > 60 && (words.length > 0 || transcript.length > 600)) {
    try {
      const chunkedPlan = await planWhiteboardChunked(input, duration);
      if (chunkedPlan && chunkedPlan.scenes && chunkedPlan.scenes.length > 0) {
        return chunkedPlan;
      }
    } catch (chunkErr) {
      console.warn('[WB_PLANNER] Chunked long-form planner failed, falling back to single-pass:', chunkErr);
    }
  }

  // 1. Try Groq Cloud LLM First (50/50 Rotation + Failover across GROQ_API_KEY & GROQ_API_KEY_2)
  const groqKeys = getGroqApiKeysRotated();
  if (groqKeys.length > 0 && transcript) {
    for (let i = 0; i < groqKeys.length; i++) {
      try {
        console.log(`[WB_PLANNER] Generating whiteboard director blueprint via Groq Cloud LLM (key #${i + 1})...`);
        const planned = await callGroqWhiteboardDirector(input, groqKeys[i]);
        if (planned && planned.points && planned.points.length > 0 && planned.scenes && planned.scenes.length > 0) {
          console.log(`[WB_PLANNER] Groq director succeeded: ${planned.points.length} points, ${planned.scenes.length} scenes`);
          return planned;
        }
      } catch (groqErr) {
        console.warn(`[WB_PLANNER] Groq director key #${i + 1} failed:`, groqErr);
      }
    }
  }

  // 2. Try Gemini Fallback
  const geminiKey = input.apiKey || process.env.GEMINI_API_KEY;
  if (geminiKey && transcript) {
    try {
      console.log('[WB_PLANNER] Trying Gemini director fallback...');
      const planned = await callGeminiWhiteboardDirector(input, geminiKey);
      if (planned && planned.points && planned.points.length > 0 && planned.scenes && planned.scenes.length > 0) {
        return planned;
      }
    } catch (geminiErr) {
      console.warn('[WB_PLANNER] Gemini director fallback failed:', geminiErr);
    }
  }

  // 3. Robust Semantic Deterministic Fallback
  console.log('[WB_PLANNER] Falling back to semantic deterministic planner');
  return planDeterministicWhiteboard(input);
}

import { getGroqApiKeysRotated } from './groqKeyPool';

// ── Groq LLM Director Implementation ─────────────────────────────────────────

async function callGroqWhiteboardDirector(input: WhiteboardPlanInput, apiKey: string): Promise<WhiteboardPlan | null> {
  const duration = Math.max(8, Number(input.durationSeconds) || 30);
  const words = input.words || [];

  const wordIndexSummary = words
    .map((w, i) => `[${i}]"${w.word}"(${Number(w.start).toFixed(2)}s)`)
    .join(' ');

  const targetBoards = duration <= 35 ? 2 : Math.min(3, Math.ceil(duration / 25));

  const prompt = buildWhiteboardPrompt({
    transcript: input.transcript,
    durationSeconds: duration,
    wordIndexSummary: wordIndexSummary.slice(0, 12000),
    fontPersonality: input.boardStyle,
    showHand: true,
  });

  // Candidate models on Groq (parse & validate inside loop so malformed JSON retries next model)
  const models = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];

  for (const model of models) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
          temperature: 0.2,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const candidateJson = data?.choices?.[0]?.message?.content || '';
        if (candidateJson) {
          return parseAndValidatePlan(candidateJson, input, words, duration, 'groq-qwen');
        }
      }
    } catch (e) {
      console.warn(`[WB_PLANNER] Groq model ${model} error:`, e);
    }
  }

  return null;
}

// ── Gemini LLM Director Fallback ──────────────────────────────────────────────

async function callGeminiWhiteboardDirector(input: WhiteboardPlanInput, apiKey: string): Promise<WhiteboardPlan | null> {
  const duration = Math.max(8, Number(input.durationSeconds) || 30);
  const words = input.words || [];

  const wordIndexSummary = words
    .map((w, i) => `[${i}]"${w.word}"(${Number(w.start).toFixed(2)}s)`)
    .join(' ');

  const prompt = buildWhiteboardPrompt({
    transcript: input.transcript,
    durationSeconds: duration,
    wordIndexSummary: wordIndexSummary.slice(0, 12000),
    fontPersonality: input.boardStyle,
    showHand: true,
  });

  const candidateModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];
  let jsonString = '';

  for (const model of candidateModels) {
    try {
      const restRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      if (restRes.ok) {
        const data = await restRes.json();
        jsonString = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '')
          .replace(/^```json\s*/i, '').replace(/```$/, '').trim();
        if (jsonString) break;
      }
    } catch (e) {
      console.warn(`[WB_PLANNER] Gemini model ${model} error:`, e);
    }
  }

  if (!jsonString) return null;

  return parseAndValidatePlan(jsonString, input, words, duration, 'gemini');
}

// ── Shared Plan Parser & Validator ────────────────────────────────────────────

function parseAndValidatePlan(
  jsonString: string,
  input: WhiteboardPlanInput,
  words: ReelWord[],
  duration: number,
  source: 'groq-qwen' | 'gemini'
): WhiteboardPlan {
  const result = JSON.parse(jsonString);

  const detectedLang: 'ur' | 'hi' | 'en' = result.language || (
    input.transcript && /[\u0600-\u06FF]/.test(input.transcript) ? 'ur' :
    input.transcript && /[\u0900-\u097F]/.test(input.transcript) ? 'hi' : 'en'
  );
  const detectedDir: 'rtl' | 'ltr' = result.direction || (detectedLang === 'ur' ? 'rtl' : 'ltr');

  const rawPoints: RawLLMPoint[] = Array.isArray(result.points) ? result.points : [];
  const validatedPoints: WhiteboardPoint[] = rawPoints.map((p, i) => {
    const safeMaxIdx = Math.max(0, words.length - 1);
    const wsi = Math.max(0, Math.min(Number(p.wordStartIndex) || 0, safeMaxIdx));
    const wei = Math.max(wsi, Math.min(Number(p.wordEndIndex) || wsi, safeMaxIdx));

    const timing = computePointTiming(wsi, wei, words, duration);

    const iconKey = String(p.icon || 'lightbulb').toLowerCase().trim();
    const drawingDef = (p.drawingId && WHITEBOARD_VECTOR_DRAWINGS[p.drawingId])
      ? WHITEBOARD_VECTOR_DRAWINGS[p.drawingId]
      : resolveVectorDrawing(`${p.text || ''} ${iconKey}`);

    return {
      text: condenseToWhiteboardPhrase(String(p.text || '')),
      title: p.title ? String(p.title) : undefined,
      ...timing,
      markerColor: String(p.markerColor || POINT_COLORS[i % POINT_COLORS.length]),
      bulletType: ((p.bulletType as WhiteboardPoint['bulletType']) || (i % 2 === 0 ? 'number' : 'check')),
      isHighlight: Boolean(p.isHighlight || i % 2 === 1),
      icon: iconKey,
      drawingId: drawingDef.id,
      boardIndex: Math.max(0, Number(p.boardIndex) || 0),
      focusType: ((p.focusType as WhiteboardPoint['focusType']) || 'highlight'),
    };
  });

  const rawInfo = result.infographic || result.infographicData;
  let infographicData: WhiteboardStoryInfographicProps | undefined;

  if (rawInfo && typeof rawInfo === 'object') {
    infographicData = {
      titlePrefix: String(rawInfo.titlePrefix || input.topicTitle || 'Key'),
      titleAccent: String(rawInfo.titleAccent || 'Takeaway'),
      thoughtText: String(rawInfo.thoughtText || 'What if I need resources later?'),
      bracketHeader: String(rawInfo.bracketHeader || 'Key factors to consider...'),
      bracketItems: Array.isArray(rawInfo.bracketItems) && rawInfo.bracketItems.length > 0
        ? rawInfo.bracketItems.map((item: any) => ({
            label: String(item.label || 'Key Insight'),
            icon: String(item.icon || 'lightbulb_idea'),
          }))
        : undefined,
      centerStatement: String(rawInfo.centerStatement || 'Consistent actions create lasting results.'),
      heroLabel: String(rawInfo.heroLabel || 'STRATEGY'),
      heroType: String(rawInfo.heroType || 'growth_chart'),
      sideNote: String(rawInfo.sideNote || 'It gives you freedom and clarity.'),
      bottomSubhead: String(rawInfo.bottomSubhead || 'Small steps today... Big benefits tomorrow.'),
      bottomCards: Array.isArray(rawInfo.bottomCards) && rawInfo.bottomCards.length > 0
        ? rawInfo.bottomCards.map((c: any) => ({
            label: String(c.label || 'Action Takeaway'),
            icon: String(c.icon || 'target_bullseye'),
          }))
        : undefined,
      showHand: true,
    };
  } else {
    infographicData = planWhiteboardInfographicData(input.transcript, input.topicTitle, duration);
  }

  const chosenLayout: WhiteboardPlan['layoutType'] =
    result.layoutType === 'cards' || result.layoutType === 'table' || result.layoutType === 'quiz'
      ? result.layoutType
      : 'infographic';

  const plan: WhiteboardPlan = {
    title: String(result.title || input.topicTitle || (detectedLang === 'ur' ? 'اہم معلومات' : 'Key Insights')),
    titleColor: COLORS.title,
    layoutType: chosenLayout,
    infographicData,
    showHand: true,
    language: detectedLang,
    direction: detectedDir,
    points: validatedPoints.length > 0 ? validatedPoints : planDeterministicWhiteboard(input).points,
    conclusion: String(result.conclusion || (detectedLang === 'ur' ? 'مکمل' : 'Key takeaway unlocked.')),
    conclusionTime: +(Math.max(1, duration - 1.5).toFixed(3)),
    source,
    aspectRatio: '9:16',
  };

  const diag = validateWhiteboardLayout(plan.title, plan.points, plan.conclusion);
  if (!diag.isValid) {
    const fixed = autoFixWhiteboardLayout(plan.title, plan.points, plan.conclusion, duration);
    plan.points = fixed.points;
    plan.conclusionTime = fixed.conclusionTime;
  }

  // ── MANDATORY SCENE GUARANTEE ─────────────────────────────────────────────
  // Rule: every single whiteboard video MUST have scenes. No exceptions.
  if (Array.isArray(result.scenes) && result.scenes.length > 0) {
    // Canonical Whisper word-index timeline: prefer wordStartIndex/wordEndIndex -> computePointTiming()
    // so scene transitions follow real spoken word boundaries instead of arbitrary equal splits.
    let wordCursor = 0;
    const totalScenes = result.scenes.length;

    const normalizedScenes: WhiteboardScene[] = result.scenes.map((s: any, idx: number) => {
      const stepDuration = duration / Math.max(1, totalScenes);
      const hasExplicitWordBounds =
        words.length > 0 &&
        Number.isFinite(Number(s.wordStartIndex)) &&
        Number.isFinite(Number(s.wordEndIndex));
      const hasValidExplicitTiming =
        typeof s.startTime === 'number' &&
        typeof s.endTime === 'number' &&
        Number.isFinite(s.startTime) &&
        Number.isFinite(s.endTime) &&
        s.endTime > s.startTime;

      let wsi: number | undefined;
      let wei: number | undefined;
      let startTime = +(idx * stepDuration).toFixed(2);
      let endTime = +(Math.min(duration, (idx + 1) * stepDuration).toFixed(2));

      if (hasExplicitWordBounds) {
        const safeMaxIdx = Math.max(0, words.length - 1);
        wsi = Math.max(0, Math.min(Number(s.wordStartIndex), safeMaxIdx));
        wei = Math.max(wsi, Math.min(Number(s.wordEndIndex), safeMaxIdx));
        const timing = computePointTiming(wsi, wei, words, duration);
        startTime = +timing.startTime.toFixed(2);
        endTime = +Math.min(duration, Math.max(startTime + 0.5, timing.endTime)).toFixed(2);
        wordCursor = Math.min(safeMaxIdx, wei + 1);
      } else if (hasValidExplicitTiming) {
        startTime = +Math.max(0, s.startTime).toFixed(2);
        endTime = +Math.min(duration, Math.max(startTime + 0.5, s.endTime)).toFixed(2);
        if (words.length > 0) {
          const matchedStart = words.findIndex((w) => w.end >= startTime);
          const matchedEnd = words.findLastIndex((w) => w.start <= endTime);
          wsi = matchedStart >= 0 ? matchedStart : wordCursor;
          wei = matchedEnd >= (wsi ?? 0) ? matchedEnd : wsi;
          wordCursor = Math.min(words.length - 1, (wei ?? wordCursor) + 1);
        }
      } else if (words.length > 0) {
        // Align sequentially against Whisper words by proportional token budget
        const remainingScenes = Math.max(1, totalScenes - idx);
        const remainingWords = Math.max(1, words.length - wordCursor);
        const sliceLen = Math.max(1, Math.round(remainingWords / remainingScenes));
        wsi = Math.min(words.length - 1, wordCursor);
        wei = idx === totalScenes - 1 ? words.length - 1 : Math.min(words.length - 1, wsi + sliceLen - 1);
        const timing = computePointTiming(wsi, wei, words, duration);
        startTime = +timing.startTime.toFixed(2);
        endTime = +Math.min(duration, Math.max(startTime + 0.5, timing.endTime)).toFixed(2);
        wordCursor = Math.min(words.length - 1, wei + 1);
      }

      const timeLabel = s.timeLabel || `STEP ${idx + 1} (${formatSecondsToTimer(startTime)} - ${formatSecondsToTimer(endTime)})`;

      // Resolve the drawingId — accepts 2D PNG catalog OR SVG vector drawings, falling back semantically
      const rawDrawingId = s.heroVisual?.drawingId || '';
      const matched2d = rawDrawingId && WHITEBOARD_2D_BY_ID[rawDrawingId]
        ? WHITEBOARD_2D_BY_ID[rawDrawingId]
        : null;
      const drawingDef = matched2d
        ? { id: matched2d.id }
        : (rawDrawingId && WHITEBOARD_VECTOR_DRAWINGS[rawDrawingId])
          ? WHITEBOARD_VECTOR_DRAWINGS[rawDrawingId]
          : resolveVectorDrawing(`${s.headline || ''} ${s.heroVisual?.label || ''}`);

      // Guarantee explanationLines are NEVER empty — extract from headline if needed
      const sceneRole = s.visualIntent?.role || (idx === 0 ? 'hook' : idx === result.scenes.length - 1 ? 'cta' : 'explain');
      const semanticColor = resolveSemanticHighlightColor(`${s.headline || ''} ${JSON.stringify(s.explanationLines || '')}`, sceneRole);
      let explLines: WhiteboardExplanationLine[] = [];
      if (Array.isArray(s.explanationLines) && s.explanationLines.length > 0) {
        explLines = s.explanationLines.map((el: any) => ({
          text: String(el.text || s.headline || ''),
          highlightWord: el.highlightWord || undefined,
          highlightColor: el.highlightColor || resolveSemanticHighlightColor(String(el.text || ''), sceneRole),
        }));
      } else {
        explLines = extractExplanationLinesFromBeat(
          s.headline || `Step ${idx + 1}`,
          semanticColor
        );
      }

      // Preserve structured statData without fabricating numbers
      const validatedStatData =
        s.statData && typeof s.statData === 'object' && String(s.statData.number || '').trim()
          ? {
              number: String(s.statData.number).trim(),
              metric: String(s.statData.metric || s.headline || 'Key Metric').trim(),
              trend: (s.statData.trend === 'down' || s.statData.trend === 'neutral' ? s.statData.trend : 'up') as 'up' | 'down' | 'neutral',
              context: s.statData.context ? String(s.statData.context).trim() : undefined,
            }
          : undefined;

      // Preserve structured comparisonData
      const validatedComparisonData =
        s.comparisonData && typeof s.comparisonData === 'object' && (s.comparisonData.leftItem || s.comparisonData.rightItem)
          ? {
              leftTitle: String(s.comparisonData.leftTitle || 'Before'),
              leftItem: String(s.comparisonData.leftItem || ''),
              leftIcon: s.comparisonData.leftIcon ? String(s.comparisonData.leftIcon) : undefined,
              rightTitle: String(s.comparisonData.rightTitle || 'After'),
              rightItem: String(s.comparisonData.rightItem || ''),
              rightIcon: s.comparisonData.rightIcon ? String(s.comparisonData.rightIcon) : undefined,
            }
          : undefined;

      // Preserve structured chartData only if labels and numeric values are valid
      const validatedChartData =
        s.chartData &&
        typeof s.chartData === 'object' &&
        Array.isArray(s.chartData.labels) &&
        Array.isArray(s.chartData.values) &&
        s.chartData.labels.length > 0 &&
        s.chartData.values.length > 0
          ? {
              type: (s.chartData.type === 'line' || s.chartData.type === 'pie' ? s.chartData.type : 'bar') as 'bar' | 'line' | 'pie',
              labels: s.chartData.labels.map((l: unknown) => String(l)),
              values: s.chartData.values.map((v: unknown) => Number(v) || 0),
              unit: s.chartData.unit ? String(s.chartData.unit) : undefined,
            }
          : undefined;

      // Preserve supportingItems (enriching each item with a semantic 2D drawingId if missing)
      const validatedSupportingItems = Array.isArray(s.supportingItems) && s.supportingItems.length > 0
        ? s.supportingItems.map((item: any, ii: number) => {
            const txt = String(item?.text || '').trim();
            const rawItemDraw = item?.drawingId ? String(item.drawingId) : '';
            const resolvedItemDraw =
              (rawItemDraw && (WHITEBOARD_2D_BY_ID[rawItemDraw] || WHITEBOARD_VECTOR_DRAWINGS[rawItemDraw]))
                ? rawItemDraw
                : (resolveBestWhiteboard2dAsset(txt, undefined, 8)?.entry.id || resolveVectorDrawing(txt).id);
            return {
              id: String(item?.id || `item-${ii}`),
              text: txt,
              drawingId: resolvedItemDraw,
              isHighlight: Boolean(item?.isHighlight),
            };
          }).filter((item: { text: string }) => item.text.length > 0)
        : explLines.slice(0, 3).map((el, ii) => ({
            id: `item-${ii}`,
            text: el.text,
            drawingId: resolveBestWhiteboard2dAsset(el.text, undefined, 8)?.entry.id || resolveVectorDrawing(el.text).id,
            isHighlight: ii === 0,
          }));

      // Never allow stat_callout without real statData.number (prevents fabricated stats)
      const requestedArchetype = (s.archetype || 'split_story') as WhiteboardArchetype;
      const safeArchetype: WhiteboardArchetype =
        requestedArchetype === 'stat_callout' && !validatedStatData
          ? 'split_story'
          : requestedArchetype === 'chart_scene' && !validatedChartData && !validatedStatData
          ? 'split_story'
          : (requestedArchetype === 'split_comparison' || requestedArchetype === 'before_after') && !validatedComparisonData
          ? 'split_story'
          : requestedArchetype;

      const sceneWordsSlice =
        words.length > 0 && wsi !== undefined && wei !== undefined
          ? words.slice(wsi, wei + 1)
          : [];
      const sceneDur = Math.max(0.5, endTime - startTime);
      const heroSpokenTiming = resolveSpokenAppearTime(
        `${s.headline || ''} ${s.heroVisual?.label || ''}`,
        sceneWordsSlice,
        startTime + sceneDur * 0.34
      );
      const syncedSupportingItems = validatedSupportingItems.map((it: { id: string; text: string; drawingId?: string; isHighlight?: boolean; appearAtSec?: number; wordIndex?: number }, li: number) => {
        const tm = resolveSpokenAppearTime(it.text, sceneWordsSlice, startTime + ((li + 1) / (validatedSupportingItems.length + 2)) * sceneDur);
        return {
          ...it,
          appearAtSec: it.appearAtSec ?? tm.appearAtSec,
          wordIndex: it.wordIndex ?? tm.wordIndex,
        };
      });
      const syncedBottomCards = (Array.isArray(s.bottomCards) && s.bottomCards.length > 0
        ? s.bottomCards.slice(0, 4).map((bc: any, ci: number) => {
            const lbl = String(bc?.label || '').trim();
            const bid = bc?.drawingId ? String(bc.drawingId) : '';
            const tm = resolveSpokenAppearTime(lbl, sceneWordsSlice, startTime + (0.68 + ci * 0.08) * sceneDur);
            return {
              label: lbl,
              drawingId: (bid && (WHITEBOARD_2D_BY_ID[bid] || WHITEBOARD_VECTOR_DRAWINGS[bid]))
                ? bid
                : (resolveBestWhiteboard2dAsset(lbl, undefined, 8)?.entry.id || resolveVectorDrawing(lbl).id),
              appearAtSec: tm.appearAtSec,
              wordIndex: tm.wordIndex,
            };
          })
        : syncedSupportingItems.slice(0, 3).map((it: { text: string; drawingId?: string; appearAtSec?: number; wordIndex?: number }) => ({
            label: it.text,
            drawingId: it.drawingId || drawingDef.id,
            appearAtSec: it.appearAtSec,
            wordIndex: it.wordIndex,
          })));

      return {
        id: String(s.id || `wb-scene-${idx}`),
        sceneIndex: idx,
        wordStartIndex: wsi,
        wordEndIndex: wei,
        startTime,
        endTime,
        duration: +(sceneDur.toFixed(2)),
        timeLabel,
        archetype: safeArchetype,
        modality: (s.modality || 'illustrative_doodle') as WhiteboardScene['modality'],
        visualIntent: {
          beatIndex: idx,
          role: (s.visualIntent?.role || (idx === 0 ? 'hook' : idx === result.scenes.length - 1 ? 'cta' : 'explain')) as VisualIntent['role'],
          takeaway: String(s.visualIntent?.takeaway || s.headline || 'Key Step'),
          type: (s.visualIntent?.type || 'concept') as VisualIntent['type'],
          entities: Array.isArray(s.visualIntent?.entities) && s.visualIntent.entities.length > 0 ? s.visualIntent.entities.map(String) : [drawingDef.id],
          action: String(s.visualIntent?.action || 'explain'),
          emotion: String(s.visualIntent?.emotion || 'clarity'),
          metaphors: Array.isArray(s.visualIntent?.metaphors) && s.visualIntent.metaphors.length > 0 ? s.visualIntent.metaphors.map(String) : [drawingDef.id],
          soundOffTest: String(s.visualIntent?.soundOffTest || s.headline || 'Key Step'),
        },
        headline: String(s.headline || `Step ${idx + 1}`).trim(),
        characterDrawingId:
          s.characterDrawingId && WHITEBOARD_2D_BY_ID[String(s.characterDrawingId)]
            ? String(s.characterDrawingId)
            : selectProtagonistDrawingId(`${input.transcript} ${input.topicTitle || ''}`),
        thoughtText: s.thoughtText ? String(s.thoughtText) : explLines[0]?.text,
        thoughtAppearAtSec: +(startTime + Math.min(0.4, sceneDur * 0.12)).toFixed(2),
        bracketHeader: s.bracketHeader ? String(s.bracketHeader) : 'Key Points...',
        sideNote: s.sideNote ? String(s.sideNote) : (explLines[1]?.text || String(s.headline || '')),
        sideNoteAppearAtSec: resolveSpokenAppearTime(String(s.sideNote || explLines[1]?.text || s.headline || ''), sceneWordsSlice, startTime + sceneDur * 0.55).appearAtSec,
        bottomSubhead: s.bottomSubhead ? String(s.bottomSubhead) : explLines[explLines.length - 1]?.text,
        bottomCards: syncedBottomCards,
        explanationLines: explLines,
        heroVisual: {
          drawingId: drawingDef.id,
          label: s.heroVisual?.label || s.headline || 'Step',
          metaphor: s.heroVisual?.metaphor ? String(s.heroVisual.metaphor) : undefined,
          scale: typeof s.heroVisual?.scale === 'number' && Number.isFinite(s.heroVisual.scale) ? s.heroVisual.scale : 1,
          appearAtSec: heroSpokenTiming.appearAtSec,
          wordIndex: heroSpokenTiming.wordIndex,
        },
        supportingItems: syncedSupportingItems,
        statData: validatedStatData,
        comparisonData: validatedComparisonData,
        chartData: validatedChartData,
        transition: (s.transition || (idx % 3 === 0 && idx > 0 ? 'erase_wipe' : 'camera_pan')) as WhiteboardScene['transition'],
        accentColor: String(s.accentColor || semanticColor),
        animationPlan: {
          drawOrder: Array.isArray(s.animationPlan?.drawOrder) && s.animationPlan.drawOrder.length > 0
            ? s.animationPlan.drawOrder
            : (safeArchetype === 'keyword_slam'
                ? ['headline', 'highlights', 'hero', 'arrows']
                : safeArchetype === 'character_bubble'
                  ? ['character', 'headline', 'arrows', 'highlights', 'hero']
                  : ['headline', 'character', 'arrows', 'hero', 'highlights', 'supporting']),
          headlineAppearSec: Number.isFinite(Number(s.animationPlan?.headlineAppearSec))
            ? Number(s.animationPlan.headlineAppearSec)
            : startTime,
          characterAppearSec: Number.isFinite(Number(s.animationPlan?.characterAppearSec))
            ? Number(s.animationPlan.characterAppearSec)
            : +(startTime + Math.min(0.4, (endTime - startTime) * 0.14)).toFixed(2),
          heroDrawSec: Number.isFinite(Number(s.animationPlan?.heroDrawSec))
            ? Number(s.animationPlan.heroDrawSec)
            : +(startTime + (endTime - startTime) * 0.34).toFixed(2),
          arrowDrawSec: Number.isFinite(Number(s.animationPlan?.arrowDrawSec))
            ? Number(s.animationPlan.arrowDrawSec)
            : +(startTime + (endTime - startTime) * 0.26).toFixed(2),
          highlightAppearSec: Number.isFinite(Number(s.animationPlan?.highlightAppearSec))
            ? Number(s.animationPlan.highlightAppearSec)
            : +(startTime + (endTime - startTime) * 0.22).toFixed(2),
          transitionOut: (s.animationPlan?.transitionOut || s.transition || (idx % 3 === 0 && idx > 0 ? 'erase_wipe' : 'camera_pan')) as WhiteboardScene['transition'],
        },
      };
    });

    // Enforce contiguous, gap-free canonical timeline [0, duration]
    normalizedScenes.sort((a, b) => a.startTime - b.startTime);
    if (normalizedScenes.length > 0) {
      normalizedScenes[0].startTime = 0;
      for (let i = 1; i < normalizedScenes.length; i++) {
        const prev = normalizedScenes[i - 1];
        const curr = normalizedScenes[i];
        curr.startTime = +Math.max(prev.startTime + 0.5, Math.min(duration - 0.5, curr.startTime)).toFixed(2);
        prev.endTime = curr.startTime;
        prev.duration = +(Math.max(0.5, prev.endTime - prev.startTime).toFixed(2));
        prev.timeLabel = `STEP ${i} (${formatSecondsToTimer(prev.startTime)} - ${formatSecondsToTimer(prev.endTime)})`;
      }
      const last = normalizedScenes[normalizedScenes.length - 1];
      last.endTime = +Math.max(last.startTime + 0.5, duration).toFixed(2);
      last.duration = +(Math.max(0.5, last.endTime - last.startTime).toFixed(2));
      last.timeLabel = `STEP ${normalizedScenes.length} (${formatSecondsToTimer(last.startTime)} - ${formatSecondsToTimer(last.endTime)})`;
    }
    plan.scenes = normalizedScenes;
    plan.irManifest = compileManifestToIR(normalizedScenes, 30);
    plan.renderManifest = compileToRenderManifestV2(
      buildGlobalVideoBible(input, duration),
      normalizedScenes
    );
  } else {
    // LLM did NOT return scenes — build them deterministically from transcript beats
    // This is the guaranteed fallback that always produces complete per-scene JSON
    console.log('[WB_PLANNER] LLM returned no scenes — building scenes deterministically from transcript beats');
    const { scenes: builtScenes, ledgerSummary } = buildDynamicWhiteboardScenes(words, input.transcript, duration, input.topicTitle);
    plan.scenes = builtScenes;
    plan.irManifest = compileManifestToIR(builtScenes, 30);
    plan.renderManifest = compileToRenderManifestV2(
      buildGlobalVideoBible(input, duration),
      builtScenes
    );
    plan.assetLedgerSummary = ledgerSummary;
  }

  return plan;
}



// ══════════════════════════════════════════════════════════════════════════════
// 3-LAYER HIERARCHICAL LONG-FORM MANIFEST (>60s / >5 min 9:16 Whiteboard)
// ══════════════════════════════════════════════════════════════════════════════

export interface GlobalVideoBible {
  title: string;
  language: 'ur' | 'hi' | 'en';
  direction: 'rtl' | 'ltr';
  tone: 'educational' | 'storytelling' | 'business' | 'motivational';
  visualTheme: string;
  primaryColor: string;
  accentColor: string;
  assetVocabulary: string[];
  glossary: string[];
}

/**
 * Layer 1: Generate Global Video Bible once for the entire long-form video.
 */
export function buildGlobalVideoBible(
  input: WhiteboardPlanInput,
  durationSeconds: number
): GlobalVideoBible {
  const transcript = input.transcript || '';
  const detectedLang: 'ur' | 'hi' | 'en' =
    /[\u0600-\u06FF]/.test(transcript) ? 'ur' :
    /[\u0900-\u097F]/.test(transcript) ? 'hi' : 'en';

  const breakdown = extractConceptBreakdown(transcript);
  const glossary = [
    breakdown.character,
    breakdown.place,
    breakdown.action,
    breakdown.frequency,
  ].filter(Boolean) as string[];

  return {
    title: input.topicTitle || (detectedLang === 'ur' ? 'اہم معلومات' : 'Whiteboard Explainer'),
    language: detectedLang,
    direction: detectedLang === 'ur' ? 'rtl' : 'ltr',
    tone: /money|invest|save|profit|finance|business/i.test(transcript) ? 'business' : 'educational',
    visualTheme: input.boardStyle || 'educational',
    primaryColor: COLORS.blue,
    accentColor: '#DC2626',
    assetVocabulary: Object.keys(WHITEBOARD_VECTOR_DRAWINGS).slice(0, 24),
    glossary,
  };
}

/**
 * Layer 2: Chunked AI Scene Planner (~35-45s Whisper word windows with sliding context).
 */
async function planWhiteboardChunked(
  input: WhiteboardPlanInput,
  totalDuration: number
): Promise<WhiteboardPlan | null> {
  const words = input.words || [];
  const bible = buildGlobalVideoBible(input, totalDuration);
  const CHUNK_TARGET_SEC = 40;

  // Build time-bounded chunks from Whisper words (or transcript paragraphs if no words)
  const chunks: Array<{ startSec: number; endSec: number; wordOffset: number; words: ReelWord[]; text: string }> = [];

  if (words.length > 0) {
    let chunkStartIdx = 0;
    while (chunkStartIdx < words.length) {
      const chunkStartSec = Number(words[chunkStartIdx].start) || 0;
      let chunkEndIdx = chunkStartIdx;
      while (
        chunkEndIdx < words.length - 1 &&
        (Number(words[chunkEndIdx].end) - chunkStartSec) < CHUNK_TARGET_SEC
      ) {
        chunkEndIdx++;
      }
      // Prefer ending on sentence punctuation if within +8s
      for (let look = chunkEndIdx; look < Math.min(words.length - 1, chunkEndIdx + 14); look++) {
        if (/[.!?।۔]$/.test(words[look].word)) {
          chunkEndIdx = look;
          break;
        }
      }
      const slice = words.slice(chunkStartIdx, chunkEndIdx + 1);
      const endSec =
        chunkEndIdx === words.length - 1
          ? totalDuration
          : Math.max(chunkStartSec + 5, Number(slice[slice.length - 1]?.end) || chunkStartSec + CHUNK_TARGET_SEC);
      chunks.push({
        startSec: chunkStartSec,
        endSec,
        wordOffset: chunkStartIdx,
        words: slice,
        text: slice.map((w) => w.word).join(' '),
      });
      chunkStartIdx = chunkEndIdx + 1;
    }
  } else {
    const sentences = (input.transcript || '').split(/(?<=[.!?।۔])\s+/).filter(Boolean);
    const numChunks = Math.max(2, Math.ceil(totalDuration / CHUNK_TARGET_SEC));
    const perChunk = Math.max(1, Math.ceil(sentences.length / numChunks));
    for (let i = 0; i < numChunks; i++) {
      const segText = sentences.slice(i * perChunk, (i + 1) * perChunk).join(' ');
      if (!segText) continue;
      const startSec = +((i / numChunks) * totalDuration).toFixed(2);
      const endSec = +(((i + 1) / numChunks) * totalDuration).toFixed(2);
      chunks.push({ startSec, endSec, wordOffset: 0, words: [], text: segText });
    }
  }

  if (chunks.length === 0) return null;

  const groqKeys = getGroqApiKeysRotated();
  const geminiKey = input.apiKey || process.env.GEMINI_API_KEY;
  const allScenes: WhiteboardScene[] = [];
  const allPoints: WhiteboardPoint[] = [];

  for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
    const chunk = chunks[cIdx];
    const chunkDuration = Math.max(5, chunk.endSec - chunk.startSec);
    // Relative words starting at 0 for this chunk so computePointTiming maps cleanly
    const relWords: ReelWord[] = chunk.words.map((w) => ({
      ...w,
      start: Math.max(0, Number(w.start) - chunk.startSec),
      end: Math.max(0.05, Number(w.end) - chunk.startSec),
    }));

    const prevContext = allScenes
      .slice(-2)
      .map((s) => `[${s.archetype}] ${s.headline}`)
      .join(' | ');

    const chunkInput: WhiteboardPlanInput = {
      ...input,
      transcript: chunk.text,
      words: relWords,
      durationSeconds: chunkDuration,
      topicTitle: prevContext
        ? `${bible.title} (Part ${cIdx + 1}/${chunks.length}; prev: ${prevContext})`
        : `${bible.title} (Part ${cIdx + 1}/${chunks.length})`,
    };

    let chunkPlan: WhiteboardPlan | null = null;
    if (groqKeys.length > 0) {
      try {
        chunkPlan = await callGroqWhiteboardDirector(chunkInput, groqKeys[cIdx % groqKeys.length]);
      } catch {
        chunkPlan = null;
      }
    }
    if (!chunkPlan && geminiKey) {
      try {
        chunkPlan = await callGeminiWhiteboardDirector(chunkInput, geminiKey);
      } catch {
        chunkPlan = null;
      }
    }
    if (!chunkPlan) {
      chunkPlan = planDeterministicWhiteboard(chunkInput);
    }

    // Offset chunk timings and word indices back to global video timeline
    const maxGlobalWordIdx = Math.max(0, words.length - 1);
    const chunkScenes = (chunkPlan.scenes || []).map((sc, sIdx) => {
      const hasWordRange = typeof sc.wordStartIndex === 'number' && typeof sc.wordEndIndex === 'number';
      const globalWsi = hasWordRange
        ? Math.min(maxGlobalWordIdx, chunk.wordOffset + Math.max(0, sc.wordStartIndex!))
        : undefined;
      const globalWei = hasWordRange
        ? Math.min(maxGlobalWordIdx, Math.max(globalWsi ?? 0, chunk.wordOffset + Math.max(0, sc.wordEndIndex!)))
        : undefined;
      return {
        ...sc,
        id: `wb-c${cIdx}-s${sIdx}`,
        sceneIndex: allScenes.length + sIdx,
        wordStartIndex: globalWsi,
        wordEndIndex: globalWei,
        startTime: +(chunk.startSec + sc.startTime).toFixed(2),
        endTime: +(Math.min(totalDuration, chunk.startSec + sc.endTime)).toFixed(2),
      };
    });
    allScenes.push(...chunkScenes);

    const chunkPoints = (chunkPlan.points || []).map((pt) => {
      const hasPtWords = typeof pt.wordStartIndex === 'number' && typeof pt.wordEndIndex === 'number';
      const ptWsi = hasPtWords
        ? Math.min(maxGlobalWordIdx, chunk.wordOffset + Math.max(0, pt.wordStartIndex!))
        : undefined;
      const ptWei = hasPtWords
        ? Math.min(maxGlobalWordIdx, Math.max(ptWsi ?? 0, chunk.wordOffset + Math.max(0, pt.wordEndIndex!)))
        : undefined;
      return {
        ...pt,
        wordStartIndex: ptWsi,
        wordEndIndex: ptWei,
        startTime: +(chunk.startSec + pt.startTime).toFixed(3),
        endTime: +(Math.min(totalDuration, chunk.startSec + pt.endTime)).toFixed(3),
        focusStartTime: +(chunk.startSec + pt.focusStartTime).toFixed(3),
        focusEndTime: +(Math.min(totalDuration, chunk.startSec + pt.focusEndTime)).toFixed(3),
      };
    });
    allPoints.push(...chunkPoints);
  }

  const compiledScenes = compileWhiteboardManifest(bible, allScenes, totalDuration);

  return {
    title: bible.title,
    titleColor: bible.primaryColor,
    layoutType: 'infographic',
    infographicData: planWhiteboardInfographicData(input.transcript, bible.title, totalDuration),
    showHand: true,
    language: bible.language,
    direction: bible.direction,
    points: allPoints.length > 0 ? allPoints : planDeterministicWhiteboard(input).points,
    conclusion: bible.language === 'ur' ? 'مکمل' : 'Key takeaway unlocked.',
    conclusionTime: +(Math.max(1, totalDuration - 1.5).toFixed(3)),
    scenes: compiledScenes,
    irManifest: compileManifestToIR(compiledScenes, 30),
    renderManifest: compileToRenderManifestV2(bible, compiledScenes),
    source: 'groq-qwen',
    aspectRatio: '9:16',
  };
}

/**
 * Layer 3: Deterministic Scene Compiler — validates assets, safe-area text, and contiguous timings.
 */
export function compileWhiteboardManifest(
  bible: GlobalVideoBible,
  scenes: WhiteboardScene[],
  totalDuration: number
): WhiteboardScene[] {
  if (!scenes.length) return [];

  const usedGlobalDrawings = new Set<string>();
  const compiled = scenes.map((sc, idx) => {
    const rawId = sc.heroVisual?.drawingId || '';
    const matched2d = rawId && WHITEBOARD_2D_BY_ID[rawId] ? WHITEBOARD_2D_BY_ID[rawId] : null;
    let drawingId = matched2d
      ? matched2d.id
      : (rawId && WHITEBOARD_VECTOR_DRAWINGS[rawId])
        ? rawId
        : resolveVectorDrawing(`${sc.headline} ${sc.heroVisual?.label || ''}`).id;

    if (usedGlobalDrawings.has(drawingId)) {
      const alt2d = resolveBestWhiteboard2dAsset(`${sc.headline} ${sc.heroVisual?.label || ''}`, usedGlobalDrawings, 6);
      if (alt2d) {
        drawingId = alt2d.entry.id;
      } else {
        const unused2d = Object.keys(WHITEBOARD_2D_BY_ID).find((id) => !usedGlobalDrawings.has(id));
        if (unused2d) drawingId = unused2d;
      }
    }
    usedGlobalDrawings.add(drawingId);

    return {
      ...sc,
      sceneIndex: idx,
      headline: String(sc.headline || `Step ${idx + 1}`).slice(0, 72),
      accentColor: sc.accentColor || (idx % 2 === 0 ? bible.primaryColor : bible.accentColor),
      heroVisual: {
        ...sc.heroVisual,
        drawingId,
      },
    };
  });

  compiled[0].startTime = 0;
  for (let i = 1; i < compiled.length; i++) {
    const prev = compiled[i - 1];
    const curr = compiled[i];
    curr.startTime = +Math.max(prev.startTime + 0.5, Math.min(totalDuration - 0.5, curr.startTime)).toFixed(2);
    prev.endTime = curr.startTime;
    prev.duration = +(Math.max(0.5, prev.endTime - prev.startTime).toFixed(2));
    prev.timeLabel = `STEP ${i} (${formatSecondsToTimer(prev.startTime)} - ${formatSecondsToTimer(prev.endTime)})`;
  }
  const last = compiled[compiled.length - 1];
  last.endTime = +Math.max(last.startTime + 0.5, totalDuration).toFixed(2);
  last.duration = +(Math.max(0.5, last.endTime - last.startTime).toFixed(2));
  last.timeLabel = `STEP ${compiled.length} (${formatSecondsToTimer(last.startTime)} - ${formatSecondsToTimer(last.endTime)})`;

  return compiled;
}

/**
 * Supports regenerating a single scene without rebuilding the entire long-form video.
 */
export function regenerateSingleWhiteboardScene(
  bible: GlobalVideoBible,
  scenes: WhiteboardScene[],
  targetIndex: number,
  words: ReelWord[],
  totalDuration: number
): WhiteboardScene[] {
  const target = scenes[targetIndex];
  if (!target) return scenes;

  const beatWords = words.filter((w) => Number(w.start) >= target.startTime && Number(w.end) <= target.endTime);
  const beatText = beatWords.map((w) => w.word).join(' ') || target.headline;
  const { scenes: rebuilt } = buildDynamicWhiteboardScenes(
    beatWords,
    beatText,
    Math.max(3, target.duration),
    bible.title
  );

  if (!rebuilt.length) return scenes;
  const replacement: WhiteboardScene = {
    ...rebuilt[0],
    id: target.id,
    sceneIndex: targetIndex,
    startTime: target.startTime,
    endTime: target.endTime,
    duration: target.duration,
    timeLabel: target.timeLabel,
  };

  return scenes.map((s, i) => (i === targetIndex ? replacement : s));
}

/**
 * Compiles WhiteboardScene[] into compact semantic Intermediate Representation (WhiteboardSceneIR[])
 * with frame-accurate timelines, typed asset references, and transition descriptors.
 */
export function compileSceneToIR(
  scene: WhiteboardScene,
  fps: number = 30
): WhiteboardSceneIR {
  const startFrame = Math.max(0, Math.round(scene.startTime * fps));
  const endFrame = Math.max(startFrame + 1, Math.round(scene.endTime * fps));
  const durationFrames = Math.max(1, endFrame - startFrame);

  const heroId = scene.heroVisual?.drawingId || 'lightbulb_idea';
  const chartValidation = scene.archetype === 'chart_scene'
    ? validateWhiteboardAsset('wb_bar_chart', { chartValuesCount: scene.chartData?.values?.length || 0 })
    : null;
  const useChartAsset = Boolean(chartValidation?.ok);

  const assets: WhiteboardSceneIR['assets'] = [
    {
      id: useChartAsset ? 'wb_bar_chart' : heroId,
      type: useChartAsset ? 'animated_chart' : 'vector_drawing',
      layer: 1,
      animation: {
        startFrame: Math.round(durationFrames * 0.25),
        durationFrames: Math.max(12, Math.round(durationFrames * 0.50)),
        animationType: useChartAsset ? 'bar_grow' : 'stroke_draw',
      },
    },
  ];

  if (scene.archetype === 'step_ladder' || scene.archetype === 'checklist' || scene.archetype === 'split_comparison') {
    const gestureId = scene.archetype === 'split_comparison' ? 'hand-open-palm-presenting-left' : 'hand-pointing-at-viewer';
    const gestureCheck = validateWhiteboardAsset(gestureId);
    if (gestureCheck.ok) {
      assets.push({
        id: gestureId,
        type: 'hand_gesture',
        layer: 2,
        animation: {
          startFrame: Math.round(durationFrames * 0.15),
          durationFrames: Math.max(10, Math.round(durationFrames * 0.35)),
          animationType: 'glide_cue',
        },
      });
    }
  }

  return {
    id: scene.id,
    index: scene.sceneIndex,
    timeline: {
      startFrame,
      endFrame,
      wordStartIndex: scene.wordStartIndex ?? 0,
      wordEndIndex: scene.wordEndIndex ?? 0,
    },
    archetype: scene.archetype,
    content: {
      headline: scene.headline,
      explanationLines: (scene.explanationLines || []).map((l) => l.text),
    },
    assets,
    transition: {
      type: scene.transition || 'camera_pan',
      durationFrames: Math.round(0.4 * fps),
    },
  };
}

export function compileManifestToIR(
  scenes: WhiteboardScene[],
  fps: number = 30
): WhiteboardSceneIR[] {
  return scenes.map((s) => compileSceneToIR(s, fps));
}

export interface WhiteboardQualityAudit {
  ok: boolean;
  warnings: string[];
  sceneCount: number;
  totalDuration: number;
}

/**
 * Automated pre-render quality audit for Whiteboard 9:16 plans.
 */
export function auditWhiteboardPlanQuality(
  plan: WhiteboardPlan,
  expectedDuration: number
): WhiteboardQualityAudit {
  const warnings: string[] = [];
  const scenes = plan.scenes || [];

  if (scenes.length === 0) {
    warnings.push('Plan contains 0 scenes.');
  }

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (!sc.headline || !sc.headline.trim()) {
      warnings.push(`Scene ${i} has an empty headline.`);
    }
    if (!WHITEBOARD_VECTOR_DRAWINGS[sc.heroVisual?.drawingId || '']) {
      warnings.push(`Scene ${i} uses unknown drawingId "${sc.heroVisual?.drawingId}".`);
    }
    if (sc.archetype === 'stat_callout' && !sc.statData?.number) {
      warnings.push(`Scene ${i} is stat_callout without statData.number.`);
    }
    if (i > 0 && Math.abs(sc.startTime - scenes[i - 1].endTime) > 0.1) {
      warnings.push(`Gap/overlap between scene ${i - 1} (${scenes[i - 1].endTime}s) and scene ${i} (${sc.startTime}s).`);
    }
  }

  const lastEnd = scenes.length > 0 ? scenes[scenes.length - 1].endTime : 0;
  if (scenes.length > 0 && Math.abs(lastEnd - expectedDuration) > 1.0) {
    warnings.push(`Final scene ends at ${lastEnd}s vs expected ${expectedDuration}s.`);
  }

  return {
    ok: warnings.length === 0,
    warnings,
    sceneCount: scenes.length,
    totalDuration: lastEnd,
  };
}

// ══════════════════════════════════════════════════════════════════════════════
// VERSIONED RENDER MANIFEST v2.0 (Decoupled Timing, Slots & Anchor Bounds)
// ══════════════════════════════════════════════════════════════════════════════

export interface VisualAssetSlot {
  kind: 'vector_svg' | 'png_2d' | 'animated_webp';
  assetId: string;
  resolvedSrc?: string;
  label?: string;
  /** Normalized [0..1] anchor box in 1080x1920 stage for WhiteboardHand tracking */
  anchorBox: { x: number; y: number; width: number; height: number };
}

export interface WhiteboardCompiledScene {
  id: string;
  index: number;
  timing: {
    startSec: number;
    endSec: number;
    wordStartIndex: number;
    wordEndIndex: number;
    phases: {
      headlineEndPct: number;
      heroDrawEndPct: number;
      supportEndPct: number;
    };
  };
  archetype: WhiteboardArchetype;
  transition: {
    type: 'erase_wipe' | 'camera_pan' | 'element_exit' | 'match_cut';
    sfxId?: 'marker_swipe' | 'whoosh_soft' | null;
  };
  cameraWaypoint: { x: number; y: number; zoom: number };
  slots: {
    headline: { text: string; highlightWord?: string; highlightColor?: string };
    primaryVisual?: VisualAssetSlot;
    secondaryVisuals?: VisualAssetSlot[];
    bullets?: Array<{ text: string; highlightWord?: string; iconRef?: VisualAssetSlot }>;
    chart?: { kind: 'bar' | 'line' | 'stat'; labels: string[]; values: number[]; unit?: string };
  };
}

export interface WhiteboardRenderManifest {
  version: '2.0';
  bible: {
    title: string;
    themeId: string;
    fontPersonality: string;
    markerColor: string;
    handStyle: 'right' | 'left' | 'none';
    palette: { primary: string; accent: string; danger: string; success: string };
  };
  scenes: WhiteboardCompiledScene[];
}

function getArchetypeAnchorBox(archetype: WhiteboardArchetype): VisualAssetSlot['anchorBox'] {
  switch (archetype) {
    case 'split_story':
      return { x: 0.12, y: 0.34, width: 0.36, height: 0.28 };
    case 'keyword_slam':
      return { x: 0.28, y: 0.36, width: 0.44, height: 0.24 };
    case 'character_bubble':
      return { x: 0.26, y: 0.46, width: 0.48, height: 0.28 };
    case 'stat_callout':
    case 'chart_scene':
      return { x: 0.16, y: 0.32, width: 0.68, height: 0.34 };
    default:
      return { x: 0.25, y: 0.34, width: 0.50, height: 0.30 };
  }
}

export function compileToRenderManifestV2(
  bible: GlobalVideoBible,
  scenes: WhiteboardScene[],
  opts?: { fontPersonality?: string; markerColor?: string; handStyle?: 'right' | 'left' | 'none' }
): WhiteboardRenderManifest {
  const waypoints = [
    { x: 0, y: 0, zoom: 1.0 },
    { x: -60, y: -40, zoom: 1.04 },
    { x: 60, y: 40, zoom: 1.03 },
    { x: -40, y: 50, zoom: 1.05 },
  ];

  const compiledScenes: WhiteboardCompiledScene[] = scenes.map((sc, idx) => {
    const heroId = sc.heroVisual?.drawingId || 'lightbulb_idea';
    const assetCheck = validateWhiteboardAsset(heroId);
    const primaryVisual: VisualAssetSlot = {
      kind: assetCheck.entry?.type === 'hand_gesture' ? 'png_2d' : assetCheck.entry?.type === 'animated_webp' ? 'animated_webp' : 'vector_svg',
      assetId: assetCheck.entry?.id || heroId,
      resolvedSrc: assetCheck.entry?.src,
      label: sc.heroVisual?.label,
      anchorBox: getArchetypeAnchorBox(sc.archetype),
    };

    const bullets = (sc.explanationLines || []).map((el) => ({
      text: el.text,
      highlightWord: el.highlightWord,
    }));

    const chart =
      sc.chartData && sc.chartData.values.length > 0
        ? {
            kind: sc.chartData.type as 'bar' | 'line',
            labels: sc.chartData.labels,
            values: sc.chartData.values,
            unit: sc.chartData.unit,
          }
        : sc.statData?.number
        ? {
            kind: 'stat' as const,
            labels: [sc.statData.metric || sc.headline],
            values: [parseFloat(sc.statData.number.replace(/[^0-9.-]/g, '')) || 0],
          }
        : undefined;

    return {
      id: sc.id,
      index: idx,
      timing: {
        startSec: sc.startTime,
        endSec: sc.endTime,
        wordStartIndex: sc.wordStartIndex ?? 0,
        wordEndIndex: sc.wordEndIndex ?? 0,
        phases: {
          headlineEndPct: 0.22,
          heroDrawEndPct: 0.68,
          supportEndPct: 0.88,
        },
      },
      archetype: sc.archetype,
      transition: {
        type: sc.transition || 'camera_pan',
        sfxId: sc.transition === 'erase_wipe' ? 'marker_swipe' : null,
      },
      cameraWaypoint: waypoints[idx % waypoints.length],
      slots: {
        headline: {
          text: sc.headline,
          highlightWord: sc.explanationLines?.[0]?.highlightWord,
          highlightColor: sc.accentColor,
        },
        primaryVisual,
        bullets: bullets.length > 0 ? bullets : undefined,
        chart,
      },
    };
  });

  return {
    version: '2.0',
    bible: {
      title: bible.title,
      themeId: bible.visualTheme,
      fontPersonality: opts?.fontPersonality || 'balsamiq',
      markerColor: opts?.markerColor || 'auto',
      handStyle: opts?.handStyle || 'right',
      palette: {
        primary: bible.primaryColor,
        accent: bible.accentColor,
        danger: '#DC2626',
        success: '#059669',
      },
    },
    scenes: compiledScenes,
  };
}
