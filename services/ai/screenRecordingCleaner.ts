/**
 * AI Screen Recording Cleaner & Tutorial Boundary Detector
 *
 * Automatically detects and removes unwanted screen-recording segments:
 *   - app-launch (opening software / launching browser or app)
 *   - login (entering credentials / 2FA / auth screens)
 *   - loading (spinners, build/page loading waits)
 *   - recording-ui (starting/stopping OBS, Loom, screen-recorder toolbars)
 *   - idle-mouse (unnecessary mouse wandering or doing nothing for seconds)
 *
 * Identifies exact `tutorialStartSec` and `tutorialEndSec` plus clean `keepRanges`
 * for cloud Remotion rendering without running heavy compute locally.
 */

export type UnwantedScreenSegmentType =
  | 'app-launch'
  | 'login'
  | 'loading'
  | 'recording-ui'
  | 'idle-mouse'
  | 'dead-air';

export interface TranscriptWordTimestamp {
  word: string;
  start: number;
  end: number;
}

export type ScreenActionType =
  | 'overview'
  | 'button-click'
  | 'form-fill'
  | 'read-instruction'
  | 'page-transition';

export type ScreenRecordingCategory =
  | 'coding'
  | 'educational'
  | 'walkthrough'
  | 'software'
  | 'howto-apply';

export type RecordingSourceDevice = 'desktop' | 'mobile';

export interface ScreenTreatmentProfile {
  category: ScreenRecordingCategory;
  frameStyle: 'editor' | 'browser' | 'desktop' | 'phone';
  minIdleGapSec: number;
  zoomScales: Record<ScreenActionType, number>;
}

export interface SmartZoomKeyframe {
  startSec: number;
  endSec: number;
  action: ScreenActionType;
  /** Normalized 0-100 percentages on screen */
  focusPoint: { x: number; y: number };
  zoomScale: number;
  highlightBox?: { x: number; y: number; w: number; h: number };
  label?: string;
}

export interface ScreenVisionEvent {
  startSec: number;
  endSec: number;
  type: UnwantedScreenSegmentType | 'tutorial-action';
  action?: ScreenActionType;
  focusPoint?: { x: number; y: number };
  highlightBox?: { x: number; y: number; w: number; h: number };
  label?: string;
}

export interface ScreenSegmentRange {
  startSec: number;
  endSec: number;
  category: UnwantedScreenSegmentType | 'tutorial';
  reason: string;
}

export interface CleanedScreenRecordingPlan {
  totalDurationSec: number;
  tutorialStartSec: number;
  tutorialEndSec: number;
  keptDurationSec: number;
  removedDurationSec: number;
  category: ScreenRecordingCategory;
  sourceDevice: RecordingSourceDevice;
  treatment: ScreenTreatmentProfile;
  keepRanges: ScreenSegmentRange[];
  cutRanges: ScreenSegmentRange[];
  zoomKeyframes: SmartZoomKeyframe[];
}

const SETUP_START_PATTERNS: Array<{ regex: RegExp; type: UnwantedScreenSegmentType; label: string }> = [
  { regex: /\b(start(ing)?\s+(the\s+)?recording|record(ing)?\s+now|is\s+it\s+recording|obs|loom)\b/i, type: 'recording-ui', label: 'Recording start UI' },
  { regex: /\b(open(ing)?\s+(the\s+)?(app|software|browser|chrome|tab|window)|launch(ing)?)\b/i, type: 'app-launch', label: 'Launching app/browser' },
  { regex: /\b(log\s*in|logging\s*in|sign\s*in|password|otp|two[\s-]*factor|authenticate)\b/i, type: 'login', label: 'Login / authentication screen' },
  { regex: /\b(loading|wait\s+a\s+sec(ond)?|hold\s+on|one\s+moment|spinning|refreshing)\b/i, type: 'loading', label: 'Loading / waiting screen' },
];

