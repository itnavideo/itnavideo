export interface CuratedSvgPath {
  d: string;
  strokeWidth?: number;
  colorKey?: 'primary' | 'accent' | 'highlight';
}

export interface CuratedConnectorSvg {
  id: string;
  viewBox: string;
  paths: CuratedSvgPath[];
}

/**
 * Strictly limited set of 26 clean, hand-curated vector SVGs for arrows,
 * connectors, highlights, underlines, circles, brackets, and growth curves.
 * All concept/object visuals use crisp vector icons via VectorIconRegistry.
 */
export const CURATED_CONNECTOR_SVGS: Record<string, CuratedConnectorSvg> = {
  arrow_right: {
    id: 'arrow_right',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 15 50 L 82 50', strokeWidth: 4, colorKey: 'primary' },
      { d: 'M 64 32 L 84 50 L 64 68', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  arrow_left: {
    id: 'arrow_left',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 85 50 L 18 50', strokeWidth: 4, colorKey: 'primary' },
      { d: 'M 36 32 L 16 50 L 36 68', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  arrow_up: {
    id: 'arrow_up',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 50 85 L 50 18', strokeWidth: 4, colorKey: 'primary' },
      { d: 'M 32 36 L 50 16 L 68 36', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  arrow_down: {
    id: 'arrow_down',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 50 15 L 50 82', strokeWidth: 4, colorKey: 'primary' },
      { d: 'M 32 64 L 50 84 L 68 64', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  arrow_curved_right: {
    id: 'arrow_curved_right',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 16 70 Q 45 20 82 46', strokeWidth: 4, colorKey: 'accent' },
      { d: 'M 66 36 L 84 47 L 70 62', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  arrow_curved_down: {
    id: 'arrow_curved_down',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 24 18 Q 72 28 66 80', strokeWidth: 4, colorKey: 'accent' },
      { d: 'M 52 66 L 66 82 L 80 66', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  arrow_curved_up_right: {
    id: 'arrow_curved_up_right',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 18 78 Q 48 64 80 22', strokeWidth: 4, colorKey: 'accent' },
      { d: 'M 62 22 L 82 20 L 82 40', strokeWidth: 4, colorKey: 'highlight' },
    ],
  },
  arrow_loop_cycle: {
    id: 'arrow_loop_cycle',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 24 44 A 28 28 0 0 1 76 44', strokeWidth: 3.8, colorKey: 'primary' },
      { d: 'M 66 34 L 78 46 L 64 52', strokeWidth: 3.8, colorKey: 'accent' },
      { d: 'M 76 58 A 28 28 0 0 1 24 58', strokeWidth: 3.8, colorKey: 'accent' },
      { d: 'M 34 68 L 22 56 L 36 50', strokeWidth: 3.8, colorKey: 'primary' },
    ],
  },
  arrow_double_horizontal: {
    id: 'arrow_double_horizontal',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 18 50 L 82 50', strokeWidth: 4, colorKey: 'primary' },
      { d: 'M 32 36 L 16 50 L 32 64', strokeWidth: 4, colorKey: 'accent' },
      { d: 'M 68 36 L 84 50 L 68 64', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  arrow_return_u: {
    id: 'arrow_return_u',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 24 34 L 64 34 A 16 16 0 0 1 64 66 L 26 66', strokeWidth: 4, colorKey: 'primary' },
      { d: 'M 38 54 L 24 66 L 38 78', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  arrow_step_cascade: {
    id: 'arrow_step_cascade',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 16 26 L 44 26 L 44 50 L 72 50 L 72 74 L 84 74', strokeWidth: 3.8, colorKey: 'primary' },
      { d: 'M 74 64 L 86 74 L 74 84', strokeWidth: 3.8, colorKey: 'accent' },
    ],
  },
  arrow_split_branch: {
    id: 'arrow_split_branch',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 16 50 L 46 50 L 78 28', strokeWidth: 3.8, colorKey: 'primary' },
      { d: 'M 46 50 L 78 72', strokeWidth: 3.8, colorKey: 'accent' },
      { d: 'M 68 22 L 80 27 L 74 39', strokeWidth: 3.8, colorKey: 'primary' },
      { d: 'M 74 61 L 80 73 L 68 78', strokeWidth: 3.8, colorKey: 'accent' },
    ],
  },
  arrow_merge_funnel: {
    id: 'arrow_merge_funnel',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 18 28 L 50 50 L 82 50', strokeWidth: 3.8, colorKey: 'primary' },
      { d: 'M 18 72 L 50 50', strokeWidth: 3.8, colorKey: 'accent' },
      { d: 'M 70 38 L 84 50 L 70 62', strokeWidth: 3.8, colorKey: 'highlight' },
    ],
  },
  highlight_underline: {
    id: 'highlight_underline',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 10 58 Q 50 48 90 56', strokeWidth: 5, colorKey: 'accent' },
      { d: 'M 16 68 Q 52 60 84 66', strokeWidth: 3.2, colorKey: 'highlight' },
    ],
  },
  highlight_circle: {
    id: 'highlight_circle',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 50 14 C 76 14 88 30 86 52 C 84 74 66 86 46 86 C 24 86 12 70 14 48 C 16 28 34 16 56 18', strokeWidth: 4, colorKey: 'accent' },
    ],
  },
  highlight_bracket_left: {
    id: 'highlight_bracket_left',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 64 16 C 42 16 42 36 42 44 C 42 48 34 50 28 50 C 34 50 42 52 42 56 C 42 64 42 84 64 84', strokeWidth: 4.2, colorKey: 'accent' },
    ],
  },
  highlight_bracket_right: {
    id: 'highlight_bracket_right',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 36 16 C 58 16 58 36 58 44 C 58 48 66 50 72 50 C 66 50 58 52 58 56 C 58 64 58 84 36 84', strokeWidth: 4.2, colorKey: 'accent' },
    ],
  },
  highlight_box: {
    id: 'highlight_box',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 16 20 L 84 20 L 84 80 L 16 80 Z', strokeWidth: 3.8, colorKey: 'accent' },
    ],
  },
  highlight_checkmark: {
    id: 'highlight_checkmark',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 20 52 L 42 74 L 82 28', strokeWidth: 5.5, colorKey: 'accent' },
    ],
  },
  highlight_cross: {
    id: 'highlight_cross',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 24 24 L 76 76', strokeWidth: 5, colorKey: 'highlight' },
      { d: 'M 76 24 L 24 76', strokeWidth: 5, colorKey: 'highlight' },
    ],
  },
  highlight_spark_burst: {
    id: 'highlight_spark_burst',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 50 12 L 50 28 M 50 72 L 50 88 M 12 50 L 28 50 M 72 50 L 88 50', strokeWidth: 4, colorKey: 'accent' },
      { d: 'M 23 23 L 34 34 M 66 66 L 77 77 M 77 23 L 66 34 M 34 66 L 23 77', strokeWidth: 3.5, colorKey: 'highlight' },
    ],
  },
  curve_growth_exponential: {
    id: 'curve_growth_exponential',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 14 82 L 86 82', strokeWidth: 3, colorKey: 'primary' },
      { d: 'M 16 78 Q 52 74 82 20', strokeWidth: 4.5, colorKey: 'accent' },
      { d: 'M 68 22 L 83 18 L 84 34', strokeWidth: 4, colorKey: 'highlight' },
    ],
  },
  curve_growth_stairs: {
    id: 'curve_growth_stairs',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 14 80 L 34 80 L 34 60 L 56 60 L 56 40 L 82 40', strokeWidth: 4.2, colorKey: 'accent' },
      { d: 'M 70 28 L 84 40 L 70 52', strokeWidth: 4, colorKey: 'highlight' },
    ],
  },
  divider_vs_slash: {
    id: 'divider_vs_slash',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 66 14 L 34 86', strokeWidth: 4.5, colorKey: 'accent' },
      { d: 'M 50 38 A 12 12 0 1 1 49.9 38', strokeWidth: 3, colorKey: 'highlight' },
    ],
  },
  connector_dotted_arc: {
    id: 'connector_dotted_arc',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 14 66 Q 50 22 86 66', strokeWidth: 4, colorKey: 'accent' },
      { d: 'M 76 58 L 87 67 L 84 53', strokeWidth: 3.8, colorKey: 'highlight' },
    ],
  },
  connector_timeline_nodes: {
    id: 'connector_timeline_nodes',
    viewBox: '0 0 100 100',
    paths: [
      { d: 'M 14 50 L 86 50', strokeWidth: 3.8, colorKey: 'primary' },
      { d: 'M 22 44 A 6 6 0 1 1 21.9 44', strokeWidth: 4, colorKey: 'accent' },
      { d: 'M 50 44 A 6 6 0 1 1 49.9 44', strokeWidth: 4, colorKey: 'accent' },
      { d: 'M 78 44 A 6 6 0 1 1 77.9 44', strokeWidth: 4, colorKey: 'highlight' },
    ],
  },
};

