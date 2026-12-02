// Design System & Layout Blueprints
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
export { YouTubeLinkInput, type YouTubeLinkInputProps } from "./YouTubeLinkInput";
export {
  SocialLinkImportCard,
  type SocialLinkImportCardProps,
  type SocialLinkExtractedMedia,
} from "./SocialLinkImportCard";
export {
  detectSocialVideoUrl,
  extractYoutubeId,
  type SocialVideoInfo,
  type SocialVideoPlatform,
} from "@/lib/media/socialLinkParser";
export {
  ImageBatchUpload,
  type ImageBatchUploadProps,
  type UploadedImageItem,
} from "./media-input/ImageBatchUpload";
export { DurationTrimSelector, type DurationTrimSelectorProps } from "./media-input/DurationTrimSelector";
export { VoiceRecorderCard, type VoiceRecorderCardProps } from "./media-input/VoiceRecorderCard";

// Script & Scenes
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

// Audio (Composing Creative Assets)
export { AudioCustomizationStep, type AudioCustomizationStepProps } from "./audio/AudioCustomizationStep";

// Style, Creator Templates & Captions (Composing Creative Assets)
export { VisualStyleStep, type VisualStyleStepProps } from "./style-and-captions/VisualStyleStep";
export { CaptionSettingsStep, type CaptionSettingsStepProps } from "./style-and-captions/CaptionSettingsStep";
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

// Hooks
export {
  useVideoRenderJob,
  type RenderJobStatus,
  type UseVideoRenderJobOptions,
  type StartRenderResult,
} from "./useVideoRenderJob";
export { useStudioDraft } from "./hooks/useStudioDraft";
export { useUserCredits, type UseUserCreditsOptions } from "./hooks/useUserCredits";
export {
  MAX_LONG_UPLOAD_SECONDS,
  MAX_SHORTS_WINDOW_SECONDS,
  MAX_LANDSCAPE_WINDOW_SECONDS,
  getMaxWindowSecondsForAspectRatio,
  clampSelectedDurationWindow,
} from "@/lib/media/durationPolicy";
