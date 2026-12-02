"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { VideoBackgroundColorPicker } from "@/components/creative-assets/VideoBackgroundColorPicker";
import {
  BackgroundMusic,
  AWS_BGM_TRACKS,
  getBgmTrackAudioUrl,
  type LibraryBgmTrack,
} from "@/components/creative-assets/BackgroundMusic";
import { AudioDucking } from "@/components/creative-assets/AudioDucking";
import { SoundEffects } from "@/components/creative-assets/SoundEffects";
import {
  VideoCaptionStylePicker,
  ALL_VIDEO_CAPTION_STYLES,
} from "@/components/creative-assets/VideoCaptionStylePicker";
import { VideoFontPicker } from "@/components/creative-assets/VideoFontPicker";
import { VideoScenes } from "@/components/creative-assets/videoscenes";
import { VideoNarrationInput } from "@/components/creative-assets/VideoNarrationInput";
import type { CanvasTexture } from "@/remotion/creative-assets/backgrounds/backgroundColors";
import {
  Sparkles,
  Upload,
  UploadCloud,
  Volume2,
  VolumeX,
  Check,
  CheckCircle2,
  Trash2,
  Play,
  Pause,
  AlertCircle,
  RefreshCw,
  Tv,
  X,
  FileText,
  RotateCcw,
  BookOpen,
  Tag,
  Music,
  Sliders,
  ChevronDown,
  ChevronUp,
  Layers,
  Zap,
  Film,
  Video,
  Image as ImageIcon,
  CheckCheck,
  Edit3,
  Save,
  Lock,
  ShieldCheck,
  Mic,
  Type,
  ArrowRight,
  ArrowLeftRight,
  Plus,
  Search,
  Headphones,
  Clock,
  ChevronRight,
  Link as LinkIcon,
  Palette,
} from "lucide-react";
import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import { StudioStepsBar as StudioStepper, StudioStepperRow } from "@/components/creative-dashboard";
import { FacelessStoryboardTimeline } from "@/components/dashboard/FacelessStoryboardTimeline";
import { Player, type PlayerRef } from "@remotion/player";
import { FacelessLongVideoTemplate } from "@/remotion/templates/FACELESS_LONG_VIDEO/template";
import { splitCaptionChunksToShortPills } from "@/remotion/creative-assets/captions/videocaptions";
import { THIRTY_TWO_CAPTION_STYLES } from "@/remotion/creative-assets/captions/captionStyles";
import {
  ThreeDClapperboardIcon,
} from "@/components/ui/ThreeDimensionalIcons";
import {
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from "@/components/dashboard/ImageToVideoStudio";
import { MASTER_THEMES, type VideoVisualTheme } from "@/services/design/visualDesignSystem";
import {
  RAW_ITNAVIDEO_STOCK_ASSETS,
  ITNAVIDEO_STOCK_CATEGORIES,
  toAbsoluteS3AssetUrl,
  type ItnaVideoStockAsset,
} from "@/constants/itnavideoStockAssets";

export const FACELESS_STEPS = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Upload", desc: "Audio & Script" },
  { step: 2, title: "Creator Styles", desc: "1-Click or Skip" },
  { step: 3, title: "Music", desc: "Library or Custom" },
  { step: 4, title: "Audio Ducking", desc: "Auto-Lower Music" },
  { step: 5, title: "Sound Effects", desc: "Scene Impacts" },
  { step: 6, title: "Captions", desc: "Kinetic Presets" },
  { step: 7, title: "Fonts", desc: "Typography & Accent" },
  { step: 8, title: "Canvas", desc: "Backdrop Tone" },
  { step: 9, title: "Edit & Download", desc: "Preview & Export" },
] as const;

import {
  POPULAR_STUDIO_FONTS,
  POPULAR_ACCENT_FONTS,
  type StudioFontOption,
} from "@/remotion/creative-assets/fonts/fontCatalog";

export { POPULAR_STUDIO_FONTS, POPULAR_ACCENT_FONTS, type StudioFontOption };
export const POPULAR_HEADING_FONTS = POPULAR_STUDIO_FONTS;
export const POPULAR_BODY_FONTS = POPULAR_STUDIO_FONTS;

// ── 1-Click Creator-Inspired Style Bundles (Font + Background + Subtitle only) ──
// Each bundle applies ONLY: fontFamily, backgroundTheme, subtitleStyle (if captions are on).
// Everything else (pacing, SFX, BGM, transitions, animations) stays on the standard workflow.
export interface CreatorStyleBundle {
  id: string;
  name: string;
  inspiredBy: string;
  creatorHandle?: string;
  avatarUrl?: string;
  featured?: boolean;
  tag: string;
  desc: string;
  /** Font family applied to the video titles and body text */
  fontFamily: string;
  /** Background theme / hex color for the canvas */
  backgroundTheme: string;
  /** Subtitle pill style — applied ONLY when the user has captions enabled */
  subtitleStyle: string;
  previewBg: string;
  previewText: string;
  previewAccent: string;
  accentColors: [string, string, string];
  previewHeadline: string;
  previewSubline: string;
  previewCallout: string;
}

export const CREATOR_STYLE_BUNDLES: CreatorStyleBundle[] = [
  {
    id: "ali-abdaal",
    name: "Ali Abdaal",
    inspiredBy: "YouTube Creator",
    creatorHandle: "@aliabdaal",
    avatarUrl: "https://res.cloudinary.com/dhouh9idx/image/upload/v1795673159/ali_abdaal_uodbfo.jpg",
    featured: true,
    tag: "",
    desc: "",
    fontFamily: "Lora",
    backgroundTheme: "solid-white",
    subtitleStyle: "clean-minimal-pill",
    previewBg: "#FAF6F2",
    previewText: "#141414",
    previewAccent: "#FB923C",
    accentColors: ["#FAF6F2", "#FB923C", "#141414"],
    previewHeadline: "Corporate restructuring",
    previewSubline: "AI automates your job",
    previewCallout: "Reason 1",
  },
  {
    id: "sara-finance",
    name: "Sara Finance",
    inspiredBy: "YouTube Creator",
    creatorHandle: "@sarafinance",
    avatarUrl: "https://res.cloudinary.com/dhouh9idx/image/upload/v1795673158/sara_finance_d52i6w.jpg",
    featured: true,
    tag: "",
    desc: "",
    fontFamily: "Montserrat",
    backgroundTheme: "#4F46E5",
    subtitleStyle: "box-highlight",
    previewBg: "#3B1FD4",
    previewText: "#FFFFFF",
    previewAccent: "#FFF000",
    accentColors: ["#3B1FD4", "#FFF000", "#FFFFFF"],
    previewHeadline: "INTERACTIVE SPREADSHEETS",
    previewSubline: "HELP PEOPLE SOLVE EVERYDAY",
    previewCallout: "",
  },
];

// Background palettes, swatches, and luminance helpers centralized in:
// remotion/creative-assets/backgrounds/backgroundColors.ts
// UI picker component: components/creative-assets/VideoBackgroundColorPicker.tsx

// 32 Sound Wave visualizer bars
const WAVE_BARS = [
  25, 45, 65, 30, 85, 95, 40, 70, 55, 80, 100, 60, 45, 90, 75, 35,
  60, 85, 50, 95, 70, 40, 65, 80, 55, 90, 45, 70, 85, 35, 60, 40
];

/**
 * Modern tactile on/off switch component (Clean iOS / Linear standard)
 */
