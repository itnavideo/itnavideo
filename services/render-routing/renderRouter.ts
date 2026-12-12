/**
 * Centralized Rendering Infrastructure Router (AWS Lambda vs. Google Cloud Run)
 *
 * Simple, unambiguous routing policy:
 *   - All 9:16 short videos (<= 90s, including aiShortsPolisher & 9:16 reels/wedding) -> 'aws-lambda'
 *   - All 16:9 widescreen or longer videos (> 90s)                                    -> 'gcp-cloud-run'
 */

import type { AspectRatioTarget, RenderTarget } from '@/contracts';
import type { VideoTypeId } from '@/services/video-planner/types';

export const AWS_SHORT_MAX_DURATION_SEC = 90;

export interface RenderRoutingInput {
  videoType?: VideoTypeId | string;
  aspectRatio?: AspectRatioTarget | '16:9' | '9:16';
  durationSec?: number;
  compositionId?: string;
}

export interface RenderRoutingDecision {
  target: RenderTarget;
  reason: string;
}

/**
 * Single source of truth for routing every video render job to either
 * AWS Lambda (9:16 up to 90s) or Google Cloud Run (16:9 or > 90s).
 */
export function resolveRenderTarget(input: RenderRoutingInput): RenderRoutingDecision {
  const { videoType, aspectRatio, durationSec = 0, compositionId } = input;

  if (aspectRatio === '16:9') {
    return {
      target: 'gcp-cloud-run',
      reason: '16:9 widescreen format routes to Google Cloud Run.',
    };
  }

  if (durationSec > AWS_SHORT_MAX_DURATION_SEC) {
    return {
      target: 'gcp-cloud-run',
      reason: `Duration (${Math.round(durationSec)}s) exceeds ${AWS_SHORT_MAX_DURATION_SEC}s AWS limit; routing to Google Cloud Run.`,
    };
  }

  return {
    target: 'aws-lambda',
    reason: `9:16 short video (${compositionId || videoType || 'reel'}) routes to AWS Lambda.`,
  };
}
