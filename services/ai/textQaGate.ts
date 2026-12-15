import { toDisplayText, toDisplayTextArray, stripLeadingStepLabel } from '@/lib/utils/toDisplayText';
import { LAYOUT_CATALOG } from './layoutCatalog';
import type { SceneBlueprintItem, FullVideoSceneBlueprint, VisualLayoutType } from './sceneBlueprintTypes';

export interface TextQaIssue {
  sceneNumber: number;
  layoutType: string;
  field: string;
  reason: string;
  originalValue: string;
  repairedValue: string;
}

export interface TextQaReport {
  totalIssuesFound: number;
  totalIssuesFixed: number;
  issues: TextQaIssue[];
}

const BAD_TOKEN_RE = /\[object\s+Object\]|\b(?:undefined|null|NaN)\b/i;
const DIGITS_ONLY_RE = /^\d{2,}$/;
const DANGLING_LABEL_END_RE = /(?:[.!?]\s*)?\b(?:step|stage|phase|part|chapter|section|first|second|third)\s*(?:\d+|one|two|three|four|five)?\s*[:\-–—.]*$/i;
const DANGLING_TRUNCATE_WORDS = new Set(['step', 'stage', 'phase', 'part', 'the', 'a', 'an', 'to', 'of', 'and', 'or', 'for', 'with', 'in', 'on', 'by', 'from']);

function hasUnbalancedBrackets(str: string): boolean {
  const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
  const closers = new Set([')', ']', '}']);
  const stack: string[] = [];
  for (const ch of str) {
    if (pairs[ch]) {
      stack.push(pairs[ch]);
    } else if (closers.has(ch)) {
      if (stack.pop() !== ch) return true;
    }
  }
  return stack.length > 0;
}

function balanceBrackets(str: string): string {
  // Strip unmatched brackets cleanly
  const openToClose: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
  const closeToOpen: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const removeIndices = new Set<number>();
  const stack: Array<{ ch: string; idx: number }> = [];

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (openToClose[ch]) {
      stack.push({ ch, idx: i });
    } else if (closeToOpen[ch]) {
      if (stack.length > 0 && stack[stack.length - 1].ch === closeToOpen[ch]) {
        stack.pop();
      } else {
        removeIndices.add(i);
      }
    }
  }
  for (const rem of stack) {
    removeIndices.add(rem.idx);
  }
  if (removeIndices.size === 0) return str;
  let out = '';
  for (let i = 0; i < str.length; i++) {
    if (!removeIndices.has(i)) out += str[i];
  }
  return out.replace(/\s{2,}/g, ' ').trim();
}

function truncateAtWord(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  const sliced = str.slice(0, Math.max(1, maxLen - 1));
  const lastSpace = sliced.lastIndexOf(' ');
  const base = (lastSpace > maxLen * 0.45 ? sliced.slice(0, lastSpace) : sliced).trim();
  const words = base.split(/\s+/).filter(Boolean);
  while (words.length > 2 && DANGLING_TRUNCATE_WORDS.has(words[words.length - 1].toLowerCase().replace(/[^a-z]/g, ''))) {
    words.pop();
  }
  const clean = words.join(' ').replace(/[,:;.\-–—]+$/, '').trim();
  return clean ? `${clean}…` : base;
}

function checkRequiredFieldsPresent(scene: SceneBlueprintItem, layoutId: string): string[] {
  const entry = LAYOUT_CATALOG.find((l) => l.id === layoutId);
  if (!entry) return [];
  const missing: string[] = [];
  for (const f of entry.requiredFields) {
    if (f === 'heading' && !toDisplayText(scene.heading)) missing.push(f);
    else if (f === 'supportingText' && !toDisplayText(scene.supportingText)) missing.push(f);
    else if (f === 'highlightedWords' && (!Array.isArray(scene.highlightedWords) || scene.highlightedWords.length === 0)) missing.push(f);
    else if (f === 'statValue' && !toDisplayText(scene.statValue)) missing.push(f);
    else if (f === 'statLabel' && !toDisplayText(scene.statLabel)) missing.push(f);
    else if (f === 'quoteAuthor' && !toDisplayText(scene.quoteAuthor)) missing.push(f);
    else if (f === 'comparisonItems.left' && !toDisplayText(scene.comparisonItems?.left)) missing.push(f);
    else if (f === 'comparisonItems.right' && !toDisplayText(scene.comparisonItems?.right)) missing.push(f);
    else if (f === 'timelineSteps' && (!Array.isArray(scene.timelineSteps) || scene.timelineSteps.length < 2)) missing.push(f);
    else if (f === 'listItems' && (!Array.isArray(scene.listItems) || scene.listItems.length < 2)) missing.push(f);
    else if (f === 'chartItems' && (!Array.isArray(scene.chartItems) || scene.chartItems.length < 2)) missing.push(f);
    else if (f === 'donutSlices' && (!Array.isArray(scene.donutSlices) || scene.donutSlices.length < 2)) missing.push(f);
    else if (f === 'chatMessages' && (!Array.isArray(scene.chatMessages) || scene.chatMessages.length < 2)) missing.push(f);
    else if (f === 'searchQuery' && !toDisplayText(scene.searchQuery || scene.heading)) missing.push(f);
    else if (f === 'bodyText' && !toDisplayText(scene.bodyText)) missing.push(f);
    else if (f === 'assetUrl' && !toDisplayText(scene.assetUrl || scene.assignedAssetId)) missing.push(f);
    else if (f === 'brollUrl' && !toDisplayText(scene.brollUrl || scene.assetUrl)) missing.push(f);
    else if (f === 'overlayComponent.componentId' && !scene.overlayComponent?.componentId) missing.push(f);
  }
  return missing;
}

