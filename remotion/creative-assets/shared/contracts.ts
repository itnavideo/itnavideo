/**
 * Pure TypeScript shared contracts for Creative Assets & Video Type Registry.
 * Zero imports from React, Remotion, Next.js, AWS, Supabase, or Node APIs —
 * safe to import from both browser UI (`components/creative-assets/`) and
 * Remotion render engines (`remotion/creative-assets/`).
 */

export type AspectRatioTarget = '9:16' | '16:9';
export type RenderTarget = 'aws-lambda' | 'gcp-cloud-run';

export interface VideoCompositionSpec {
  compositionId: string;
  templateFolder: string;
  aspectRatio: AspectRatioTarget;
  renderTarget: RenderTarget;
  status: 'active' | 'internal' | 'legacy';
}

/**
 * Canonical inventory of all 17 remotion/templates/* folders:
 * - 15 active production compositions (8 on 9:16 AWS Lambda, 7 on 16:9 GCP Cloud Run)
 * - FACELESS_LONG_VIDEO: internal implementation wrapped by FACELESS_VIDEO
 * - LONG_VIDEO: legacy/merged into FACELESS_VIDEO
 * - AI_DIRECTOR_REEL: internal/experimental (not dispatched by jobs route)
 */
export const PRODUCTION_VIDEO_COMPOSITIONS: readonly VideoCompositionSpec[] = [
  // ── 9:16 Vertical (AWS Lambda) ──────────────────────────────────────────────
  { compositionId: 'AUTO-CAPTION-GENERATOR', templateFolder: 'AUTO_CAPTION_GENERATOR', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },
  { compositionId: 'COMPARE-EXPLAINER', templateFolder: 'COMPARE_EXPLAINER', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },
  { compositionId: 'LONG-VIDEO-PROMO', templateFolder: 'LONG_VIDEO_PROMO', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },
  { compositionId: 'WHITEBOARD-VIDEO', templateFolder: 'WHITEBOARD_VIDEO', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },
  { compositionId: 'LONG-VIDEO-CLIPS', templateFolder: 'LONG_VIDEO_CLIPS', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },
  { compositionId: 'FACELESS-SHORTS', templateFolder: 'FACELESS_SHORTS', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },
  { compositionId: 'SPLIT-SCREEN-EXPLAINER', templateFolder: 'SPLIT_SCREEN_EXPLAINER', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },
  { compositionId: 'AI-SHORTS-POLISHER', templateFolder: 'AI_SHORTS_POLISHER', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },
  { compositionId: 'SCREEN-RECORDING-SHORTS', templateFolder: 'SCREEN_RECORDING', aspectRatio: '9:16', renderTarget: 'aws-lambda', status: 'active' },

  // ── 16:9 Widescreen (Google Cloud Run) ──────────────────────────────────────
  { compositionId: 'AUTO-CAPTION-GENERATOR-LANDSCAPE', templateFolder: 'AUTO_CAPTION_GENERATOR', aspectRatio: '16:9', renderTarget: 'gcp-cloud-run', status: 'active' },
  { compositionId: 'FACELESS-VIDEO', templateFolder: 'FACELESS_VIDEO', aspectRatio: '16:9', renderTarget: 'gcp-cloud-run', status: 'active' },
  { compositionId: 'IMAGE-TO-VIDEO-AI', templateFolder: 'IMAGE_TO_VIDEO_AI', aspectRatio: '16:9', renderTarget: 'gcp-cloud-run', status: 'active' },
  { compositionId: 'BOOK-SUMMARY', templateFolder: 'BOOK_SUMMARY', aspectRatio: '16:9', renderTarget: 'gcp-cloud-run', status: 'active' },
  { compositionId: 'AI-VIDEO-POLISHER', templateFolder: 'AI_VIDEO_POLISHER', aspectRatio: '16:9', renderTarget: 'gcp-cloud-run', status: 'active' },
  { compositionId: 'AI-VIDEO-GENERATOR', templateFolder: 'AI_VIDEO_GENERATOR', aspectRatio: '16:9', renderTarget: 'gcp-cloud-run', status: 'active' },
  { compositionId: 'SCREEN-RECORDING', templateFolder: 'SCREEN_RECORDING', aspectRatio: '16:9', renderTarget: 'gcp-cloud-run', status: 'active' },
] as const;

export const CURATED_CONNECTOR_SVG_IDS = [
  'arrow_right',
  'arrow_left',
  'arrow_up',
  'arrow_down',
  'arrow_curved_right',
  'arrow_curved_down',
  'arrow_curved_up_right',
  'arrow_loop_cycle',
  'arrow_double_horizontal',
  'arrow_return_u',
  'arrow_step_cascade',
  'arrow_split_branch',
  'arrow_merge_funnel',
  'highlight_underline',
  'highlight_circle',
  'highlight_bracket_left',
  'highlight_bracket_right',
  'highlight_box',
  'highlight_checkmark',
  'highlight_cross',
  'highlight_spark_burst',
  'curve_growth_exponential',
  'curve_growth_stairs',
  'divider_vs_slash',
  'connector_dotted_arc',
  'connector_timeline_nodes',
] as const;

export type CuratedConnectorSvgId = (typeof CURATED_CONNECTOR_SVG_IDS)[number];

