/**
 * Non-Destructive Edit Plan Models
 *
 * Ensures user text and audio edits never overwrite or mutate the original
 * uploaded media file (`sourceMediaKey`). Edits are stored as declarative
 * instruction plans compiled at render time.
 */

export type CaptionToken = {
  id: string;
  text: string;
  startMs: number;
  endMs: number;
  deleted?: boolean;
  originalText?: string;
};

export type CaptionEditPlan = {
  version: 1;
  sourceMediaKey: string;
  rawTranscript: string;
  tokens: CaptionToken[];
  updatedAt: string;
};

export type WordTimingInput = {
  word: string;
  start: number;
  end: number;
};

export type AudioEditAction = "KEEP" | "REMOVE" | "SHORTEN_PAUSE";

export type AudioEditSegment = {
  id: string;
  startMs: number;
  endMs: number;
  kind: "speech" | "pause" | "retake" | "filler";
  text?: string;
  defaultAction: AudioEditAction;
  userAction: AudioEditAction;
  reason?: string;
};

export type AudioCleanEditPlan = {
  version: 1;
  sourceMediaKey: string;
  segments: AudioEditSegment[];
  updatedAt: string;
};

/**
 * Builds an immutable-source CaptionEditPlan from ASR word timings.
 */
export function buildCaptionEditPlan(
  sourceMediaKey: string,
  words: WordTimingInput[],
  rawTranscript?: string,
): CaptionEditPlan {
  const tokens: CaptionToken[] = (words || [])
    .filter((w) => w && typeof w.word === "string" && w.word.trim().length > 0)
    .map((w, idx) => {
      const text = w.word.trim();
      const startMs = Math.max(0, Math.round(Number(w.start || 0) * 1000));
      const endMs = Math.max(startMs + 40, Math.round(Number(w.end || 0) * 1000));
      return {
        id: `tok_${idx}_${startMs}`,
        text,
        originalText: text,
        startMs,
        endMs,
        deleted: false,
      };
    });

  return {
    version: 1,
    sourceMediaKey,
    rawTranscript: rawTranscript ?? tokens.map((t) => t.text).join(" "),
    tokens,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Non-destructively updates the display text of a single token without altering
 * its original timing or `sourceMediaKey`.
 */
export function applyCaptionTokenEdit(
  plan: CaptionEditPlan,
  tokenId: string,
  nextText: string,
): CaptionEditPlan {
  const clean = nextText.trim();
  if (!clean) return toggleCaptionTokenDeleted(plan, tokenId, true);

  return {
    ...plan,
    tokens: plan.tokens.map((t) =>
      t.id === tokenId ? { ...t, text: clean, deleted: false } : t,
    ),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Non-destructively marks/unmarks a token as deleted without erasing it from history.
 */
export function toggleCaptionTokenDeleted(
  plan: CaptionEditPlan,
  tokenId: string,
  deleted: boolean,
): CaptionEditPlan {
  return {
    ...plan,
    tokens: plan.tokens.map((t) => (t.id === tokenId ? { ...t, deleted } : t)),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Merges contiguous tokens into a single token spanning from the first `startMs`
 * to the last `endMs`, preserving non-destructive plan structure.
 */
export function mergeCaptionTokens(
  plan: CaptionEditPlan,
  tokenIds: string[],
): CaptionEditPlan {
  if (tokenIds.length < 2) return plan;
  const idSet = new Set(tokenIds);
  const matching = plan.tokens.filter((t) => idSet.has(t.id) && !t.deleted);
  if (matching.length < 2) return plan;

  const firstId = matching[0].id;
  const mergedText = matching.map((t) => t.text).join(" ");
  const startMs = matching[0].startMs;
  const endMs = matching[matching.length - 1].endMs;

  const nextTokens: CaptionToken[] = [];
  for (const tok of plan.tokens) {
    if (tok.id === firstId) {
      nextTokens.push({
        ...tok,
        text: mergedText,
        startMs,
        endMs,
        deleted: false,
      });
    } else if (!idSet.has(tok.id)) {
      nextTokens.push(tok);
    }
  }

  return {
    ...plan,
    tokens: nextTokens,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Compiles a CaptionEditPlan into active word timings for Remotion rendering.
 */
export function compileCaptionEditPlanToWords(plan: CaptionEditPlan): WordTimingInput[] {
  return (plan.tokens || [])
    .filter((t) => !t.deleted && t.text.trim().length > 0)
    .map((t) => ({
      word: t.text.trim(),
      start: t.startMs / 1000,
      end: Math.max(t.startMs / 1000 + 0.04, t.endMs / 1000),
    }));
}

/**
 * Builds a non-destructive AudioCleanEditPlan from detected silence/retake cuts.
 */
export function buildAudioCleanEditPlan(
  sourceMediaKey: string,
  cuts: Array<{ start: number; end: number; reason?: string; kind?: "pause" | "retake" | "filler" }>,
): AudioCleanEditPlan {
  const segments: AudioEditSegment[] = (cuts || []).map((c, idx) => {
    const startMs = Math.max(0, Math.round(Number(c.start || 0) * 1000));
    const endMs = Math.max(startMs, Math.round(Number(c.end || 0) * 1000));
    const kind = c.kind || "pause";
    const defaultAction: AudioEditAction = kind === "pause" ? "REMOVE" : "REMOVE";
    return {
      id: `aud_${idx}_${startMs}`,
      startMs,
      endMs,
      kind,
      defaultAction,
      userAction: defaultAction,
      reason: c.reason,
    };
  });

  return {
    version: 1,
    sourceMediaKey,
    segments,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Updates a user's KEEP / REMOVE / SHORTEN_PAUSE decision on a segment.
 */
export function setAudioSegmentAction(
  plan: AudioCleanEditPlan,
  segmentId: string,
  userAction: AudioEditAction,
): AudioCleanEditPlan {
  return {
    ...plan,
    segments: plan.segments.map((seg) =>
      seg.id === segmentId ? { ...seg, userAction } : seg,
    ),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Compiles an AudioCleanEditPlan into cut regions (`[startSec, endSec]`) for FFmpeg,
 * leaving `sourceMediaKey` untouched.
 */
export function compileAudioEditPlanToCutRegions(
  plan: AudioCleanEditPlan,
): Array<{ start: number; end: number }> {
  return (plan.segments || [])
    .filter((seg) => seg.userAction === "REMOVE" && seg.endMs > seg.startMs)
    .map((seg) => ({
      start: seg.startMs / 1000,
      end: seg.endMs / 1000,
    }));
}
