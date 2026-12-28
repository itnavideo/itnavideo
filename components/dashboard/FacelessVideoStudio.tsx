"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import gsap from "gsap";
import { VideoBackgroundColorPicker } from "@/UILibrary/VideoBackgroundColorPicker";
import {
  BackgroundMusic,
  AWS_BGM_TRACKS,
  getBgmTrackAudioUrl,
} from "@/UILibrary/BackgroundMusic";
import { AudioDucking } from "@/UILibrary/AudioDucking";
import {
  VideoCaptionStylePicker,
  ALL_VIDEO_CAPTION_STYLES,
} from "@/UILibrary/VideoCaptionStylePicker";
import { VideoFontPicker } from "@/UILibrary/VideoFontPicker";
import { VideoScenes, type SceneTransitionStyle } from "@/UILibrary/videoscenes";
import { TasteReferenceBoard } from "@/UILibrary/TasteReferenceBoard";
import { FrameByFramePreviewPanel } from "@/UILibrary/FrameByFramePreviewPanel";
import {
  BrandMotionPresetsPanel,
  type BrandColorLockConfig,
} from "@/UILibrary/BrandMotionPresetsPanel";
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
import { VideoNarrationInput } from "@/UILibrary/VideoNarrationInput";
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
} from "@/UILibrary/ThreeDimensionalIcons";
import {
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from "@/UILibrary/CaptionPreviewWords";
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
} from "@/UILibrary/ModernToggleSwitch";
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

  onTranscribeAndPlan?: (
    audioFile: File,
    brandNamesHint?: string,
    durationSecondsHint?: number,
    creatorStyleOverride?: string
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
  facelessBgmMood = "upbeat",
  onBgmMoodChange,
  userId = "",
  selectedBgmTrackId = AWS_BGM_TRACKS[0]?.id || "not-for-nothing-otis-mcdonald",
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
}) => {
  const [disableCustomUploads, setDisableCustomUploads] = useState<boolean>(false);
  const assetUsageMode: AssetUsageMode = fromBackendAssetMode(assetSourceMode, disableCustomUploads);
  const handleAssetUsageModeChange = (nextMode: AssetUsageMode) => {
    setDisableCustomUploads(nextMode === "no-uploads");
    onAssetSourceModeChange?.(toBackendAssetMode(nextMode));
    if (nextMode === "no-uploads" || nextMode === "platform") {
      onUploadedImageFilesChange?.([]);
      setSceneCustomImageFiles({});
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

  // Transcribed state
  const [transcriptText, setTranscriptText] = useState("");
  const [editableTranscript, setEditableTranscript] = useState("");
  const [plannedTranscriptSnapshot, setPlannedTranscriptSnapshot] = useState("");
  const [isTranscriptDirty, setIsTranscriptDirty] = useState(false);
  const [showTranscriptionModal, setShowTranscriptionModal] = useState(false);
  const transcriptionInFlightRef = useRef(false);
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

  const DEFAULT_BGM_TRACK_ID = AWS_BGM_TRACKS[0]?.id || "not-for-nothing-otis-mcdonald";

  const normalizeBgmTrackId = (rawId?: string): string => {
    const clean = String(rawId || "").trim();
    if (!clean) return DEFAULT_BGM_TRACK_ID;
    const exact = AWS_BGM_TRACKS.find((t) => t.id === clean);
    if (exact) return exact.id;
    const byPath = AWS_BGM_TRACKS.find((t) => t.path !== "none" && t.path.includes(clean));
    if (byPath) return byPath.id;
    return DEFAULT_BGM_TRACK_ID;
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
    if (bgmSourceMode === "custom" && customBgmUrl) {
      return {
        enabled: true,
        source: "custom" as const,
        trackId: "custom",
        url: customBgmUrl,
        customFile: customBgmFile,
        volume: normalizedBgmVolume,
      };
    }
    if (selectedBgmTrack === "none") {
      return { enabled: false, source: "none" as const, trackId: "none", url: "", customFile: null as File | null, volume: 0 };
    }
    const found =
      AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) ||
      AWS_BGM_TRACKS.find((t) => t.path !== "none" && t.path.includes(selectedBgmTrack)) ||
      AWS_BGM_TRACKS[0];
    const url = found ? getBgmTrackAudioUrl(found, "16:9") : "";
    return {
      enabled: Boolean(url),
      source: (url ? "library" : "none") as "library" | "none",
      trackId: found?.id || selectedBgmTrack,
      url,
      customFile: null as File | null,
      volume: url ? normalizedBgmVolume : 0,
    };
  }, [isBgmActive, bgmSourceMode, customBgmUrl, customBgmFile, selectedBgmTrack, normalizedBgmVolume]);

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
      const res = await fetch("/api/videos/plan-faceless-video", {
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
        }),
      });
      const data = await res.json().catch(() => ({}));
      const replanned = data?.sceneBlueprint?.[0];
      if (!res.ok || !data?.ok || !replanned) {
        throw new Error(data?.error || `Failed to re-plan Scene ${sceneIdx + 1}. Please retry.`);
      }
      const sceneNum = targetScene.sceneNumber || sceneIdx + 1;
      const replannedImg = replanned.assetUrl || replanned.brollUrl || data?.brollUrls?.[1] || data?.brollUrls?.["1"];
      setSceneBlueprint((prev) =>
        prev.map((sc, idx) =>
          idx === sceneIdx
            ? {
                ...replanned,
                sceneNumber: sceneNum,
                duration: targetScene.duration || replanned.duration,
                narrationSegment: targetScene.narrationSegment || replanned.narrationSegment,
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

  const processNarrationFile = (file: File) => {
    if (!isValidMediaFile(file, true)) {
      setLocalPlanningError("Unsupported file format. Please upload MP3, WAV, M4A, AAC, OGG, FLAC, WEBM, or MP4.");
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

    mediaEl.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      const rawDuration = mediaEl.duration;
      cleanupProbe();

      if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
        setLocalPlanningError("Unable to read this audio file. Please upload a valid audio or MP4 file.");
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

  // Trigger transcription
  const triggerTranscription = (file: File, durationSecondsHint?: number) => {
    if (!onTranscribeAndPlan || isPlanning || transcriptionInFlightRef.current) return;
    transcriptionInFlightRef.current = true;
    setShowTranscriptionModal(true);
    setLocalPlanningError(null);
    onClearPlanningError?.();

    onTranscribeAndPlan(file, topicTitle, durationSecondsHint)
      .then((planRes) => {
        if (!planRes) {
          setLocalPlanningError("Transcription did not return a plan. Please try again.");
          return;
        }
        const text = planRes.transcript || "";
        setTranscriptText(text);
        setEditableTranscript(text);
        setPlannedTranscriptSnapshot(text.trim());
        setIsTranscriptDirty(false);
        setTranscriptSegments(planRes.segments || []);
        setOriginalWords(planRes.words || []);
        setSceneBlueprint(planRes.sceneBlueprint || []);
        onSceneBlueprintChange?.(planRes.sceneBlueprint || []);
        setBrollUrls(planRes.brollUrls || {});
        setSfxEvents(Array.isArray(planRes.sfxEvents) ? planRes.sfxEvents : []);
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
        console.error("[AUTO_TRANSCRIBE_ERROR]", err);
        setLocalPlanningError(
          err instanceof Error && err.message
            ? err.message
            : "Transcription failed. Please check your audio and try again."
        );
        setShowTranscriptionModal(true);
      })
      .finally(() => {
        transcriptionInFlightRef.current = false;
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

    if (sceneBlueprint.length > 0 && !transcriptChanged) {
      setIsTranscriptDirty(false);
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
      const res = await fetch("/api/videos/plan-faceless-video", {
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
      } else {
        throw new Error("AI Scene JSON could not be generated. Please retry.");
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
      durationSeconds: audioDurationSec || 60,
      topicTitle: topicTitle.trim() || "",
      backgroundTheme: compiled?.backgroundTheme || activeBackgroundTheme || backgroundTheme || "solid-white",
      canvasTexture,
      motionBlurShutterAngle,
      renderQualityMode,
      brandColorLock: brandColorLock.enabled ? brandColorLock : undefined,
      fontFamily: compiled?.fontFamily || activeFont,
      accentFont: activeAccentFont,
      bgmEnabled: resolvedMusicConfig.enabled,
      bgmSourceMode: resolvedMusicConfig.source === "custom" ? "custom" : "library",
      customBgmFile: resolvedMusicConfig.customFile,
      visualTheme: activeVisualTheme,
      showCaptions: typeof compiled?.showCaptions === "boolean" ? compiled.showCaptions : isCaptionsEnabled,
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
      bgmUrl: resolvedMusicConfig.url,
      bgmTrackId: resolvedMusicConfig.trackId,
      userMediaClips,
      sceneCustomImageFiles,
      removeAiWatermark,
      autoDucking,
      duckingStrength,
      duckingDb: duckingStrength === "gentle" ? -8 : duckingStrength === "podcast" ? -20 : -14,
      sceneTransitionStyle: (compiled?.sceneTransitionStyle as SceneTransitionStyle) || sceneTransitionStyle,
      textLayers: compiled?.textLayers ?? editorLayerOverrides.textLayers,
      imageLayers: compiled?.imageLayers ?? editorLayerOverrides.imageLayers,
      mediaLayers: compiled?.mediaLayers ?? editorLayerOverrides.mediaLayers,
      mediaKey: uploadedMediaKey || undefined,
    };
  };

  const syncCompiledProject = (compiled: Partial<FacelessLongVideoProps>) => {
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
    setEditorLayerOverrides({
      textLayers: compiled.textLayers,
      imageLayers: compiled.imageLayers,
      mediaLayers: compiled.mediaLayers,
    });
    if (compiled.fontFamily) {
      setActiveFont(compiled.fontFamily);
      onFontFamilyChange?.(compiled.fontFamily);
    }
    if (compiled.backgroundTheme) {
      setActiveBackgroundTheme(compiled.backgroundTheme);
      onBackgroundThemeChange?.(compiled.backgroundTheme);
    }
    if (typeof compiled.showCaptions === "boolean") {
      setIsCaptionsEnabled(compiled.showCaptions);
      onShowCaptionsChange?.(compiled.showCaptions);
    }
    if (compiled.subtitleStyle) onSubtitleStyleChange?.(compiled.subtitleStyle);
    if (compiled.captionPosition) onCaptionPositionChange?.(compiled.captionPosition);
    if (compiled.sceneTransitionStyle) {
      setSceneTransitionStyle(compiled.sceneTransitionStyle as SceneTransitionStyle);
    }
    if (typeof compiled.bgmVolume === "number") {
      const nextVol = clampNormalizedVolume(compiled.bgmVolume, 0.12);
      setNormalizedBgmVolume(nextVol);
      onBgmVolumeChange?.(nextVol);
    }
    if (typeof compiled.enableSfx === "boolean") {
      onEnableSfxChange?.(compiled.enableSfx);
    }
  };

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

      {/* ── ROW 1: Studio Stepper Row ── */}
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

      {/* ── ROW 2: Scrollable Studio Workspace ── */}
      <div ref={workspaceRef} className="flex-1 overflow-y-auto px-3 sm:px-8 lg:px-12 py-4 sm:py-6">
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
            <div className="faceless-step-panel space-y-6">
              {/* Studio Summary Dashboard — Visually Distinct from Numbered Workflow Steps */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-8 lg:p-10 shadow-xs relative overflow-hidden">
                <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b border-slate-200/80">
                  <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-slate-500 font-mono">
                    <span className="h-2 w-2 rounded-full bg-orange-500" />
                    Studio Overview · Project Summary
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Read-only guide · 6 Creation Steps
                  </span>
                </div>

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
                        1080p HD Export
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

                    {/* Primary Action Zone */}
                    <div className="pt-3 sm:pt-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-3.5">
                        <button
                          type="button"
                          onClick={() => setCurrentStep(1)}
                          className="relative overflow-hidden inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-black shadow-md shadow-slate-900/20 hover:-translate-y-0.5 active:scale-[0.985] transition-all cursor-pointer group"
                        >
                          <Sparkles size={16} className="text-orange-400" />
                          <span>Start Creating (Step 1)</span>
                          <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform shrink-0" />
                        </button>
                        <a
                          href="https://www.youtube.com/@Itnavideo"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-xs font-bold shadow-2xs active:scale-95 transition cursor-pointer group"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            className="w-3.5 h-3.5 text-[#FF0000] fill-current group-hover:scale-110 transition-transform"
                          >
                            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                          </svg>
                          <span>Watch Demo Videos</span>
                        </a>
                      </div>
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

                {/* ── ROW 2: 7-Step Interactive Pipeline Cards Matching Studio Stepper ── */}
                <div className="pt-10 sm:pt-12 relative">
                  {/* Subtle section label */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5 px-1">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-400 font-mono">
                      Creation Pipeline (Steps 1–6)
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
                        bullets: ["MP3, WAV, M4A (Up to 5m)", "Word-Sync & Transcript"],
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
                        handFont: '"Kalam", cursive',
                        numTilt: "-rotate-3",
                        stepNumber: 2,
                        phase: "Audio",
                        title: "Music, Ducking & SFX",
                        time: "~10s",
                        icon: Music,
                        cardBg: "bg-gradient-to-br from-sky-50/85 via-white to-cyan-50/30 border-sky-200/90 hover:border-sky-400 hover:shadow-sky-500/15",
                        iconWrap: "bg-sky-600 text-white shadow-sky-600/30",
                        numColor: "text-sky-600",
                        sticker: "🎵 Auto-Mastered",
                        stickerBg: "bg-sky-100/90 text-sky-800 border-sky-200",
                        bullets: ["Background Music & Ducking", "Scene-Synced Sound FX"],
                        widget: (
                          <div className="rounded-xl bg-white/90 border border-sky-200/80 p-2.5 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="h-6 w-6 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                                <Music size={11} />
                              </div>
                              <span className="text-[10px] font-bold text-slate-700 truncate">BGM • -14 dB • SFX</span>
                            </div>
                          </div>
                        ),
                      },
                      {
                        step: "Step 3",
                        numLabel: "03",
                        handFont: '"Architects Daughter", cursive',
                        numTilt: "rotate-3",
                        stepNumber: 3,
                        phase: "Captions",
                        title: "Kinetic Captions",
                        time: "~10s",
                        icon: Zap,
                        cardBg: "bg-gradient-to-br from-amber-50/90 via-white to-yellow-50/40 border-amber-200/90 hover:border-amber-400 hover:shadow-amber-500/15",
                        iconWrap: "bg-amber-600 text-white shadow-amber-600/30",
                        numColor: "text-amber-600",
                        sticker: "💬 32+ Presets",
                        stickerBg: "bg-amber-100/90 text-amber-800 border-amber-200",
                        bullets: ["Word-by-Word Pop", "Pacing & Safe-Zone"],
                        widget: (
                          <div className="rounded-xl bg-slate-900 border border-amber-300/40 p-2 flex items-center justify-center gap-1.5 shadow-2xs">
                            <span className="text-[10px] font-black text-white/70">STAY</span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 animate-pulse">
                              LOCKED
                            </span>
                            <span className="text-[10px] font-black text-white/70">IN</span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 4",
                        numLabel: "04",
                        handFont: '"Indie Flower", cursive',
                        numTilt: "-rotate-3",
                        stepNumber: 4,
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
                        step: "Step 5",
                        numLabel: "05",
                        handFont: '"Caveat", cursive',
                        numTilt: "-rotate-6",
                        stepNumber: 5,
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
                        step: "Step 6",
                        numLabel: "06",
                        handFont: '"Kalam", cursive',
                        numTilt: "rotate-2",
                        stepNumber: 6,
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
                    ].map((item) => {
                      const IconC = item.icon;
          return (
                        <div
                          key={item.step}
                          className={`faceless-pipeline-card p-4 sm:p-5 rounded-2xl border ${item.cardBg} hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden`}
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
              STEP 1: UPLOAD (Shared VideoNarrationInput)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <VideoNarrationInput
              showTitleInput={false}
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
              onTriggerFileBrowse={() => audioInputRef.current?.click()}
              onDropFile={handleNarrationDrop}
              onRecordedFile={processNarrationFile}
              onReplaceSource={() => {
                audioInputRef.current?.click();
              }}
              onClearSource={() => {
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
                setTranscriptText("");
                setEditableTranscript("");
                setTranscriptSegments([]);
                setOriginalWords([]);
                setSceneBlueprint([]);
                onSceneBlueprintChange?.([]);
                setBrollUrls({});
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

              <AssetUsageSelector
                value={assetUsageMode}
                onChange={handleAssetUsageModeChange}
              />

              {allowsCustomUploads(assetUsageMode) && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-black text-slate-900">
                        Custom Images &amp; Clips ({uploadedImageFiles.length} selected)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {assetUsageMode === "custom"
                          ? "Only your uploaded images and clips will be used (Itnavideo assets disabled)."
                          : "Your uploaded assets will be blended with Itnavideo's built-in library."}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold transition cursor-pointer shrink-0">
                      <UploadCloud size={14} />
                      <span>Upload Assets</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        className="hidden"
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length > 0) {
                            onUploadedImageFilesChange?.([...uploadedImageFiles, ...files]);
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
                            onClick={() =>
                              onUploadedImageFilesChange?.(uploadedImageFiles.filter((_, i) => i !== idx))
                            }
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
            </div>
          )}


          {/* ══════════════════════════════════════════════════════════════
              STEP 2: AUDIO & MUSIC (Consolidated: Music, Ducking, Sound Effects)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 2 && (
            <div className="faceless-step-panel space-y-4 sm:space-y-6">
              {/* Clear 2-Tab Audio Section Switcher */}
              <div className="grid grid-cols-2 gap-1 sm:gap-1.5 p-1 sm:p-1.5 rounded-2xl bg-slate-100 border border-slate-200 max-w-2xl mx-auto">
                <button
                  type="button"
                  onClick={() => setAudioSectionTab("music")}
                  className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-4 rounded-xl text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                    audioSectionTab === "music"
                      ? "bg-white text-orange-600 shadow-sm ring-1 ring-orange-500/35"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Music size={14} className="shrink-0" />
                  <span className="truncate">Music</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAudioSectionTab("ducking")}
                  className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-4 rounded-xl text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                    audioSectionTab === "ducking"
                      ? "bg-white text-orange-600 shadow-sm ring-1 ring-orange-500/35"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Sliders size={14} className="shrink-0" />
                  <span className="truncate">Auto-Ducking</span>
                </button>
              </div>

              {audioSectionTab === "music" && (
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
                  volume={Math.round(normalizedBgmVolume * 100)}
                  onVolumeChange={(val) => {
                    const nextVol = clampNormalizedVolume(val / 100, 0.12);
                    setNormalizedBgmVolume(nextVol);
                    onBgmVolumeChange?.(nextVol);
                  }}
                  aspectRatio="16:9"
                  customUrl={customBgmUrl}
                  customName={customBgmName}
                  onCustomUpload={(file) => {
                    const url = createTrackedBlobUrl(file, customBgmUrl);
                    setCustomBgmUrl(url);
                    setCustomBgmName(file.name);
                    setCustomBgmFile(file);
                    setBgmSourceMode("custom");
                    setIsBgmActive(true);
                    onBgmEnabledChange?.(true);
                  }}
                  onClearCustom={() => {
                    if (customBgmUrl && customBgmUrl.startsWith("blob:")) {
                      URL.revokeObjectURL(customBgmUrl);
                      createdBlobUrlsRef.current.delete(customBgmUrl);
                    }
                    setCustomBgmUrl("");
                    setCustomBgmName("");
                    setCustomBgmFile(null);
                  }}
                />
              )}

              {audioSectionTab === "ducking" && (
                <AudioDucking
                  autoDucking={autoDucking}
                  onAutoDuckingChange={setAutoDucking}
                  duckingStrength={duckingStrength}
                  onDuckingStrengthChange={setDuckingStrength}
                  isBgmActive={isBgmActive}
                  onGoToMusic={() => setAudioSectionTab("music")}
                  selectedBgmTrack={selectedBgmTrack}
                  bgmSourceMode={bgmSourceMode}
                  customBgmUrl={customBgmUrl}
                />
              )}
            </div>
          )}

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
                pacingStyle={facelessPacingStyle as "clean" | "cinematic" | "documentary" | "dynamic"}
                onPacingStyleChange={(pace) => onPacingStyleChange?.(pace)}
                aspectRatio="16:9"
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
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 5: BACKGROUND CANVAS (Shared VideoBackgroundColorPicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 5 && (
            <div className="faceless-step-panel space-y-6">
              <BrandMotionPresetsPanel
                currentConfig={{
                  backgroundTheme: activeBackgroundTheme,
                  canvasTexture,
                  headingFont: activeFont,
                  accentFont: activeAccentFont,
                  subtitleStyle,
                  pacingStyle: facelessPacingStyle,
                  transitionStyle: sceneTransitionStyle,
                  motionBlurShutterAngle,
                  enableSfx: facelessEnableSfx,
                }}
                brandColorLock={brandColorLock}
                onBrandColorLockChange={setBrandColorLock}
                onApplyPreset={(preset: BrandMotionPreset) => {
                  setActiveBackgroundTheme(preset.backgroundTheme);
                  onBackgroundThemeChange?.(preset.backgroundTheme);
                  setCanvasTexture(preset.canvasTexture);
                  handleSelectPrimaryFont(preset.headingFont);
                  handleSelectAccentFont(preset.accentFont);
                  onSubtitleStyleChange?.(preset.subtitleStyle);
                  onPacingStyleChange?.(preset.pacingStyle);
                  setSceneTransitionStyle(preset.transitionStyle);
                  setMotionBlurShutterAngle(preset.motionBlurShutterAngle);
                  onEnableSfxChange?.(preset.enableSfx);
                }}
              />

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

              <TasteReferenceBoard
                currentThemeId={activeBackgroundTheme}
                currentFontFamily={activeFont}
                currentPacingStyle={facelessPacingStyle}
                currentTransitionStyle={sceneTransitionStyle}
                currentTexture={canvasTexture}
                onApplyColors={(themeId) => {
                  setActiveBackgroundTheme(themeId);
                  onBackgroundThemeChange?.(themeId);
                }}
                onApplyPacingAndTransition={(pacing, transition) => {
                  onPacingStyleChange?.(pacing);
                  setSceneTransitionStyle(transition);
                }}
                onApplyFontAndTexture={(font, texture) => {
                  handleSelectPrimaryFont(font);
                  setCanvasTexture(texture);
                }}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 6: VIDEO SCENES (Clean Storyboard & Visual Library)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 6 && (
            <div className="faceless-step-panel space-y-6">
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

                    <button
                      type="button"
                      onClick={() => openPreRenderModalWithSnapshot()}
                      disabled={isGenerating || !hasNarrationSource || hasUnplannedTranscriptChanges || sceneBlueprint.length === 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition shadow-sm shadow-orange-600/25 cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
                    >
                      <Sparkles size={14} />
                      <span>Render &amp; Download MP4</span>
                    </button>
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
                            if (found) onBgmTrackSelect?.(found.id, getBgmTrackAudioUrl(found, "16:9"));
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
                          onClick={() => setCurrentStep(2)}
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
                          onClick={() => {
                            setAudioSectionTab("ducking");
                            setCurrentStep(2);
                          }}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          Audio ducking settings →
                        </button>
                      </div>

                      {/* Sound Effects are managed internally when local assets are available */}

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
                          onClick={() => setCurrentStep(3)}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          All caption styles →
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* CapCut-Style 16:9 Timeline Video Editor */}
                <VideoEditor
                  initialProps={step8PreviewInputProps as FacelessLongVideoProps & { topicTitle?: string }}
                  userId={userId}
                  isRendering={isGenerating}
                  externalFrame={step8CurrentFrame}
                  onExternalFrameChange={setStep8CurrentFrame}
                  onSyncCompiledProps={(compiled) => {
                    syncCompiledProject(compiled);
                  }}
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

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black text-slate-900">
                      Scene Design Preview &amp; 3-Direction Style Tester
                    </p>
                    <p className="text-xs text-slate-500">
                      Inspect beat-by-beat scene timing or test 3 alternative visual directions before exporting.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFrameByFrameInspector((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition cursor-pointer"
                  >
                    {showFrameByFrameInspector ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{showFrameByFrameInspector ? "Hide Scene Preview" : "Show Scene Preview"}</span>
                  </button>
                </div>

                {showFrameByFrameInspector && (
                  <FrameByFramePreviewPanel
                    scenes={sceneBlueprint}
                    sfxEvents={facelessEnableSfx ? sfxEvents : []}
                    selectedSceneNum={selectedSceneForAssetSwap}
                    currentBackgroundTheme={activeBackgroundTheme}
                    fontFamily={activeFont}
                    aspectRatio="16:9"
                    fps={30}
                    onSeekToFrame={(frame, sceneNum) => {
                      setStep8CurrentFrame(frame);
                      if (sceneNum) setSelectedSceneForAssetSwap(sceneNum);
                    }}
                    onGoToUpload={() => setCurrentStep(1)}
                    onTestStyleDirection={({ backgroundTheme, canvasTexture: nextTexture, transitionStyle, visualTheme: nextVisualTheme, fontFamily: nextFont }) => {
                      setActiveBackgroundTheme(backgroundTheme);
                      onBackgroundThemeChange?.(backgroundTheme);
                      setCanvasTexture(nextTexture);
                      setSceneTransitionStyle(transitionStyle);
                      setActiveVisualTheme(nextVisualTheme);
                      onVisualThemeChange?.(nextVisualTheme);
                      if (nextFont) handleSelectPrimaryFont(nextFont);
                      setBrandColorLock((prev) => (prev.enabled ? { ...prev, enabled: false } : prev));
                      setPendingExportSnapshot(null);
                    }}
                  />
                )}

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

      {/* ── Transcription Progress Modal (Connected to real isPlanning / effectivePlanningError) ── */}
      {showTranscriptionModal && (isPlanning || Boolean(effectivePlanningError)) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transcription-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-2xl">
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
                  Transcribing your audio...
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  We&apos;re converting your audio into text. This may take a few moments.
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
              </div>
            ) : effectivePlanningError ? (
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 border border-red-200">
                  <AlertCircle className="h-7 w-7 text-red-600" />
                </div>
                <h3
                  id="transcription-modal-title"
                  className="text-lg font-extrabold tracking-tight text-slate-900"
                >
                  Transcription couldn&apos;t complete
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {effectivePlanningError}
                </p>
                <div className="mt-6 flex w-full flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleClearPlanningError();
                      setShowTranscriptionModal(false);
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Close
                  </button>
                  {selectedFile && onTranscribeAndPlan && (
                    <button
                      type="button"
                      onClick={() => triggerTranscription(selectedFile, audioDurationSec || undefined)}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      Try Again
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* ── ROW 3: Sticky Bottom Action Bar ── */}
      <div className="shrink-0 border-t border-slate-200/90 bg-white/95 backdrop-blur-xl px-3 sm:px-8 lg:px-12 py-2.5 sm:py-3.5 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:flex-nowrap sm:items-center sm:justify-between gap-2 shadow-lg">
        {/* Left Side: Back button + Step info */}
        <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-3 min-w-0">
          {currentStep > 0 && (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="px-3 sm:px-3.5 py-2 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer shrink-0"
            >
              Back
            </button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-slate-700 bg-slate-100/90 px-2.5 sm:px-3.5 py-1.5 rounded-full border border-slate-200/80 shrink-0 font-mono">
            {currentStep === 0 ? (
              <span>
                <span className="hidden sm:inline">7 Steps • </span>Up to 5 min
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
        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto sm:ml-auto justify-end">
          {currentStep < FACELESS_STEPS[FACELESS_STEPS.length - 1].step ? (
            <button
              type="button"
              disabled={
                currentStep === 1 &&
                (isPlanning ||
                  isReplanningFromTranscript ||
                  !Boolean((editableTranscript || transcriptText).trim()))
              }
              onClick={() => {
                if (currentStep === 1) {
                  void handleApplyAndReplanTranscript();
                } else {
                  setCurrentStep(currentStep + 1);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-[10px] bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black transition-all cursor-pointer shadow-md shadow-orange-500/25 active:scale-95 disabled:opacity-45 disabled:pointer-events-none group max-w-[210px] sm:max-w-none"
            >
              <span className="truncate">
                {currentStep === 0
                  ? "Start Creating"
                  : currentStep === 1 && isPlanning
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

