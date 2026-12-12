/**
 * Pre-Render Scene Verification Quality Gate (Zero-Remotion Documentary Pipeline)
 *
 * Verifies 3 pillars before starting FFmpeg rendering:
 *   1. Visual-to-Voiceover relevance (no random mismatched visuals)
 *   2. Text overlap / clipping protection (respects bottom 16% subtitle safe zone)
 *   3. Smooth transitions & pattern-interrupt variety (no repeated consecutive visuals)
 */

import type { DocumentaryPlannedScene } from './documentaryVisualSystem';

export interface QualityGateIssue {
  sceneNumber: number;
  check: 'relevance' | 'text-overlap' | 'variety' | 'transition';
  severity: 'blocker' | 'warning';
  message: string;
}

export interface DocumentaryQualityGateResult {
  passed: boolean;
  score: number; // 0..100
  issues: QualityGateIssue[];
}

function tokenizeKeywords(text: string): Set<string> {
  return new Set(
    (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4)
  );
}

export function verifyDocumentaryQualityGate(
  scenes: DocumentaryPlannedScene[]
): DocumentaryQualityGateResult {
  const issues: QualityGateIssue[] = [];

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const num = Number(sc.sceneNumber || i + 1);
    const heading = (sc.heading || '').trim();
    const support = (sc.supportingText || '').trim();
    const narration = (sc.narrationText || '').trim();

    // 1. Visual-to-Voiceover relevance check
    if (narration && heading) {
      const nWords = tokenizeKeywords(narration);
      const hWords = tokenizeKeywords(heading);
      const overlap = Array.from(hWords).filter((w) => nWords.has(w)).length;
      if (nWords.size >= 4 && hWords.size >= 2 && overlap === 0 && sc.visualType === 'broll_fullbleed') {
        issues.push({
          sceneNumber: num,
          check: 'relevance',
          severity: 'warning',
          message: `Scene #${num} headline shares no keywords with voiceover — verify visual match.`,
        });
      }
    }

    // 2. Text overlap / clipping check
    if (heading.length > 68) {
      issues.push({
        sceneNumber: num,
        check: 'text-overlap',
        severity: 'warning',
        message: `Scene #${num} headline is ${heading.length} chars — keep <= 68 to prevent clipping.`,
      });
    }
    if (support.length > 135) {
      issues.push({
        sceneNumber: num,
        check: 'text-overlap',
        severity: 'warning',
        message: `Scene #${num} subtitle/note is ${support.length} chars — may crowd lower safe zone.`,
      });
    }

    // 3. Pattern interrupt / visual variety check
    if (i > 0 && scenes[i - 1].visualType === sc.visualType) {
      issues.push({
        sceneNumber: num,
        check: 'variety',
        severity: 'warning',
        message: `Scene #${num} repeats "${sc.visualType}" back-to-back — switch visual type for retention.`,
      });
    }

    // 4. Transition smoothness check
    if (sc.transitionDurationSec > sc.durationSec * 0.45) {
      issues.push({
        sceneNumber: num,
        check: 'transition',
        severity: 'blocker',
        message: `Scene #${num} transition (${sc.transitionDurationSec}s) exceeds 45% of scene duration (${sc.durationSec}s).`,
      });
    }
  }

  const blockers = issues.filter((x) => x.severity === 'blocker').length;
  const warnings = issues.filter((x) => x.severity === 'warning').length;
  const score = Math.max(0, 100 - blockers * 25 - warnings * 8);

  return {
    passed: blockers === 0,
    score,
    issues,
  };
}

