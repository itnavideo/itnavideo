import type { DirectorSceneIntent, PlacedGraphicLayer } from '../types';

/**
 * Graphics & Infographics Employee — Resolves stats, comparisons, steps, and charts
 * from Director intent + script text without inventing fake numbers.
 */
export function runGraphicsEmployee(params: {
  intent: DirectorSceneIntent;
  text: string;
}): PlacedGraphicLayer {
  const { intent, text } = params;

  if (!intent.needsGraphicOrChart && intent.graphicTypeHint === 'none') {
    return { kind: 'none' };
  }

  if (intent.graphicTypeHint === 'stat' || intent.visualIntent === 'stat') {
    const match = text.match(/((?:\$|€|£|₹)?\s*\d+(?:\.\d+)?\s*(?:%|percent|x|times|million|billion|crore|lakh|k|m)?)/i);
    if (match) {
      return {
        kind: 'stat',
        data: {
          value: match[1].trim(),
          label: intent.headingHint,
        },
      };
    }
  }

  if (intent.graphicTypeHint === 'steps' || intent.visualIntent === 'process') {
    const points =
      intent.extractedPoints && intent.extractedPoints.length >= 2
        ? intent.extractedPoints
        : text
            .split(/,|;|\band\b/i)
            .map((s) => s.trim())
            .filter((s) => s.length > 3)
            .slice(0, 3);
    if (points.length >= 2) {
      return {
        kind: 'steps',
        data: { steps: points.map((title) => ({ title })) },
      };
    }
  }

  if (intent.graphicTypeHint === 'comparison' || intent.visualIntent === 'comparison') {
    const points = intent.extractedPoints || [];
    return {
      kind: 'comparison',
      data: {
        leftLabel: 'Option A',
        rightLabel: 'Option B',
        leftPoints: points.slice(0, 2),
        rightPoints: points.slice(2, 4),
      },
    };
  }

  return { kind: 'icon', data: { intent: intent.visualIntent } };
}
