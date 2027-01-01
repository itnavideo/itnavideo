"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import gsap from "gsap";
import { supabase } from "@/lib/supabase/client";
import { trackEvent } from "@/components/analytics/PostHogProvider";
import { VideoBackgroundColorPicker } from "@/components/studio/VideoBackgroundColorPicker";
import {
  BackgroundMusic,
  AWS_BGM_TRACKS,
  getBgmTrackAudioUrl,
} from "@/components/studio/BackgroundMusic";
import { AudioDucking } from "@/components/studio/AudioDucking";
import {
  VideoCaptionStylePicker,
  ALL_VIDEO_CAPTION_STYLES,
} from "@/components/studio/VideoCaptionStylePicker";
import { VideoFontPicker } from "@/components/studio/VideoFontPicker";
import { VideoScenes, type SceneTransitionStyle } from "@/components/studio/videoscenes";
import { TasteReferenceBoard } from "@/components/studio/TasteReferenceBoard";
import { FrameByFramePreviewPanel } from "@/components/studio/FrameByFramePreviewPanel";
import {
  BrandMotionPresetsPanel,
  type BrandColorLockConfig,
} from "@/components/studio/BrandMotionPresetsPanel";
import {
  autoFixFacelessScenes,
  runFacelessPreflightCheck,
} from "@/services/ai/preRenderPreflightCheck";
import type { BrandMotionPreset } from "@/lib/brandMotionPresets";
import {
  loadSavedBrollLibrary,
  removeBrollClipFromLibrary,
  saveBrollClipToLibrary,
  type SavedBrollItem,
} from "@/lib/brollLibrary";
import { VideoNarrationInput } from "@/components/studio/VideoNarrationInput";
import {
  AssetUsageSelector,
  type AssetUsageMode,
  toBackendAssetMode,
  fromBackendAssetMode,
  allowsCustomUploads,
} from "@/components/dashboard/shared/AssetUsageSelector";
import type { CanvasTexture } from "@/video-components/backgrounds/backgroundColors";
import {
  Loader2,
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
import { StudioStepsBar as StudioStepper } from "@/components/dashboard";
import { FacelessStoryboardTimeline } from "@/components/dashboard/FacelessStoryboardTimeline";
import { MAX_FACELESS_VIDEO_SECONDS } from "@/VideoTypes/constants";
import { FacelessLongVideoTemplate, type FacelessLongVideoProps } from "@/VideoTypes/FACELESS_LONG_VIDEO/VideoBuilder";
import { VideoEditor } from "@/components/editor/VideoEditor";
import { splitCaptionChunksToShortPills } from "@/video-components/captions/videocaptions";
import { THIRTY_TWO_CAPTION_STYLES } from "@/video-components/captions/captionStyles";
import {
  ThreeDClapperboardIcon,
} from "@/components/studio/ThreeDimensionalIcons";
import {
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from "@/components/studio/CaptionPreviewWords";
import { MASTER_THEMES, type VideoVisualTheme } from "@/services/design/visualDesignSystem";
import { buildFacelessCreativeAssetsPlan } from "@/services/ai/visualLibraryBridge";

export const FACELESS_STEPS = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Upload", desc: "Audio & Script" },
  { step: 2, title: "Audio & Music", desc: "BGM & Auto-Ducking" },
  { step: 3, title: "Captions", desc: "Kinetic Presets" },
  { step: 4, title: "Fonts", desc: "Typography & Accent" },
  { step: 5, title: "Canvas", desc: "Backdrop Tone" },
  { step: 6, title: "Edit & Download", desc: "Preview & Export" },
] as const;

import {
  POPULAR_STUDIO_FONTS,
  POPULAR_ACCENT_FONTS,
  type StudioFontOption,
} from "@/video-components/fonts/fontCatalog";

export { POPULAR_STUDIO_FONTS, POPULAR_ACCENT_FONTS, type StudioFontOption };

import {
  GITHUB_REMOTION_CAPTION_STYLES,
} from "@/video-components/16x9/catalogs/facelessVideoCatalog";

import {
  ModernToggleSwitch,
  type ModernToggleSwitchProps,
} from "@/components/studio/ModernToggleSwitch";
export { ModernToggleSwitch, type ModernToggleSwitchProps };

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

  userId?: string;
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

  creatorStyle?: string;
  onCreatorStyleChange?: (id: string | null) => void;

  fontFamily?: string;
  onFontFamilyChange?: (font: string) => void;
  accentFont?: string;
  onAccentFontChange?: (font: string) => void;
  remainingCredits?: number;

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
  onUploadCustomImages?: (files: File[]) => Promise<string[]>;

  onTranscribeAndPlan?: (
    audioFile: File,
    brandNamesHint?: string,
    durationSecondsHint?: number,
    creatorStyleOverride?: string,
    signal?: AbortSignal
  ) => Promise<{
    transcript: string;
    segments: Array<{ start: number; end: number; text: string }>;
    words?: Array<{ word: string; start: number; end: number }>;
    sceneBlueprint: any[];
    brollUrls: Record<number, string>;
    sfxEvents?: any[];
    durationSeconds: number;
    warnings?: string[];
    uploadedAssets?: any[];
    availableAssetsPool?: any[];
    mediaKey?: string;
    audioUrl?: string;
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
  restoredDraft?: {
    step?: number;
    sceneBlueprint?: any[];
    brollUrls?: Record<number, string>;
    transcriptText?: string;
    transcriptSegments?: any[];
    originalWords?: any[];
    audioDurationSec?: number;
    audioUrl?: string;
    mediaKey?: string;
  } | null;
  onDraftChange?: (snapshot: {
    step: number;
    sceneBlueprint: any[];
    brollUrls: Record<number, string>;
    transcriptText: string;
    transcriptSegments: any[];
    originalWords: any[];
    audioDurationSec: number;
    audioUrl?: string;
    mediaKey?: string;
  }) => void;
  draftPrompt?: {
    title?: string;
    savedAtLabel?: string;
    onResume: () => void;
    onDiscard: () => void;
  } | null;
  workforceBar?: React.ReactNode;
}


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
  facelessBgmMood = "none",
  onBgmMoodChange,
  userId = "",
  selectedBgmTrackId = "none",
  onBgmTrackSelect,
  facelessBgmVolume = 0.12,
  onBgmVolumeChange,
  facelessPacingStyle = "cinematic",
  onPacingStyleChange,
  facelessEnableSfx = true,
  onEnableSfxChange,
  visualTheme = "modern-saas",
  onVisualThemeChange,
  creatorStyle,
  onCreatorStyleChange,
  fontFamily,
  onFontFamilyChange,
  accentFont = "Caveat",
  onAccentFontChange,
  remainingCredits,
  bgmEnabled = false,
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
  onUploadCustomImages,
  onTranscribeAndPlan,
  isPlanning = false,
  planningMessage = "",
  planningError = null,
  onClearPlanningError,
  onSceneBlueprintChange,
  initialSceneBlueprint,
  initialBrollUrls,
  removeAiWatermark = true,
  onRemoveAiWatermarkChange,
  restoredDraft,
  onDraftChange,
  draftPrompt,
  workforceBar,
}) => {
  const [sampleVideoMuted, setSampleVideoMuted] = useState<boolean>(true);
  const [bgmMoodTab, setBgmMoodTab] = useState<"all" | "calm" | "upbeat" | "cinematic">("all");
  const [playingBgmId, setPlayingBgmId] = useState<string | null>(null);
  const [isPreviewingWithVoice, setIsPreviewingWithVoice] = useState<boolean>(false);
  const bgmPreviewAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [disableCustomUploads, setDisableCustomUploads] = useState<boolean>(false);
  const assetUsageMode: AssetUsageMode = fromBackendAssetMode(assetSourceMode, disableCustomUploads);
  const [isAssetsDirty, setIsAssetsDirty] = useState(false);
  const handleAssetUsageModeChange = (nextMode: AssetUsageMode) => {
    setDisableCustomUploads(nextMode === "no-uploads");
    onAssetSourceModeChange?.(toBackendAssetMode(nextMode));
    if (nextMode === "no-uploads" || nextMode === "platform") {
      onUploadedImageFilesChange?.([]);
      setUploadedImageUrls([]);
      setSceneCustomImageFiles({});
    }
    if (sceneBlueprint.length > 0) {
      setIsAssetsDirty(true);
    }
  };
  const [currentStep, setCurrentStep] = useState<number>(selectedFile ? 1 : 0);
  const [audioSectionTab, setAudioSectionTab] = useState<"music" | "ducking">("music");

  const activeSteps = FACELESS_STEPS;

  useEffect(() => {
    if (selectedFile && currentStep === 0) {
      setCurrentStep(1);
    }
  }, [selectedFile]);

  useEffect(() => {
    const stepDef = activeSteps.find((s) => s.step === currentStep);
    trackEvent("studio_step_viewed", {
      mode: "facelessVideo",
      step: currentStep,
      title: stepDef?.title || `Step ${currentStep}`,
    });
  }, [currentStep]);

  useEffect(() => {
    if (selectedFile) {
      trackEvent("audio_selected", {
        mode: "facelessVideo",
        fileSizeMb: Number((selectedFile.size / (1024 * 1024)).toFixed(2)),
      });
    }
  }, [selectedFile]);

  // Transcribed state
  const [transcriptText, setTranscriptText] = useState("");
  const [editableTranscript, setEditableTranscript] = useState("");
  const [plannedTranscriptSnapshot, setPlannedTranscriptSnapshot] = useState("");
  const [isTranscriptDirty, setIsTranscriptDirty] = useState(false);
  const [showTranscriptionModal, setShowTranscriptionModal] = useState(false);
  const transcriptionInFlightRef = useRef(false);
  const transcribeAbortRef = useRef<AbortController | null>(null);
  const transcribeReqVersionRef = useRef(0);

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
      // Non-fatal if session lookup fails
    }
    return headers;
  };
  const [transcriptSavedFeedback, setTranscriptSavedFeedback] = useState(false);
  const [isReplanningFromTranscript, setIsReplanningFromTranscript] = useState(false);
  const [transcriptReplanError, setTranscriptReplanError] = useState<string | null>(null);
  const [localPlanningError, setLocalPlanningError] = useState<string | null>(null);
  const effectivePlanningError = planningError || localPlanningError;
  const handleClearPlanningError = () => {
    setLocalPlanningError(null);
    onClearPlanningError?.();
  };
  const [transcriptSegments, setTranscriptSegments] = useState<any[]>([]);
  const [audioPlaybackRate, setAudioPlaybackRate] = useState<1 | 1.5>(1);
  const [originalWords, setOriginalWords] = useState<any[]>([]);
  const [sceneBlueprint, setSceneBlueprint] = useState<any[]>(initialSceneBlueprint || []);
  const [uploadedImageUrls, setUploadedImageUrls] = useState<string[]>([]);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isPlayingSfxSample, setIsPlayingSfxSample] = useState(false);
  const sfxSampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const togglePlaySfxSample = () => {
    if (isPlayingSfxSample) {
      sfxSampleAudioRef.current?.pause();
      if (sfxSampleAudioRef.current) sfxSampleAudioRef.current.currentTime = 0;
      setIsPlayingSfxSample(false);
      return;
    }
    try {
      if (!sfxSampleAudioRef.current) {
        sfxSampleAudioRef.current = new Audio("/assets/sound-effects/alert-mmfx-button-sparkle-delay-08.mp3");
        sfxSampleAudioRef.current.onended = () => setIsPlayingSfxSample(false);
      }
      sfxSampleAudioRef.current.currentTime = 0;
      sfxSampleAudioRef.current.volume = 0.45;
      setIsPlayingSfxSample(true);
      sfxSampleAudioRef.current.play().catch(() => setIsPlayingSfxSample(false));
    } catch {
      setIsPlayingSfxSample(false);
    }
  };
  const [brollUrls, setBrollUrls] = useState<Record<number, string>>(initialBrollUrls || {});
  const [sfxEvents, setSfxEvents] = useState<any[]>([]);
  const [uploadedMediaKey, setUploadedMediaKey] = useState<string>("");
  const [editorLayerOverrides, setEditorLayerOverrides] = useState<{
    textLayers?: any[];
    imageLayers?: any[];
    mediaLayers?: any[];
  }>({});
  const createdBlobUrlsRef = useRef<Set<string>>(new Set());

  const createTrackedBlobUrl = (file: File, previousUrl?: string): string => {
    if (previousUrl && previousUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previousUrl);
      createdBlobUrlsRef.current.delete(previousUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    createdBlobUrlsRef.current.add(nextUrl);
    return nextUrl;
  };

  useEffect(() => {
    return () => {
      createdBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      createdBlobUrlsRef.current.clear();
    };
  }, []);

  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string>("");

  useEffect(() => {
    if (!audioPreviewUrl && sceneBlueprint.length === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [audioPreviewUrl, sceneBlueprint.length]);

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

  const lastRestoredDraftRef = useRef<any>(null);
  useEffect(() => {
    if (!restoredDraft || lastRestoredDraftRef.current === restoredDraft) return;
    lastRestoredDraftRef.current = restoredDraft;
    if (Array.isArray(restoredDraft.sceneBlueprint) && restoredDraft.sceneBlueprint.length > 0) {
      setSceneBlueprint(restoredDraft.sceneBlueprint);
      onSceneBlueprintChange?.(restoredDraft.sceneBlueprint);
    }
    if (restoredDraft.brollUrls && Object.keys(restoredDraft.brollUrls).length > 0) {
      setBrollUrls(restoredDraft.brollUrls);
    }
    if (typeof restoredDraft.transcriptText === "string" && restoredDraft.transcriptText) {
      setTranscriptText(restoredDraft.transcriptText);
      setEditableTranscript(restoredDraft.transcriptText);
      if (Array.isArray(restoredDraft.sceneBlueprint) && restoredDraft.sceneBlueprint.length > 0) {
        setPlannedTranscriptSnapshot(restoredDraft.transcriptText.trim());
        setIsTranscriptDirty(false);
      }
    }
    if (Array.isArray(restoredDraft.transcriptSegments) && restoredDraft.transcriptSegments.length > 0) {
      setTranscriptSegments(restoredDraft.transcriptSegments);
    }
    if (Array.isArray(restoredDraft.originalWords) && restoredDraft.originalWords.length > 0) {
      setOriginalWords(restoredDraft.originalWords);
    }
    if (typeof restoredDraft.audioDurationSec === "number" && restoredDraft.audioDurationSec > 0) {
      setAudioDurationSec(restoredDraft.audioDurationSec);
    }
    if (typeof restoredDraft.audioUrl === "string" && restoredDraft.audioUrl && !restoredDraft.audioUrl.startsWith("blob:")) {
      setAudioPreviewUrl(restoredDraft.audioUrl);
    }
    if (typeof restoredDraft.mediaKey === "string" && restoredDraft.mediaKey) {
      setUploadedMediaKey(restoredDraft.mediaKey);
    }
    const rawStep =
      typeof restoredDraft.step === "number" && restoredDraft.step > 0
        ? restoredDraft.step
        : Array.isArray(restoredDraft.sceneBlueprint) && restoredDraft.sceneBlueprint.length > 0
          ? 2
          : 1;
    const targetStep = Math.min(FACELESS_STEPS[FACELESS_STEPS.length - 1].step, rawStep);
    setCurrentStep(targetStep);
  }, [restoredDraft, onSceneBlueprintChange]);

  useEffect(() => {
    if (!onDraftChange) return;
    const hasProgress =
      sceneBlueprint.length > 0 ||
      Boolean(transcriptText) ||
      Boolean(uploadedMediaKey) ||
      currentStep > 0;
    if (!hasProgress) return;
    onDraftChange({
      step: currentStep,
      sceneBlueprint,
      brollUrls,
      transcriptText,
      transcriptSegments,
      originalWords,
      audioDurationSec,
      audioUrl: audioPreviewUrl && !audioPreviewUrl.startsWith("blob:") ? audioPreviewUrl : undefined,
      mediaKey: uploadedMediaKey || undefined,
    });
  }, [
    onDraftChange,
    currentStep,
    sceneBlueprint,
    brollUrls,
    transcriptText,
    transcriptSegments,
    originalWords,
    audioDurationSec,
    audioPreviewUrl,
    uploadedMediaKey,
  ]);

  // Waveform Audio Player
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const normalizeBgmTrackId = (rawId?: string): string => {
    const clean = String(rawId || "").trim();
    if (!clean || clean === "none") return "none";
    if (clean === "custom") return "custom";
    return "none";
  };

  // Background Music State (Default 12%)
  const clampNormalizedVolume = (v: unknown, fallback = 0.12): number => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(1, n > 1 ? n / 100 : n));
  };
  const [normalizedBgmVolume, setNormalizedBgmVolume] = useState<number>(() =>
    clampNormalizedVolume(facelessBgmVolume, 0.12)
  );
  useEffect(() => {
    if (typeof facelessBgmVolume === "number" && Number.isFinite(facelessBgmVolume)) {
      setNormalizedBgmVolume(clampNormalizedVolume(facelessBgmVolume, 0.12));
    }
  }, [facelessBgmVolume]);
  const [selectedBgmTrack, setSelectedBgmTrack] = useState<string>(
    normalizeBgmTrackId(selectedBgmTrackId)
  );
  const [activeVisualTheme, setActiveVisualTheme] = useState<string>(visualTheme || "modern-saas");
  const [activeFont, setActiveFont] = useState<string>(fontFamily || "Montserrat");
  const [activeAccentFont, setActiveAccentFont] = useState<string>(accentFont || "Caveat");
  useEffect(() => {
    if (accentFont) setActiveAccentFont(accentFont);
  }, [accentFont]);
  const handleSelectPrimaryFont = (fontId: string) => {
    setActiveFont(fontId);
    onFontFamilyChange?.(fontId);
  };
  const handleSelectAccentFont = (fontId: string) => {
    setActiveAccentFont(fontId);
    onAccentFontChange?.(fontId);
  };
  const [isBgmActive, setIsBgmActive] = useState<boolean>(bgmEnabled ?? false);
  const [bgmSourceMode, setBgmSourceMode] = useState<"library" | "custom">("custom");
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
  const [editEdgeStyleInput, setEditEdgeStyleInput] = useState<"soft" | "elevated" | "bevel-3d">("soft");
  const [editLightingInput, setEditLightingInput] = useState<"clean" | "studio-rim" | "warm-glow">("clean");
  const [storyboardApproved, setStoryboardApproved] = useState<boolean>(false);
  const [sceneTransitionStyle, setSceneTransitionStyle] = useState<SceneTransitionStyle>("crossfade");
  const [motionBlurShutterAngle, setMotionBlurShutterAngle] = useState<number>(180);
  const [renderQualityMode, setRenderQualityMode] = useState<"draft" | "final">("final");
  const [brandColorLock, setBrandColorLock] = useState<BrandColorLockConfig>({
    enabled: false,
    primaryBgHex: "#FAF6F2",
    secondarySurfaceHex: "#FFFFFF",
    accentHex: "#EA580C",
  });
  const [showStep9QuickCustom, setShowStep9QuickCustom] = useState<boolean>(false);

  // Caption & Audio Ducking State (declared before previewCreativeAssetsPlan & hooks to avoid TDZ ReferenceError)
  const [autoDucking, setAutoDucking] = useState<boolean>(true);
  const [duckingStrength, setDuckingStrength] = useState<"gentle" | "balanced" | "podcast">("balanced");
  const [isCaptionsEnabled, setIsCaptionsEnabled] = useState<boolean>(showCaptions ?? true);

  useEffect(() => {
    setIsCaptionsEnabled(showCaptions ?? true);
  }, [showCaptions]);
  const [replanningSceneIndex, setReplanningSceneIndex] = useState<number | null>(null);
  const [sceneReplanError, setSceneReplanError] = useState<{ sceneIdx: number; message: string } | null>(null);
  const [showPreRenderModal, setShowPreRenderModal] = useState<boolean>(false);
  const [showFrameByFrameInspector, setShowFrameByFrameInspector] = useState<boolean>(false);
  const [pendingExportSnapshot, setPendingExportSnapshot] = useState<Record<string, any> | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = workspaceRef.current;
    if (!root) return;
    root.scrollTop = 0;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const ctx = gsap.context(() => {
      const panel = root.querySelector(".faceless-step-panel");
      if (panel) {
        gsap.fromTo(
          panel,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.28, ease: "power3.out", clearProps: "transform,opacity" }
        );
      }
      if (currentStep === 0) {
        const cards = root.querySelectorAll(".faceless-pipeline-card");
        if (cards.length > 0) {
          gsap.fromTo(
            cards,
            { opacity: 0, y: 16, scale: 0.985 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.34,
              stagger: 0.045,
              ease: "power3.out",
              clearProps: "transform,opacity",
            }
          );
        }
      }
    }, root);
    return () => ctx.revert();
  }, [currentStep]);
  // Unused legacy player ref removed (VideoEditor manages Step 7 playback)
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
    const segWords: Array<Array<{ word: string; start: number; end: number }>> = transcriptSegments.map(() => []);
    for (const w of originalWords || []) {
      const wMid = (Number(w.start) + Number(w.end)) / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < transcriptSegments.length; i++) {
        const s = transcriptSegments[i];
        if (wMid >= s.start && wMid <= s.end) {
          bestIdx = i;
          break;
        }
        const dist = wMid < s.start ? s.start - wMid : wMid - s.end;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      segWords[bestIdx].push(w);
    }
    const rawChunks = transcriptSegments.map((seg, idx) => ({
      text: seg.text,
      start: seg.start,
      end: seg.end,
      words: segWords[idx],
    }));
    return splitCaptionChunksToShortPills(rawChunks, { maxWords: 7, maxChars: 48, minDurationSec: 1.15 });
  }, [transcriptSegments, originalWords]);

  const resolvedMusicConfig = useMemo(() => {
    if (!isBgmActive) {
      return { enabled: false, source: "none" as const, trackId: "none", url: "", customFile: null as File | null, volume: 0 };
    }
    if (customBgmUrl) {
      return {
        enabled: true,
        source: "custom" as const,
        trackId: "custom",
        url: customBgmUrl,
        customFile: customBgmFile,
        volume: normalizedBgmVolume,
      };
    }
    return { enabled: false, source: "none" as const, trackId: "none", url: "", customFile: null as File | null, volume: 0 };
  }, [isBgmActive, customBgmUrl, customBgmFile, normalizedBgmVolume]);

  const activeBgmPreviewUrl = resolvedMusicConfig.url || undefined;

  const previewCreativeAssetsPlan = useMemo(
    () =>
      buildFacelessCreativeAssetsPlan(sceneBlueprint, brollUrls, {
        aspectRatio: "16:9",
        videoTitle: topicTitle || "Faceless Video",
        captionsEnabled: isCaptionsEnabled,
        headingFont: activeFont,
        bodyFont: activeFont,
        backgroundTheme: activeBackgroundTheme || backgroundTheme || "solid-white",
        visualTheme: activeVisualTheme,
        bgmMood: facelessBgmMood,
        autoAttachS3Images: true,
      }),
    [
      sceneBlueprint,
      brollUrls,
      topicTitle,
      isCaptionsEnabled,
      activeFont,
      activeBackgroundTheme,
      backgroundTheme,
      activeVisualTheme,
      facelessBgmMood,
    ]
  );

  const refreshVoiceoverUrl = useCallback(async (): Promise<string | null> => {
    const key = uploadedMediaKey?.trim();
    if (!key) return null;
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch("/api/media/presign", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ action: "read", key }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && typeof data.readUrl === "string" && data.readUrl) {
        setAudioPreviewUrl(data.readUrl);
        return data.readUrl;
      }
    } catch {
      // Ignore refresh failure; caller handles error banner
    }
    return null;
  }, [uploadedMediaKey]);

  // Proactively refresh expired presigned URLs when a draft with mediaKey is restored
  useEffect(() => {
    if (!uploadedMediaKey) return;
    if (!audioPreviewUrl || /X-Amz-Signature/i.test(audioPreviewUrl)) {
      void refreshVoiceoverUrl();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadedMediaKey]);

  const step8PreviewInputProps = useMemo(
    () => ({
      title: topicTitle || "Faceless Video",
      durationSeconds: totalSceneDurationSec,
      audioSrc: audioPreviewUrl || undefined,
      bgmEnabled: resolvedMusicConfig.enabled,
      musicUrl: activeBgmPreviewUrl,
      bgmUrl: activeBgmPreviewUrl,
      musicVolume: resolvedMusicConfig.volume,
      bgmVolume: resolvedMusicConfig.volume,
      autoDucking,
      duckingDb: duckingStrength === "gentle" ? -8 : duckingStrength === "podcast" ? -20 : -14,
      sceneBlueprint,
      brollUrls,
      creativeAssetsPlan: previewCreativeAssetsPlan,
      enableSfx: facelessEnableSfx,
      facelessEnableSfx,
      sfxEvents: facelessEnableSfx ? sfxEvents : [],
      captions: realPreviewCaptions,
      showCaptions: isCaptionsEnabled,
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
      motionBlurShutterAngle,
      renderQualityMode,
      brandColorLock: brandColorLock.enabled ? brandColorLock : undefined,
      visualTheme: activeVisualTheme,
      pacingStyle: facelessPacingStyle,
      aspectRatio: "16:9" as const,
      watermark: false,
      uploadedImageUrls,
    }),
    [
      topicTitle,
      totalSceneDurationSec,
      audioPreviewUrl,
      activeBgmPreviewUrl,
      isBgmActive,
      selectedBgmTrack,
      resolvedMusicConfig,
      autoDucking,
      duckingStrength,
      sceneBlueprint,
      brollUrls,
      uploadedImageUrls,
      previewCreativeAssetsPlan,
      facelessEnableSfx,
      sfxEvents,
      realPreviewCaptions,
      isCaptionsEnabled,
      subtitleStyle,
      captionAnimationStyle,
      captionPosition,
      activeFont,
      activeAccentFont,
      activeBackgroundTheme,
      canvasTexture,
      sceneTransitionStyle,
      motionBlurShutterAngle,
      renderQualityMode,
      brandColorLock,
      activeVisualTheme,
      facelessPacingStyle,
    ]
  );

  const handleSelectAndSeekScene = (sceneNum: number, _startSeconds: number) => {
    setSelectedSceneForAssetSwap(sceneNum);
  };

  // Scene B-roll / Custom Image Management State
  const [selectedSceneForAssetSwap, setSelectedSceneForAssetSwap] = useState<number | null>(null);
  const [savedBrollLibrary, setSavedBrollLibrary] = useState<SavedBrollItem[]>([]);
  const [brollSaveDraft, setBrollSaveDraft] = useState<{
    sceneNum: number;
    url: string;
    label: string;
    tagsText: string;
  } | null>(null);

  // Studio Speed Shortcuts (Step 6 Storyboard: J/Left Prev, L/Right Next, E Edit)
  useEffect(() => {
    if (currentStep !== 6 || sceneBlueprint.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (editSceneIndex !== null || showPreRenderModal || brollSaveDraft) return;

      if (e.key === "ArrowRight" || e.key.toLowerCase() === "l") {
        e.preventDefault();
        const curIdx = Math.max(
          0,
          sceneBlueprint.findIndex((s, i) => (s.sceneNumber || i + 1) === (selectedSceneForAssetSwap || 1))
        );
        const nextIdx = Math.min(sceneBlueprint.length - 1, curIdx + 1);
        const nextSc = sceneBlueprint[nextIdx];
        if (nextSc) {
          handleSelectAndSeekScene(nextSc.sceneNumber || nextIdx + 1, Number(nextSc.narrationSegment?.startSeconds ?? 0));
        }
      } else if (e.key === "ArrowLeft" || e.key.toLowerCase() === "j") {
        e.preventDefault();
        const curIdx = Math.max(
          0,
          sceneBlueprint.findIndex((s, i) => (s.sceneNumber || i + 1) === (selectedSceneForAssetSwap || 1))
        );
        const prevIdx = Math.max(0, curIdx - 1);
        const prevSc = sceneBlueprint[prevIdx];
        if (prevSc) {
          handleSelectAndSeekScene(prevSc.sceneNumber || prevIdx + 1, Number(prevSc.narrationSegment?.startSeconds ?? 0));
        }
      } else if (e.key.toLowerCase() === "e") {
        e.preventDefault();
        const curIdx = Math.max(
          0,
          sceneBlueprint.findIndex((s, i) => (s.sceneNumber || i + 1) === (selectedSceneForAssetSwap || 1))
        );
        handleOpenEditModal(curIdx);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentStep, sceneBlueprint, selectedSceneForAssetSwap, editSceneIndex, showPreRenderModal, brollSaveDraft]);

  // Global Escape key dismissal for open modals
  useEffect(() => {
    if (!showPreRenderModal && editSceneIndex === null && !brollSaveDraft && !showTranscriptionModal) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (brollSaveDraft) {
        setBrollSaveDraft(null);
      } else if (editSceneIndex !== null) {
        setEditSceneIndex(null);
      } else if (showPreRenderModal) {
        setShowPreRenderModal(false);
      } else if (showTranscriptionModal && !isPlanning) {
        setShowTranscriptionModal(false);
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [showPreRenderModal, editSceneIndex, brollSaveDraft, showTranscriptionModal, isPlanning]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSavedBrollLibrary(loadSavedBrollLibrary());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleOpenSaveBrollModal = (sceneNum: number, url: string, defaultLabel: string) => {
    setBrollSaveDraft({
      sceneNum,
      url,
      label: defaultLabel,
      tagsText: "",
    });
  };

  const handleConfirmSaveBroll = () => {
    if (!brollSaveDraft) return;
    const tags = brollSaveDraft.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const { items } = saveBrollClipToLibrary({
      url: brollSaveDraft.url,
      label: brollSaveDraft.label,
      tags,
      aspectRatio: "16:9",
    });
    setSavedBrollLibrary(items);
    setBrollSaveDraft(null);
  };

  const handleDeleteBrollFromLibrary = (id: string) => {
    setSavedBrollLibrary(removeBrollClipFromLibrary(id));
  };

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
    const prevSceneUrl = brollUrls[targetSceneNum];
    const localUrl = createTrackedBlobUrl(file, prevSceneUrl);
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
    setEditEdgeStyleInput(sc.visualPolish?.edgeStyle || "soft");
    setEditLightingInput(sc.visualPolish?.lightingMood || "clean");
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
            conceptSticker: editConceptStickerInput,
            visualPolish: {
              edgeStyle: editEdgeStyleInput,
              lightingMood: editLightingInput,
            },
            // Preserve authoritative transcription narrationSegment untouched
            narrationSegment: sc.narrationSegment,
            // Also keep legacy aliases for backward compatibility
            title: editHeadlineInput,
            headline: editHeadlineInput,
            keyTakeaway: editTakeawayInput,
          }
          : sc
      )
    );
    setEditSceneIndex(null);
    setStoryboardApproved(false);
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
    setSceneReplanError(null);
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch("/api/videos/plan-faceless-video", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          existingTranscript: narrationText,
          durationSeconds: durSec,
          existingSegments: [{ text: narrationText, start: startSec, end: startSec + durSec }],
          topicTitle: topicTitle.trim() || undefined,
          backgroundTheme: activeBackgroundTheme,
          fontFamily: activeFont,
          accentFont: activeAccentFont,
          assetMode: toBackendAssetMode(assetUsageMode),
          uploadedImageUrls: uploadedImageUrls.length > 0 ? uploadedImageUrls : undefined,
          useAutonomousWorkforce: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const replanned = data?.sceneBlueprint?.[0];
      if (!res.ok || !data?.ok || !replanned) {
        throw new Error(data?.error || `Failed to re-plan Scene ${sceneIdx + 1}. Please retry.`);
      }
      const sceneNum = targetScene.sceneNumber || sceneIdx + 1;
      const replannedImg = replanned.assetUrl || replanned.brollUrl || data?.brollUrls?.[1] || data?.brollUrls?.["1"];
      const shiftedTimings = replanned.elementTimings
        ? {
            ...replanned.elementTimings,
            ...(typeof replanned.elementTimings.statAppearSec === "number" &&
            startSec > 0 &&
            replanned.elementTimings.statAppearSec < startSec
              ? { statAppearSec: Math.round((replanned.elementTimings.statAppearSec + startSec) * 100) / 100 }
              : {}),
            ...(typeof replanned.elementTimings.comparisonRightAppearSec === "number" &&
            startSec > 0 &&
            replanned.elementTimings.comparisonRightAppearSec < startSec
              ? {
                  comparisonRightAppearSec:
                    Math.round((replanned.elementTimings.comparisonRightAppearSec + startSec) * 100) / 100,
                }
              : {}),
            ...(Array.isArray(replanned.elementTimings.listItemAppearSecs) && startSec > 0
              ? {
                  listItemAppearSecs: replanned.elementTimings.listItemAppearSecs.map((t: number) =>
                    t < startSec ? Math.round((t + startSec) * 100) / 100 : t
                  ),
                }
              : {}),
          }
        : undefined;
      setSceneBlueprint((prev) =>
        prev.map((sc, idx) =>
          idx === sceneIdx
            ? {
                ...replanned,
                sceneNumber: sceneNum,
                duration: targetScene.duration || replanned.duration,
                narrationSegment: targetScene.narrationSegment || replanned.narrationSegment,
                ...(shiftedTimings ? { elementTimings: shiftedTimings } : {}),
                ...(replannedImg ? { assetUrl: replannedImg, brollUrl: replannedImg } : {}),
              }
            : sc
        )
      );
      if (replannedImg) {
        setBrollUrls((prev) => ({ ...prev, [sceneNum]: replannedImg }));
      }
    } catch (err: any) {
      console.warn("[REPLAN_SINGLE_SCENE_ERROR]", err);
      setSceneReplanError({
        sceneIdx,
        message: err?.message || `Failed to re-plan Scene ${sceneIdx + 1}. Please retry.`,
      });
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
      setSelectedBgmTrack(normalizeBgmTrackId(selectedBgmTrackId));
    }
  }, [selectedBgmTrackId]);

  // On-demand Google Fonts loading: load only active fonts for preview, and load full picker fonts only on Step 4
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (currentStep !== 0 && currentStep !== 4 && currentStep !== 6) return;

    const targetFamilies =
      currentStep === 4
        ? [...new Set([...POPULAR_STUDIO_FONTS.map((f) => f.id), ...POPULAR_ACCENT_FONTS.map((f) => f.id)])]
        : [
            ...new Set(
              [activeFont, activeAccentFont]
                .map((f) => String(f || "").split(",")[0].trim().replace(/^['"]|['"]$/g, ""))
                .filter(Boolean)
            ),
          ];

    const cleanFamilies = targetFamilies.filter((name) => name && name !== "Georgia");
    if (cleanFamilies.length === 0) return;

    const linkId =
      currentStep === 4
        ? "itnavideo-studio-google-fonts-picker"
        : `itnavideo-studio-font-${cleanFamilies.join("-").toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
    if (document.getElementById(linkId)) return;

    const query = cleanFamilies
      .map((name) => `family=${encodeURIComponent(name)}:wght@400;500;600;700;800;900`)
      .join("&");
    const link = document.createElement("link");
    link.id = linkId;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
    document.head.appendChild(link);
  }, [currentStep, activeFont, activeAccentFont]);

  // User Uploaded Video Clips & Images
  const [userMediaClips, setUserMediaClips] = useState<Array<{ file: File; type: "video" | "image"; url: string }>>([]);

  const audioInputRef = useRef<HTMLInputElement>(null);
  const sceneImageInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetSceneNum, setUploadTargetSceneNum] = useState<number | null>(null);
  const [sceneCustomImageFiles, setSceneCustomImageFiles] = useState<Record<number, File>>({});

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

  const [originalAudioDurationSec, setOriginalAudioDurationSec] = useState<number>(0);
  const [wasAudioTrimmed, setWasAudioTrimmed] = useState<boolean>(false);

  const hasValidRestoredAudioUrl = Boolean(
    audioPreviewUrl &&
    !/^\s*blob:/i.test(audioPreviewUrl) &&
    (/^(https?:)?\/\//i.test(audioPreviewUrl) || audioPreviewUrl.startsWith("/"))
  );
  const hasNarrationSource = Boolean(
    selectedFile ||
    (uploadedMediaKey && uploadedMediaKey.trim()) ||
    hasValidRestoredAudioUrl
  );

  const MAX_NARRATION_FILE_BYTES = 250 * 1024 * 1024; // 250 MB

  const isValidMediaFile = (file: File, allowVideo: boolean) => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const audioExts = ["mp3", "wav", "m4a", "aac", "ogg", "flac", "webm"];
    if (file.type.startsWith("audio/") || audioExts.includes(ext)) return true;
    if (allowVideo && (file.type === "video/mp4" || ext === "mp4")) return true;
    return false;
  };

  const isCustomImagesMissing =
    assetUsageMode === "custom" && uploadedImageFiles.length === 0 && uploadedImageUrls.length === 0;

  const processNarrationFile = (file: File, durationHintSec?: number) => {
    if (isCustomImagesMissing) {
      setLocalPlanningError("Please add at least one image first, or choose another image option.");
      setShowTranscriptionModal(true);
      return;
    }
    if (!isValidMediaFile(file, false)) {
      setLocalPlanningError("Unsupported file format. Please upload MP3, WAV, M4A, AAC, OGG, FLAC, or WEBM.");
      setShowTranscriptionModal(true);
      return;
    }
    if (file.size <= 0) {
      setLocalPlanningError("The selected file is empty. Please choose a valid audio or MP4 file.");
      setShowTranscriptionModal(true);
      return;
    }
    if (file.size > MAX_NARRATION_FILE_BYTES) {
      setLocalPlanningError("File exceeds the 250 MB upload limit. Please upload a smaller audio/MP4 file.");
      setShowTranscriptionModal(true);
      return;
    }

    setLocalPlanningError(null);
    setWasAudioTrimmed(false);
    setOriginalAudioDurationSec(0);

    const probeUrl = URL.createObjectURL(file);
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const isVideoProbe = file.type.startsWith("video/") || ext === "mp4";
    const mediaEl = document.createElement(isVideoProbe ? "video" : "audio");
    mediaEl.preload = "metadata";
    mediaEl.src = probeUrl;

    let settled = false;
    const cleanupProbe = () => {
      clearTimeout(probeTimer);
      mediaEl.onloadedmetadata = null;
      mediaEl.onerror = null;
      try {
        mediaEl.removeAttribute("src");
        mediaEl.load?.();
      } catch {}
      URL.revokeObjectURL(probeUrl);
    };

    const failProbe = (msg: string) => {
      if (settled) return;
      settled = true;
      cleanupProbe();
      setLocalPlanningError(msg);
      setShowTranscriptionModal(true);
    };

    const probeTimer = setTimeout(() => {
      failProbe("Timed out reading media metadata. Please try another audio or MP4 file.");
    }, 8000);

    mediaEl.onloadedmetadata = async () => {
      if (settled) return;
      settled = true;
      let rawDuration = mediaEl.duration;
      cleanupProbe();

      // Chrome MediaRecorder webm files often report Infinity duration; decode buffer or use timer hint
      if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
        try {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            const arrBuf = await file.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arrBuf);
            if (Number.isFinite(decoded?.duration) && decoded.duration > 0) {
              rawDuration = decoded.duration;
            }
            ctx.close?.().catch(() => {});
          }
        } catch {
          // Fallback to timer hint below
        }
      }
      if ((!Number.isFinite(rawDuration) || rawDuration <= 0) && durationHintSec && durationHintSec > 0) {
        rawDuration = durationHintSec;
      }
      if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
        setLocalPlanningError("Unable to read this audio file. Please upload a valid audio file.");
        setShowTranscriptionModal(true);
        return;
      }
      if (rawDuration > MAX_FACELESS_VIDEO_SECONDS) {
        setLocalPlanningError("Audio must be 5 minutes (300 seconds) or shorter.");
        setShowTranscriptionModal(true);
        return;
      }

      const durSec = Math.max(1, Number(rawDuration.toFixed(3)));
      setOriginalAudioDurationSec(durSec);
      setAudioDurationSec(durSec);
      onSelectFile(file);
      const localUrl = createTrackedBlobUrl(file, audioPreviewUrl);
      setAudioPreviewUrl(localUrl);
      setCurrentStep(1);
      triggerTranscription(file, durSec);
    };

    mediaEl.onerror = () => {
      failProbe("Unable to read this audio file. Please upload a valid audio or MP4 file.");
    };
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
    const file = e.dataTransfer.files?.[0];
    if (file) processNarrationFile(file);
  };

  useEffect(() => {
    if (isPlanning) {
      setShowTranscriptionModal(true);
    }
  }, [isPlanning]);

  const handleLoadSampleAudio = async () => {
    if (isLoadingSample || isPlanning) return;
    if (isCustomImagesMissing) {
      setLocalPlanningError("Please add at least one image first, or choose another image option.");
      setShowTranscriptionModal(true);
      return;
    }
    setIsLoadingSample(true);
    try {
      const res = await fetch("/assets/reusable/testing1.mp3");
      if (!res.ok) throw new Error("Sample audio unavailable");
      const blob = await res.blob();
      const sampleFile = new File([blob], "faceless_sample.mp3", {
        type: "audio/mpeg",
      });
      processNarrationFile(sampleFile);
    } catch (err) {
      setLocalPlanningError(
        err instanceof Error ? err.message : "Could not load sample audio. Please upload your own file."
      );
      setShowTranscriptionModal(true);
    } finally {
      setIsLoadingSample(false);
    }
  };

  // Trigger transcription
  const triggerTranscription = (file: File, durationSecondsHint?: number) => {
    if (!onTranscribeAndPlan || isPlanning) return;
    transcribeAbortRef.current?.abort();
    const controller = new AbortController();
    transcribeAbortRef.current = controller;
    const reqVersion = ++transcribeReqVersionRef.current;

    transcriptionInFlightRef.current = true;
    setShowTranscriptionModal(true);
    setLocalPlanningError(null);
    onClearPlanningError?.();

    onTranscribeAndPlan(file, topicTitle, durationSecondsHint, undefined, controller.signal)
      .then((planRes) => {
        if (reqVersion !== transcribeReqVersionRef.current || controller.signal.aborted) return;
        if (!planRes) {
          setLocalPlanningError("Transcription did not return a plan. Please try again.");
          return;
        }
        const text = planRes.transcript || "";
        setTranscriptText(text);
        setEditableTranscript(text);
        setPlannedTranscriptSnapshot(text.trim());
        setIsTranscriptDirty(false);
        setIsAssetsDirty(false);
        setTranscriptSegments(planRes.segments || []);
        setOriginalWords(planRes.words || []);
        setSceneBlueprint(planRes.sceneBlueprint || []);
        onSceneBlueprintChange?.(planRes.sceneBlueprint || []);
        setBrollUrls(planRes.brollUrls || {});
        setSfxEvents(Array.isArray(planRes.sfxEvents) ? planRes.sfxEvents : []);
        if (Array.isArray((planRes as any).uploadedAssets)) {
          const urls = ((planRes as any).uploadedAssets as any[])
            .map((a) => (typeof a === "string" ? a : a?.url))
            .filter((u): u is string => typeof u === "string" && u.length > 0);
          setUploadedImageUrls(urls);
        }
        if (planRes.audioUrl) {
          setAudioPreviewUrl(planRes.audioUrl);
        }
        if (planRes.mediaKey) {
          setUploadedMediaKey(planRes.mediaKey);
        }
        if (planRes.wasTrimmed) {
          setWasAudioTrimmed(true);
        }
        if (planRes.originalDurationSeconds && planRes.originalDurationSeconds > 0) {
          setOriginalAudioDurationSec(planRes.originalDurationSeconds);
        }
        if (planRes.durationSeconds > 0) {
          setAudioDurationSec(Math.min(MAX_FACELESS_VIDEO_SECONDS, planRes.durationSeconds));
        }
        setShowTranscriptionModal(false);
      })
      .catch((err) => {
        if (reqVersion !== transcribeReqVersionRef.current || controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("[AUTO_TRANSCRIBE_ERROR]", err);
        setLocalPlanningError(
          err instanceof Error && err.message
            ? err.message
            : "Transcription failed. Please check your audio and try again."
        );
        setShowTranscriptionModal(true);
      })
      .finally(() => {
        if (reqVersion === transcribeReqVersionRef.current) {
          transcriptionInFlightRef.current = false;
        }
      });
  };

  const hasUnplannedTranscriptChanges =
    isTranscriptDirty ||
    (Boolean(plannedTranscriptSnapshot.trim()) &&
      (editableTranscript || transcriptText).trim() !== plannedTranscriptSnapshot.trim());

  // Save edited transcript (marks dirty until scenes are re-planned)
  const handleSaveEditedTranscript = () => {
    const cleanEdited = editableTranscript.trim();
    setTranscriptText(editableTranscript);
    setIsTranscriptDirty(cleanEdited !== plannedTranscriptSnapshot.trim());
    setTranscriptReplanError(null);
    setTranscriptSavedFeedback(true);
    setTimeout(() => setTranscriptSavedFeedback(false), 2500);
  };

  // Save edited transcript AND build/sync AI Scene JSON, then advance to the next stage only on success
  const handleApplyAndReplanTranscript = async () => {
    const cleanText = (editableTranscript || transcriptText).trim();
    if (isPlanning || isReplanningFromTranscript) return;
    if (!cleanText) {
      setTranscriptReplanError("Please complete audio transcription before continuing.");
      return;
    }

    const transcriptChanged =
      isTranscriptDirty ||
      cleanText !== plannedTranscriptSnapshot.trim() ||
      cleanText !== transcriptText.trim();
    setTranscriptText(cleanText);
    setEditableTranscript(cleanText);
    setTranscriptReplanError(null);

    const needsReplan = transcriptChanged || isAssetsDirty;
    if (sceneBlueprint.length > 0 && !needsReplan) {
      setIsTranscriptDirty(false);
      setIsAssetsDirty(false);
      setTranscriptSavedFeedback(true);
      setTimeout(() => setTranscriptSavedFeedback(false), 2000);
      setCurrentStep(2);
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
      let activeImageUrls = uploadedImageUrls;
      if (allowsCustomUploads(assetUsageMode) && uploadedImageFiles.length > 0 && onUploadCustomImages) {
        activeImageUrls = await onUploadCustomImages(uploadedImageFiles);
        setUploadedImageUrls(activeImageUrls);
      } else if (!allowsCustomUploads(assetUsageMode)) {
        activeImageUrls = [];
        setUploadedImageUrls([]);
      }

      const authHeaders = await getAuthHeaders();
      const res = await fetch("/api/videos/plan-faceless-video", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          existingTranscript: cleanText,
          existingSegments: mappedSegments,
          durationSeconds: totalDur,
          topicTitle: topicTitle.trim() || undefined,
          backgroundTheme: activeBackgroundTheme,
          fontFamily: activeFont,
          accentFont: activeAccentFont,
          assetMode: toBackendAssetMode(assetUsageMode),
          uploadedImageUrls: activeImageUrls.length > 0 ? activeImageUrls : undefined,
          useAutonomousWorkforce: true,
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
      // Sync word-level timestamps with the updated transcript; never reuse stale pre-edit words
      if (Array.isArray(payload.words) && payload.words.length > 0) {
        setOriginalWords(payload.words);
      } else {
        setOriginalWords([]);
      }
      if (Array.isArray(payload.sceneBlueprint) && payload.sceneBlueprint.length > 0) {
        setSceneBlueprint(payload.sceneBlueprint);
        onSceneBlueprintChange?.(payload.sceneBlueprint);
        setPlannedTranscriptSnapshot(cleanText);
        setIsTranscriptDirty(false);
        setIsAssetsDirty(false);
      } else {
        throw new Error("Scenes could not be generated. Please retry.");
      }
      if (payload.brollUrls && typeof payload.brollUrls === "object") {
        setBrollUrls(payload.brollUrls);
      }
      if (Array.isArray(payload.sfxEvents)) {
        setSfxEvents(payload.sfxEvents);
      }
      setTranscriptSavedFeedback(true);
      setTimeout(() => setTranscriptSavedFeedback(false), 2500);
      setCurrentStep(2);
    } catch (err: any) {
      setTranscriptReplanError(err?.message || "Failed to re-plan scenes. Please click Retry.");
    } finally {
      setIsReplanningFromTranscript(false);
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

  const buildFacelessExportSnapshot = (compiled?: Partial<FacelessLongVideoProps>) => {
    const resolvedBgmVolume =
      typeof compiled?.bgmVolume === "number"
        ? compiled.bgmVolume
        : resolvedMusicConfig.volume;

    return {
      version: 1,
      sceneBlueprint: Array.isArray(compiled?.sceneBlueprint) ? compiled.sceneBlueprint : sceneBlueprint,
      brollUrls:
        compiled?.brollUrls && typeof compiled.brollUrls === "object" && !Array.isArray(compiled.brollUrls)
          ? (compiled.brollUrls as Record<number, string>)
          : brollUrls,
      transcript: editableTranscript || transcriptText,
      segments: transcriptSegments,
      durationSeconds:
        typeof compiled?.durationSeconds === "number" && compiled.durationSeconds > 0
          ? compiled.durationSeconds
          : audioDurationSec || 60,
      topicTitle: compiled?.title || topicTitle.trim() || "",
      backgroundTheme: compiled?.backgroundTheme || activeBackgroundTheme || backgroundTheme || "solid-white",
      canvasTexture: compiled?.canvasTexture || canvasTexture,
      sourceAudioVolume: typeof compiled?.sourceAudioVolume === "number" ? compiled.sourceAudioVolume : 1,
      mediaTrimStartSeconds: typeof compiled?.mediaTrimStartSeconds === "number" ? compiled.mediaTrimStartSeconds : 0,
      motionBlurShutterAngle,
      renderQualityMode,
      brandColorLock: brandColorLock.enabled ? brandColorLock : undefined,
      fontFamily: compiled?.fontFamily || activeFont,
      accentFont: activeAccentFont,
      bgmEnabled:
        compiled && !compiled.bgmUrl && (compiled.bgmVolume ?? 0) === 0
          ? false
          : resolvedMusicConfig.enabled,
      bgmSourceMode: resolvedMusicConfig.source === "custom" ? "custom" : "library",
      customBgmFile:
        compiled && !compiled.bgmUrl && (compiled.bgmVolume ?? 0) === 0
          ? null
          : resolvedMusicConfig.customFile,
      visualTheme: activeVisualTheme,
      showCaptions: typeof compiled?.showCaptions === "boolean" ? compiled.showCaptions : isCaptionsEnabled,
      approvedCaptions:
        Array.isArray(compiled?.captions) && compiled.captions.length > 0
          ? compiled.captions
          : undefined,
      subtitleStyle: compiled?.subtitleStyle || subtitleStyle,
      captionAnimationStyle,
      captionPosition: compiled?.captionPosition || captionPosition,
      facelessBgmMood,
      bgmVolume: resolvedBgmVolume,
      facelessBgmVolume: resolvedBgmVolume,
      facelessEnableSfx: typeof compiled?.enableSfx === "boolean" ? compiled.enableSfx : facelessEnableSfx,
      sfxEvents: (typeof compiled?.enableSfx === "boolean" ? compiled.enableSfx : facelessEnableSfx)
        ? (Array.isArray(compiled?.sfxEvents) ? compiled.sfxEvents : sfxEvents)
        : [],
      facelessPacingStyle,
      assetSourceMode,
      aspectRatio: "16:9",
      bgmUrl:
        compiled && !compiled.bgmUrl && (compiled.bgmVolume ?? 0) === 0
          ? ""
          : resolvedMusicConfig.url,
      bgmTrackId:
        compiled && !compiled.bgmUrl && (compiled.bgmVolume ?? 0) === 0
          ? "none"
          : resolvedMusicConfig.trackId,
      userMediaClips,
      sceneCustomImageFiles,
      removeAiWatermark,
      autoDucking: typeof compiled?.autoDucking === "boolean" ? compiled.autoDucking : autoDucking,
      duckingStrength,
      duckingDb:
        typeof compiled?.duckingDb === "number"
          ? compiled.duckingDb
          : duckingStrength === "gentle"
            ? -8
            : duckingStrength === "podcast"
              ? -20
              : -14,
      sceneTransitionStyle: (compiled?.sceneTransitionStyle as SceneTransitionStyle) || sceneTransitionStyle,
      textLayers: compiled?.textLayers ?? editorLayerOverrides.textLayers,
      imageLayers: compiled?.imageLayers ?? editorLayerOverrides.imageLayers,
      mediaLayers: compiled?.mediaLayers ?? editorLayerOverrides.mediaLayers,
      mediaKey: uploadedMediaKey || undefined,
    };
  };

  const syncCompiledProject = useCallback((compiled: Partial<FacelessLongVideoProps>) => {
    if (Array.isArray(compiled.sceneBlueprint)) {
      setSceneBlueprint(compiled.sceneBlueprint);
      onSceneBlueprintChange?.(compiled.sceneBlueprint);
    }
    if (compiled.brollUrls && typeof compiled.brollUrls === "object" && !Array.isArray(compiled.brollUrls)) {
      setBrollUrls(compiled.brollUrls as Record<number, string>);
    }
    if (Array.isArray(compiled.sfxEvents)) {
      setSfxEvents(compiled.sfxEvents);
    }
    setEditorLayerOverrides((prev) => {
      const next = {
        textLayers: compiled.textLayers,
        imageLayers: compiled.imageLayers,
        mediaLayers: compiled.mediaLayers,
      };
      return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
    });
    if (compiled.fontFamily && compiled.fontFamily !== activeFont) {
      setActiveFont(compiled.fontFamily);
      onFontFamilyChange?.(compiled.fontFamily);
    }
    if (compiled.accentFont && compiled.accentFont !== activeAccentFont) {
      setActiveAccentFont(compiled.accentFont);
      onAccentFontChange?.(compiled.accentFont);
    }
    if (compiled.backgroundTheme && compiled.backgroundTheme !== activeBackgroundTheme) {
      setActiveBackgroundTheme(compiled.backgroundTheme);
      onBackgroundThemeChange?.(compiled.backgroundTheme);
    }
    if (compiled.canvasTexture && compiled.canvasTexture !== canvasTexture) {
      setCanvasTexture(compiled.canvasTexture as CanvasTexture);
    }
    if (typeof compiled.showCaptions === "boolean" && compiled.showCaptions !== isCaptionsEnabled) {
      setIsCaptionsEnabled(compiled.showCaptions);
      onShowCaptionsChange?.(compiled.showCaptions);
    }
    if (compiled.subtitleStyle && compiled.subtitleStyle !== subtitleStyle) {
      onSubtitleStyleChange?.(compiled.subtitleStyle);
    }
    if (compiled.captionPosition && compiled.captionPosition !== captionPosition) {
      onCaptionPositionChange?.(compiled.captionPosition);
    }
    if (compiled.sceneTransitionStyle && compiled.sceneTransitionStyle !== sceneTransitionStyle) {
      setSceneTransitionStyle(compiled.sceneTransitionStyle as SceneTransitionStyle);
    }
    const nextBgmActive = Boolean(compiled.bgmUrl && (compiled.bgmVolume ?? 0) > 0);
    if (nextBgmActive !== isBgmActive && (compiled.bgmUrl !== undefined || typeof compiled.bgmVolume === "number")) {
      setIsBgmActive(nextBgmActive);
      onBgmEnabledChange?.(nextBgmActive);
    }
    if (typeof compiled.bgmVolume === "number") {
      const nextVol = clampNormalizedVolume(compiled.bgmVolume, 0.12);
      if (nextVol !== normalizedBgmVolume) {
        setNormalizedBgmVolume(nextVol);
        onBgmVolumeChange?.(nextVol);
      }
    }
    if (typeof compiled.autoDucking === "boolean" && compiled.autoDucking !== autoDucking) {
      setAutoDucking(compiled.autoDucking);
    }
    if (typeof compiled.enableSfx === "boolean" && compiled.enableSfx !== facelessEnableSfx) {
      onEnableSfxChange?.(compiled.enableSfx);
    }
  }, [
    activeAccentFont,
    activeBackgroundTheme,
    activeFont,
    autoDucking,
    canvasTexture,
    captionPosition,
    facelessEnableSfx,
    isBgmActive,
    isCaptionsEnabled,
    normalizedBgmVolume,
    onAccentFontChange,
    onBackgroundThemeChange,
    onBgmEnabledChange,
    onBgmVolumeChange,
    onCaptionPositionChange,
    onEnableSfxChange,
    onFontFamilyChange,
    onSceneBlueprintChange,
    onShowCaptionsChange,
    onSubtitleStyleChange,
    sceneTransitionStyle,
    subtitleStyle,
  ]);

  const openPreRenderModalWithSnapshot = (compiled?: Partial<FacelessLongVideoProps>) => {
    const snapshot = buildFacelessExportSnapshot(compiled);
    setPendingExportSnapshot(snapshot);
    setShowPreRenderModal(true);
  };

  const activePreflightScenes = pendingExportSnapshot?.sceneBlueprint ?? sceneBlueprint;
  const activePreflightBroll = pendingExportSnapshot?.brollUrls ?? brollUrls;

  const preflight = useMemo(
    () =>
      runFacelessPreflightCheck({
        scenes: activePreflightScenes,
        brollUrls: activePreflightBroll,
        hasAudio: hasNarrationSource,
      }),
    [activePreflightScenes, activePreflightBroll, hasNarrationSource]
  );

  const canRender =
    hasNarrationSource &&
    activePreflightScenes.length > 0 &&
    preflight.blockers.length === 0;

  // Final Generate Video Action
  const handleTriggerGenerate = () => {
    if (isGenerating) return;
    if (hasUnplannedTranscriptChanges) {
      setTranscriptReplanError("Transcript was edited. Please re-plan scenes before exporting.");
      setCurrentStep(1);
      setShowPreRenderModal(false);
      return;
    }
    const baseSnapshot: Record<string, any> = pendingExportSnapshot
      ? {
          ...pendingExportSnapshot,
          renderQualityMode,
          removeAiWatermark,
        }
      : buildFacelessExportSnapshot();

    const latestPreflight = runFacelessPreflightCheck({
      scenes: baseSnapshot.sceneBlueprint,
      brollUrls: baseSnapshot.brollUrls,
      hasAudio: hasNarrationSource,
    });
    if (!hasNarrationSource || baseSnapshot.sceneBlueprint.length === 0 || latestPreflight.blockers.length > 0) {
      setLocalPlanningError(
        latestPreflight.blockers[0]?.message ||
          (!hasNarrationSource
            ? "Please upload an audio narration file before exporting."
            : "Please resolve all preflight issues before exporting.")
      );
      setShowPreRenderModal(true);
      return;
    }
    setShowPreRenderModal(false);
    setPendingExportSnapshot(null);
    onGenerate(baseSnapshot);
    return;
  };

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex-1 w-full flex flex-col overflow-hidden bg-white">
      {/* Hidden Audio Element for Narration Playback */}
      <audio
        ref={audioPlayerRef}
        src={audioPreviewUrl || undefined}
        preload="metadata"
        onEnded={() => setIsPlayingAudio(false)}
      />

      {/* ── ROW 1: Studio Stepper Row (hidden in full-screen Step 6 editor) ── */}
      {currentStep !== 6 && (
      <div className="shrink-0 border-b border-slate-200/90 bg-white px-3 sm:px-8 lg:px-12 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex-1 flex items-center justify-center min-w-0">
          <div className="flex items-center gap-0.5 bg-slate-50/80 border border-slate-200/90 rounded-2xl px-2 py-1.5 shadow-2xs overflow-x-auto scrollbar-none max-w-full">
            <StudioStepper
              steps={activeSteps}
              currentStep={currentStep}
              onStepClick={(step) => {
                const isReadyForCustomization =
                  !isPlanning &&
                  !isReplanningFromTranscript &&
                  Boolean((editableTranscript || transcriptText).trim()) &&
                  sceneBlueprint.length > 0;
                if (step >= 2 && !isReadyForCustomization) return;
                if (currentStep === 1 && step >= 2 && (isTranscriptDirty || isAssetsDirty)) {
                  void handleApplyAndReplanTranscript().then(() => {
                    setCurrentStep(step);
                  });
                  return;
                }
                setCurrentStep(step);
              }}
              allowJumpAhead={
                !isPlanning &&
                !isReplanningFromTranscript &&
                Boolean((editableTranscript || transcriptText).trim()) &&
                sceneBlueprint.length > 0
              }
            />
          </div>
        </div>
      </div>
      )}

      {/* ── ROW 2: Scrollable Studio Workspace ── */}
      <div ref={workspaceRef} className={`flex-1 ${currentStep === 6 ? "overflow-hidden p-0" : "overflow-y-auto px-3 sm:px-8 lg:px-12 py-4 sm:py-6"}`}>
        <div className={currentStep === 6 ? "fixed inset-0 z-40 h-dvh w-screen bg-slate-950 flex flex-col overflow-hidden" : "max-w-6xl mx-auto space-y-6"}>
          {/* Universal Hidden File Input for Audio/Video Upload */}
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.webm"
            onChange={handleNarrationSelect}
            className="hidden"
          />

          {/* ══════════════════════════════════════════════════════════════
              STEP 0: OVERVIEW
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 0 && (
            <div className="faceless-step-panel max-w-[1150px] mx-auto py-2 sm:py-4 pb-24 sm:pb-4">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-xs">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-9 items-center">
                  {/* Left: Title, Copy, Draft Row, Credits Notice, CTA */}
                  <div className="lg:col-span-5 space-y-4 order-1">
                    <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                      Faceless 16:9 Videos
                    </h1>

                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      Turn your voiceover into a complete 16:9 widescreen video.
                    </p>

                    <p className="text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200/90 rounded-xl px-4 py-2.5 leading-snug">
                      Bring your own voiceover, up to 5 minutes. 1 credit per minute.
                    </p>

                    {/* Compact Continue Draft Row inside the Overview Card */}
                    {draftPrompt && (
                      <div className="rounded-xl border border-orange-200 bg-orange-50/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">
                            Continue your draft{draftPrompt.title ? `: ${draftPrompt.title}` : ""}
                          </p>
                          {draftPrompt.savedAtLabel && (
                            <p className="text-[11px] text-slate-600">{draftPrompt.savedAtLabel}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={draftPrompt.onDiscard}
                          className="shrink-0 text-[11px] font-semibold text-slate-500 hover:text-red-600 underline underline-offset-2 cursor-pointer"
                        >
                          Discard
                        </button>
                      </div>
                    )}

                    {/* Desktop CTA Row */}
                    <div className="hidden sm:flex flex-wrap items-center gap-3 pt-1">
                      {draftPrompt ? (
                        <>
                          <button
                            type="button"
                            onClick={draftPrompt.onResume}
                            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-black shadow-sm shadow-orange-600/20 active:scale-[0.985] transition cursor-pointer"
                          >
                            <span>Resume Draft</span>
                            <ArrowRight size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCurrentStep(1)}
                            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold transition cursor-pointer"
                          >
                            <span>Start New</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCurrentStep(1)}
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-black shadow-sm shadow-orange-600/20 active:scale-[0.985] transition cursor-pointer"
                        >
                          <span>Start Creating</span>
                          <ArrowRight size={16} />
                        </button>
                      )}
                    </div>

                    {typeof remainingCredits === "number" && remainingCredits <= 0 && (
                      <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        You have 0 credits.{" "}
                        <Link href="/dashboard/pricing" className="font-bold underline underline-offset-2 hover:text-amber-950">
                          Add credits to export
                        </Link>
                        .
                      </p>
                    )}
                  </div>

                  {/* Right: Larger 16:9 Sample Video Preview (Autoplay Muted + Sound Toggle) */}
                  <div className="lg:col-span-7 order-2">
                    <div className="aspect-video w-full rounded-2xl border border-slate-200 bg-slate-950 overflow-hidden relative shadow-sm">
                      <iframe
                        key={sampleVideoMuted ? "muted" : "sound"}
                        src={`https://www.youtube.com/embed/wg95A8eg7_c?autoplay=1&mute=${sampleVideoMuted ? 1 : 0}&loop=1&playlist=wg95A8eg7_c&playsinline=1&controls=0&modestbranding=1&rel=0`}
                        title="Faceless 16:9 Video Sample"
                        allow="autoplay; encrypted-media; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0 pointer-events-none"
                      />
                      <button
                        type="button"
                        onClick={() => setSampleVideoMuted((m) => !m)}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 hover:bg-slate-950 backdrop-blur-md border border-white/15 px-3 py-1.5 text-xs font-bold text-white shadow-md transition cursor-pointer"
                      >
                        {sampleVideoMuted ? (
                          <>
                            <Volume2 size={14} className="text-orange-400" />
                            <span>Play with sound</span>
                          </>
                        ) : (
                          <>
                            <VolumeX size={14} className="text-slate-300" />
                            <span>Mute</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Fixed Bottom Action Bar */}
              <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 py-3 flex items-center gap-2.5">
                {draftPrompt ? (
                  <>
                    <button
                      type="button"
                      onClick={draftPrompt.onResume}
                      className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-black shadow-sm cursor-pointer"
                    >
                      <span>Resume Draft</span>
                      <ArrowRight size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-bold cursor-pointer"
                    >
                      Start New
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-black shadow-sm cursor-pointer"
                  >
                    <span>Start Creating</span>
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          )}

          {sceneReplanError && (
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle size={15} className="shrink-0 text-red-600" />
                <span>
                  Scene {sceneReplanError.sceneIdx + 1}: {sceneReplanError.message}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={replanningSceneIndex !== null}
                  onClick={() => void handleReplanSingleScene(sceneReplanError.sceneIdx)}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold transition cursor-pointer disabled:opacity-50"
                >
                  {replanningSceneIndex === sceneReplanError.sceneIdx
                    ? "Retrying..."
                    : `Retry Scene ${sceneReplanError.sceneIdx + 1}`}
                </button>
                <button
                  type="button"
                  onClick={() => setSceneReplanError(null)}
                  className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-100 text-red-700 font-bold transition cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 1: UPLOAD (Voiceover -> Visuals -> Optional Title)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 1 && (
            <div className="space-y-4 max-w-4xl mx-auto">
              <div className="px-0.5">
                <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  1. Add your voiceover
                </h2>
                <p className="text-xs text-slate-500">
                  Upload or record your audio first, then pick your visuals.
                </p>
              </div>

              <VideoNarrationInput
              showTitleInput={false}
              acceptVideo={false}
              simplifiedStep1={true}
              onLoadSampleAudio={handleLoadSampleAudio}
              sampleAudioLoading={isLoadingSample}
              topicTitle={topicTitle}
              onTopicTitleChange={onTopicTitleChange}
              selectedFile={selectedFile}
              hasNarrationSource={hasNarrationSource}
              audioDurationSec={audioDurationSec}
              wasAudioTrimmed={wasAudioTrimmed}
              originalAudioDurationSec={originalAudioDurationSec}
              maxDurationLabel="5:00"
              allowOverLimitAutoTrim={false}
              aspectRatio="16:9"
              onTriggerFileBrowse={() => {
                audioInputRef.current?.click();
              }}
              onDropFile={handleNarrationDrop}
              onRecordedFile={processNarrationFile}
              onReplaceSource={() => {
                const hasExistingWork = Boolean(
                  transcriptText.trim() || editableTranscript.trim() || sceneBlueprint.length > 0
                );
                if (
                  hasExistingWork &&
                  !window.confirm("Replacing your audio will clear your current transcript and scenes. Continue?")
                ) {
                  return;
                }
                audioInputRef.current?.click();
              }}
              onClearSource={() => {
                const hasExistingWork = Boolean(
                  transcriptText.trim() || editableTranscript.trim() || sceneBlueprint.length > 0
                );
                if (
                  hasExistingWork &&
                  !window.confirm("Removing your audio will delete your current transcript and scenes. Continue?")
                ) {
                  return;
                }
                transcribeAbortRef.current?.abort();
                transcribeAbortRef.current = null;
                transcribeReqVersionRef.current += 1;
                transcriptionInFlightRef.current = false;
                if (audioPlayerRef.current) {
                  audioPlayerRef.current.pause();
                  audioPlayerRef.current.currentTime = 0;
                }
                if (audioPreviewUrl && audioPreviewUrl.startsWith("blob:")) {
                  URL.revokeObjectURL(audioPreviewUrl);
                  createdBlobUrlsRef.current.delete(audioPreviewUrl);
                }
                setIsPlayingAudio(false);
                setAudioCurrentTime(0);
                onSelectFile(null);
                setWasAudioTrimmed(false);
                setOriginalAudioDurationSec(0);
                setAudioPreviewUrl("");
                setAudioDurationSec(0);
                setUploadedMediaKey("");
                setPlannedTranscriptSnapshot("");
                setIsTranscriptDirty(false);
                setTranscriptText("");
                setEditableTranscript("");
                setTranscriptSegments([]);
                setOriginalWords([]);
                setSceneBlueprint([]);
                onSceneBlueprintChange?.([]);
                setBrollUrls({});
                setUploadedImageUrls([]);
                setIsAssetsDirty(false);
                setSfxEvents([]);
                setSceneCustomImageFiles({});
                setTranscriptReplanError(null);
                onClearPlanningError?.();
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
              planningError={effectivePlanningError}
              onRetryPlanning={
                selectedFile && onTranscribeAndPlan
                  ? () => triggerTranscription(selectedFile, audioDurationSec || undefined)
                  : undefined
              }
              onClearPlanningError={handleClearPlanningError}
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

              {/* Visuals Choice (2nd) */}
              <AssetUsageSelector
                value={assetUsageMode}
                onChange={handleAssetUsageModeChange}
                title="Visuals"
                subtitle="Choose whether to use Itnavideo's library, your own uploads, or both."
                optionLabels={{ platform: "Itnavideo library", custom: "My uploads", hybrid: "Mix both" }}
              />

              {allowsCustomUploads(assetUsageMode) && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">
                        Your images &amp; video clips ({uploadedImageFiles.length} selected)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {assetUsageMode === "custom"
                          ? "Only your uploaded images and clips will be used."
                          : "Your uploaded assets will be blended with the Itnavideo library."}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold transition cursor-pointer shrink-0">
                      <UploadCloud size={14} />
                      <span>Upload images &amp; videos</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        className="hidden"
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length > 0) {
                            onUploadedImageFilesChange?.([...uploadedImageFiles, ...files]);
                            if (sceneBlueprint.length > 0) setIsAssetsDirty(true);
                          }
                          e.currentTarget.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {uploadedImageFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {uploadedImageFiles.map((file, idx) => (
                        <div
                          key={`${file.name}-${idx}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <span className="max-w-[160px] truncate">{file.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              onUploadedImageFilesChange?.(uploadedImageFiles.filter((_, i) => i !== idx));
                              if (sceneBlueprint.length > 0) setIsAssetsDirty(true);
                            }}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Simple Labelled Optional Title (3rd) */}
              {onTopicTitleChange && (
                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor="faceless-video-title"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Video title (optional)
                  </label>
                  <input
                    id="faceless-video-title"
                    type="text"
                    value={topicTitle}
                    onChange={(e) => onTopicTitleChange(e.target.value)}
                    placeholder="e.g., How to build better habits"
                    maxLength={120}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none transition"
                  />
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 2: MUSIC & SOUND
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 2 && (() => {
            const licensedTracks = AWS_BGM_TRACKS.filter((t) => t.id !== "none").filter((t) => {
              if (bgmMoodTab === "all") return true;
              const hay = `${t.category} ${t.desc} ${t.label}`.toLowerCase();
              if (bgmMoodTab === "calm") return /lofi|chill|lounge|zen|guitar|piano|ambient|warm|relax/.test(hay);
              if (bgmMoodTab === "upbeat") return /upbeat|optimistic|epic|motown|positive|energetic/.test(hay);
              if (bgmMoodTab === "cinematic") return /cinematic|drama|focus|deep|mystery|narrative/.test(hay);
              return true;
            });

            const activeBgmUrl =
              bgmSourceMode === "custom" && customBgmUrl
                ? customBgmUrl
                : getBgmTrackAudioUrl(
                    AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) || AWS_BGM_TRACKS[0],
                    "16:9"
                  );

            const stopBgmPreview = () => {
              if (bgmPreviewAudioRef.current) {
                bgmPreviewAudioRef.current.pause();
                bgmPreviewAudioRef.current.currentTime = 0;
              }
              if (isPreviewingWithVoice && audioPlayerRef.current) {
                audioPlayerRef.current.pause();
                setIsPlayingAudio(false);
              }
              setPlayingBgmId(null);
              setIsPreviewingWithVoice(false);
            };

            const toggleTrackPreview = (trackId: string, url: string) => {
              if (!url) return;
              if (playingBgmId === trackId && !isPreviewingWithVoice) {
                stopBgmPreview();
                return;
              }
              stopBgmPreview();
              if (bgmPreviewAudioRef.current) {
                bgmPreviewAudioRef.current.src = url;
                bgmPreviewAudioRef.current.volume = Math.max(0.04, Math.min(1, normalizedBgmVolume));
                bgmPreviewAudioRef.current.play().then(() => setPlayingBgmId(trackId)).catch(() => setPlayingBgmId(null));
              }
            };

            const togglePreviewWithVoice = () => {
              if (isPreviewingWithVoice) {
                stopBgmPreview();
                return;
              }
              stopBgmPreview();
              if (bgmPreviewAudioRef.current && activeBgmUrl) {
                bgmPreviewAudioRef.current.src = activeBgmUrl;
                bgmPreviewAudioRef.current.volume = Math.max(0.04, Math.min(1, normalizedBgmVolume));
                bgmPreviewAudioRef.current.play().catch(() => {});
              }
              if (audioPlayerRef.current && audioPreviewUrl) {
                audioPlayerRef.current.currentTime = 0;
                audioPlayerRef.current.play().then(() => setIsPlayingAudio(true)).catch(() => {});
              }
              setIsPreviewingWithVoice(true);
            };

            return (
            <div className="faceless-step-panel space-y-4 max-w-4xl mx-auto">
              <audio
                ref={bgmPreviewAudioRef}
                preload="none"
                onEnded={() => {
                  setPlayingBgmId(null);
                  setIsPreviewingWithVoice(false);
                }}
                className="hidden"
              />
              <input
                ref={bgmUploadInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const url = createTrackedBlobUrl(file, customBgmUrl);
                    setCustomBgmUrl(url);
                    setCustomBgmName(file.name);
                    setCustomBgmFile(file);
                    setBgmSourceMode("custom");
                    setIsBgmActive(true);
                    onBgmEnabledChange?.(true);
                  }
                  e.target.value = "";
                }}
              />

              <div className="px-0.5">
                <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  Music &amp; sound
                </h2>
                <p className="text-xs text-slate-500">
                  Add optional background music and control sound effects.
                </p>
              </div>

              {/* Background Music Card (Same clean row style as SFX) */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        isBgmActive
                          ? "bg-orange-600 border-orange-600 text-white shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-500"
                      }`}
                    >
                      <Music size={18} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900">Background music</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isBgmActive
                          ? "Choose a free track or upload your own audio."
                          : "Only your voiceover will play."}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isBgmActive}
                    onClick={() => {
                      const next = !isBgmActive;
                      setIsBgmActive(next);
                      onBgmEnabledChange?.(next);
                      if (!next) stopBgmPreview();
                    }}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      isBgmActive ? "bg-orange-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        isBgmActive ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {isBgmActive && (
                  <div className="pt-3 border-t border-slate-100 space-y-4">
                    {/* Mood Tabs + Upload Your Own (left-aligned with heading) */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 gap-1">
                        {([
                          { id: "all", label: "All" },
                          { id: "calm", label: "Calm" },
                          { id: "upbeat", label: "Upbeat" },
                          { id: "cinematic", label: "Cinematic" },
                        ] as const).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setBgmSourceMode("library");
                              setBgmMoodTab(tab.id);
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                              bgmSourceMode === "library" && bgmMoodTab === tab.id
                                ? "bg-white text-orange-600 shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => bgmUploadInputRef.current?.click()}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                          bgmSourceMode === "custom" && customBgmUrl
                            ? "border-orange-500 bg-orange-50 text-orange-700"
                            : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <Upload size={13} />
                        <span>{customBgmName ? `Uploaded: ${customBgmName}` : "Upload your own"}</span>
                      </button>
                    </div>

                    {/* Track List */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
                      {licensedTracks.slice(0, 8).map((track) => {
                        const trackUrl = getBgmTrackAudioUrl(track, "16:9");
                        const isSelected = bgmSourceMode === "library" && selectedBgmTrack === track.id;
                        const isPlaying = playingBgmId === track.id;
                        return (
                          <div
                            key={track.id}
                            onClick={() => {
                              setBgmSourceMode("library");
                              setSelectedBgmTrack(track.id);
                              onBgmTrackSelect?.(track.id, trackUrl);
                            }}
                            className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition ${
                              isSelected
                                ? "border-orange-500 bg-orange-50/70"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleTrackPreview(track.id, trackUrl);
                                }}
                                className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 transition cursor-pointer ${
                                  isPlaying
                                    ? "bg-orange-600 text-white"
                                    : "bg-slate-100 hover:bg-orange-100 text-slate-700 hover:text-orange-700"
                                }`}
                                title={isPlaying ? "Stop" : "Play track"}
                              >
                                {isPlaying ? <Pause size={13} /> : <Play size={13} className="ml-0.5" />}
                              </button>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{track.label}</p>
                                <p className="text-[11px] text-slate-500 truncate">{track.category} · {track.desc}</p>
                              </div>
                            </div>
                            {isSelected && <Check size={14} className="text-orange-600 shrink-0" />}
                          </div>
                        );
                      })}
                    </div>

                    {/* Volume Slider + Preview with Voice */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-3 flex-1 max-w-sm">
                        <span className="text-xs font-bold text-slate-700 shrink-0">
                          Music volume ({Math.round(normalizedBgmVolume * 100)}%)
                        </span>
                        <input
                          type="range"
                          min={2}
                          max={40}
                          value={Math.round(normalizedBgmVolume * 100)}
                          onChange={(e) => {
                            const nextVol = clampNormalizedVolume(Number(e.target.value) / 100, 0.12);
                            setNormalizedBgmVolume(nextVol);
                            onBgmVolumeChange?.(nextVol);
                            if (bgmPreviewAudioRef.current) {
                              bgmPreviewAudioRef.current.volume = Math.max(0.04, Math.min(1, nextVol));
                            }
                          }}
                          className="flex-1 accent-orange-600 cursor-pointer"
                        />
                      </div>

                      {audioPreviewUrl && (
                        <button
                          type="button"
                          onClick={togglePreviewWithVoice}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 transition cursor-pointer shrink-0"
                        >
                          {isPreviewingWithVoice ? <Pause size={13} /> : <Volume2 size={13} className="text-orange-600" />}
                          <span>{isPreviewingWithVoice ? "Stop preview" : "Preview with voice"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* AI Sound Effects (SFX) Card (Matching row style, no redundant badge) */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs flex items-start sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                      facelessEnableSfx
                        ? "bg-orange-600 border-orange-600 text-white shadow-xs"
                        : "bg-slate-50 border-slate-200 text-slate-500"
                    }`}
                  >
                    <Sparkles size={18} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900">AI sound effects (SFX)</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Subtle whooshes, pops, and transition hits synced to your scenes.
                    </p>
                    <button
                      type="button"
                      onClick={togglePlaySfxSample}
                      className="sm:hidden mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                    >
                      {isPlayingSfxSample ? <Pause size={12} /> : <Play size={12} />}
                      <span>{isPlayingSfxSample ? "Stop" : "Play sample"}</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={togglePlaySfxSample}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                  >
                    {isPlayingSfxSample ? <Pause size={12} /> : <Play size={12} />}
                    <span>{isPlayingSfxSample ? "Stop" : "Play sample"}</span>
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={facelessEnableSfx}
                    onClick={() => onEnableSfxChange?.(!facelessEnableSfx)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      facelessEnableSfx ? "bg-orange-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        facelessEnableSfx ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
            );
          })()}

          {/* ══════════════════════════════════════════════════════════════
              STEP 3: CAPTIONS (Shared VideoCaptionStylePicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 3 && (
            <div className="faceless-step-panel space-y-6">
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
                aspectRatio="16:9"
                sampleWords={
                  (editableTranscript || transcriptText || "")
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 4)
                }
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 4: FONTS (Shared VideoFontPicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 4 && (
            <div className="faceless-step-panel space-y-6">
              <VideoFontPicker
                primaryFont={activeFont}
                onPrimaryFontChange={handleSelectPrimaryFont}
                accentFont={activeAccentFont}
                onAccentFontChange={handleSelectAccentFont}
                aspectRatio="16:9"
                hidePreview={true}
                transcriptText={editableTranscript || transcriptText}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 5: BACKGROUND CANVAS (Shared VideoBackgroundColorPicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 5 && (
            <div className="faceless-step-panel">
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
              STEP 6: VIDEO SCENES (Clean Storyboard & Visual Library)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 6 && (
            <div className="faceless-step-panel h-full w-full flex-1 overflow-hidden">
              <VideoEditor
                fullScreen={true}
                initialProps={step8PreviewInputProps as FacelessLongVideoProps & { topicTitle?: string }}
                userId={userId}
                isRendering={isGenerating}
                onSyncCompiledProps={syncCompiledProject}
                onRefreshAudioSrc={uploadedMediaKey ? refreshVoiceoverUrl : undefined}
                onOpenStep={(step) => setCurrentStep(step)}
                onEditActiveScene={(sceneNum) => handleOpenEditModal(Math.max(0, sceneNum - 1))}
                onExportVideo={(compiled) => {
                  syncCompiledProject(compiled);
                  if (hasUnplannedTranscriptChanges) {
                    setTranscriptReplanError("Transcript was edited — please re-plan scenes before exporting.");
                    setCurrentStep(1);
                    return;
                  }
                  if (!hasNarrationSource) {
                    setLocalPlanningError("Please upload an audio narration file before exporting.");
                    setCurrentStep(1);
                    return;
                  }
                  openPreRenderModalWithSnapshot(compiled);
                }}
                onBackToSetup={() => setCurrentStep(1)}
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
          )}

        </div>
      </div>

      {/* ── MODAL: Save & Label B-Roll Clip ── */}
      {brollSaveDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="broll-save-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 id="broll-save-modal-title" className="text-sm font-black text-slate-900">Save &amp; Label B-Roll Clip</h3>
                <p className="text-[11px] text-slate-500">
                  Add Scene #{brollSaveDraft.sceneNum} visual to your reusable B-Roll bank
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBrollSaveDraft(null)}
                className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
              <img src={brollSaveDraft.url} alt={brollSaveDraft.label} className="w-full h-full object-cover" />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Clip Label</label>
                <input
                  type="text"
                  value={brollSaveDraft.label}
                  onChange={(e) => setBrollSaveDraft({ ...brollSaveDraft, label: e.target.value })}
                  placeholder="e.g., Modern Office Laptop"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={brollSaveDraft.tagsText}
                  onChange={(e) => setBrollSaveDraft({ ...brollSaveDraft, tagsText: e.target.value })}
                  placeholder="business, tech, dark"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBrollSaveDraft(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSaveBroll}
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black cursor-pointer"
              >
                Save to Library
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: Pre-Render Confirmation (Audit Recommendation 6) ── */}
      {showPreRenderModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="prerender-modal-title"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-orange-100 border border-orange-200 text-orange-600 flex items-center justify-center">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 id="prerender-modal-title" className="text-base font-black text-slate-900">Ready to Create Your Video?</h3>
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
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white border border-slate-200/80 px-2.5 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Duration</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{formatSec(audioDurationSec)}</div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200/80 px-2.5 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scenes</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{Math.max(1, sceneBlueprint.length)}</div>
                </div>
                <div className="rounded-xl bg-white border border-orange-200/80 px-2.5 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-orange-500">Cost</div>
                  <div className="text-sm font-black text-orange-600 mt-0.5">{calculatedCredits} Cr</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 pt-1">
                <div className="rounded-lg bg-white border border-slate-200/70 px-2.5 py-1.5 truncate">
                  <span className="font-bold text-slate-400">Theme: </span>
                  <span className="font-semibold text-slate-800">{activeBackgroundTheme} ({canvasTexture})</span>
                </div>
                <div className="rounded-lg bg-white border border-slate-200/70 px-2.5 py-1.5 truncate">
                  <span className="font-bold text-slate-400">Fonts: </span>
                  <span className="font-semibold text-slate-800">{activeFont} + {activeAccentFont}</span>
                </div>
                <div className="rounded-lg bg-white border border-slate-200/70 px-2.5 py-1.5 truncate">
                  <span className="font-bold text-slate-400">Captions: </span>
                  <span className="font-semibold text-slate-800">{isCaptionsEnabled ? subtitleStyle : "Off"}</span>
                </div>
                <div className="rounded-lg bg-white border border-slate-200/70 px-2.5 py-1.5 truncate">
                  <span className="font-bold text-slate-400">Music: </span>
                  <span className="font-semibold text-slate-800">{resolvedMusicConfig.enabled ? resolvedMusicConfig.trackId : "Off"}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-slate-600">Quality</span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setRenderQualityMode("draft")}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      renderQualityMode === "draft"
                        ? "bg-sky-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Fast Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenderQualityMode("final")}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      renderQualityMode === "final"
                        ? "bg-orange-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    1080p HD
                  </button>
                </div>
              </div>

              {preflight.blockers.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-amber-900">Action Needed</span>
                    <button
                      type="button"
                      onClick={() => {
                        const fixed = autoFixFacelessScenes(activePreflightScenes);
                        setSceneBlueprint(fixed);
                        onSceneBlueprintChange?.(fixed);
                        setPendingExportSnapshot((prev) =>
                          prev ? { ...prev, sceneBlueprint: fixed } : prev
                        );
                      }}
                      className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold cursor-pointer"
                    >
                      Auto-Fix
                    </button>
                  </div>
                  {preflight.blockers.map((b) => (
                    <div key={b.id} className="text-rose-700 font-bold">• {b.message}</div>
                  ))}
                </div>
              )}

              {typeof remainingCredits === "number" && remainingCredits < calculatedCredits && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-600" />
                  <p className="text-[11px] font-semibold leading-snug">
                    You have <span className="font-black">{remainingCredits} Cr</span> remaining ({calculatedCredits} Cr needed).
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPreRenderModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Back
              </button>
              {typeof remainingCredits === "number" && remainingCredits < calculatedCredits ? (
                <Link
                  href="/pricing"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-violet-500/25 active:scale-95 cursor-pointer"
                >
                  Get Credits ({calculatedCredits} Cr)
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={!canRender || isGenerating}
                  onClick={handleTriggerGenerate}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black shadow-md shadow-orange-500/25 active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Video ({calculatedCredits} Cr)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: Edit Scene Text ── */}
      {editSceneIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-scene-modal-title"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-orange-100 border border-orange-200 text-orange-600 flex items-center justify-center">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h3 id="edit-scene-modal-title" className="text-base font-black text-slate-900">Edit Scene #{editSceneIndex + 1}</h3>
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

                {/* Edge Depth / 3D Bevel & Lighting Mood Controls */}
                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Depth &amp; Edge Style</label>
                    <select
                      value={editEdgeStyleInput}
                      onChange={(e) => setEditEdgeStyleInput(e.target.value as "soft" | "elevated" | "bevel-3d")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800"
                    >
                      <option value="soft">Soft Clean Edge</option>
                      <option value="elevated">Elevated Shadow</option>
                      <option value="bevel-3d">3D Bevel Edge</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Lighting &amp; Grade</label>
                    <select
                      value={editLightingInput}
                      onChange={(e) => setEditLightingInput(e.target.value as "clean" | "studio-rim" | "warm-glow")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800"
                    >
                      <option value="clean">Clean Natural</option>
                      <option value="studio-rim">Studio Rim Contrast</option>
                      <option value="warm-glow">Warm Editorial Glow</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const targetSceneNum = sceneBlueprint[editSceneIndex]?.sceneNumber || editSceneIndex + 1;
                  setUploadTargetSceneNum(targetSceneNum);
                  sceneImageInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-orange-300 hover:text-orange-700 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <Upload size={13} />
                <span>Replace Visual</span>
              </button>
              <div className="flex items-center gap-2">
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
        </div>
      )}

      {/* ── Transcription / Upload Progress Modal ── */}
      {showTranscriptionModal && (isPlanning || Boolean(effectivePlanningError)) && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/35 p-0 sm:p-4 backdrop-blur-[2px] animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transcription-modal-title"
        >
          <div className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-2xl">
            {isPlanning ? (
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 border border-orange-200/80">
                  <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
                  <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-orange-500 border-2 border-white" />
                  </span>
                </div>
                <h3
                  id="transcription-modal-title"
                  className="text-lg font-extrabold tracking-tight text-slate-900"
                >
                  Preparing your audio...
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Uploading and transcribing your voiceover. This may take a few moments.
                </p>
                {planningMessage && (
                  <div className="mt-4 w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
                    {planningMessage}
                  </div>
                )}
                <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-1.5 w-8 rounded-full bg-orange-500 animate-pulse" />
                  <span className="h-1.5 w-8 rounded-full bg-orange-300 animate-pulse [animation-delay:150ms]" />
                  <span className="h-1.5 w-8 rounded-full bg-orange-200 animate-pulse [animation-delay:300ms]" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    transcribeAbortRef.current?.abort();
                    transcribeAbortRef.current = null;
                    transcribeReqVersionRef.current += 1;
                    transcriptionInFlightRef.current = false;
                    handleClearPlanningError();
                    setShowTranscriptionModal(false);
                  }}
                  className="mt-5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : effectivePlanningError ? (() => {
              const isCreditError = /plan|credit|upgrade/i.test(effectivePlanningError);
              const isUploadError = !isCreditError && /upload|presign|network|connect/i.test(effectivePlanningError);
              return (
                <div className="flex flex-col items-center text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 border border-red-200">
                    <AlertCircle className="h-6 w-6 text-red-600" />
                  </div>
                  <h3
                    id="transcription-modal-title"
                    className="text-lg font-extrabold tracking-tight text-slate-900"
                  >
                    {isCreditError
                      ? "Credits needed to continue"
                      : isUploadError
                        ? "Your audio didn't upload"
                        : "Transcription couldn't complete"}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {isCreditError
                      ? "You have 0 credits. Add credits to process your audio and export your video."
                      : isUploadError
                        ? "Your file is still selected. Check your connection and try again. No credits were used."
                        : effectivePlanningError}
                  </p>
                  {selectedFile?.name && (
                    <div className="mt-3 max-w-full rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-mono text-slate-700 truncate">
                      {selectedFile.name}
                    </div>
                  )}
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                    {isCreditError ? (
                      <Link
                        href="/dashboard/pricing"
                        className="w-full sm:order-2 inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition cursor-pointer"
                      >
                        Add credits
                      </Link>
                    ) : selectedFile && onTranscribeAndPlan ? (
                      <button
                        type="button"
                        onClick={() => triggerTranscription(selectedFile, audioDurationSec || undefined)}
                        className="w-full sm:order-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition cursor-pointer"
                      >
                        Try again
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        handleClearPlanningError();
                        setShowTranscriptionModal(false);
                        if (isUploadError) audioInputRef.current?.click();
                      }}
                      className="w-full sm:order-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer"
                    >
                      {isUploadError ? "Choose another file" : "Close"}
                    </button>
                  </div>
                  {!isCreditError && (
                    <p className="mt-3 text-[11px] text-slate-500">
                      Still having trouble?{" "}
                      <a href="mailto:support@itnavideo.com" className="font-semibold text-slate-700 underline underline-offset-2">
                        Contact support
                      </a>{" "}
                      (Code: {isUploadError ? "ERR_UPLOAD_PREP" : "ERR_TRANSCRIBE"})
                    </p>
                  )}
                </div>
              );
            })() : null}
          </div>
        </div>
      )}

      {/* ── ROW 3: Sticky Bottom Action Bar (hidden on Step 0 and full-screen Step 6) ── */}
      {currentStep > 0 && currentStep !== 6 && (
      <div className="shrink-0 border-t border-slate-200/90 bg-white/95 backdrop-blur-xl px-3 sm:px-8 lg:px-12 py-2.5 sm:py-3.5 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-col gap-2 shadow-lg">
        {/* Mobile Credit Warning above Back/Next */}
        {(remainingCredits ?? 0) < calculatedCredits && (
          <div className="sm:hidden text-center text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1">
            Needs {calculatedCredits} {calculatedCredits === 1 ? "credit" : "credits"}, you have {remainingCredits ?? 0}.{" "}
            <Link href="/dashboard/pricing" className="font-bold underline underline-offset-2">
              Add credits
            </Link>
          </div>
        )}

        <div className="flex items-center justify-between gap-2.5">
          {/* Left Side: Back button + Credit & Optional Topic info (Desktop) */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="px-3.5 py-2 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer shrink-0"
            >
              Back
            </button>

            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-700 bg-slate-100/90 px-3 py-1.5 rounded-full border border-slate-200/80 shrink-0">
              <span>
                Needs {calculatedCredits} {calculatedCredits === 1 ? "credit" : "credits"}, you have {remainingCredits ?? 0}
              </span>
              {(remainingCredits ?? 0) < calculatedCredits && (
                <Link
                  href="/dashboard/pricing"
                  className="font-bold text-orange-600 hover:text-orange-700 underline underline-offset-2"
                >
                  Add credits
                </Link>
              )}
            </div>

            {topicTitle.trim() && (
              <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 max-w-[220px] truncate border-l border-slate-200 pl-3">
                <span className="font-semibold text-slate-400">Topic:</span>
                <span className="font-bold text-slate-800 truncate">{topicTitle}</span>
              </div>
            )}
          </div>

          {/* Right Side: Next or Generate */}
          <div className="flex items-center gap-2.5 shrink-0 ml-auto justify-end">
            {currentStep === 1 && !Boolean((editableTranscript || transcriptText).trim()) && !isPlanning && (
              <span className="hidden md:inline text-[11px] font-medium text-slate-500">
                Upload or record audio to continue
              </span>
            )}
            {currentStep < FACELESS_STEPS[FACELESS_STEPS.length - 1].step ? (
              <button
                type="button"
                disabled={
                  currentStep === 1 &&
                  (isPlanning ||
                    isReplanningFromTranscript ||
                    Boolean(effectivePlanningError) ||
                    !Boolean((editableTranscript || transcriptText).trim()))
                }
                onClick={() => {
                  if (currentStep === 1) {
                    void handleApplyAndReplanTranscript();
                  } else {
                    setCurrentStep(currentStep + 1);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-[10px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition-all cursor-pointer shadow-sm active:scale-95 disabled:bg-slate-200 disabled:text-slate-600 disabled:shadow-none disabled:cursor-not-allowed group"
              >
                <span className="truncate">
                  {currentStep === 1 && isPlanning
                    ? "Transcribing..."
                    : currentStep === 1 && isReplanningFromTranscript
                      ? "Building Scenes..."
                      : `Next: ${activeSteps.find((s) => s.step === currentStep + 1)?.title ?? "Next"}`}
                </span>
                <ArrowRight size={14} className="shrink-0 group-hover:translate-x-1 transition-transform duration-200" />
              </button>
            ) : (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {hasUnplannedTranscriptChanges && (
                <button
                  type="button"
                  onClick={() => void handleApplyAndReplanTranscript()}
                  disabled={isPlanning || isReplanningFromTranscript}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                >
                  <span>
                    {isReplanningFromTranscript
                      ? "Re-planning Scenes..."
                      : "Transcript Edited — Re-plan Scenes"}
                  </span>
                </button>
              )}
              {currentStep !== 6 && (
              <button
                type="button"
                onClick={() => openPreRenderModalWithSnapshot()}
                disabled={
                  isGenerating ||
                  !hasNarrationSource ||
                  isPlanning ||
                  isReplanningFromTranscript ||
                  hasUnplannedTranscriptChanges ||
                  sceneBlueprint.length === 0 ||
                  !Boolean((editableTranscript || transcriptText).trim())
                }
                title={
                  hasUnplannedTranscriptChanges
                    ? "Transcript was edited — click Re-plan Scenes before exporting"
                    : undefined
                }
                className="inline-flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black transition-all cursor-pointer shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:pointer-events-none group"
              >
                <Sparkles size={14} className="group-hover:rotate-12 transition-transform duration-300" />
                <span>Create Faceless Video</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform duration-200" />
              </button>
              )}
            </div>
          )}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