const OUTRO_STOP_REGEX =
  /\b(stop(ping)?\s+(the\s+)?recording|end\s+recording|turn\s+off\s+recording|close\s+this\s+now|that'?s\s+it\s+bye)\b/i;

const TUTORIAL_ACTION_REGEX =
  /\b(first|step|click|select|open|create|go\s+to|here\s+we|today\s+i'?ll\s+show|let'?s\s+start|now\s+you\s+can|watch\s+how)\b/i;

function mergeOverlappingRanges(ranges: ScreenSegmentRange[]): ScreenSegmentRange[] {
  if (ranges.length === 0) return [];
  const sorted = [...ranges].sort((a, b) => a.startSec - b.startSec);
  const merged: ScreenSegmentRange[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.startSec <= prev.endSec + 0.15) {
      prev.endSec = Math.max(prev.endSec, curr.endSec);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

const TOPIC_PROTECTED_CATEGORIES: Array<{
  topicRegex: RegExp;
  protect: UnwantedScreenSegmentType;
}> = [
  { topicRegex: /\b(log\s*in|sign\s*in|auth|otp|2fa|password|account\s+setup)\b/i, protect: 'login' },
  { topicRegex: /\b(open|launch|install|setup|download|getting\s+started|start\s+using)\b/i, protect: 'app-launch' },
  { topicRegex: /\b(load|loading|build|compile|deploy|render|progress)\b/i, protect: 'loading' },
  { topicRegex: /\b(record|recording|obs|loom|screen\s*capture)\b/i, protect: 'recording-ui' },
];

function getProtectedCategories(topic?: string): Set<UnwantedScreenSegmentType> {
  const protectedSet = new Set<UnwantedScreenSegmentType>();
  if (!topic?.trim()) return protectedSet;
  for (const rule of TOPIC_PROTECTED_CATEGORIES) {
    if (rule.topicRegex.test(topic)) {
      protectedSet.add(rule.protect);
    }
  }
  return protectedSet;
}

const TREATMENT_PROFILES: Record<ScreenRecordingCategory, ScreenTreatmentProfile> = {
  coding: {
    category: 'coding',
    frameStyle: 'editor',
    minIdleGapSec: 2.0,
    zoomScales: {
      overview: 1.0,
      'button-click': 1.48,
      'form-fill': 1.45,
      'read-instruction': 1.42,
      'page-transition': 1.0,
    },
  },
  educational: {
    category: 'educational',
    frameStyle: 'browser',
    minIdleGapSec: 2.6,
    zoomScales: {
      overview: 1.0,
      'button-click': 1.38,
      'form-fill': 1.32,
      'read-instruction': 1.44,
      'page-transition': 1.0,
    },
  },
  walkthrough: {
    category: 'walkthrough',
    frameStyle: 'browser',
    minIdleGapSec: 2.2,
    zoomScales: {
      overview: 1.0,
      'button-click': 1.52,
      'form-fill': 1.36,
      'read-instruction': 1.45,
      'page-transition': 1.0,
    },
  },
  software: {
    category: 'software',
    frameStyle: 'desktop',
    minIdleGapSec: 2.1,
    zoomScales: {
      overview: 1.0,
      'button-click': 1.58,
      'form-fill': 1.4,
      'read-instruction': 1.46,
      'page-transition': 1.0,
    },
  },
  'howto-apply': {
    category: 'howto-apply',
    frameStyle: 'browser',
    minIdleGapSec: 2.2,
    zoomScales: {
      overview: 1.0,
      'button-click': 1.55,
      'form-fill': 1.42,
      'read-instruction': 1.5,
      'page-transition': 1.0,
    },
  },
};

export function inferScreenRecordingCategory(topic?: string): ScreenRecordingCategory {
  const t = (topic || '').toLowerCase();
  if (/\b(code|coding|vscode|terminal|python|react|next\.?js|git|api|bug|debug)\b/i.test(t)) {
    return 'coding';
  }
  if (/\b(apply|application|passport|visa|form|registration|scholarship|portal)\b/i.test(t)) {
    return 'howto-apply';
  }
  if (/\b(lesson|course|explain|lecture|study|diagram|education|tutorial\s+basics)\b/i.test(t)) {
    return 'educational';
  }
  if (/\b(photoshop|figma|premiere|excel|notion|software|tool|settings|dashboard)\b/i.test(t)) {
    return 'software';
  }
  return 'walkthrough';
}

export function detectRecordingSourceDevice(
  sourceWidth?: number,
  sourceHeight?: number,
  explicitDevice?: RecordingSourceDevice
): RecordingSourceDevice {
  if (explicitDevice) return explicitDevice;
  if (sourceWidth && sourceHeight && sourceHeight > sourceWidth) {
    return 'mobile';
  }
  return 'desktop';
}

function inferActionFromPhrase(text: string): ScreenActionType {
  if (/\b(next\s+page|new\s+page|navigate|redirect|loads?\s+the\s+page|open\s+website)\b/i.test(text)) {
    return 'page-transition';
  }
  if (/\b(click|press|tap|apply|submit|button|continue|save)\b/i.test(text)) {
    return 'button-click';
  }
  if (/\b(fill|form|enter|type|name|address|details|field|select|dropdown)\b/i.test(text)) {
    return 'form-fill';
  }
  if (/\b(instruction|important|note|read|make\s+sure|carefully|warning|requirement)\b/i.test(text)) {
    return 'read-instruction';
  }
  return 'overview';
}

/**
 * Generates non-random, action-driven smart zoom keyframes mapped to kept tutorial time.
 */
export function planSmartScreenZoom(input: {
  keepRanges: ScreenSegmentRange[];
  words?: TranscriptWordTimestamp[];
  visionEvents?: ScreenVisionEvent[];
  category?: ScreenRecordingCategory;
}): SmartZoomKeyframe[] {
  const { keepRanges, words = [], visionEvents = [], category = 'walkthrough' } = input;
  const scaleMap = TREATMENT_PROFILES[category].zoomScales;
  if (keepRanges.length === 0) return [];

  const toKeptSec = (rawSec: number): number | null => {
    let acc = 0;
    for (const r of keepRanges) {
      if (rawSec >= r.startSec && rawSec <= r.endSec) {
        return Number((acc + (rawSec - r.startSec)).toFixed(2));
      }
      acc += r.endSec - r.startSec;
    }
    return null;
  };

  const keyframes: SmartZoomKeyframe[] = [];

  for (const ev of visionEvents) {
    if (ev.type !== 'tutorial-action' || !ev.action) continue;
    const ks = toKeptSec(ev.startSec);
    const ke = toKeptSec(ev.endSec);
    if (ks === null || ke === null || ke <= ks) continue;
    keyframes.push({
      startSec: ks,
      endSec: ke,
      action: ev.action,
      focusPoint: ev.focusPoint || { x: 50, y: 50 },
      zoomScale: scaleMap[ev.action],
      highlightBox:
        ev.highlightBox ||
        (ev.action === 'read-instruction' ? { x: 18, y: 28, w: 64, h: 32 } : undefined),
      label: ev.label,
    });
  }

  if (keyframes.length > 0) {
    return keyframes.sort((a, b) => a.startSec - b.startSec);
  }

  const totalKept = keepRanges.reduce((s, r) => s + (r.endSec - r.startSec), 0);
  const phrases: Array<{ text: string; start: number; end: number }> = [];
  for (const w of words) {
    const ks = toKeptSec(w.start);
    const ke = toKeptSec(w.end);
    if (ks === null || ke === null) continue;
    const last = phrases[phrases.length - 1];
    if (!last || ks - last.end > 0.8 || last.text.length > 70) {
      phrases.push({ text: w.word, start: ks, end: ke });
    } else {
      last.text = `${last.text} ${w.word}`;
      last.end = ke;
    }
  }

  let lastAction: ScreenActionType = 'overview';
  for (const p of phrases) {
    const action = inferActionFromPhrase(p.text);
    if (action === 'overview' && lastAction === 'overview') continue;
    if (action === lastAction && keyframes.length > 0) {
      keyframes[keyframes.length - 1].endSec = p.end;
      continue;
    }
    keyframes.push({
      startSec: p.start,
      endSec: Math.min(totalKept, Math.max(p.end, p.start + 1.4)),
      action,
      focusPoint:
        action === 'button-click'
          ? { x: 62, y: 58 }
          : action === 'form-fill'
            ? { x: 48, y: 52 }
            : action === 'read-instruction'
              ? { x: 50, y: 40 }
              : { x: 50, y: 50 },
      zoomScale: scaleMap[action],
      highlightBox:
        action === 'read-instruction' ? { x: 18, y: 26, w: 64, h: 30 } : undefined,
    });
    lastAction = action;
  }

  return keyframes;
}

/**
 * Computes clean `keepRanges`, `cutRanges`, `tutorialStartSec`, and `tutorialEndSec`
 * from Groq Whisper word timestamps + optional Gemini Vision screen events.
 * Respects `topic` so essential steps (e.g. a login or app-launch tutorial) are never cut.
 */
export function analyzeAndCleanScreenRecording(input: {
  totalDurationSec: number;
  topic?: string;
  category?: ScreenRecordingCategory;
  sourceDevice?: RecordingSourceDevice;
  sourceWidth?: number;
  sourceHeight?: number;
  words?: TranscriptWordTimestamp[];
  visionEvents?: ScreenVisionEvent[];
  minIdleGapSec?: number;
}): CleanedScreenRecordingPlan {
  const total = Math.max(0.5, input.totalDurationSec);
  const category = input.category || inferScreenRecordingCategory(input.topic);
  const sourceDevice = detectRecordingSourceDevice(
    input.sourceWidth,
    input.sourceHeight,
    input.sourceDevice
  );
  const baseProfile = TREATMENT_PROFILES[category];
  const treatment: ScreenTreatmentProfile = {
    ...baseProfile,
    frameStyle: sourceDevice === 'mobile' ? 'phone' : baseProfile.frameStyle,
  };
  const words = (input.words || []).slice().sort((a, b) => a.start - b.start);
  const visionEvents = input.visionEvents || [];
  const minIdleGap = input.minIdleGapSec ?? treatment.minIdleGapSec;
  const protectedCategories = getProtectedCategories(input.topic);

  const rawCuts: ScreenSegmentRange[] = [];

  // 1. Apply cloud vision events (skip any category that is part of the tutorial topic itself)
  for (const ev of visionEvents) {
    if (
      ev.type !== 'tutorial-action' &&
      !protectedCategories.has(ev.type) &&
      ev.endSec > ev.startSec
    ) {
      rawCuts.push({
        startSec: Math.max(0, ev.startSec),
        endSec: Math.min(total, ev.endSec),
        category: ev.type,
        reason: ev.label || ev.type,
      });
    }
  }

  // 2. Group words into ~3s phrases to detect setup/login/loading chatter & stop-recording outro
  const phrases: Array<{ text: string; start: number; end: number }> = [];
  for (const w of words) {
    const last = phrases[phrases.length - 1];
    if (!last || w.start - last.end > 0.7 || last.text.length > 75) {
      phrases.push({ text: w.word, start: w.start, end: w.end });
    } else {
      last.text = `${last.text} ${w.word}`;
      last.end = w.end;
    }
  }

  // Detect leading setup preamble & trailing stop-recording outro
  let tutorialStartSec = 0;
  let tutorialEndSec = total;

  if (words.length > 0) {
    // Trim leading silence before first word if >= 1.0s
    if (words[0].start >= 1.0) {
      rawCuts.push({
        startSec: 0,
        endSec: Math.max(0, words[0].start - 0.15),
        category: 'idle-mouse',
        reason: 'Leading idle screen before tutorial starts',
      });
    }

    for (const phrase of phrases) {
      if (phrase.start > total * 0.45) break;
      if (TUTORIAL_ACTION_REGEX.test(phrase.text)) break;
      const matchedSetup = SETUP_START_PATTERNS.find((p) => p.regex.test(phrase.text));
      if (matchedSetup && !protectedCategories.has(matchedSetup.type)) {
        rawCuts.push({
          startSec: Math.max(0, phrase.start - 0.1),
          endSec: phrase.end + 0.15,
          category: matchedSetup.type,
          reason: matchedSetup.label,
        });
      }
    }

    for (let i = phrases.length - 1; i >= 0; i--) {
      const phrase = phrases[i];
      if (phrase.end < total * 0.65) break;
      if (OUTRO_STOP_REGEX.test(phrase.text)) {
        rawCuts.push({
          startSec: Math.max(0, phrase.start - 0.1),
          endSec: total,
          category: 'recording-ui',
          reason: 'Recording stop / outro',
        });
        tutorialEndSec = Math.min(tutorialEndSec, Math.max(0, phrase.start - 0.1));
      }
    }

    // Detect mid-video long idle/mouse-only gaps
    for (let i = 1; i < words.length; i++) {
      const gap = words[i].start - words[i - 1].end;
      if (gap >= minIdleGap) {
        rawCuts.push({
          startSec: words[i - 1].end + 0.25,
          endSec: words[i].start - 0.2,
          category: 'dead-air',
          reason: `Idle / no-action pause (${gap.toFixed(1)}s)`,
        });
      }
    }

    // Trim trailing idle time after last spoken word
    const lastWordEnd = words[words.length - 1].end;
    if (total - lastWordEnd >= 1.2) {
      rawCuts.push({
        startSec: lastWordEnd + 0.25,
        endSec: total,
        category: 'idle-mouse',
        reason: 'Trailing idle screen after tutorial ends',
      });
      tutorialEndSec = Math.min(tutorialEndSec, lastWordEnd + 0.25);
    }
  }

  const cutRanges = mergeOverlappingRanges(
    rawCuts.filter((c) => c.endSec - c.startSec >= 0.35)
  );

  // Build keepRanges by subtracting cutRanges from [0, total]
  const keepRanges: ScreenSegmentRange[] = [];
  let cursor = 0;
  for (const cut of cutRanges) {
    if (cut.startSec > cursor + 0.25) {
      keepRanges.push({
        startSec: Number(cursor.toFixed(2)),
        endSec: Number(cut.startSec.toFixed(2)),
        category: 'tutorial',
        reason: 'Active tutorial segment',
      });
    }
    cursor = Math.max(cursor, cut.endSec);
  }
  if (total > cursor + 0.25) {
    keepRanges.push({
      startSec: Number(cursor.toFixed(2)),
      endSec: Number(total.toFixed(2)),
      category: 'tutorial',
      reason: 'Active tutorial segment',
    });
  }

  if (keepRanges.length > 0) {
    tutorialStartSec = keepRanges[0].startSec;
    tutorialEndSec = keepRanges[keepRanges.length - 1].endSec;
  }

  const keptDurationSec = Number(
    keepRanges.reduce((sum, r) => sum + (r.endSec - r.startSec), 0).toFixed(2)
  );
  const zoomKeyframes = planSmartScreenZoom({
    keepRanges,
    words,
    visionEvents,
    category,
  });

  return {
    totalDurationSec: Number(total.toFixed(2)),
    tutorialStartSec,
    tutorialEndSec,
    keptDurationSec,
    removedDurationSec: Number(Math.max(0, total - keptDurationSec).toFixed(2)),
    category,
    sourceDevice,
    treatment,
    keepRanges,
    cutRanges,
    zoomKeyframes,
  };
}

/**
 * Generates a structured prompt for Gemini 2.0 Flash (Vertex AI) to inspect
 * a raw screen recording in the cloud and return unwanted segment timestamps.
 */
export function buildScreenRecordingAuditPrompt(topic?: string): string {
  return [
    'Analyze this raw screen recording and return JSON with exact timestamps in seconds.',
    topic ? `Tutorial topic: "${topic}".` : '',
    'IMPORTANT: Only mark a segment as unwanted if it is NOT part of the tutorial topic itself (for example, if the tutorial teaches how to log in, launch/install an app, or record, DO NOT cut those steps).',
    'Identify genuinely unwanted segments to cut:',
    '- "app-launch": unrelated opening of software, browser, or desktop window before the tutorial starts',
    '- "login": private credential/OTP/2FA typing when login is NOT the tutorial topic',
    '- "loading": dead waiting on spinners/buffering',
    '- "recording-ui": clicking start/stop recording, OBS/Loom/toolbar',
    '- "idle-mouse": unnecessary mouse wandering or >= 2s of inactivity',
    'Also identify the exact "tutorialStartSec" and "tutorialEndSec" where the real tutorial begins and ends, plus semantic smart-zoom events (never random):',
    '- "overview" (1.0x full screen when opening website/page)',
    '- "button-click" (1.55x zoom onto exact button coordinates {x, y} in 0-100%)',
    '- "form-fill" (1.38x zoom onto form area)',
    '- "read-instruction" (1.48x readable zoom + highlightBox {x, y, w, h} on important instructions)',
    '- "page-transition" (smooth zoom-out to 1.0x when moving to next page)',
    'Return ONLY JSON: { "tutorialStartSec": number, "tutorialEndSec": number, "events": [{ "startSec": number, "endSec": number, "type": string, "action": string, "focusPoint": {"x": number, "y": number}, "highlightBox": {"x": number, "y": number, "w": number, "h": number}, "label": string }] }.',
  ]
    .filter(Boolean)
    .join('\n');
}
