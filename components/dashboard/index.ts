// Dashboard UI Layout & Theme Blueprints
export * from "./design/StudioTheme";
export { HeroIntroCard, type HeroIntroCardProps } from "./design/HeroIntroCard";
export { SplitWorkspaceLayout, type SplitWorkspaceLayoutProps } from "./design/SplitWorkspaceLayout";
export { OptionCardGrid, type OptionCardGridProps, type OptionCardItem } from "./design/OptionCardGrid";
export { CenteredStepContainer, type CenteredStepContainerProps } from "./design/CenteredStepContainer";

// Layout & Navigation
export { StudioPageLayout, type StudioPageLayoutProps } from "./StudioPageLayout";
export {
  StudioStepsBar,
  StudioStepperRow,
  StudioBottomBar,
  type StepDefinition,
  type StudioStepperProps,
  type StudioStepperRowProps,
  type StudioBottomBarProps,
} from "./StudioStepsBar";
export { UpgradePlanScreen, type UpgradePlanScreenProps } from "./UpgradePlanScreen";
export { CreditsAndQuotaBadge, type CreditsAndQuotaBadgeProps } from "./layout/CreditsAndQuotaBadge";
export { AspectRatioSwitcher, type AspectRatioSwitcherProps } from "./layout/AspectRatioSwitcher";

// Media Input & Trimming
export { AudioFileUpload, type AudioFileUploadProps } from "./AudioFileUpload";
export { VideoFileUpload, type VideoFileUploadProps } from "./VideoFileUpload";
export {
  ImageBatchUpload,
  type ImageBatchUploadProps,
  type UploadedImageItem,
} from "./media-input/ImageBatchUpload";
export { DurationTrimSelector, type DurationTrimSelectorProps } from "./media-input/DurationTrimSelector";
export { VoiceRecorderCard, type VoiceRecorderCardProps } from "./media-input/VoiceRecorderCard";

// Script & Scenes
export {
  EditorialTranscriptPanel,
  buildEditorialParagraphs,
  type EditorialTranscriptPanelProps,
  type EditorialTranscriptSegment,
  type EditorialParagraph,
} from "./script-and-scenes/EditorialTranscriptPanel";
export {
  TranscriptEditorPanel,
  type TranscriptEditorPanelProps,
  type TranscriptSegmentItem,
} from "./script-and-scenes/TranscriptEditorPanel";
export {
  StoryboardScenesPanel,
  type StoryboardScenesPanelProps,
  type StoryboardSceneCard,
} from "./script-and-scenes/StoryboardScenesPanel";

// Style & Creator Templates
export {
  CreatorStyleSelector,
  type CreatorStyleSelectorProps,
  type CreatorStyleCardItem,
} from "./style-and-captions/CreatorStyleSelector";

// AI Enhancements
export {
  AiEnhancementToggles,
  type AiEnhancementTogglesProps,
  type AiToggleOption,
} from "./ai-enhancements/AiEnhancementToggles";

// Export & Preview
export { VideoExportPanel, type VideoExportPanelProps } from "./VideoExportPanel";
export { RemotionPreviewFrame, type RemotionPreviewFrameProps } from "./export-and-preview/RemotionPreviewFrame";

// Main Pipeline (unified auth, entitlement, upload, transcription, draft & render lifecycle)
export * from "./main-pipeline";
export {
  MAX_LONG_UPLOAD_SECONDS,
  MAX_SHORTS_WINDOW_SECONDS,
  MAX_LANDSCAPE_WINDOW_SECONDS,
  getMaxWindowSecondsForAspectRatio,
  clampSelectedDurationWindow,
} from "@/lib/media/uploadLimit";