export function ModernToggleSwitch({
  checked,
  onChange,
  activeColor = "orange",
  size = "md",
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  activeColor?: "orange" | "emerald" | "violet";
  size?: "sm" | "md";
}) {
  const isSm = size === "sm";
  const wClass = isSm ? "w-11 h-6" : "w-[48px] h-7";
  const knobSize = isSm ? "w-4 h-4" : "w-5 h-5";
  const translateClass = checked ? (isSm ? "translate-x-5" : "translate-x-[23px]") : "translate-x-1";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex items-center ${wClass} rounded-full transition-all duration-200 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 select-none shrink-0 ${
        checked
          ? activeColor === "emerald"
            ? "bg-gradient-to-r from-emerald-500 to-teal-500 shadow-sm shadow-emerald-500/25 ring-2 ring-emerald-500/20"
            : activeColor === "violet"
            ? "bg-gradient-to-r from-violet-600 to-indigo-600 shadow-sm shadow-violet-500/25 ring-2 ring-violet-500/20"
            : "bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/25 ring-2 ring-orange-500/20"
          : "bg-slate-200 border border-slate-300/80 shadow-inner"
      }`}
    >
      <span
        className={`inline-flex items-center justify-center ${knobSize} rounded-full bg-white shadow-md shadow-black/15 transition-transform duration-200 ease-out transform ${translateClass}`}
      >
        {checked ? (
          <Check size={isSm ? 10 : 12} strokeWidth={3} className={activeColor === "emerald" ? "text-emerald-600" : activeColor === "violet" ? "text-violet-600" : "text-orange-600"} />
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
        )}
      </span>
    </button>
  );
}

export interface FacelessVideoStudioProps {
  selectedFile: File | null;
  onSelectFile: (file: File | null) => void;

  topicTitle?: string;
  onTopicTitleChange?: (val: string) => void;

  showCaptions?: boolean;
  onShowCaptionsChange?: (val: boolean) => void;

  subtitleStyle?: string;
  onSubtitleStyleChange?: (style: string) => void;

  captionAnimationStyle?: "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt";
  onCaptionAnimationStyleChange?: (val: "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt") => void;

  captionPosition?: "bottom" | "center" | "top";
  onCaptionPositionChange?: (val: "bottom" | "center" | "top") => void;

  facelessBgmMood?: "lofi" | "tech" | "mystery" | "acoustic" | "upbeat" | "dynamic" | "none";
  onBgmMoodChange?: (val: "lofi" | "tech" | "mystery" | "acoustic" | "upbeat" | "dynamic" | "none") => void;

  selectedBgmTrackId?: string;
  onBgmTrackSelect?: (trackId: string, trackUrl: string) => void;

  facelessBgmVolume?: number;
  onBgmVolumeChange?: (val: number) => void;

  facelessPacingStyle?: "clean" | "cinematic" | "documentary" | "dynamic";
  onPacingStyleChange?: (style: "clean" | "cinematic" | "documentary" | "dynamic") => void;

  facelessEnableSfx?: boolean;
  onEnableSfxChange?: (enabled: boolean) => void;

  visualTheme?: string;
  onVisualThemeChange?: (themeId: string) => void;

  fontFamily?: string;
  onFontFamilyChange?: (font: string) => void;

  bgmEnabled?: boolean;
  onBgmEnabledChange?: (enabled: boolean) => void;

  backgroundTheme?: string;
  onBackgroundThemeChange?: (theme: string) => void;
  customBgUrl?: string;
  onCustomBgUrlChange?: (url: string) => void;
  onCustomBgFileSelect?: (file: File | null) => void;

  onGenerate: (storyboardPayload?: any) => void;
  isGenerating: boolean;
  renderedVideoUrl?: string;

  assetSourceMode?: "library" | "upload" | "mix";
  onAssetSourceModeChange?: (mode: "library" | "upload" | "mix") => void;

  uploadedImageFiles?: File[];
  onUploadedImageFilesChange?: (files: File[]) => void;

  onTranscribeAndPlan?: (audioFile: File, brandNamesHint?: string, durationSecondsHint?: number) => Promise<{
    transcript: string;
    segments: Array<{ start: number; end: number; text: string }>;
    words?: Array<{ word: string; start: number; end: number }>;
    sceneBlueprint: any[];
    brollUrls: Record<number, string>;
    durationSeconds: number;
    warnings?: string[];
    uploadedAssets?: any[];
    availableAssetsPool?: any[];
    mediaKey?: string;
    audioUrl?: string;
    wasTrimmed?: boolean;
    originalDurationSeconds?: number;
  } | null>;
  onImportYoutubeAndPlan?: (
    youtubeUrl: string,
    brandNamesHint?: string,
    startSeconds?: number,
    endSeconds?: number
  ) => Promise<{
    transcript: string;
    segments: Array<{ start: number; end: number; text: string }>;
    words?: Array<{ word: string; start: number; end: number }>;
    sceneBlueprint: any[];
    brollUrls: Record<number, string>;
    durationSeconds: number;
    warnings?: string[];
    uploadedAssets?: any[];
    availableAssetsPool?: any[];
    mediaKey?: string;
    audioUrl?: string;
    title?: string;
    wasTrimmed?: boolean;
    originalDurationSeconds?: number;
  } | null>;
  isPlanning?: boolean;
  planningMessage?: string;
  planningError?: string | null;
  onClearPlanningError?: () => void;
  onSceneBlueprintChange?: (blueprint: any[]) => void;
  initialSceneBlueprint?: any[];
  initialBrollUrls?: Record<number, string>;
  removeAiWatermark?: boolean;
  onRemoveAiWatermarkChange?: (enabled: boolean) => void;
}

const GITHUB_REMOTION_CAPTION_STYLES = [
  { id: 'Flame Gradient', name: 'Flame Gradient', color: '#ff5722', fontFamily: 'Inter, system-ui, sans-serif', category: 'Kinetic', badge: 'GitHub Pro', desc: 'Animated fiery gradient sweep with warm drop glow' },
  { id: 'Spectrum Shift', name: 'Spectrum Shift', color: '#06b6d4', fontFamily: 'Inter, system-ui, sans-serif', category: 'Modern', badge: 'GitHub Pro', desc: 'Continuous HSL spectrum shift with crisp neon shadow' },
  { id: 'Chromatic Depth', name: 'Chromatic Depth', color: '#ff3158', fontFamily: 'Inter, system-ui, sans-serif', category: 'Viral', badge: 'GitHub Pro', desc: 'RGB chromatic split depth effect for high retention' },
  { id: 'Typewriter Reveal', name: 'Typewriter Reveal', color: '#facc15', fontFamily: 'ui-monospace, SFMono-Regular, monospace', category: 'Creative', badge: 'GitHub Pro', desc: 'Smooth clip-path monospace typewriter reveal' },
  { id: 'Letter Wave', name: 'Letter Wave', color: '#8b5cf6', fontFamily: 'Inter, system-ui, sans-serif', category: 'Kinetic', badge: 'GitHub Pro', desc: 'Fluid per-character sine wave bounce animation' },
  { id: 'Soft Focus', name: 'Soft Focus', color: '#e2e8f0', fontFamily: 'Georgia, serif', category: 'Editorial', badge: 'GitHub Pro', desc: 'Cinematic editorial serif with focus-pull reveal' },
];

const ALL_FACELESS_CAPTION_STYLES = [...THIRTY_TWO_CAPTION_STYLES, ...GITHUB_REMOTION_CAPTION_STYLES];

export const FacelessVideoStudio: React.FC<FacelessVideoStudioProps> = ({
  selectedFile,
  onSelectFile,
  topicTitle = "",
  onTopicTitleChange,
  showCaptions = true,
  onShowCaptionsChange,
  subtitleStyle = "glow-viral",
  onSubtitleStyleChange,
  captionAnimationStyle = "smooth",
  onCaptionAnimationStyleChange,
  captionPosition = "bottom",
  onCaptionPositionChange,
  facelessBgmMood = "upbeat",
  onBgmMoodChange,
  selectedBgmTrackId = "not-for-nothing-otis-mcdonald",
  onBgmTrackSelect,
  facelessBgmVolume = 0.12,
  onBgmVolumeChange,
  facelessPacingStyle = "cinematic",
  onPacingStyleChange,
  facelessEnableSfx = true,
  onEnableSfxChange,
  visualTheme = "modern-saas",
  onVisualThemeChange,
  fontFamily,
  onFontFamilyChange,
  bgmEnabled = true,
  onBgmEnabledChange,
  backgroundTheme = "solid-white",
  onBackgroundThemeChange,
  customBgUrl,
  onCustomBgUrlChange,
  onCustomBgFileSelect,
  onGenerate,
  isGenerating,
  renderedVideoUrl,
  assetSourceMode = "library",
  onAssetSourceModeChange,
  uploadedImageFiles = [],
  onUploadedImageFilesChange,
  onTranscribeAndPlan,
  onImportYoutubeAndPlan,
  isPlanning = false,
  planningMessage = "",
  planningError = null,
  onClearPlanningError,
  onSceneBlueprintChange,
  initialSceneBlueprint,
  initialBrollUrls,
  removeAiWatermark = true,
  onRemoveAiWatermarkChange,
}) => {
  // ── Flexible Step State (Step 0: Overview Roadmap, Step 1: Upload, Step 2: Music, Step 3: Style, Step 4: Storyboard) ──
  const [currentStep, setCurrentStep] = useState<number>(selectedFile ? 1 : 0);

  useEffect(() => {
    if (selectedFile && currentStep === 0) {
      setCurrentStep(1);
    }
  }, [selectedFile]);

  // Transcribed state
  const [transcriptText, setTranscriptText] = useState("");
  const [editableTranscript, setEditableTranscript] = useState("");
  const [transcriptSavedFeedback, setTranscriptSavedFeedback] = useState(false);
  const [isReplanningFromTranscript, setIsReplanningFromTranscript] = useState(false);
  const [transcriptReplanError, setTranscriptReplanError] = useState<string | null>(null);
  const [showTranscriptEditor, setShowTranscriptEditor] = useState(false);
  const [transcriptSegments, setTranscriptSegments] = useState<any[]>([]);
  const [audioPlaybackRate, setAudioPlaybackRate] = useState<1 | 1.5>(1);
  const [originalWords, setOriginalWords] = useState<any[]>([]);
  const [sceneBlueprint, setSceneBlueprint] = useState<any[]>(initialSceneBlueprint || []);
  const [brollUrls, setBrollUrls] = useState<Record<number, string>>(initialBrollUrls || {});

  useEffect(() => {
    if (Array.isArray(initialSceneBlueprint) && initialSceneBlueprint.length > 0 && sceneBlueprint.length === 0) {
      setSceneBlueprint(initialSceneBlueprint);
    }
  }, [initialSceneBlueprint]);

  useEffect(() => {
    if (initialBrollUrls && Object.keys(initialBrollUrls).length > 0 && Object.keys(brollUrls).length === 0) {
      setBrollUrls(initialBrollUrls);
    }
  }, [initialBrollUrls]);
  const [audioDurationSec, setAudioDurationSec] = useState<number>(0);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string>("");

  // Waveform Audio Player
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Background Music State (Default 12%)
  const [activeBgmVolume, setActiveBgmVolume] = useState<number>(Math.round(facelessBgmVolume * 100) || 12);
  const [selectedBgmTrack, setSelectedBgmTrack] = useState<string>(
    selectedBgmTrackId || AWS_BGM_TRACKS[0]?.id || "not-for-nothing-otis-mcdonald"
  );
  const [activeVisualTheme, setActiveVisualTheme] = useState<string>(visualTheme || "modern-saas");
  const [activeFont, setActiveFont] = useState<string>(fontFamily || "Montserrat");
  const [activeAccentFont, setActiveAccentFont] = useState<string>("Caveat");
  const [activeCreatorBundleId, setActiveCreatorBundleId] = useState<string | null>(null);
  const handleSelectPrimaryFont = (fontId: string) => {
    setActiveCreatorBundleId(null);
    setActiveFont(fontId);
    onFontFamilyChange?.(fontId);
  };
  const [isBgmActive, setIsBgmActive] = useState<boolean>(bgmEnabled ?? true);
  const [bgmSourceMode, setBgmSourceMode] = useState<"library" | "custom">("library");
  const [customBgmFile, setCustomBgmFile] = useState<File | null>(null);
  const [customBgmUrl, setCustomBgmUrl] = useState<string>("");
  const [customBgmName, setCustomBgmName] = useState<string>("");

  // Canva Color Palette & Texture State
  const [activeBackgroundTheme, setActiveBackgroundTheme] = useState<string>(backgroundTheme || "solid-white");
  const [canvasTexture, setCanvasTexture] = useState<CanvasTexture>("solid");

  useEffect(() => {
    if (backgroundTheme) {
      setActiveBackgroundTheme(backgroundTheme);
    }
  }, [backgroundTheme]);

  // Storyboard Scene Editing & Swapping State (Audit Recommendation 1)
  const [swapModalSceneIndex, setSwapModalSceneIndex] = useState<number | null>(null);
  const [editSceneIndex, setEditSceneIndex] = useState<number | null>(null);
  const [editHeadlineInput, setEditHeadlineInput] = useState<string>("");
  const [editTakeawayInput, setEditTakeawayInput] = useState<string>("");
  const [editNarrationInput, setEditNarrationInput] = useState<string>("");
  const [editLayoutInput, setEditLayoutInput] = useState<string>("card_concept");
  const [editHighlightArrowInput, setEditHighlightArrowInput] = useState<boolean>(false);
  const [editConceptStickerInput, setEditConceptStickerInput] = useState<string>("none");
  const [sceneTransitionStyle, setSceneTransitionStyle] = useState<"crossfade" | "slide-push" | "zoom-whip" | "hard-cut">("crossfade");
  const [showStep9QuickCustom, setShowStep9QuickCustom] = useState<boolean>(false);
  const applyCreatorBundle = (bundle: CreatorStyleBundle, jumpToFinal = true) => {
    // ── Font ────────────────────────────────────────────────────────────────
    setActiveCreatorBundleId(bundle.id);
    setActiveFont(bundle.fontFamily);
    onFontFamilyChange?.(bundle.fontFamily);

    // ── Background ──────────────────────────────────────────────────────────
    setActiveBackgroundTheme(bundle.backgroundTheme);
    onBackgroundThemeChange?.(bundle.backgroundTheme);

    // ── Subtitle style (only if user already has captions enabled) ──────────
    if (isCaptionsEnabled && bundle.subtitleStyle) {
      onSubtitleStyleChange?.(bundle.subtitleStyle);
    }

    // Apply creator style across all existing scenes & jump to Step 9
    if (jumpToFinal) {
      setShowStep9QuickCustom(true);
      setCurrentStep(9);
    }
  };
  const [replanningSceneIndex, setReplanningSceneIndex] = useState<number | null>(null);
  const [showPreRenderModal, setShowPreRenderModal] = useState<boolean>(false);
  const step8PlayerRef = useRef<PlayerRef | null>(null);
  const [step8CurrentFrame, setStep8CurrentFrame] = useState<number>(0);

  const totalSceneDurationSec = useMemo(() => {
    if (!sceneBlueprint || sceneBlueprint.length === 0) {
      return Math.max(5, Number((audioDurationSec || 30).toFixed(3)));
    }
    const sum = sceneBlueprint.reduce((acc, s) => acc + Number(s.duration || 5), 0);
    return Math.max(5, Number((audioDurationSec > 0 ? Math.max(audioDurationSec, sum) : sum).toFixed(3)));
  }, [sceneBlueprint, audioDurationSec]);

  const realPreviewCaptions = useMemo(() => {
    if (!transcriptSegments || transcriptSegments.length === 0) return [];
    const rawChunks = transcriptSegments.map((seg) => ({
      text: seg.text,
      start: seg.start,
      end: seg.end,
      words: (originalWords || []).filter(
        (w) => w.start >= seg.start - 0.15 && w.end <= seg.end + 0.15
      ),
    }));
    return splitCaptionChunksToShortPills(rawChunks);
  }, [transcriptSegments, originalWords]);

  const activeBgmPreviewUrl = useMemo(() => {
    if (!isBgmActive) return undefined;
    if (bgmSourceMode === "custom" && customBgmUrl) return customBgmUrl;
    const found = AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack);
    return found ? getBgmTrackAudioUrl(found) : undefined;
  }, [isBgmActive, bgmSourceMode, customBgmUrl, selectedBgmTrack]);

  const step8PreviewInputProps = useMemo(
    () => ({
      title: topicTitle || "Faceless Video",
      durationSeconds: totalSceneDurationSec,
      audioSrc: audioPreviewUrl || undefined,
      musicUrl: activeBgmPreviewUrl,
      musicVolume: isBgmActive ? activeBgmVolume / 100 : 0,
      sceneBlueprint,
      brollUrls,
      captions: realPreviewCaptions,
      showCaptions,
      subtitleStyle,
      captionAnimationStyle,
      captionPosition,
      fontFamily: activeFont,
      headingFont: activeFont,
      typographyFont: activeFont,
      accentFont: activeAccentFont,
      backgroundTheme: activeBackgroundTheme,
      canvasTexture,
      sceneTransitionStyle,
      visualTheme: activeVisualTheme,
      pacingStyle: facelessPacingStyle,
      aspectRatio: "16:9" as const,
      watermark: false,
    }),
    [
      topicTitle,
      totalSceneDurationSec,
      audioPreviewUrl,
      activeBgmPreviewUrl,
      isBgmActive,
      activeBgmVolume,
      sceneBlueprint,
      brollUrls,
      realPreviewCaptions,
      showCaptions,
      subtitleStyle,
      captionAnimationStyle,
      captionPosition,
      activeFont,
      activeAccentFont,
      activeBackgroundTheme,
      canvasTexture,
      sceneTransitionStyle,
      activeVisualTheme,
      facelessPacingStyle,
    ]
  );

  useEffect(() => {
    const player = step8PlayerRef.current;
    if (!player || currentStep !== 9 || sceneBlueprint.length === 0) return;
    const onFrameUpdate = (e: { detail: { frame: number } }) => {
      setStep8CurrentFrame(e.detail.frame);
    };
    player.addEventListener("frameupdate", onFrameUpdate as any);
    return () => {
      player.removeEventListener("frameupdate", onFrameUpdate as any);
    };
  }, [currentStep, sceneBlueprint.length]);

  const handleSelectAndSeekScene = (sceneNum: number, startSeconds: number) => {
    setSelectedSceneForAssetSwap(sceneNum);
    if (step8PlayerRef.current) {
      step8PlayerRef.current.seekTo(Math.max(0, Math.round(startSeconds * 30)));
    }
  };

  // Curated stock library for 16:9 widescreen scenes
  const CURATED_16_9_STOCKS = [
    {
      title: "Modern Tech Office & Cloud Strategy",
      url: "/assets/reusable/images/realistic/businesswoman_analyzing_cloud_services_workflow_office.png",
      tag: "Tech & Corporate",
    },
    {
      title: "Financial Growth & Analytics Chart",
      url: "/assets/reusable/images/realistic/businessman_presenting_financial_growth_chart_modern_of.png",
      tag: "Finance & Data",
    },
    {
      title: "Executive Penthouse & Global Reach",
      url: "/assets/reusable/images/realistic/professional_man_luxury_penthouse_dubai_skyline.png",
      tag: "Leadership",
    },
    {
      title: "Creator Studio & AI Prompt Engineering",
      url: "/assets/reusable/images/realistic/young_man_explaining_ai_prompts_youtube_studio.png",
      tag: "Media & AI",
    },
    {
      title: "Deep Focus & Financial Budgeting Desk",
      url: "/assets/reusable/images/realistic/overhead_desk_budgeting_financial_planning_tools.png",
      tag: "Strategy",
    },
    {
      title: "Confident Professional European Walk",
      url: "/assets/reusable/images/realistic/confident_woman_walking_european_cobblestone_street.png",
      tag: "Mindset",
    },
    {
      title: "Data Visualization & Curved Displays",
      url: "/assets/reusable/images/realistic/woman_analyzing_complex_data_on_curved_monitor_in_moder.png",
      tag: "Analytics",
    },
    {
      title: "Clean Home Office Dialogue & Explaining",
      url: "/assets/reusable/images/realistic/young_woman_talking_gesturing_home_setting.png",
      tag: "Communication",
    },
  ];

  // S3 Curated Media Pool State
  const [availableAssets, setAvailableAssets] = useState<any[]>([]);
  const [selectedSceneForAssetSwap, setSelectedSceneForAssetSwap] = useState<number | null>(null);
  const [assetCategoryFilter, setAssetCategoryFilter] = useState<string>("all");
  const [assetSearchQuery, setAssetSearchQuery] = useState<string>("");
  const [assetStyleFilter, setAssetStyleFilter] = useState<string>("all");
  const [brokenAssetUrls, setBrokenAssetUrls] = useState<Record<string, boolean>>({});

  const handleRemoveAssetFromScene = (sceneNum: number) => {
    setBrollUrls((prev) => {
      const next = { ...prev };
      delete next[sceneNum];
      return next;
    });
    setSceneBlueprint((prev) =>
      prev.map((sc) =>
        sc.sceneNumber === sceneNum ? { ...sc, assetUrl: undefined, brollUrl: undefined, assignedAssetId: undefined } : sc
      )
    );
  };

  const handleSceneCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const targetSceneNum = uploadTargetSceneNum || selectedSceneForAssetSwap || 1;
    const localUrl = URL.createObjectURL(file);
    setSceneCustomImageFiles((prev) => ({ ...prev, [targetSceneNum]: file }));
    handleAssignAssetToCurrentOrTarget(localUrl, targetSceneNum);
    setUploadTargetSceneNum(null);
    if (e.target) e.target.value = "";
  };

  const handleAssignAssetToCurrentOrTarget = (assetUrl: string, explicitSceneNum?: number) => {
    const targetSceneNum = explicitSceneNum || selectedSceneForAssetSwap || 1;
    setBrollUrls((prev) => ({
      ...prev,
      [targetSceneNum]: assetUrl,
    }));
    setSceneBlueprint((prev) =>
      prev.map((sc, idx) =>
        (sc.sceneNumber || idx + 1) === targetSceneNum ? { ...sc, assetUrl, brollUrl: assetUrl } : sc
      )
    );
  };

  const allStockPool: any[] = availableAssets.length > 0
    ? availableAssets
    : RAW_ITNAVIDEO_STOCK_ASSETS.map((a) => ({
      id: a.id,
      title: a.title,
      category: a.category,
      categoryLabel: a.categoryLabel,
      url: a.url,
      absoluteUrl: toAbsoluteS3AssetUrl(a.url),
      style: a.style || "2d",
      tags: a.positiveTags || [],
    }));

  const filteredAssets = allStockPool.filter((asset) => {
    const matchesCat = assetCategoryFilter === "all" || asset.category === assetCategoryFilter;
    const matchesStyle = assetStyleFilter === "all" || asset.style === assetStyleFilter;
    const matchesSearch =
      !assetSearchQuery.trim() ||
      (asset.title && asset.title.toLowerCase().includes(assetSearchQuery.toLowerCase())) ||
      (asset.tags && asset.tags.some((t: string) => t.toLowerCase().includes(assetSearchQuery.toLowerCase())));
    return matchesCat && matchesStyle && matchesSearch;
  });

  const handleOpenSwapModal = (sceneIdx: number) => {
    setSwapModalSceneIndex(sceneIdx);
  };

  const handleSelectAssetForScene = (assetUrl: string) => {
    if (swapModalSceneIndex === null) return;
    const sceneNum = swapModalSceneIndex + 1;
    setBrollUrls((prev) => ({
      ...prev,
      [sceneNum]: assetUrl,
    }));
    setSceneBlueprint((prev) =>
      prev.map((sc, i) => (i === swapModalSceneIndex ? { ...sc, brollUrl: assetUrl } : sc))
    );
    setSwapModalSceneIndex(null);
  };

  const handleOpenEditModal = (sceneIdx: number) => {
    const sc = sceneBlueprint[sceneIdx];
    if (!sc) return;
    setEditSceneIndex(sceneIdx);
    // Use correct SceneBlueprintItem field names: heading, supportingText, narrationSegment.text
    setEditHeadlineInput(sc.heading || sc.title || sc.headline || "");
    setEditTakeawayInput(sc.supportingText || sc.keyTakeaway || "");
    setEditNarrationInput(sc.narrationSegment?.text || sc.narrationExcerpt || sc.description || "");
    setEditLayoutInput(sc.layoutType || "card_concept");
    setEditHighlightArrowInput(Boolean(sc.highlightArrow));
    setEditConceptStickerInput(sc.conceptSticker || "none");
  };

  const handleSaveSceneEdits = () => {
    if (editSceneIndex === null) return;
    setSceneBlueprint((prev) =>
      prev.map((sc, i) =>
        i === editSceneIndex
          ? {
            ...sc,
            // Map to correct SceneBlueprintItem fields
            heading: editHeadlineInput,
            supportingText: editTakeawayInput,
            layoutType: editLayoutInput,
            highlightArrow: editHighlightArrowInput,
            conceptSticker: editConceptStickerInput === "none" ? undefined : editConceptStickerInput,
            narrationSegment: sc.narrationSegment
              ? { ...sc.narrationSegment, text: editNarrationInput || sc.narrationSegment.text }
              : { text: editNarrationInput, startSeconds: 0 },
            // Also keep legacy aliases for backward compatibility
            title: editHeadlineInput,
            headline: editHeadlineInput,
            keyTakeaway: editTakeawayInput,
          }
          : sc
      )
    );
    setEditSceneIndex(null);
  };

  const handleReplanSingleScene = async (sceneIdx: number) => {
    const targetScene = sceneBlueprint[sceneIdx];
    if (!targetScene || replanningSceneIndex !== null) return;
    const narrationText =
      targetScene.narrationSegment?.text ||
      targetScene.narrationExcerpt ||
      targetScene.supportingText ||
      targetScene.heading ||
      "Key video insight";
    const startSec = Number(targetScene.narrationSegment?.startSeconds ?? targetScene.startSeconds ?? 0);
    const durSec = Math.max(2, Number(targetScene.duration || 5));

    setReplanningSceneIndex(sceneIdx);
    try {
      const res = await fetch("/api/reels/plan-faceless-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          existingTranscript: narrationText,
          durationSeconds: durSec,
          existingSegments: [{ text: narrationText, start: startSec, end: startSec + durSec }],
          topicTitle: topicTitle.trim() || undefined,
          backgroundTheme: activeBackgroundTheme,
          fontFamily: activeFont,
          accentFont: activeAccentFont,
          creatorStyle: activeCreatorBundleId || undefined,
        }),
      });
      const data = await res.json();
      const replanned = data?.sceneBlueprint?.[0];
      if (data?.ok && replanned) {
        const sceneNum = targetScene.sceneNumber || sceneIdx + 1;
        setSceneBlueprint((prev) =>
          prev.map((sc, idx) =>
            idx === sceneIdx
              ? {
                  ...replanned,
                  sceneNumber: sceneNum,
                  duration: targetScene.duration || replanned.duration,
                  narrationSegment: targetScene.narrationSegment || replanned.narrationSegment,
                }
              : sc
          )
        );
        if (replanned.assetUrl) {
          setBrollUrls((prev) => ({ ...prev, [sceneNum]: replanned.assetUrl }));
        }
      }
    } catch (err) {
      console.warn("[REPLAN_SINGLE_SCENE_ERROR]", err);
    } finally {
      setReplanningSceneIndex(null);
    }
  };

  useEffect(() => {
    if (visualTheme) {
      setActiveVisualTheme(visualTheme);
    }
  }, [visualTheme]);

  // Sync BGM track when parent prop changes (PageClient -> Studio)
  useEffect(() => {
    if (selectedBgmTrackId) {
      setSelectedBgmTrack(selectedBgmTrackId);
    }
  }, [selectedBgmTrackId]);

  const [playingBgmPreview, setPlayingBgmPreview] = useState<string | null>(null);
  const [autoDucking, setAutoDucking] = useState<boolean>(true);
  const [duckingStrength, setDuckingStrength] = useState<"gentle" | "balanced" | "podcast">("balanced");
  const [bgmMoodFilter, setBgmMoodFilter] = useState<string>("all");
  const [isPlayingSfxSample, setIsPlayingSfxSample] = useState<boolean>(false);
  const sfxAudioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlayingDuckingExample, setIsPlayingDuckingExample] = useState(false);
  const duckingAudioRef = useRef<HTMLAudioElement | null>(null);
  const duckingTimersRef = useRef<number[]>([]);

  const stopDuckingExample = () => {
    duckingTimersRef.current.forEach((id) => window.clearTimeout(id));
    duckingTimersRef.current = [];
    if (duckingAudioRef.current) {
      duckingAudioRef.current.pause();
      duckingAudioRef.current.currentTime = 0;
    }
    setIsPlayingDuckingExample(false);
  };

  const playDuckingExample = () => {
    if (isPlayingDuckingExample) {
      stopDuckingExample();
      return;
    }
    try {
      const track = AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) || AWS_BGM_TRACKS[0];
      const src =
        bgmSourceMode === "custom" && customBgmUrl
          ? customBgmUrl
          : getBgmTrackAudioUrl(track);
      if (!src) return;

      if (!duckingAudioRef.current || duckingAudioRef.current.src !== src) {
        duckingAudioRef.current = new Audio(src);
      }
      const audio = duckingAudioRef.current;
      audio.currentTime = 0;
      audio.volume = 0.4;
      setIsPlayingDuckingExample(true);

      const dipVolume = !autoDucking
        ? 0.4
        : duckingStrength === "gentle"
          ? 0.16
          : duckingStrength === "podcast"
            ? 0.03
            : 0.08;

      audio
        .play()
        .then(() => {
          // 1.2s: smoothly dip music volume as if voiceover starts speaking
          duckingTimersRef.current.push(
            window.setTimeout(() => {
              if (duckingAudioRef.current) duckingAudioRef.current.volume = dipVolume;
            }, 1200)
          );
          // 3.0s: smoothly raise music back up during a pause
          duckingTimersRef.current.push(
            window.setTimeout(() => {
              if (duckingAudioRef.current) duckingAudioRef.current.volume = 0.4;
            }, 3000)
          );
          // 4.2s: stop preview
          duckingTimersRef.current.push(
            window.setTimeout(() => {
              stopDuckingExample();
            }, 4200)
          );
        })
        .catch(() => stopDuckingExample());
    } catch {
      stopDuckingExample();
    }
  };

  const playSfxSample = () => {
    try {
      if (!sfxAudioRef.current) {
        sfxAudioRef.current = new Audio("https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com/assets/reusable/sfx/whoosh.wav");
      }
      setIsPlayingSfxSample(true);
      sfxAudioRef.current.currentTime = 0;
      sfxAudioRef.current.volume = 0.5;
      sfxAudioRef.current
        .play()
        .then(() => {
          setTimeout(() => setIsPlayingSfxSample(false), 900);
        })
        .catch(() => setIsPlayingSfxSample(false));
    } catch {
      setIsPlayingSfxSample(false);
    }
  };

  // Step 3 Sub-Tabs: Fast mobile-first navigation across 65 style cards
  const [styleSubTab, setStyleSubTab] = useState<"subtitles" | "themes" | "typography" | "canvas">("subtitles");

  // Caption Filter, Search & ON/OFF Toggle
  const [isCaptionsEnabled, setIsCaptionsEnabled] = useState<boolean>(showCaptions ?? true);
  const [showAllCaptionStyles, setShowAllCaptionStyles] = useState<boolean>(false);
  const [captionFilter, setCaptionFilter] = useState("all");
  const [captionSearchQuery, setCaptionSearchQuery] = useState("");
  const [previewWordStep, setPreviewWordStep] = useState<number>(1);

  useEffect(() => {
    setIsCaptionsEnabled(showCaptions ?? true);
  }, [showCaptions]);

  // Font Search Filter & Expand Toggle
  const [fontSearch, setFontSearch] = useState("");
  const [showAllFonts, setShowAllFonts] = useState(false);

  useEffect(() => {
    if (currentStep !== 6) return;
    const interval = setInterval(() => {
      setPreviewWordStep((prev) => (prev + 1) % 3);
    }, 700);
    return () => clearInterval(interval);
  }, [currentStep]);

  // Dynamically load all Google Fonts for Step 0, Step 2 (Creator Bundles) & Step 7 (Typography)
  useEffect(() => {
    if ((currentStep !== 0 && currentStep !== 2 && currentStep !== 7) || typeof document === "undefined") return;
    const linkId = "itnavideo-studio-google-fonts";
    if (document.getElementById(linkId)) return;
    const families = [
      ...new Set([
        ...POPULAR_STUDIO_FONTS.map((f) => f.id),
        ...POPULAR_ACCENT_FONTS.map((f) => f.id),
      ]),
    ].filter((name) => name !== "Georgia");
    const query = families
      .map((name) => `family=${encodeURIComponent(name)}:wght@400;500;600;700;800;900`)
      .join("&");
    const link = document.createElement("link");
    link.id = linkId;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
    document.head.appendChild(link);
  }, [currentStep]);

  const currentCaptionObj = useMemo(() => {
    return (
      ALL_FACELESS_CAPTION_STYLES.find(
        (c) => c.id === subtitleStyle || c.name.toLowerCase() === (subtitleStyle || "").toLowerCase()
      ) || ALL_FACELESS_CAPTION_STYLES[0]
    );
  }, [subtitleStyle]);

  // Filtered BGM tracks by mood chip (Instant mobile search)
  const filteredBgmTracks = useMemo(() => {
    if (bgmMoodFilter === "all") return AWS_BGM_TRACKS;
    return AWS_BGM_TRACKS.filter((t) => {
      if (t.id === "none") return true;
      const cat = (t.category || "").toLowerCase();
      const mood = bgmMoodFilter.toLowerCase();
      if (mood === "lofi") return cat.includes("lo-fi") || cat.includes("chill");
      if (mood === "cinematic") return cat.includes("cinematic") || cat.includes("epic") || cat.includes("drama");
      if (mood === "tech") return cat.includes("beats") || cat.includes("deep") || cat.includes("modern");
      if (mood === "upbeat") return cat.includes("upbeat") || cat.includes("motown") || cat.includes("narrative");
      if (mood === "acoustic" || mood === "guitar") return cat.includes("guitar") || cat.includes("acoustic") || cat.includes("piano") || cat.includes("zen") || cat.includes("lounge");
      return cat.includes(mood);
    });
  }, [bgmMoodFilter]);

  // User Uploaded Video Clips & Images
  const [userMediaClips, setUserMediaClips] = useState<Array<{ file: File; type: "video" | "image"; url: string }>>([]);

  const audioInputRef = useRef<HTMLInputElement>(null);
  const bgmInputRef = useRef<HTMLInputElement>(null);
  const multiMediaInputRef = useRef<HTMLInputElement>(null);
  const sceneImageInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetSceneNum, setUploadTargetSceneNum] = useState<number | null>(null);
  const [sceneCustomImageFiles, setSceneCustomImageFiles] = useState<Record<number, File>>({});
  const bgmPreviewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Audio Duration & Calculation (1 Min = 1 Credit, Max 5 min / 300s)
  const calculatedCredits = Math.max(1, Math.min(5, Math.ceil((audioDurationSec || 60) / 60)));

  // Sync audio player time
  useEffect(() => {
    const el = audioPlayerRef.current;
    if (!el) return;
    const onTimeUpdate = () => setAudioCurrentTime(el.currentTime);
    const onEnded = () => {
      setIsPlayingAudio(false);
      setAudioCurrentTime(0);
    };
    el.addEventListener("timeupdate", onTimeUpdate);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("timeupdate", onTimeUpdate);
      el.removeEventListener("ended", onEnded);
    };
  }, [audioPreviewUrl]);

  const [isDraggingNarration, setIsDraggingNarration] = useState(false);
  const [isDraggingBgm, setIsDraggingBgm] = useState(false);
  const [inputSourceTab, setInputSourceTab] = useState<"upload" | "youtube">("upload");
  const [youtubeLinkInput, setYoutubeLinkInput] = useState("");
  const [ytStartTime, setYtStartTime] = useState("0:00");
  const [ytEndTime, setYtEndTime] = useState("5:00");
  const [youtubeMediaLabel, setYoutubeMediaLabel] = useState("");
  const [originalAudioDurationSec, setOriginalAudioDurationSec] = useState<number>(0);
  const [wasAudioTrimmed, setWasAudioTrimmed] = useState<boolean>(false);
  const [isImportingYoutube, setIsImportingYoutube] = useState<boolean>(false);
  const [importedMediaKey, setImportedMediaKey] = useState<string>("");

  const hasNarrationSource = Boolean(selectedFile || youtubeMediaLabel || importedMediaKey);

  const isValidMediaFile = (file: File, allowVideo: boolean) => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const audioExts = ["mp3", "wav", "m4a", "aac", "ogg", "flac", "webm"];
    if (file.type.startsWith("audio/") || audioExts.includes(ext)) return true;
    if (allowVideo && (file.type === "video/mp4" || ext === "mp4")) return true;
    return false;
  };

  const processNarrationFile = (file: File) => {
    if (!isValidMediaFile(file, true)) return;

    setYoutubeMediaLabel("");
    setImportedMediaKey("");
    setWasAudioTrimmed(false);
    setOriginalAudioDurationSec(0);
    onSelectFile(file);
    const localUrl = URL.createObjectURL(file);
    setAudioPreviewUrl(localUrl);

    const mediaEl = document.createElement(file.type.startsWith("video/") ? "video" : "audio");
    mediaEl.preload = "metadata";
    mediaEl.src = localUrl;
    let startedPlan = false;
    const startWithDuration = (durSec?: number) => {
      if (startedPlan) return;
      startedPlan = true;
      if (durSec && durSec > 0) {
        setOriginalAudioDurationSec(durSec);
        if (durSec > 300) {
          setWasAudioTrimmed(true);
          setAudioDurationSec(300);
        } else {
          setAudioDurationSec(durSec);
        }
      }
      triggerTranscription(file, durSec);
    };

    mediaEl.onloadedmetadata = () => {
      const dur = mediaEl.duration && Number.isFinite(mediaEl.duration) ? Math.round(mediaEl.duration) : 0;
      startWithDuration(dur);
    };
    mediaEl.onerror = () => startWithDuration(undefined);
    setTimeout(() => startWithDuration(undefined), 1200);

    setCurrentStep(1);
  };

  // Handle narration audio file selection
  const handleNarrationSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processNarrationFile(file);
    if (e.target) e.target.value = "";
  };

  const handleNarrationDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingNarration(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processNarrationFile(file);
  };

  // Trigger transcription
  const triggerTranscription = (file: File, durationSecondsHint?: number) => {
    if (!onTranscribeAndPlan) return;
    onClearPlanningError?.();

    onTranscribeAndPlan(file, topicTitle, durationSecondsHint)
      .then((planRes) => {
        if (!planRes) return;
        const text = planRes.transcript || "";
        setTranscriptText(text);
        setEditableTranscript(text);
        setTranscriptSegments(planRes.segments || []);
        setOriginalWords(planRes.words || []);
        setSceneBlueprint(planRes.sceneBlueprint || []);
        onSceneBlueprintChange?.(planRes.sceneBlueprint || []);
        setBrollUrls(planRes.brollUrls || {});
        if ((planRes as any).availableAssetsPool && (planRes as any).availableAssetsPool.length > 0) {
          setAvailableAssets((planRes as any).availableAssetsPool);
        }
        if (planRes.mediaKey) {
          setImportedMediaKey(planRes.mediaKey);
        }
        if (planRes.audioUrl) {
          setAudioPreviewUrl(planRes.audioUrl);
        }
        if (planRes.wasTrimmed) {
          setWasAudioTrimmed(true);
        }
        if (planRes.originalDurationSeconds && planRes.originalDurationSeconds > 0) {
          setOriginalAudioDurationSec(planRes.originalDurationSeconds);
        }
        if (planRes.durationSeconds > 0) {
          setAudioDurationSec(Math.min(300, planRes.durationSeconds));
        }
      })
      .catch((err) => {
        console.error("[AUTO_TRANSCRIBE_ERROR]", err);
      });
  };

  const parseTimeToSec = (val: string, fallback: number): number => {
    const clean = val.trim();
    if (!clean) return fallback;
    if (clean.includes(":")) {
      const [mStr, sStr] = clean.split(":");
      const m = Number(mStr);
      const s = Number(sStr);
      if (!Number.isNaN(m) && !Number.isNaN(s) && m >= 0 && s >= 0) {
        return Math.floor(m * 60 + s);
      }
    }
    const num = Number(clean);
    return !Number.isNaN(num) && num >= 0 ? Math.floor(num) : fallback;
  };

  const handleYoutubeExtractAndPlan = async () => {
    const cleanUrl = youtubeLinkInput.trim();
    if (!cleanUrl || !onImportYoutubeAndPlan || isImportingYoutube) return;
    const startSec = parseTimeToSec(ytStartTime, 0);
    const rawEndSec = parseTimeToSec(ytEndTime, startSec + 300);
    const endSec = rawEndSec > startSec ? Math.min(startSec + 300, rawEndSec) : startSec + 300;
    onClearPlanningError?.();
    setIsImportingYoutube(true);
    try {
      const planRes = await onImportYoutubeAndPlan(cleanUrl, topicTitle, startSec, endSec);
      if (!planRes) return;
      setYoutubeMediaLabel(planRes.title || `Video Audio (${ytStartTime}–${ytEndTime})`);
      if (planRes.mediaKey) setImportedMediaKey(planRes.mediaKey);
      if (planRes.audioUrl) setAudioPreviewUrl(planRes.audioUrl);
      if (planRes.wasTrimmed) setWasAudioTrimmed(true);
      if (planRes.originalDurationSeconds && planRes.originalDurationSeconds > 0) {
        setOriginalAudioDurationSec(planRes.originalDurationSeconds);
      }
      const text = planRes.transcript || "";
      setTranscriptText(text);
      setEditableTranscript(text);
      setTranscriptSegments(planRes.segments || []);
      setOriginalWords(planRes.words || []);
      setSceneBlueprint(planRes.sceneBlueprint || []);
      onSceneBlueprintChange?.(planRes.sceneBlueprint || []);
      setBrollUrls(planRes.brollUrls || {});
      if ((planRes as any).availableAssetsPool && (planRes as any).availableAssetsPool.length > 0) {
        setAvailableAssets((planRes as any).availableAssetsPool);
      }
      if (planRes.durationSeconds > 0) {
        setAudioDurationSec(Math.min(300, planRes.durationSeconds));
      }
    } finally {
      setIsImportingYoutube(false);
    }
  };

  // Save edited transcript (text only)
  const handleSaveEditedTranscript = () => {
    setTranscriptText(editableTranscript);
    setTranscriptReplanError(null);
    setTranscriptSavedFeedback(true);
    setTimeout(() => setTranscriptSavedFeedback(false), 2500);
  };

  // Save edited transcript AND re-plan storyboard scenes so scenes stay 100% synced
  const handleApplyAndReplanTranscript = async () => {
    const cleanText = editableTranscript.trim();
    if (!cleanText || isReplanningFromTranscript) return;

    setTranscriptText(cleanText);
    setTranscriptReplanError(null);

    if (sceneBlueprint.length === 0) {
      handleSaveEditedTranscript();
      return;
    }

    const totalDur = Math.max(5, audioDurationSec || totalSceneDurationSec || 60);
    const sentences = cleanText
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let mappedSegments: Array<{ text: string; start: number; end: number }>;
    if (
      transcriptSegments.length > 0 &&
      sentences.length === transcriptSegments.length
    ) {
      mappedSegments = transcriptSegments.map((seg, i) => ({
        text: sentences[i],
        start: Number(seg.start ?? 0),
        end: Number(seg.end ?? totalDur),
      }));
    } else {
      const parts = sentences.length > 0 ? sentences : [cleanText];
      const totalChars = parts.reduce((sum, p) => sum + p.length, 0) || 1;
      let cursor = 0;
      mappedSegments = parts.map((p, idx) => {
        const span = (p.length / totalChars) * totalDur;
        const start = Math.round(cursor * 100) / 100;
        const end = idx === parts.length - 1 ? totalDur : Math.round((cursor + span) * 100) / 100;
        cursor = end;
        return { text: p, start, end };
      });
    }

    setIsReplanningFromTranscript(true);
    try {
      const res = await fetch("/api/reels/plan-faceless-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          existingTranscript: cleanText,
          existingSegments: mappedSegments,
          durationSeconds: totalDur,
          topicTitle: topicTitle.trim() || undefined,
          backgroundTheme: activeBackgroundTheme,
          fontFamily: activeFont,
          accentFont: activeAccentFont,
          creatorStyle: activeCreatorBundleId || undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Failed to re-plan scenes from edited transcript.");
      }

      if (Array.isArray(payload.segments) && payload.segments.length > 0) {
        setTranscriptSegments(payload.segments);
      } else {
        setTranscriptSegments(mappedSegments);
      }
      if (Array.isArray(payload.sceneBlueprint)) {
        setSceneBlueprint(payload.sceneBlueprint);
        onSceneBlueprintChange?.(payload.sceneBlueprint);
      }
      if (payload.brollUrls && typeof payload.brollUrls === "object") {
        setBrollUrls(payload.brollUrls);
      }
      setTranscriptSavedFeedback(true);
      setTimeout(() => setTranscriptSavedFeedback(false), 2500);
    } catch (err: any) {
      setTranscriptReplanError(err?.message || "Failed to re-plan scenes. Please click Retry.");
    } finally {
      setIsReplanningFromTranscript(false);
    }
  };

  // Handle multi-media (Images AND Video Clips)
  const handleMultiMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newClips: Array<{ file: File; type: "video" | "image"; url: string }> = [];
    const imageFilesList: File[] = [...(uploadedImageFiles || [])];

    Array.from(files).forEach((f) => {
      const fileType = typeof f?.type === "string" ? f.type : "";
      const fileName = typeof f?.name === "string" ? f.name : "";
      const isVid = fileType.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(fileName);
      const isImg = fileType.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)$/i.test(fileName);
      if (isVid || isImg) {
        newClips.push({
          file: f,
          type: isVid ? "video" : "image",
          url: URL.createObjectURL(f),
        });
        if (isImg) imageFilesList.push(f);
      }
    });

    setUserMediaClips((prev) => [...prev, ...newClips]);
    onUploadedImageFilesChange?.(imageFilesList);
    onAssetSourceModeChange?.("mix");
    if (e.target) e.target.value = "";
  };

  const processCustomBgmFile = (file: File) => {
    if (!isValidMediaFile(file, false)) return;

    setCustomBgmFile(file);
    const localUrl = URL.createObjectURL(file);
    setCustomBgmUrl(localUrl);
    setCustomBgmName(file.name);
    setBgmSourceMode("custom");
    setSelectedBgmTrack(localUrl);
  };

  // Handle custom BGM upload
  const handleCustomBgmUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processCustomBgmFile(file);
    if (e.target) e.target.value = "";
  };

  const handleBgmDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingBgm(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processCustomBgmFile(file);
  };

  // Preview music track
  const togglePlayBgmTrack = (track: LibraryBgmTrack) => {
    if (track.id === "none") {
      if (bgmPreviewAudioRef.current) bgmPreviewAudioRef.current.pause();
      setPlayingBgmPreview(null);
      return;
    }
    const audioUrl = getBgmTrackAudioUrl(track);
    if (playingBgmPreview === track.id) {
      if (bgmPreviewAudioRef.current) bgmPreviewAudioRef.current.pause();
      setPlayingBgmPreview(null);
    } else {
      if (bgmPreviewAudioRef.current) {
        bgmPreviewAudioRef.current.pause();
        bgmPreviewAudioRef.current.src = audioUrl;
        bgmPreviewAudioRef.current.volume = Math.max(0.05, activeBgmVolume / 100);
        bgmPreviewAudioRef.current
          .play()
          .then(() => {
            setPlayingBgmPreview(track.id);
          })
          .catch(() => setPlayingBgmPreview(null));
      }
    }
  };

  // Preview custom uploaded music track
  const togglePlayCustomBgm = () => {
    if (!customBgmUrl) return;
    if (playingBgmPreview === "custom") {
      if (bgmPreviewAudioRef.current) bgmPreviewAudioRef.current.pause();
      setPlayingBgmPreview(null);
    } else {
      if (bgmPreviewAudioRef.current) {
        bgmPreviewAudioRef.current.pause();
        bgmPreviewAudioRef.current.src = customBgmUrl;
        bgmPreviewAudioRef.current.volume = Math.max(0.05, activeBgmVolume / 100);
        bgmPreviewAudioRef.current
          .play()
          .then(() => setPlayingBgmPreview("custom"))
          .catch(() => setPlayingBgmPreview(null));
      }
    }
  };

  // Toggle Audio Play / Pause for Waveform
  const togglePlayAudio = () => {
    if (!audioPlayerRef.current) return;
    if (isPlayingAudio) {
      audioPlayerRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioPlayerRef.current
        .play()
        .then(() => setIsPlayingAudio(true))
        .catch((err) => console.warn("Audio play blocked:", err));
    }
  };

  const toggleMuteAudio = () => {
    if (!audioPlayerRef.current) return;
    audioPlayerRef.current.muted = !isAudioMuted;
    setIsAudioMuted(!isAudioMuted);
  };

  const handleWaveformSeek = (progress: number) => {
    if (!audioPlayerRef.current || !audioDurationSec) return;
    const target = progress * audioDurationSec;
    audioPlayerRef.current.currentTime = target;
    setAudioCurrentTime(target);
  };

  const handleSkipAudio = (deltaSec: number) => {
    if (!audioPlayerRef.current || !audioDurationSec) return;
    const next = Math.max(0, Math.min(audioDurationSec, audioPlayerRef.current.currentTime + deltaSec));
    audioPlayerRef.current.currentTime = next;
    setAudioCurrentTime(next);
  };

  const handleTogglePlaybackRate = () => {
    const nextRate: 1 | 1.5 = audioPlaybackRate === 1 ? 1.5 : 1;
    setAudioPlaybackRate(nextRate);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.playbackRate = nextRate;
    }
  };

  // Final Generate Video Action
  const handleTriggerGenerate = () => {
    // Mutually exclusive: strictly use custom uploaded music OR built-in library music, never both
    const finalBgmUrl = isBgmActive
      ? (bgmSourceMode === "custom" && customBgmUrl
          ? customBgmUrl
          : (selectedBgmTrack === "none" ? "" : getBgmTrackAudioUrl(AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) || AWS_BGM_TRACKS[0])))
      : "";

    const payload = {
      sceneBlueprint,
      brollUrls,
      transcript: editableTranscript || transcriptText,
      segments: transcriptSegments,
      durationSeconds: audioDurationSec || 60,
      topicTitle: topicTitle.trim() || "",
      backgroundTheme: activeBackgroundTheme || backgroundTheme || "solid-white",
      canvasTexture,
      fontFamily: activeFont,
      accentFont: activeAccentFont,
      creatorStyle: activeCreatorBundleId || undefined,
      bgmEnabled: isBgmActive,
      bgmSourceMode,
      customBgmFile: (bgmSourceMode === "custom" && customBgmUrl) ? customBgmFile : null,
      visualTheme: activeVisualTheme,
      showCaptions: isCaptionsEnabled,
      subtitleStyle,
      captionAnimationStyle,
      captionPosition,
      facelessBgmMood,
      bgmVolume: (isBgmActive && finalBgmUrl) ? activeBgmVolume / 100 : 0,
      facelessBgmVolume: (isBgmActive && finalBgmUrl) ? activeBgmVolume / 100 : 0,
      facelessEnableSfx,
      facelessPacingStyle,
      assetSourceMode,
      aspectRatio: "16:9",
      bgmUrl: finalBgmUrl,
      bgmTrackId: isBgmActive ? (bgmSourceMode === "custom" && customBgmUrl ? "custom" : selectedBgmTrack) : "none",
      userMediaClips,
      sceneCustomImageFiles,
      removeAiWatermark,
      autoDucking,
      duckingStrength,
      duckingDb: duckingStrength === "gentle" ? -8 : duckingStrength === "podcast" ? -20 : -14,
      sceneTransitionStyle,
      mediaKey: importedMediaKey || undefined,
    };

    onGenerate(payload);
    return;
  };

  const _legacyTriggerGenerate = () => {
    const finalBgmUrl = customBgmUrl || (selectedBgmTrack === "none" ? "" : getBgmTrackAudioUrl(AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) || AWS_BGM_TRACKS[0]));

    const payload = {
      sceneBlueprint,
      brollUrls,
      transcript: editableTranscript || transcriptText,
      segments: transcriptSegments,
      durationSeconds: audioDurationSec || 60,
      topicTitle: topicTitle.trim() || "",
      backgroundTheme: "solid-white",
      visualTheme: activeVisualTheme,
      showCaptions: isCaptionsEnabled,
      subtitleStyle,
      captionAnimationStyle,
      captionPosition,
      facelessBgmMood,
      facelessBgmVolume: finalBgmUrl ? activeBgmVolume / 100 : 0,
      facelessEnableSfx,
      facelessPacingStyle,
      assetSourceMode,
      aspectRatio: "16:9",
      bgmUrl: finalBgmUrl,
      bgmTrackId: selectedBgmTrack,
      userMediaClips,
      sceneCustomImageFiles,
      removeAiWatermark,
      autoDucking,
      duckingStrength,
      duckingDb: duckingStrength === "gentle" ? -8 : duckingStrength === "podcast" ? -20 : -14,
      sceneTransitionStyle,
      mediaKey: importedMediaKey || undefined,
    };

    onGenerate(payload);
  };

  // Filter all caption styles (32 core + 6 GitHub Remotion styles)
  const filteredCaptionStyles = ALL_FACELESS_CAPTION_STYLES.filter((s) => {
    const matchesCategory = captionFilter === "all" || (s.category || "").toLowerCase() === captionFilter.toLowerCase();
    const matchesSearch =
      !captionSearchQuery.trim() ||
      s.name.toLowerCase().includes(captionSearchQuery.toLowerCase()) ||
      (s.desc || "").toLowerCase().includes(captionSearchQuery.toLowerCase()) ||
      (s.badge || "").toLowerCase().includes(captionSearchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex-1 w-full flex flex-col overflow-hidden bg-white">
      {/* Hidden Audio Elements for Playback */}
      <audio
        ref={audioPlayerRef}
        src={audioPreviewUrl}
        preload="metadata"
        onEnded={() => setIsPlayingAudio(false)}
      />
      <audio
        ref={bgmPreviewAudioRef}
        preload="auto"
        onEnded={() => setPlayingBgmPreview(null)}
      />

      {/* ── ROW 1: Studio Stepper Row ── */}
      <StudioStepperRow
        steps={[...FACELESS_STEPS]}
        currentStep={currentStep}
        onStepClick={(step) => setCurrentStep(step)}
        allowJumpAhead
      />

      {/* ── ROW 2: Scrollable Studio Workspace ── */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-8 lg:px-12 py-4 sm:py-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Universal Hidden File Input for Audio/Video Upload */}
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,video/mp4"
            onChange={handleNarrationSelect}
            className="hidden"
          />

          {/* ══════════════════════════════════════════════════════════════
              STEP 0: OVERVIEW & QUICK ROADMAP (Creation Flow & Time Estimates)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 0 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Main Hero Card — Generous Breathing Room & Standardized Radius */}
              <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-gradient-to-br from-white via-orange-50/15 to-white p-5 sm:p-10 lg:p-12 shadow-xs relative overflow-hidden">
                {/* Decorative ambient studio halo */}
                <div className="absolute -top-24 -right-24 w-80 h-80 bg-gradient-to-br from-orange-500/15 via-amber-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

                {/* ── ROW 1: Hero Header & Big YouTube Logo (Spacious Layout) ── */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:gap-14 pb-8 sm:pb-12 border-b border-slate-100/90">
                  {/* Left Side: Headline, Metrics & Direct Action Dropzone */}
                  <div className="max-w-xl space-y-4 sm:space-y-5">
                    {/* Concise Technical Spec Badges */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                      <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-orange-50 text-[11px] sm:text-xs font-bold text-orange-700 border border-orange-200/80 font-mono tracking-tight shadow-2xs">
                        ⚡ 4h Edit → 60s with AI
                      </span>
                      <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-emerald-50 text-[11px] sm:text-xs font-bold text-emerald-800 border border-emerald-200/80 font-mono tracking-tight shadow-2xs">
                        Free Daily Quota
                      </span>
                      <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-slate-100 text-[11px] sm:text-xs font-bold text-slate-800 border border-slate-200/80 font-mono tracking-tight shadow-2xs">
                        Automated AI Pipeline
                      </span>
                    </div>

                    <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-slate-900 tracking-tight leading-[1.18] sm:leading-[1.14]">
                      Faceless YouTube Long Videos –{' '}
                      <span className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 bg-clip-text text-transparent">
                        16:9 Ratio
                      </span>
                    </h1>

                    <p className="text-sm sm:text-base text-slate-600 font-normal leading-relaxed max-w-xl">
                      Upload your voiceover audio, select your preferred background soundtrack and subtitle styles, and let AI automatically generate your complete video.
                    </p>

                    {/* Essential Action Zone: Exactly 2 Clear Actions with Generous Spacing */}
                    <div className="pt-3 sm:pt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-3.5">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3.5 sm:py-4 rounded-[12px] bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:via-amber-500 hover:to-orange-600 text-white text-sm font-extrabold shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.01] active:scale-95 transition-all cursor-pointer group"
                      >
                        <span>Start Creating Video</span>
                        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </button>

                      <a
                        href="https://www.youtube.com/@Itnavideo"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2.5 px-5 sm:px-6 py-3.5 sm:py-4 rounded-[12px] border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-800 text-sm font-bold shadow-2xs active:scale-95 transition cursor-pointer group"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="w-4 h-4 text-[#FF0000] fill-current group-hover:scale-110 transition-transform"
                        >
                          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                        </svg>
                        <span>Watch Demo Videos</span>
                      </a>
                    </div>

                    {/* Handwritten Margin Note near Start Creating Video CTA */}
                    <div className="flex items-center gap-1.5 pl-1 pt-0.5 select-none">
                      <svg
                        className="w-5 h-5 text-orange-500 shrink-0 -mt-1"
                        viewBox="0 0 28 28"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {/* Hand-drawn curved arrow pointing up-left toward Start Creating Video */}
                        <path d="M22 20 C14 20, 9 15, 8 6" />
                        <path d="M4 11 L8 6 L13 10" />
                      </svg>
                      <span
                        style={{ fontFamily: 'var(--font-caveat), "Caveat", cursive' }}
                        className="text-xl sm:text-2xl font-bold text-orange-600 tracking-wide -rotate-1"
                      >
                        No editing skills needed
                      </span>
                    </div>
                  </div>

                  {/* Right Side: Authentic Borderless YouTube Logo with Subtle Float Animation */}
                  <div className="relative shrink-0 flex items-center justify-center p-2 sm:p-6 lg:p-8 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
                    <div className="relative flex items-center justify-center group cursor-pointer max-w-full">
                      {/* Ambient breathing soft red glow behind logo */}
                      <div className="absolute -inset-8 sm:-inset-10 rounded-full bg-red-600/25 blur-2xl sm:blur-3xl animate-pulse-glow pointer-events-none" />

                      {/* Official YouTube Logo (Widescreen 1.67:1 Cinema Aspect Ratio, Borderless, Float Animation) */}
                      <svg
                        viewBox="0 0 120 72"
                        className="w-48 sm:w-60 lg:w-68 max-w-full h-auto animate-yt-float transition-transform duration-300 group-hover:scale-105"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <defs>
                          <linearGradient id="ytBrandGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#FF1E1E" />
                            <stop offset="50%" stopColor="#FF0000" />
                            <stop offset="100%" stopColor="#D90000" />
                          </linearGradient>
                        </defs>

                        {/* Authentic YouTube Widescreen Squircle Path — Elongated 1.67:1 Cinema Ratio */}
                        <path
                          d="M117.2 12.8c-1.4-5.2-5.5-9.3-10.7-10.7C97 0 60 0 60 0S23 0 13.5 2.1C8.3 3.5 4.2 7.6 2.8 12.8.2 22.3 0 36 0 36s.2 13.7 2.8 23.2c1.4 5.2 5.5 9.3 10.7 10.7C23 72 60 72 60 72s37 0 46.5-2.1c5.2-1.4 9.3-5.5 10.7-10.7 2.6-9.5 2.8-23.2 2.8-23.2s-.2-13.7-2.8-23.2z"
                          fill="url(#ytBrandGrad)"
                        />

                        {/* Subtle glossy top curvature light */}
                        <path
                          d="M117.2 12.8c-1.4-5.2-5.5-9.3-10.7-10.7C97 0 60 0 60 0S23 0 13.5 2.1C8.3 3.5 4.2 7.6 2.8 12.8 1.5 17.5 1.1 26 1 34c18-4 58-6 118-2-.1-7-.5-14.5-1.8-19.2z"
                          fill="white"
                          fillOpacity="0.14"
                        />

                        {/* Crisp White Play Triangle perfectly centered */}
                        <polygon
                          points="48,22 48,50 76,36"
                          fill="white"
                          className="transform group-hover:translate-x-1 transition-transform duration-200"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* ── CLEAN ANIMATED MOVING TIMELINE: 0 to 5 Min ── */}
                <div className="my-6 sm:my-8 p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-orange-50/20 via-white to-amber-50/20 shadow-2xs">
                  {/* Top Bar: Left = Video Timeline Label, Right = Handwritten Note & Arrow */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-lg bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600 shadow-2xs">
                        <Clock size={13} />
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-800 uppercase tracking-wider">
                        Video Timeline
                      </span>
                    </div>

                    {/* True Handwritten Font with Doodle Arrow */}
                    <div className="flex items-center gap-1.5 leading-none">
                      <span
                        style={{ fontFamily: 'var(--font-caveat), "Caveat", cursive' }}
                        className="text-xl sm:text-3xl font-bold text-orange-600 tracking-wide select-none"
                      >
                        Up to 5 Minutes
                      </span>
                      <svg
                        className="w-6 h-6 sm:w-7 sm:h-7 text-orange-500 shrink-0 transform rotate-12 -mt-0.5 ml-0.5"
                        viewBox="0 0 36 36"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {/* Hand-drawn curved arrow pointing down toward the 5:00 Max marker */}
                        <path d="M6 10 C14 12, 22 18, 26 26" />
                        <path d="M16 26 L26 26 L26 16" />
                      </svg>
                    </div>
                  </div>

                  {/* Moving 0 to 5 Min Timeline */}
                  <div className="space-y-2 pt-1">
                    {/* Time Markers */}
                    <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400 px-0.5">
                      <span className="text-slate-600">0:00</span>
                      <span>1:00</span>
                      <span>2:30</span>
                      <span>3:45</span>
                      <span className="text-orange-600 font-black bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200 shadow-2xs">
                        5:00 Max
                      </span>
                    </div>

                    {/* The Moving Line Track (Visibly Travels from 0:00 to 5:00 Max) */}
                    <div className="relative w-full h-2.5 sm:h-3 rounded-full bg-slate-100 border border-slate-200/90 overflow-visible">
                      {/* Active moving orange progress bar */}
                      <div className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 animate-timeline-live-scrub relative">
                        {/* Glowing Playhead Knob at the leading edge */}
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 rounded-full bg-white border-[2.5px] border-orange-600 shadow-md shadow-orange-500/30 flex items-center justify-center z-10">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-600 animate-ping" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── ROW 2: 9-Step Interactive Pipeline Cards with Generous Spacing ── */}
                <div className="pt-10 sm:pt-12 relative">
                  {/* Subtle section label */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5 px-1">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-400 font-mono">
                      Creation Pipeline (9 Focused Steps)
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500">
                      Total Time: ~60s
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 relative z-10">
                    {[
                      {
                        step: "Step 1",
                        numLabel: "01",
                        handFont: '"Caveat", cursive',
                        numTilt: "-rotate-6",
                        stepNumber: 1,
                        phase: "Input",
                        title: "Voiceover Narration",
                        time: "~10s",
                        icon: Mic,
                        cardBg: "bg-gradient-to-br from-orange-50/85 via-white to-amber-50/30 border-orange-200/90 hover:border-orange-400 hover:shadow-orange-500/15",
                        iconWrap: "bg-orange-500 text-white shadow-orange-500/30",
                        numColor: "text-orange-600",
                        sticker: "🎙️ Required",
                        stickerBg: "bg-orange-100/90 text-orange-800 border-orange-200",
                        bullets: ["MP3, WAV, M4A", "Word-Sync & Transcript"],
                        widget: (
                          <div className="rounded-xl bg-white/90 border border-orange-200/80 p-2.5 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-end gap-1 h-6">
                              {[45, 85, 60, 100, 70, 90, 50, 75].map((h, i) => (
                                <span
                                  key={i}
                                  style={{ height: `${h}%`, animationDelay: `${i * 110}ms` }}
                                  className="w-1 rounded-full bg-gradient-to-t from-orange-600 to-amber-400 animate-pulse"
                                />
                              ))}
                            </div>
                            <span className="text-[10px] font-mono font-black text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200/70">
                              00:45
                            </span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 2",
                        numLabel: "02",
                        handFont: '"Patrick Hand", cursive',
                        numTilt: "rotate-3",
                        stepNumber: 2,
                        phase: "Music",
                        title: "Background Music",
                        time: "~5s",
                        icon: Music,
                        cardBg: "bg-gradient-to-br from-sky-50/85 via-white to-cyan-50/30 border-sky-200/90 hover:border-sky-400 hover:shadow-sky-500/15",
                        iconWrap: "bg-sky-600 text-white shadow-sky-600/30",
                        numColor: "text-sky-600",
                        sticker: "🎵 14 Tracks",
                        stickerBg: "bg-sky-100/90 text-sky-800 border-sky-200",
                        bullets: ["Mood-Filtered Library", "Or Upload Custom Track"],
                        widget: (
                          <div className="rounded-xl bg-white/90 border border-sky-200/80 p-2.5 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="h-6 w-6 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0 group-hover:rotate-12 transition-transform">
                                <Music size={11} />
                              </div>
                              <span className="text-[10px] font-bold text-slate-700 truncate">Lo-Fi Focus</span>
                            </div>
                            <span className="text-[10px] font-mono font-black text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                              12% Vol
                            </span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 3",
                        numLabel: "03",
                        handFont: '"Kalam", cursive',
                        numTilt: "-rotate-3",
                        stepNumber: 3,
                        phase: "Ducking",
                        title: "Dynamic Audio Ducking",
                        time: "~5s",
                        icon: Sliders,
                        cardBg: "bg-gradient-to-br from-emerald-50/85 via-white to-teal-50/30 border-emerald-200/90 hover:border-emerald-400 hover:shadow-emerald-500/15",
                        iconWrap: "bg-emerald-600 text-white shadow-emerald-600/30",
                        numColor: "text-emerald-600",
                        sticker: "✨ Clear Vocals",
                        stickerBg: "bg-emerald-100/90 text-emerald-800 border-emerald-200",
                        bullets: ["3 Strength Presets", "Hear Live Example"],
                        widget: (
                          <div className="rounded-xl bg-white/90 border border-emerald-200/80 p-2.5 space-y-1.5 shadow-2xs">
                            <div className="flex items-center justify-between text-[9px] font-mono font-bold">
                              <span className="text-emerald-700">Voice 100%</span>
                              <span className="text-slate-500">Music -14 dB</span>
                            </div>
                            <div className="flex items-center gap-1 h-2">
                              <div className="h-full w-3/4 rounded-full bg-emerald-500" />
                              <div className="h-1 w-1/4 rounded-full bg-slate-300" />
                            </div>
                          </div>
                        ),
                      },
                      {
                        step: "Step 4",
                        numLabel: "04",
                        handFont: '"Shadows Into Light", cursive',
                        numTilt: "rotate-6",
                        stepNumber: 4,
                        phase: "SFX",
                        title: "Sound Effects",
                        time: "~5s",
                        icon: Zap,
                        cardBg: "bg-gradient-to-br from-amber-50/90 via-white to-yellow-50/40 border-amber-200/90 hover:border-amber-400 hover:shadow-amber-500/15",
                        iconWrap: "bg-amber-600 text-white shadow-amber-600/30",
                        numColor: "text-amber-600",
                        sticker: "⚡ Retention Boost",
                        stickerBg: "bg-amber-100/90 text-amber-800 border-amber-200",
                        bullets: ["Whooshes & Hits", "Synced to Scene Cuts"],
                        widget: (
                          <div className="min-h-[42px] rounded-xl bg-white/90 border border-amber-200/80 p-2 flex flex-wrap items-center justify-center gap-1 shadow-2xs">
                            {["⚡ Whoosh", "💥 Hit", "📈 Riser"].map((fx) => (
                              <span
                                key={fx}
                                className="px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200/70 text-[9px] font-extrabold text-amber-900 whitespace-nowrap"
                              >
                                {fx}
                              </span>
                            ))}
                          </div>
                        ),
                      },
                      {
                        step: "Step 5",
                        numLabel: "05",
                        handFont: '"Architects Daughter", cursive',
                        numTilt: "-rotate-3",
                        stepNumber: 5,
                        phase: "Captions",
                        title: "Kinetic Captions",
                        time: "~10s",
                        icon: Sparkles,
                        cardBg: "bg-gradient-to-br from-violet-50/85 via-white to-indigo-50/30 border-violet-200/90 hover:border-violet-400 hover:shadow-violet-500/15",
                        iconWrap: "bg-violet-700 text-white shadow-violet-700/30",
                        numColor: "text-violet-700",
                        sticker: "💬 32 Presets",
                        stickerBg: "bg-violet-100/90 text-violet-800 border-violet-200",
                        bullets: ["ON / OFF Toggle", "Word-by-Word Pop"],
                        widget: (
                          <div className="rounded-xl bg-slate-900 border border-violet-300/40 p-2 flex items-center justify-center gap-1.5 shadow-2xs">
                            <span className="text-[10px] font-black text-white/70">STAY</span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 animate-pulse">
                              LOCKED
                            </span>
                            <span className="text-[10px] font-black text-white/70">IN</span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 6",
                        numLabel: "06",
                        handFont: '"Indie Flower", cursive',
                        numTilt: "rotate-3",
                        stepNumber: 6,
                        phase: "Fonts",
                        title: "Dual + Accent Fonts",
                        time: "~5s",
                        icon: Type,
                        cardBg: "bg-gradient-to-br from-slate-100/90 via-white to-slate-50 border-slate-300/90 hover:border-slate-500 hover:shadow-slate-500/15",
                        iconWrap: "bg-slate-800 text-white shadow-slate-800/25",
                        numColor: "text-slate-700",
                        sticker: "✍️ Google Fonts",
                        stickerBg: "bg-slate-200/80 text-slate-800 border-slate-300",
                        bullets: ["Live 16:9 Pairing", "Handwritten Accents"],
                        widget: (
                          <div className="rounded-xl bg-white/95 border border-slate-200 p-2 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-baseline gap-1.5">
                              <span style={{ fontFamily: '"Lora", serif' }} className="text-sm font-black text-slate-900">
                                Aa
                              </span>
                              <span className="text-[10px] font-sans font-semibold text-slate-500">Body</span>
                            </div>
                            <span
                              style={{ fontFamily: '"Caveat", cursive' }}
                              className="text-sm font-bold text-orange-600 -rotate-2"
                            >
                              + Note!
                            </span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 7",
                        numLabel: "07",
                        handFont: '"Caveat", cursive',
                        numTilt: "-rotate-6",
                        stepNumber: 7,
                        phase: "Canvas",
                        title: "Background & Texture",
                        time: "~5s",
                        icon: Palette,
                        cardBg: "bg-gradient-to-br from-orange-50/70 via-white to-amber-50/60 border-amber-200/90 hover:border-orange-400 hover:shadow-orange-500/15",
                        iconWrap: "bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-orange-500/30",
                        numColor: "text-orange-600",
                        sticker: "🎨 28 Swatches",
                        stickerBg: "bg-amber-100/90 text-amber-800 border-amber-200",
                        bullets: ["4 Studio Textures", "Auto-Contrast Text"],
                        widget: (
                          <div className="min-h-[42px] rounded-xl bg-white/90 border border-amber-200/80 p-2 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-center -space-x-1.5">
                              {["#0F172A", "#1E293B", "#FAF6F2", "#EA580C", "#059669", "#0284C7"].map((hex) => (
                                <span
                                  key={hex}
                                  style={{ backgroundColor: hex }}
                                  className="w-4 h-4 rounded-full border-2 border-white ring-1 ring-slate-300/70 shadow-2xs"
                                />
                              ))}
                            </div>
                            <span className="text-[9px] font-mono font-bold text-slate-600">Dot / Paper</span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 8",
                        numLabel: "08",
                        handFont: '"Kalam", cursive',
                        numTilt: "rotate-2",
                        stepNumber: 8,
                        phase: "Final",
                        title: "Edit Scenes & Download",
                        time: "~15s",
                        icon: Film,
                        cardBg: "bg-gradient-to-br from-emerald-50/95 via-white to-sky-50/40 border-emerald-300/90 hover:border-emerald-500 hover:shadow-emerald-500/20",
                        iconWrap: "bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-emerald-600/30",
                        numColor: "text-emerald-700",
                        sticker: "🎬 1080p HD",
                        stickerBg: "bg-emerald-100 text-emerald-800 border-emerald-300",
                        bullets: ["Transitions & Arrows", "Single-Scene AI Re-plan"],
                        widget: (
                          <div className="rounded-xl bg-white/95 border border-emerald-200 p-2 flex items-center gap-1.5 shadow-2xs">
                            {[1, 2, 3].map((n) => (
                              <div
                                key={n}
                                className="flex-1 aspect-video rounded bg-gradient-to-br from-slate-800 to-slate-900 border border-emerald-400/40 flex items-center justify-center text-[8px] font-mono font-black text-emerald-300"
                              >
                                S{n}
                              </div>
                            ))}
                          </div>
                        ),
                      },
                    ].map((item, idx) => {
                      const IconC = item.icon;
          return (
                        <div
                          key={item.step}
                          style={{ animationDelay: `${(idx + 1) * 70}ms` }}
                          className={`animate-fade-in-up p-4 sm:p-5 rounded-2xl border ${item.cardBg} hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden`}
                        >
                          {/* Top: Step Number + Icon + Time */}
                          <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
                            <div className="flex items-center gap-2.5">
                              <div className={`h-8 w-8 rounded-xl ${item.iconWrap} flex items-center justify-center shadow-sm`}>
                                <IconC size={15} />
                              </div>
                              <span className={`text-xs font-mono font-black tracking-tight ${item.numColor}`}>
                                STEP {item.numLabel}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-slate-600 bg-white/90 px-2 py-0.5 rounded-full border border-slate-200 shadow-2xs">
                              <Clock size={10} className="text-slate-400" />
                              {item.time}
                            </span>
                          </div>

                          {/* Middle: Title & Unique Mini-Studio Widget */}
                          <div className="py-3.5 space-y-2.5 flex-1">
                            <h3 className="text-sm font-black text-slate-900 tracking-tight">
                              {item.title}
                            </h3>
                            {item.widget}
                            <ul className="space-y-1 pt-0.5">
                              {item.bullets.map((b, i) => (
                                <li key={i} className="text-[11px] text-slate-600 flex items-center gap-1.5 font-medium">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400/70 shrink-0" />
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Bottom: Clean Informational Tag */}
                          <div className="pt-3 border-t border-slate-200/60 flex items-center">
                            <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${item.stickerBg}`}>
                              {item.sticker}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ── ROW 3: Clean Reassurance Note with Generous Top Margin ── */}
                <div className="mt-10 sm:mt-12 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
                  <p className="flex items-center gap-2 font-medium">
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                    <span>Zero video editing experience required — AI builds your complete video scenes in under 60 seconds.</span>
                  </p>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">Automated Cloud Render • 30 FPS</span>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 1: UPLOAD (Shared VideoNarrationInput)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 1 && (
            <VideoNarrationInput
              topicTitle={topicTitle}
              onTopicTitleChange={onTopicTitleChange}
              selectedFile={selectedFile}
              hasNarrationSource={hasNarrationSource}
              youtubeMediaLabel={youtubeMediaLabel}
              audioDurationSec={audioDurationSec}
              wasAudioTrimmed={wasAudioTrimmed}
              originalAudioDurationSec={originalAudioDurationSec}
              maxDurationLabel="5:00"
              aspectRatio="16:9"
              onTriggerFileBrowse={() => audioInputRef.current?.click()}
              onDropFile={handleNarrationDrop}
              onRecordedFile={processNarrationFile}
              youtubeLinkInput={youtubeLinkInput}
              onYoutubeLinkInputChange={setYoutubeLinkInput}
              ytStartTime={ytStartTime}
              onYtStartTimeChange={setYtStartTime}
              ytEndTime={ytEndTime}
              onYtEndTimeChange={setYtEndTime}
              isImportingYoutube={isImportingYoutube}
              onImportYoutube={handleYoutubeExtractAndPlan}
              onReplaceSource={() => {
                if (selectedFile) {
                  audioInputRef.current?.click();
                } else {
                  setYoutubeMediaLabel("");
                  setWasAudioTrimmed(false);
                  setOriginalAudioDurationSec(0);
                }
              }}
              onClearSource={() => {
                onSelectFile(null);
                setYoutubeMediaLabel("");
                setImportedMediaKey("");
                setYoutubeLinkInput("");
                setWasAudioTrimmed(false);
                setOriginalAudioDurationSec(0);
                setAudioPreviewUrl("");
                setAudioDurationSec(0);
                setTranscriptText("");
                setSceneBlueprint([]);
              }}
              isPlayingAudio={isPlayingAudio}
              audioCurrentTime={audioCurrentTime}
              audioPlaybackRate={audioPlaybackRate}
              isAudioMuted={isAudioMuted}
              onTogglePlayAudio={togglePlayAudio}
              onSkipAudio={handleSkipAudio}
              onTogglePlaybackRate={handleTogglePlaybackRate}
              onToggleMuteAudio={toggleMuteAudio}
              onWaveformSeek={handleWaveformSeek}
              isPlanning={isPlanning}
              planningMessage={planningMessage}
              planningError={planningError}
              onRetryPlanning={
                selectedFile && onTranscribeAndPlan
                  ? () => triggerTranscription(selectedFile)
                  : undefined
              }
              onClearPlanningError={onClearPlanningError}
              transcriptText={transcriptText}
              editableTranscript={editableTranscript}
              onEditableTranscriptChange={(text) => {
                setEditableTranscript(text);
                if (transcriptReplanError) setTranscriptReplanError(null);
              }}
              hasSceneBlueprint={sceneBlueprint.length > 0}
              isReplanningFromTranscript={isReplanningFromTranscript}
              transcriptSavedFeedback={transcriptSavedFeedback}
              transcriptReplanError={transcriptReplanError}
              onSaveEditedTranscript={handleSaveEditedTranscript}
              onApplyAndReplanTranscript={handleApplyAndReplanTranscript}
              formatSec={formatSec}
            />
          )}


          {/* ══════════════════════════════════════════════════════════════
              STEP 2: CREATOR STYLES (Minimal YouTube-Style Cards + Skip)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 lg:p-10 shadow-sm space-y-6">
                {/* Clean Minimal Header + Skip */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      Choose a Creator Style
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Applies font, background &amp; subtitle style (if captions are on). Everything else follows the standard workflow.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveCreatorBundleId(null);
                      setCurrentStep(3);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    <span>Skip</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                {/* Clean Scalable Creator Style Grid (Ready for 20+ Creators) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {CREATOR_STYLE_BUNDLES.map((bundle) => {
                    const isSelected = activeCreatorBundleId === bundle.id;
                    const bgSwatch =
                      bundle.backgroundTheme === "sara-royal-indigo"
                        ? "#3F2CC9"
                        : bundle.backgroundTheme === "solid-cream"
                          ? "#FAF6F2"
                          : "#0F172A";
                    return (
                      <div
                        key={bundle.id}
                        className={`rounded-2xl border-2 p-5 transition-all flex flex-col justify-between gap-4 ${
                          isSelected
                            ? "border-orange-500 bg-orange-50/25 shadow-md ring-2 ring-orange-500/20"
                            : "border-slate-200 bg-white hover:border-slate-300 shadow-xs"
                        }`}
                      >
                        {/* Creator Header */}
                        <div className="flex items-center gap-3.5">
                          <img
                            src={bundle.avatarUrl}
                            alt={bundle.name}
                            className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0 bg-slate-100"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base font-black text-slate-900 truncate">
                              {bundle.name}
                            </h3>
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mt-0.5">
                              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="#FF0000" aria-hidden="true">
                                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                              </svg>
                              <span className="truncate">{bundle.inspiredBy}</span>
                            </div>
                          </div>
                        </div>

                        {/* Compact Style Summary (Font + Canvas + Subtitle) */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700"
                            style={{ fontFamily: bundle.fontFamily }}
                          >
                            <Type size={11} className="text-slate-500" />
                            <span>{bundle.fontFamily}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
                            <span
                              className="h-3 w-3 rounded-full border border-slate-300 shrink-0"
                              style={{ backgroundColor: bgSwatch }}
                            />
                            <span className="capitalize">{bundle.backgroundTheme.replace(/-/g, " ")}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 capitalize">
                            {bundle.subtitleStyle.replace(/-/g, " ")}
                          </span>
                        </div>

                        {/* Use This Template CTA -> Jumps directly to Edit & Download */}
                        <button
                          type="button"
                          onClick={() => applyCreatorBundle(bundle, true)}
                          className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-black transition cursor-pointer shadow-sm shadow-orange-600/20"
                        >
                          Use This Template
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 3: MUSIC (Direct Tracks First & Sleek Controls)
              ══════════════════════════════════════════════════════════════ */}
          {/* ══════════════════════════════════════════════════════════════
              STEP 3: MUSIC (Shared BackgroundMusic)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <BackgroundMusic
                enabled={isBgmActive}
                onEnabledChange={(enabled) => {
                  setIsBgmActive(enabled);
                  onBgmEnabledChange?.(enabled);
                }}
                sourceMode={bgmSourceMode}
                onSourceModeChange={setBgmSourceMode}
                selectedTrackId={selectedBgmTrack}
                onSelectTrack={(trackId, url) => {
                  setSelectedBgmTrack(trackId);
                  onBgmTrackSelect?.(trackId, url);
                }}
                volume={activeBgmVolume}
                onVolumeChange={(val) => {
                  setActiveBgmVolume(val);
                  onBgmVolumeChange?.(val / 100);
                }}
                customUrl={customBgmUrl}
                customName={customBgmName}
                onCustomUpload={(file) => {
                  const url = URL.createObjectURL(file);
                  setCustomBgmUrl(url);
                  setCustomBgmName(file.name);
                  setCustomBgmFile(file);
                  setBgmSourceMode("custom");
                  setIsBgmActive(true);
                  onBgmEnabledChange?.(true);
                }}
                onClearCustom={() => {
                  setCustomBgmUrl("");
                  setCustomBgmName("");
                  setCustomBgmFile(null);
                }}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 4: DYNAMIC AUDIO DUCKING (Shared AudioDucking)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <AudioDucking
                autoDucking={autoDucking}
                onAutoDuckingChange={setAutoDucking}
                duckingStrength={duckingStrength}
                onDuckingStrengthChange={setDuckingStrength}
                isBgmActive={isBgmActive}
                onGoToMusic={() => setCurrentStep(3)}
                selectedBgmTrack={selectedBgmTrack}
                bgmSourceMode={bgmSourceMode}
                customBgmUrl={customBgmUrl}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 5: SOUND EFFECTS (Shared SoundEffects)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 5 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <SoundEffects
                enabled={Boolean(facelessEnableSfx)}
                onToggle={(val) => onEnableSfxChange?.(val)}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 6: CAPTIONS (Shared VideoCaptionStylePicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 6 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <VideoCaptionStylePicker
                captionsEnabled={isCaptionsEnabled}
                onCaptionsEnabledChange={(enabled) => {
                  setIsCaptionsEnabled(enabled);
                  onShowCaptionsChange?.(enabled);
                }}
                subtitleStyle={subtitleStyle}
                onSubtitleStyleChange={(id) => onSubtitleStyleChange?.(id)}
                captionPosition={captionPosition}
                onCaptionPositionChange={(pos) => onCaptionPositionChange?.(pos)}
                pacingStyle={facelessPacingStyle as "clean" | "cinematic" | "documentary" | "dynamic"}
                onPacingStyleChange={(pace) => onPacingStyleChange?.(pace)}
                aspectRatio="16:9"
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 7: FONTS (Shared VideoFontPicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 7 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <VideoFontPicker
                primaryFont={activeFont}
                onPrimaryFontChange={handleSelectPrimaryFont}
                accentFont={activeAccentFont}
                onAccentFontChange={setActiveAccentFont}
                aspectRatio="16:9"
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 8: BACKGROUND CANVAS (Shared VideoBackgroundColorPicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 8 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <VideoBackgroundColorPicker
                value={activeBackgroundTheme}
                onChange={(val) => {
                  setActiveBackgroundTheme(val);
                  onBackgroundThemeChange?.(val);
                }}
                texture={canvasTexture}
                onTextureChange={setCanvasTexture}
                aspectRatio="16:9"
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 9: VIDEO SCENES (Clean Storyboard & Visual Library)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 9 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 lg:p-10 shadow-sm space-y-6">
                {/* Clean Pictory-Style Header: Title on left, Count + Export CTA on right */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-start gap-3.5">
                    <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0 mt-0.5">
                      <Film size={22} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                          Edit Scenes &amp; Download
                        </h2>
                        {activeCreatorBundleId && (() => {
                          const bundle = CREATOR_STYLE_BUNDLES.find((b) => b.id === activeCreatorBundleId);
                          if (!bundle) return null;
                          return (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-bold text-orange-800">
                              <Sparkles size={11} className="text-orange-600" />
                              <span>{bundle.name} ({bundle.inspiredBy})</span>
                                <button
                                  type="button"
                                  onClick={() => setShowStep9QuickCustom((v) => !v)}
                                  className="underline text-orange-700 hover:text-orange-900 ml-1 cursor-pointer"
                                >
                                  {showStep9QuickCustom ? "Hide Options" : "Audio & Captions"}
                                </button>
                              </span>
                            );
                          })()}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {sceneBlueprint.length > 0
                          ? "Click any scene to jump the live preview, edit text or visuals, and export your 1080p MP4."
                          : "Upload your audio or video in Step 1 to generate your real storyboard and live preview."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center shrink-0">
                    {!showStep9QuickCustom && (
                      <button
                        type="button"
                        onClick={() => setShowStep9QuickCustom(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                      >
                        <Sliders size={12} />
                        <span>Audio &amp; Captions</span>
                      </button>
                    )}
                    <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200 font-mono">
                      {sceneBlueprint.length} {sceneBlueprint.length === 1 ? "Scene" : "Scenes"}
                      {sceneBlueprint.length > 0 ? ` • ${formatSec(totalSceneDurationSec)}` : ""}
                    </span>

                    {renderedVideoUrl ? (
                      <a
                        href={renderedVideoUrl}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition shadow-sm shadow-emerald-600/25"
                      >
                        <CheckCircle2 size={14} />
                        <span>Download MP4</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowPreRenderModal(true)}
                        disabled={isGenerating || !hasNarrationSource || sceneBlueprint.length === 0}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition shadow-sm shadow-orange-600/25 cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
                      >
                        <Sparkles size={14} />
                        <span>Render &amp; Download MP4</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Optional Audio & Captions Customisation Panel (Music, Ducking, SFX, Captions + Skip) */}
                {showStep9QuickCustom && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-slate-900">
                          Optional Audio &amp; Captions Customisation
                        </h3>
                        <p className="text-xs text-slate-500">
                          Fine-tune music, ducking, sound effects, and captions before exporting — or skip directly to your scenes.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowStep9QuickCustom(false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                      >
                        <span>Skip &amp; Continue</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {/* 1. Background Music */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Music size={13} className="text-orange-600" />
                            <span>Background Music</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={isBgmActive}
                            onChange={(e) => {
                              setIsBgmActive(e.target.checked);
                              onBgmEnabledChange?.(e.target.checked);
                            }}
                            className="accent-orange-600 cursor-pointer"
                          />
                        </div>
                        <select
                          value={selectedBgmTrack}
                          disabled={!isBgmActive}
                          onChange={(e) => {
                            const id = e.target.value;
                            setSelectedBgmTrack(id);
                            const found = AWS_BGM_TRACKS.find((t) => t.id === id);
                            if (found) onBgmTrackSelect?.(found.id, getBgmTrackAudioUrl(found));
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
                        >
                          {AWS_BGM_TRACKS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(3)}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          Open full music library →
                        </button>
                      </div>

                      {/* 2. Audio Ducking */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Volume2 size={13} className="text-orange-600" />
                            <span>Audio Ducking</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={autoDucking}
                            onChange={(e) => setAutoDucking(e.target.checked)}
                            className="accent-orange-600 cursor-pointer"
                          />
                        </div>
                        <select
                          value={duckingStrength}
                          disabled={!autoDucking}
                          onChange={(e) => setDuckingStrength(e.target.value as "gentle" | "balanced" | "podcast")}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
                        >
                          <option value="gentle">Gentle (-8 dB)</option>
                          <option value="balanced">Balanced (-14 dB)</option>
                          <option value="podcast">Podcast (-20 dB)</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(4)}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          Audio ducking settings →
                        </button>
                      </div>

                      {/* 3. Sound Effects */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Zap size={13} className="text-orange-600" />
                            <span>Sound Effects</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={facelessEnableSfx}
                            onChange={(e) => onEnableSfxChange?.(e.target.checked)}
                            className="accent-orange-600 cursor-pointer"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          {facelessEnableSfx
                            ? "Whoosh, pop & ding impacts synced to scene transitions."
                            : "Sound effects muted for clean narration only."}
                        </p>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(5)}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          Sound effects settings →
                        </button>
                      </div>

                      {/* 4. Caption Customisation */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Type size={13} className="text-orange-600" />
                            <span>Captions</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={isCaptionsEnabled}
                            onChange={(e) => {
                              setIsCaptionsEnabled(e.target.checked);
                              onShowCaptionsChange?.(e.target.checked);
                            }}
                            className="accent-orange-600 cursor-pointer"
                          />
                        </div>
                        <select
                          value={subtitleStyle}
                          disabled={!isCaptionsEnabled}
                          onChange={(e) => onSubtitleStyleChange?.(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
                        >
                          {ALL_VIDEO_CAPTION_STYLES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(6)}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          All caption styles →
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Main Storyboard + Live Preview Area (Shared VideoScenes) */}
                <VideoScenes
                  compositionComponent={FacelessLongVideoTemplate as any}
                  inputProps={step8PreviewInputProps}
                  durationInFrames={Math.max(150, Math.ceil(totalSceneDurationSec * 30))}
                  compositionWidth={1920}
                  compositionHeight={1080}
                  fps={30}
                  playerRef={step8PlayerRef}
                  currentFrame={step8CurrentFrame}
                  sceneBlueprint={sceneBlueprint}
                  brollUrls={brollUrls}
                  totalDurationSec={totalSceneDurationSec}
                  selectedSceneNum={selectedSceneForAssetSwap}
                  replanningSceneIndex={replanningSceneIndex}
                  isPlanning={isPlanning}
                  planningMessage={planningMessage}
                  hasSelectedFile={Boolean(selectedFile)}
                  transitionStyle={sceneTransitionStyle}
                  onTransitionStyleChange={(style) =>
                    setSceneTransitionStyle(style as "hard-cut" | "crossfade" | "slide-push" | "zoom-whip")
                  }
                  onSelectAndSeekScene={handleSelectAndSeekScene}
                  onReplanScene={handleReplanSingleScene}
                  onEditScene={handleOpenEditModal}
                  onUploadSceneImage={(sceneNum) => {
                    setUploadTargetSceneNum(sceneNum);
                    sceneImageInputRef.current?.click();
                  }}
                  onRemoveSceneAsset={handleRemoveAssetFromScene}
                  onTriggerPlanning={selectedFile ? () => triggerTranscription(selectedFile) : undefined}
                  onGoToUploadStep={() => setCurrentStep(1)}
                  formatSec={formatSec}
                />

                {/* Hidden Scene Image Input */}
                <input
                  ref={sceneImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSceneCustomImageUpload}
                  className="hidden"
                />
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ── MODAL: Pre-Render Confirmation (Audit Recommendation 6) ── */}
      {showPreRenderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-orange-100 border border-orange-200 text-orange-600 flex items-center justify-center">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Ready to Create Your Video?</h3>
                  <p className="text-xs text-slate-500">Full HD Widescreen (16:9)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPreRenderModal(false)}
                className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 transition"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                <span className="font-bold text-slate-500">Topic:</span>
                <span className="font-black text-slate-900 max-w-[200px] truncate">
                  {topicTitle || "Faceless Video"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                <span className="font-bold text-slate-500">Duration:</span>
                <span className="font-mono font-black text-slate-900">
                  {formatSec(audioDurationSec)} ({Math.max(1, sceneBlueprint.length)} Scenes)
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                <span className="font-bold text-slate-500">Quality:</span>
                <span className="font-bold text-slate-700">1080p Full HD • Studio Audio Mastering</span>
              </div>
              <div className="flex items-center justify-between py-1 pt-2 text-sm">
                <span className="font-black text-slate-900">Credits Required:</span>
                <span className="font-mono font-black text-orange-600 bg-orange-100/80 px-2.5 py-0.5 rounded-lg border border-orange-200">
                  {calculatedCredits} Credit{calculatedCredits > 1 ? "s" : ""}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPreRenderModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Back to Scenes
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPreRenderModal(false);
                  handleTriggerGenerate();
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black shadow-md shadow-orange-500/25 active:scale-95 cursor-pointer"
              >
                Create Video ({calculatedCredits} Cr)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: Edit Scene Text ── */}
      {editSceneIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-orange-100 border border-orange-200 text-orange-600 flex items-center justify-center">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Edit Scene #{editSceneIndex + 1}</h3>
                  <p className="text-xs text-slate-500">Update headline and takeaway text</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditSceneIndex(null)}
                className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Layout Style</label>
                <select
                  value={editLayoutInput}
                  onChange={(e) => setEditLayoutInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500 bg-white"
                >
                  <option value="card_concept">Standard Card</option>
                  <option value="stat_card">Big Stat</option>
                  <option value="comparison">Comparison (Side-by-Side)</option>
                  <option value="checklist">Checklist</option>
                  <option value="quote">Quote</option>
                  <option value="chapter_title">Chapter Title</option>
                  <option value="horizontal_process">Step-by-Step Process</option>
                  <option value="workflow">Workflow</option>
                  <option value="before_after_transformation">Before &amp; After</option>
                  <option value="curved_roadmap">Roadmap</option>
                  <option value="scorecard_dashboard">KPI Scorecard</option>
                  <option value="rough_notation">RoughNotation Highlight</option>
                  <option value="lottie_motion">Lottie Motion Card</option>
                  <option value="code_diff">Animated Code Diff</option>
                  <option value="three_globe">3D Spinning Globe</option>
                  <option value="map_flyover">Map Route Flyover</option>
                  <option value="kinetic_kit">Kinetic Kit Takeaway</option>
                  <option value="table_of_contents">Agenda / Contents</option>
                  <option value="mission_vision">Two Pillars</option>
                  <option value="circular_org_chart">Radial Diagram</option>
                  <option value="horizontal_shelves">Tiered Shelves</option>
                  <option value="medical_infographic">Monitor / Chart</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Headline Text (2-5 words)</label>
                <input
                  type="text"
                  value={editHeadlineInput}
                  onChange={(e) => setEditHeadlineInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Supporting Takeaway Text</label>
                <textarea
                  rows={3}
                  value={editTakeawayInput}
                  onChange={(e) => setEditTakeawayInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>

              {/* Sticker / Arrow Callout Toggles */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">Highlight Arrow Callout</p>
                    <p className="text-[11px] text-slate-500">Draw an animated arrow pointing to key stats or comparisons</p>
                  </div>
                  <ModernToggleSwitch
                    checked={editHighlightArrowInput}
                    onChange={setEditHighlightArrowInput}
                    activeColor="orange"
                    size="sm"
                  />
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                  <label className="block text-xs font-bold text-slate-800">Reaction / Concept Sticker</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "none", label: "None" },
                      { id: "lightbulb", label: "💡 Insight" },
                      { id: "rocket", label: "🚀 Growth" },
                      { id: "check", label: "✅ Verified" },
                      { id: "trending", label: "📈 Trend" },
                      { id: "warning", label: "⚠️ Caution" },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setEditConceptStickerInput(st.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                          editConceptStickerInput === st.id
                            ? "border-orange-500 bg-orange-50 text-orange-700"
                            : "border-slate-200 bg-white text-slate-600 hover:border-orange-300"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditSceneIndex(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSceneEdits}
                className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black shadow-sm shadow-orange-500/20 active:scale-95 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── ROW 3: Sticky Bottom Action Bar ── */}
      <div className="shrink-0 border-t border-slate-200/90 bg-white/95 backdrop-blur-xl px-3 sm:px-8 lg:px-12 py-2.5 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 shadow-lg">
        {/* Left Side: Back button + Step info */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {currentStep > 0 && (
            <button
              type="button"
              onClick={() => setCurrentStep((currentStep - 1))}
              className="px-3 sm:px-3.5 py-2 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer shrink-0"
            >
              Back
            </button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-slate-700 bg-slate-100/90 px-2.5 sm:px-3.5 py-1.5 rounded-full border border-slate-200/80 shrink-0 font-mono">
            {currentStep === 0 ? (
              <span>
                <span className="hidden sm:inline">Overview Roadmap • </span>~60s Total
              </span>
            ) : (
              <span>{`Step ${currentStep}/${FACELESS_STEPS.length - 1} • ${calculatedCredits} Cr`}</span>
            )}
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 max-w-[220px] truncate border-l border-slate-200 pl-3">
            <span className="font-semibold text-slate-400">Topic:</span>
            <span className="font-bold text-slate-800 truncate">{topicTitle || "Faceless Video"}</span>
          </div>
        </div>

        {/* Right Side: Next or Generate */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {currentStep < FACELESS_STEPS[FACELESS_STEPS.length - 1].step ? (
            <button
              type="button"
              onClick={() => setCurrentStep((currentStep + 1))}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-[10px] bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black transition-all cursor-pointer shadow-md shadow-orange-500/25 active:scale-95 group max-w-[210px] sm:max-w-none"
            >
              <span className="truncate">{currentStep === 0 ? "Start Creating Video" : `Next: ${FACELESS_STEPS.find(s => s.step === currentStep + 1)?.title ?? "Next"}`}</span>
              <ArrowRight size={14} className="shrink-0 group-hover:translate-x-1 transition-transform duration-200" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowPreRenderModal(true)}
              disabled={isGenerating || !hasNarrationSource}
              className="inline-flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black transition-all cursor-pointer shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:pointer-events-none group"
            >
              <Sparkles size={14} className="group-hover:rotate-12 transition-transform duration-300" />
              <span>Create Faceless Video</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform duration-200" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

