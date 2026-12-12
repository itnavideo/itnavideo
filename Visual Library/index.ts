/**
 * Visual Library — Barrel Entry Point
 *
 * Single clean import surface for curated visual storytelling & motion assets
 * used by the ongoing Zero-Remotion FFmpeg / Canvas / Lottie upgrade.
 */

export {
  VISUAL_LIBRARY_CATALOG,
  VISUAL_LIBRARY_FOLDERS,
  getVisualLibraryByCategory,
  getReadyVisualLibraryItems,
  type VisualLibraryCategory,
  type VisualLibraryItem,
  type VisualLibraryStatus,
} from './catalog';

export {
  DOCUMENTARY_DESIGN_TOKENS,
  resolveSemanticColor,
  resolveCameraMotionForPacing,
  buildDocumentaryScenePlan,
  type DocumentaryCameraMotion,
  type DocumentaryPlannedScene,
  type DocumentarySceneInput,
  type DocumentaryVisualType,
} from '@/services/faceless-ffmpeg/documentaryVisualSystem';

export {
  verifyDocumentaryQualityGate,
  type DocumentaryQualityGateResult,
  type QualityGateIssue,
} from '@/services/faceless-ffmpeg/documentaryQualityGate';
