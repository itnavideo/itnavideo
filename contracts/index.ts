/**
 * Pure TypeScript Contracts Layer (Itnavideo)
 * Shared safely across Next.js (`app/`, `components/`), `services/`, `remotion/`, and `gcp-renderer/`.
 */
export {
  PRODUCTION_VIDEO_COMPOSITIONS,
  CURATED_CONNECTOR_SVG_IDS,
  type AspectRatioTarget,
  type RenderTarget,
  type VideoCompositionSpec,
  type CuratedConnectorSvgId,
} from '../remotion/creative-assets/shared/contracts';

import {
  PRODUCTION_VIDEO_COMPOSITIONS,
  type RenderTarget,
  type VideoCompositionSpec,
} from '../remotion/creative-assets/shared/contracts';

export function getCompositionsForTarget(target: RenderTarget): VideoCompositionSpec[] {
  return PRODUCTION_VIDEO_COMPOSITIONS.filter(
    (item) => item.status === 'active' && item.renderTarget === target
  );
}

export function getCompositionSpecById(compositionId: string): VideoCompositionSpec | undefined {
  return PRODUCTION_VIDEO_COMPOSITIONS.find((item) => item.compositionId === compositionId);
}

