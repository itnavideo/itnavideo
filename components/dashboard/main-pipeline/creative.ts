"use client";

/**
 * Single centralized Creative Assets, Music, SFX, Fonts, Colors, and Captions exports
 * surfaced through Main Pipeline so studios do not scatter direct Visual Library imports.
 */
export {
  BackgroundMusic,
  AWS_BGM_TRACKS,
  ITNAVIDEO_LIBRARY_BGM,
  getBgmTrackAudioUrl,
  type LibraryBgmTrack,
  type BackgroundMusicProps,
} from "@/components/studio/BackgroundMusic";
export { SoundEffects, type SoundEffectsProps } from "@/components/studio/SoundEffects";
export { VideoFontPicker, type VideoFontPickerProps } from "@/components/studio/VideoFontPicker";
export {
  VideoBackgroundColorPicker,
  type VideoBackgroundColorPickerProps,
} from "@/components/studio/VideoBackgroundColorPicker";
export {
  VideoCaptionStylePicker,
  type VideoCaptionStylePickerProps,
} from "@/components/studio/VideoCaptionStylePicker";
export { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
export {
  DurationWindowModal,
  probeLocalMediaDurationSeconds,
} from "@/components/dashboard/shared/DurationWindowModal";
export {
  createMotionTimeline,
  computeKineticWordState,
  easeValue,
  interpolateRange,
  computeWhiteboardStrokeProps,
  buildCalloutArrowPath,
  buildAnimatedBarChartData,
  buildKineticTextLayout,
  drawCanvasBackgroundTexture,
  drawCanvasWaveform,
  drawCanvasParticles,
  resolveVisualTokensFromMainPipeline,
  evaluateAlphaImageStyle,
  drawAlphaImageOnCanvas,
  type AlphaImageMotionPreset,
  type AlphaImageAnchor,
  type AlphaImageTransformOptions,
  type EvaluatedAlphaImageTransform,
  type MainPipelineVisualContext,
  type MotionEaseName,
  type MotionTimeline,
  type EvaluatedMotionProps,
  type KineticWordState,
} from "@/video-components/visualLibraryIndex";

