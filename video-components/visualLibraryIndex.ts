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

export {
  createMotionTimeline,
  computeKineticWordState,
  easeValue,
  interpolateRange,
  type MotionEaseName,
  type MotionTimeline,
  type EvaluatedMotionProps,
  type KineticWordState,
} from '@/video-components/core/motionTimeline';

export {
  computeWhiteboardStrokeProps,
  buildCalloutArrowPath,
  buildAnimatedBarChartData,
  buildKineticTextLayout,
} from '@/video-components/core/svgMotionPrimitives';

export {
  drawCanvasBackgroundTexture,
  drawCanvasWaveform,
  drawCanvasParticles,
} from '@/video-components/core/canvas2dPrimitives';

export {
  resolveVisualTokensFromMainPipeline,
  type MainPipelineVisualContext,
} from '@/video-components/core/mainPipelineBridge';

export {
  evaluateAlphaImageStyle,
  drawAlphaImageOnCanvas,
  type AlphaImageMotionPreset,
  type AlphaImageAnchor,
  type AlphaImageTransformOptions,
  type EvaluatedAlphaImageTransform,
} from '@/video-components/core/alphaImagePrimitives';

export {
  LazyThreeSceneCanvas,
  evaluate3DCameraPreset,
  evaluate3DCardTransform,
  evaluate3DMockupTransform,
  type ThreePrimitiveKind,
  type ThreeCameraPreset,
  type ThreeDeviceMockupKind,
  type ThreeCameraPose,
  type ThreeTransformState,
  type ThreeSceneProps,
} from '@/video-components/3d';

export {
  MICRO_TEMPLATES,
  getMicroTemplate,
  listMicroTemplates,
  listApprovedMicroTemplates,
  resolveApprovedMicroTemplateForBeat,
  MicroTemplateRenderer,
  type MicroTemplateId,
  type MicroTemplateCategory,
  type MicroTemplateStatus,
  type MicroTemplateSfxHint,
  type MicroTemplateDefinition,
  type MicroTemplateRenderProps,
} from '@/video-components/scenes/microTemplatesIndex';