/**
 * Text QA Gate: runs on every blueprint before rendering.
 * Flags & auto-repairs [object Object], undefined/null/NaN, bare digit-only noise ('000'),
 * unbalanced brackets, overlong copy, and missing required layout fields.
 */
export function runBlueprintTextQaGate(
  blueprint: FullVideoSceneBlueprint
): { blueprint: FullVideoSceneBlueprint; report: TextQaReport } {
  const issues: TextQaIssue[] = [];

  const sanitizeField = (
    sceneNum: number,
    layoutType: string,
    field: string,
    raw: unknown,
    maxLen: number,
    allowDigitsOnly = false,
    fallbackText = ''
  ): string => {
    const rawStr = typeof raw === 'string' ? raw : raw === undefined || raw === null ? '' : String(raw);
    let val = toDisplayText(raw);
    const reasons: string[] = [];

    if (typeof raw === 'object' && raw !== null) {
      reasons.push('object coerced to display text');
    }
    if (BAD_TOKEN_RE.test(rawStr)) {
      reasons.push('invalid token ([object Object]/undefined/null/NaN)');
      val = val.replace(BAD_TOKEN_RE, '').replace(/\s{2,}/g, ' ').trim();
    }
    if (!allowDigitsOnly && DIGITS_ONLY_RE.test(val)) {
      reasons.push('bare digits-only text');
      val = fallbackText;
    }
    if (val && DANGLING_LABEL_END_RE.test(val) && val.split(/\s+/).length >= 2) {
      reasons.push('dangling label word at end');
      val = val.replace(DANGLING_LABEL_END_RE, '').replace(/[,:;\-–—]+$/, '').trim();
    }
    if (val && hasUnbalancedBrackets(val)) {
      reasons.push('unbalanced brackets');
      val = balanceBrackets(val);
    }
    if (val.length > maxLen) {
      reasons.push(`exceeds max length (${val.length} > ${maxLen})`);
      val = truncateAtWord(val, maxLen);
    }
    // Flag mid-sentence truncation (ends without terminal punctuation when source narration was longer)
    if (
      field === 'supportingText' &&
      val &&
      fallbackText.length > val.length + 4 &&
      !/[.!?…]$/.test(val)
    ) {
      reasons.push('ends mid-sentence without punctuation');
      val = `${val.replace(/[,:;\-–—]+$/, '').trim()}…`;
    }

    if (!val && fallbackText) {
      val = truncateAtWord(fallbackText, maxLen);
    }

    if (reasons.length > 0) {
      issues.push({
        sceneNumber: sceneNum,
        layoutType,
        field,
        reason: reasons.join('; '),
        originalValue: rawStr.slice(0, 80),
        repairedValue: val.slice(0, 80),
      });
    }
    return val;
  };

  const repairedScenes = blueprint.scenes.map((orig) => {
    const sc: SceneBlueprintItem = { ...orig };
    const sn = sc.sceneNumber || 1;
    const lt = sc.layoutType;
    const narrationFallback = toDisplayText(sc.narrationSegment?.text || '');

    sc.heading = sanitizeField(sn, lt, 'heading', sc.heading, 80, false, 'KEY SCENE INSIGHT');
    sc.supportingText = sanitizeField(sn, lt, 'supportingText', sc.supportingText, 220, false, narrationFallback);
    if (sc.bodyText !== undefined) {
      sc.bodyText = sanitizeField(sn, lt, 'bodyText', sc.bodyText, 320, false) || undefined;
    }
    if (sc.statValue !== undefined) {
      sc.statValue = sanitizeField(sn, lt, 'statValue', sc.statValue, 28, true) || undefined;
    }
    if (sc.statLabel !== undefined) {
      sc.statLabel = sanitizeField(sn, lt, 'statLabel', sc.statLabel, 90, false) || undefined;
    }
    if (sc.quoteAuthor !== undefined) {
      sc.quoteAuthor = sanitizeField(sn, lt, 'quoteAuthor', sc.quoteAuthor, 60, false) || undefined;
    }
    if (sc.categoryPill !== undefined) {
      sc.categoryPill = sanitizeField(sn, lt, 'categoryPill', sc.categoryPill, 40, false) || undefined;
    }

    if (Array.isArray(sc.timelineSteps)) {
      sc.timelineSteps = sc.timelineSteps
        .map((item, idx) => stripLeadingStepLabel(sanitizeField(sn, lt, `timelineSteps[${idx}]`, item, 95, false)))
        .filter(Boolean);
    }
    if (Array.isArray(sc.listItems)) {
      sc.listItems = sc.listItems
        .map((item, idx) => stripLeadingStepLabel(sanitizeField(sn, lt, `listItems[${idx}]`, item, 95, false)))
        .filter(Boolean);
    }
    if (Array.isArray(sc.checklistItems)) {
      sc.checklistItems = sc.checklistItems
        .map((item, idx) => stripLeadingStepLabel(sanitizeField(sn, lt, `checklistItems[${idx}]`, item, 95, false)))
        .filter(Boolean);
    }
    if (Array.isArray(sc.highlightedWords)) {
      sc.highlightedWords = toDisplayTextArray(sc.highlightedWords);
    }
    if (sc.comparisonItems) {
      sc.comparisonItems = {
        left: sanitizeField(sn, lt, 'comparisonItems.left', sc.comparisonItems.left, 90, false, 'Traditional Approach'),
        right: sanitizeField(sn, lt, 'comparisonItems.right', sc.comparisonItems.right, 90, false, 'Modern System'),
        ...(sc.comparisonItems.leftPoints
          ? { leftPoints: sc.comparisonItems.leftPoints.map((p, idx) => sanitizeField(sn, lt, `comparisonItems.leftPoints[${idx}]`, p, 95, false)).filter(Boolean) }
          : {}),
        ...(sc.comparisonItems.rightPoints
          ? { rightPoints: sc.comparisonItems.rightPoints.map((p, idx) => sanitizeField(sn, lt, `comparisonItems.rightPoints[${idx}]`, p, 95, false)).filter(Boolean) }
          : {}),
      };
    }
    if (Array.isArray(sc.chartItems)) {
      sc.chartItems = sc.chartItems.map((ci, idx) => ({
        ...ci,
        label: sanitizeField(sn, lt, `chartItems[${idx}].label`, ci.label, 48, false, `Metric ${idx + 1}`),
      }));
    }
    if (Array.isArray(sc.donutSlices)) {
      sc.donutSlices = sc.donutSlices.map((ds, idx) => ({
        ...ds,
        label: sanitizeField(sn, lt, `donutSlices[${idx}].label`, ds.label, 48, false, `Segment ${idx + 1}`),
      }));
    }
    if (Array.isArray(sc.chatMessages)) {
      sc.chatMessages = sc.chatMessages.map((cm, idx) => ({
        ...cm,
        text: sanitizeField(sn, lt, `chatMessages[${idx}].text`, cm.text, 160, false, '...'),
      }));
    }

    // Check required fields for current layoutType; swap to safe layout if still missing
    const missing = checkRequiredFieldsPresent(sc, sc.layoutType);
    if (missing.length > 0) {
      const safeFallback: VisualLayoutType = sc.supportingText ? 'card_concept' : 'big_typography';
      issues.push({
        sceneNumber: sn,
        layoutType: sc.layoutType,
        field: missing.join(', '),
        reason: `empty required field(s) for ${sc.layoutType}; swapped to ${safeFallback}`,
        originalValue: sc.layoutType,
        repairedValue: safeFallback,
      });
      sc.layoutType = safeFallback;
    }

    return sc;
  });

  if (issues.length > 0) {
    console.warn(`[TextQAGate] Flagged & auto-repaired ${issues.length} text issue(s) across ${blueprint.scenes.length} scenes.`);
  }

  return {
    blueprint: {
      ...blueprint,
      scenes: repairedScenes,
    },
    report: {
      totalIssuesFound: issues.length,
      totalIssuesFixed: issues.length,
      issues,
    },
  };
}