export function resolveCuratedConnectorSvg(
  drawingId?: string,
  keyword?: string
): CuratedConnectorSvg | null {
  if (drawingId && CURATED_CONNECTOR_SVGS[drawingId]) {
    return CURATED_CONNECTOR_SVGS[drawingId];
  }
  const q = `${drawingId || ''} ${keyword || ''}`.toLowerCase().trim();
  if (!q) return null;

  if (/\b(exponential|hockey stick|s-curve|growth curve)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.curve_growth_exponential;
  }
  if (/\b(stair|step growth)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.curve_growth_stairs;
  }
  if (/\b(loop|cycle|flywheel|repeat|circular)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.arrow_loop_cycle;
  }
  if (/\b(branch|split|fork)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.arrow_split_branch;
  }
  if (/\b(funnel|merge|converge)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.arrow_merge_funnel;
  }
  if (/\b(timeline node|milestone line)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.connector_timeline_nodes;
  }
  if (/\b(curved arrow|arc arrow)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.arrow_curved_right;
  }
  if (/\b(arrow right|next arrow|straight arrow)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.arrow_right;
  }
  if (/\b(underline|emphasis line)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.highlight_underline;
  }
  if (/\b(circle highlight|hand circle)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.highlight_circle;
  }
  if (/\b(bracket)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.highlight_bracket_left;
  }
  if (/\b(spark burst|starburst)\b/.test(q)) {
    return CURATED_CONNECTOR_SVGS.highlight_spark_burst;
  }
  return null;
}

