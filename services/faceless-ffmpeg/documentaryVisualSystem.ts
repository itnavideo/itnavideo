/**
 * Zero-Remotion 16:9 Faceless Documentary Visual & Pacing System
 *
 * Enforces:
 *   1. Curated Design Language (single stroke weight, natural semantic colors:
 *      green = growth/money, red = risk/stop) — zero random ad-hoc SVGs.
 *   2. Broadcast / Documentary Full-Bleed Framing (no cramped website cards).
 *   3. Camera Movement on Every Shot (Ken Burns, slow drift, push-in — zero dead frames).
 *   4. Pattern Interrupt Variety every 6–10s (B-roll, Map, Big Stat, Split Comparison, Editorial).
 *   5. Layered Micro SFX (whoosh on cuts, tick on stats, soft pop on callouts).
 */

import { DEFAULT_SFX_URLS } from '@/services/ai/cloudinarySfxCatalog';

export type DocumentaryVisualType =
  | 'broll_fullbleed'
  | 'map_route'
  | 'big_stat'
  | 'comparison_split'
  | 'lower_third_editorial';

export type DocumentaryCameraMotion =
  | 'punch_zoom_in'
  | 'gentle_push_in'
  | 'slow_pan_right'
  | 'slow_pan_left';

export const DOCUMENTARY_DESIGN_TOKENS = {
  strokeWidthPx: 3,
  safeMarginXPct: 6,
  captionClearanceBottomPct: 16,
  semanticColors: {
    growth: '#10B981', // green for growth
    money: '#059669', // emerald for money/revenue
    risk: '#DC2626', // red for risk/stop/loss
    neutralInk: '#F8FAFC',
    mutedInk: '#CBD5E1',
    accent: '#EA580C',
  },
} as const;

export interface DocumentarySceneInput {
  sceneNumber?: number;
  heading?: string;
  supportingText?: string;
  narrationText?: string;
  startSec: number;
  durationSec: number;
  hasBrollMedia?: boolean;
  preferredVisualType?: DocumentaryVisualType;
  isHook?: boolean;
  isDeepExplanation?: boolean;
}

export interface DocumentaryPlannedScene extends DocumentarySceneInput {
  visualType: DocumentaryVisualType;
  semanticColor: string;
  cameraMotion: DocumentaryCameraMotion;
  framingMode: 'full-bleed-broadcast';
  transition: 'fade' | 'dissolve' | 'smoothleft';
  transitionDurationSec: number;
  microSfx?: { sfxUrl: string; offsetSec: number; volume: number; label: string };
}

const GROWTH_RE = /\b(growth|grow|profit|money|revenue|save|income|gain|success|increase|million|crore|lakh)\b/i;
const RISK_RE = /\b(risk|stop|loss|lose|mistake|danger|drop|crash|fail|warning|debt|avoid|trap)\b/i;
const MAP_RE = /\b(map|route|country|city|world|global|travel|india|usa|london|tokyo|region|border)\b/i;
const STAT_RE = /(\$|₹|€|\b\d+(\.\d+)?(%|x|k|m|b|crore|lakh)\b)/i;
const COMPARE_RE = /\b(vs|versus|compare|comparison|better than|instead of|difference between)\b/i;

export function resolveSemanticColor(text: string): string {
  if (RISK_RE.test(text)) return DOCUMENTARY_DESIGN_TOKENS.semanticColors.risk;
  if (GROWTH_RE.test(text)) return DOCUMENTARY_DESIGN_TOKENS.semanticColors.money;
  return DOCUMENTARY_DESIGN_TOKENS.semanticColors.accent;
}

export function resolveCameraMotionForPacing(
  scene: DocumentarySceneInput,
  index: number
): DocumentaryCameraMotion {
  if (scene.isHook || index === 0) return 'punch_zoom_in';
  if (scene.isDeepExplanation) return index % 2 === 0 ? 'gentle_push_in' : 'slow_pan_right';
  const cycle: DocumentaryCameraMotion[] = ['gentle_push_in', 'slow_pan_right', 'slow_pan_left'];
  return cycle[index % cycle.length];
}

/**
 * Assigns varied documentary visual types every 6–10 seconds with zero
 * consecutive duplicates, natural semantic colors, camera motion, and micro SFX.
 */
export function buildDocumentaryScenePlan(
  scenes: DocumentarySceneInput[]
): DocumentaryPlannedScene[] {
  const varietyCycle: DocumentaryVisualType[] = [
    'broll_fullbleed',
    'big_stat',
    'map_route',
    'comparison_split',
    'lower_third_editorial',
  ];

  let prevType: DocumentaryVisualType | null = null;

  return (scenes || []).map((sc, idx) => {
    const combinedText = `${sc.heading || ''} ${sc.supportingText || ''} ${sc.narrationText || ''}`;

    let chosen: DocumentaryVisualType =
      sc.preferredVisualType ||
      (COMPARE_RE.test(combinedText)
        ? 'comparison_split'
        : MAP_RE.test(combinedText)
          ? 'map_route'
          : STAT_RE.test(combinedText)
            ? 'big_stat'
            : sc.hasBrollMedia
              ? 'broll_fullbleed'
              : 'lower_third_editorial');

    // Pattern Interrupt rule: never repeat the exact same visual type consecutively
    if (chosen === prevType) {
      const nextFresh = varietyCycle.find((t) => t !== prevType) || 'broll_fullbleed';
      chosen = nextFresh;
    }
    prevType = chosen;

    const cameraMotion = resolveCameraMotionForPacing(sc, idx);
    const isCrispBeat = Boolean(sc.isHook || idx === 0 || chosen === 'big_stat');

    const microSfx =
      chosen === 'big_stat'
        ? {
            sfxUrl: DEFAULT_SFX_URLS.ACCENT_STAT,
            offsetSec: 0.05,
            volume: 0.22,
            label: 'stat-tick',
          }
        : chosen === 'comparison_split'
          ? {
              sfxUrl: DEFAULT_SFX_URLS.UI_POP,
              offsetSec: 0.1,
              volume: 0.18,
              label: 'callout-pop',
            }
          : {
              sfxUrl: idx === 0 ? DEFAULT_SFX_URLS.DRAMATIC_HOOK : DEFAULT_SFX_URLS.TRANSITION_WHOOSH,
              offsetSec: 0,
              volume: idx === 0 ? 0.26 : 0.18,
              label: idx === 0 ? 'hook-hit' : 'cut-whoosh',
            };

    return {
      ...sc,
      visualType: chosen,
      semanticColor: resolveSemanticColor(combinedText),
      cameraMotion,
      framingMode: 'full-bleed-broadcast',
      transition: isCrispBeat ? 'smoothleft' : idx % 2 === 0 ? 'dissolve' : 'fade',
      transitionDurationSec: isCrispBeat ? 0.24 : 0.42,
      microSfx,
    };
  });
}

