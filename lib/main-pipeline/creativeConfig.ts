import type { MainPipelineAspectRatio } from "./types";

export interface MainPipelineAudioConfig {
  bgmEnabled: boolean;
  bgmSourceMode: "library" | "custom" | "none";
  bgmTrackId: string;
  bgmUrl: string;
  bgmVolume: number;
  customBgmFile: File | null;
  enableSfx: boolean;
  sfxPack: string;
}

export interface MainPipelineVisualStyleConfig {
  fontFamily: string;
  accentFont: string;
  backgroundTheme: string;
  customBgUrl: string;
  customBgFile: File | null;
  assetSourceMode: "library" | "upload" | "mix";
  visualTheme: string;
}

export interface MainPipelineCaptionConfig {
  captionsEnabled: boolean;
  captionStyle: string;
  captionPosition: "top" | "center" | "bottom";
  captionFontSize: "small" | "medium" | "large" | "xlarge";
  captionAnimationStyle: "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt";
  spokenLanguage: string;
}

export interface MainPipelineCreativeConfig {
  audio: MainPipelineAudioConfig;
  visualStyle: MainPipelineVisualStyleConfig;
  captions: MainPipelineCaptionConfig;
}

export function createDefaultMainPipelineAudioConfig(
  overrides: Partial<MainPipelineAudioConfig> = {}
): MainPipelineAudioConfig {
  return {
    bgmEnabled: true,
    bgmSourceMode: "library",
    bgmTrackId: "parasail",
    bgmUrl: "",
    bgmVolume: 0.12,
    customBgmFile: null,
    enableSfx: true,
    sfxPack: "default",
    ...overrides,
  };
}

export function createDefaultMainPipelineVisualStyleConfig(
  aspectRatio: MainPipelineAspectRatio = "16:9",
  overrides: Partial<MainPipelineVisualStyleConfig> = {}
): MainPipelineVisualStyleConfig {
  return {
    fontFamily: aspectRatio === "16:9" ? "Montserrat" : "Plus Jakarta Sans",
    accentFont: "Caveat",
    backgroundTheme: "solid-white",
    customBgUrl: "",
    customBgFile: null,
    assetSourceMode: aspectRatio === "16:9" ? "library" : "upload",
    visualTheme: "modern-saas",
    ...overrides,
  };
}

export function createDefaultMainPipelineCaptionConfig(
  aspectRatio: MainPipelineAspectRatio = "9:16",
  overrides: Partial<MainPipelineCaptionConfig> = {}
): MainPipelineCaptionConfig {
  return {
    captionsEnabled: true,
    captionStyle: aspectRatio === "16:9" ? "classic-clean" : "glow-viral",
    captionPosition: "bottom",
    captionFontSize: "large",
    captionAnimationStyle: "smooth",
    spokenLanguage: "auto",
    ...overrides,
  };
}

