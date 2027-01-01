/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import { EditorialTranscriptPanel } from "@/components/dashboard";
import {
  AssetUsageSelector,
  type AssetUsageMode,
  allowsCustomUploads,
} from "@/components/dashboard/shared/AssetUsageSelector";
import {
  Sparkles,
  Upload,
  Video,
  Film,
  Check,
  CheckCircle2,
  Loader2,
  Play,
  Pause,
  Layers,
  Music,
  Volume2,
  FileText,
  Eye,
  X,
  Wand2,
  Scissors,
  ZoomIn,
  Plus,
  ArrowUp,
  ArrowDown,
  Sliders,
  Activity,
  CornerDownLeft,
  Calculator,
  Columns,
  Clock,
  Search,
  RotateCcw,
  Maximize2,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Trash2,
  CheckCheck,
  Tag,
  Tv,
  Type,
  Palette,
  Sparkle,
  Film as FilmIcon,
} from "lucide-react";
import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { StudioStepper, StudioBottomBar } from "@/components/dashboard/shared/StudioStepper";
import StudioSfxToggle from "@/components/dashboard/shared/StudioSfxToggle";
import { StudioOverviewStep } from "@/components/dashboard/shared/StudioOverviewStep";
import { BackgroundMusic } from "@/components/studio/BackgroundMusic";
import { AudioDucking } from "@/components/studio/AudioDucking";
import { SoundEffects } from "@/components/studio/SoundEffects";
import { KINETIC_ANIMATION_CATALOG } from "@/services/ai/aiPolisherDirector";
import {
  AWS_BGM_TRACKS,
  getBgmTrackAudioUrl,
  type LibraryBgmTrack,
} from "@/components/studio/BackgroundMusic";
import {
  THIRTY_TWO_CAPTION_STYLES,
  renderPreviewCaptionWords,
} from "@/components/studio/CaptionPreviewWords";
import {
  CREATOR_STYLE_BUNDLES,
  type CreatorStyleBundle,
} from "@/video-components/16x9/catalogs/facelessVideoCatalog";
import {
  formatFaceSafePlacementLabel,
  type FacecamVisualBeat,
  type FaceSafePlacement,
} from "@/services/ai/facecamBeatPlanner";

export const YOUTUBE_VIDEO_CREATOR_STEPS = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Creators", desc: "Pick Creator Style" },
  { step: 2, title: "Upload", desc: "Facecam Video" },
  { step: 4, title: "Edit & Download", desc: "Review & Export" },
] as const;

export const YOUTUBE_VIDEO_MANUAL_STEPS = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Creators", desc: "1-Click or Skip" },
  { step: 2, title: "Upload", desc: "Facecam & Screen Assets" },
  { step: 3, title: "Music", desc: "Soundtrack & Audio" },
  { step: 4, title: "Edit & Download", desc: "Director & Export" },
] as const;

export const POLISHER_STEPS = YOUTUBE_VIDEO_MANUAL_STEPS;

export interface UploadedMediaItem {
  id: string;
  file: File;
  type: "video" | "image";
  previewUrl: string;
  name: string;
  size: number;
  durationSeconds?: number;
  trimStart?: number;
  trimEnd?: number;
}

export type OverlayPosition = "top-right" | "top-left" | "bottom-right" | "bottom-left" | "center";

export interface UploadedLayerItem {
  id: string;
  file: File;
  type: "image" | "video";
  previewUrl: string;
  name: string;
  title: string;
  position?: OverlayPosition;
  startSeconds?: number;
  durationSeconds?: number;
}

export interface ArrowCalloutConfig {
  enabled: boolean;
  label: string;
  direction: "down-left" | "down-right" | "up-right" | "up-left";
  color: string;
  atSeconds: number;
  durationSeconds?: number;
}

export interface EquationFormulaConfig {
  enabled: boolean;
  step1: { value: string; label: string; accentColor?: string };
  operator1: string;
  step2: { value: string; label: string; accentColor?: string };
  operator2: string;
  result: { value: string; label: string; accentColor?: string };
  atSeconds: number;
  durationSeconds?: number;
}

export interface ComparisonBannerConfig {
  enabled: boolean;
  left: { tag: string; title: string; description?: string; isWinner?: boolean };
  right: { tag: string; title: string; description?: string; isWinner?: boolean };
  atSeconds: number;
  durationSeconds?: number;
}

export interface AiVideoPolisherStudioProps {
  primaryMediaList: UploadedMediaItem[];
  onPrimaryMediaListChange: (items: UploadedMediaItem[]) => void;

  overlayLayerList: UploadedLayerItem[];
  onOverlayLayerListChange: (items: UploadedLayerItem[]) => void;

  assetUsageMode?: AssetUsageMode;
  onAssetUsageModeChange?: (mode: AssetUsageMode) => void;

  videoTitle: string;
  onVideoTitleChange: (val: string) => void;

  silenceJumpCuts: boolean;
  onSilenceJumpCutsChange: (val: boolean) => void;

  silenceSensitivity: "tight" | "normal" | "gentle";
  onSilenceSensitivityChange: (val: "tight" | "normal" | "gentle") => void;

  smartPunchIns: boolean;
  onSmartPunchInsChange: (val: boolean) => void;

  punchInIntensity: "subtle" | "medium" | "dramatic";
  onPunchInIntensityChange: (val: "subtle" | "medium" | "dramatic") => void;

  captionStyle: string;
  onCaptionStyleChange: (val: string) => void;

  bgmTrackId: string;
  onBgmTrackIdChange: (val: string) => void;

  bgmVolume: number;
  onBgmVolumeChange: (val: number) => void;

  customBgmFile: File | null;
  onCustomBgmFileSelect: (file: File | null) => void;

  enableSfx: boolean;
  onEnableSfxChange: (val: boolean) => void;

  editorialTranscript: string;
  onEditorialTranscriptChange: (val: string) => void;

  // Visual Callout Cards
  curvedArrowConfig?: ArrowCalloutConfig;
  onCurvedArrowConfigChange?: (val: ArrowCalloutConfig) => void;

  equationFormulaConfig?: EquationFormulaConfig;
  onEquationFormulaConfigChange?: (val: EquationFormulaConfig) => void;

  comparisonBannerConfig?: ComparisonBannerConfig;
  onComparisonBannerConfigChange?: (val: ComparisonBannerConfig) => void;

  onGenerate: () => void;
  isGenerating: boolean;

  removeAiWatermark?: boolean;
  onRemoveAiWatermarkChange?: (val: boolean) => void;

  creatorStyle?: string;
  onCreatorStyleChange?: (id: string | null) => void;

  facecamBeats?: FacecamVisualBeat[];
  onFacecamBeatsChange?: (beats: FacecamVisualBeat[]) => void;
  onPlanFacecamBeats?: (
    targetItem?: UploadedMediaItem,
    creatorStyleOverride?: string
  ) => Promise<FacecamVisualBeat[]>;
  isPlanningBeats?: boolean;
  planningBeatsError?: string | null;
}

export function TalkingHeadVideoStudio({
  primaryMediaList = [],
  onPrimaryMediaListChange,
  overlayLayerList = [],
  onOverlayLayerListChange,
  assetUsageMode = "hybrid",
  onAssetUsageModeChange,
  videoTitle = "",
  onVideoTitleChange,
  silenceJumpCuts = true,
  onSilenceJumpCutsChange,
  silenceSensitivity = "normal",
  onSilenceSensitivityChange,
  smartPunchIns = true,
  onSmartPunchInsChange,
  punchInIntensity = "medium",
  onPunchInIntensityChange,
  captionStyle = "glow-viral",
  onCaptionStyleChange,
  bgmTrackId = "parasail",
  onBgmTrackIdChange,
  bgmVolume = 0.12,
  onBgmVolumeChange,
  customBgmFile = null,
  onCustomBgmFileSelect,
  enableSfx = true,
  onEnableSfxChange,
  editorialTranscript = "",
  onEditorialTranscriptChange,
  curvedArrowConfig = {
    enabled: false,
    label: "KEY EVIDENCE",
    direction: "down-left",
    color: "#EF4444",
    atSeconds: 4,
    durationSeconds: 3.5,
  },
  onCurvedArrowConfigChange,
  equationFormulaConfig = {
    enabled: false,
    step1: { value: "1,000 VIEWS", label: "TRAFFIC", accentColor: "#38BDF8" },
    operator1: "×",
    step2: { value: "$5 RPM", label: "MONETIZATION", accentColor: "#FACC15" },
    operator2: "=",
    result: { value: "$5,000", label: "TOTAL PROFIT", accentColor: "#22C55E" },
    atSeconds: 6,
    durationSeconds: 5,
  },
  onEquationFormulaConfigChange,
  comparisonBannerConfig = {
    enabled: false,
    left: { tag: "STANDARD", title: "Raw Takes", description: "Dead silence & shaky pacing", isWinner: false },
    right: { tag: "PRO POLISHED", title: "Itnavideo AI", description: "Tight cuts, punch-ins & 1080p", isWinner: true },
    atSeconds: 10,
    durationSeconds: 5,
  },
  onComparisonBannerConfigChange,
  onGenerate,
  isGenerating,
  removeAiWatermark = true,
  onRemoveAiWatermarkChange,
  creatorStyle = "",
  onCreatorStyleChange,
  facecamBeats = [],
  onFacecamBeatsChange,
  onPlanFacecamBeats,
  isPlanningBeats = false,
  planningBeatsError = null,
}: AiVideoPolisherStudioProps) {
  // Workflow Mode & Stepper State
  const [workflowMode, setWorkflowMode] = useState<"creators" | "manual">("creators");
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [localCreatorBundleId, setLocalCreatorBundleId] = useState<string | null>(creatorStyle || null);
  const activeCreatorBundleId = creatorStyle !== undefined ? (creatorStyle || null) : localCreatorBundleId;
  const activeSteps = useMemo(
    () => (workflowMode === "creators" ? [...YOUTUBE_VIDEO_CREATOR_STEPS] : [...YOUTUBE_VIDEO_MANUAL_STEPS]),
    [workflowMode]
  );

  const applyCreatorBundle = (bundle: CreatorStyleBundle, advanceToUpload = true) => {
    setLocalCreatorBundleId(bundle.id);
    onCreatorStyleChange?.(bundle.id);

    if (bundle.subtitleStyle) {
      onCaptionStyleChange(bundle.subtitleStyle);
    }
    if (typeof bundle.bgmVolumePercent === "number") {
      onBgmVolumeChange(bundle.bgmVolumePercent / 100);
    }
    if (typeof bundle.enableSfx === "boolean") {
      onEnableSfxChange(bundle.enableSfx);
    }

    // Cohesive facecam pacing & zoom defaults tuned per creator
    onSilenceJumpCutsChange(true);
    onSilenceSensitivityChange(bundle.id === "sara-finance" ? "tight" : "normal");
    onSmartPunchInsChange(true);
    onPunchInIntensityChange(bundle.id === "sara-finance" ? "dramatic" : "subtle");

    if (advanceToUpload) {
      setCurrentStep(2);
    }
  };
  const [bgmSourceMode, setBgmSourceMode] = useState<"library" | "custom">("library");
  const [customBgmUrl, setCustomBgmUrl] = useState<string>("");
  const [autoDucking, setAutoDucking] = useState<boolean>(true);
  const [duckingStrength, setDuckingStrength] = useState<"gentle" | "balanced" | "podcast">("balanced");

  // Audio audition state
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Music category tab
  const [musicCategory, setMusicCategory] = useState<string>("All");

  // Caption search and category tab
  const [captionCategoryTab, setCaptionCategoryTab] = useState<string>("All");
  const [captionSearchQuery, setCaptionSearchQuery] = useState<string>("");

  // Callouts tab
  const [calloutTab, setCalloutTab] = useState<"arrows" | "formula" | "comparison">("arrows");

  // Word replacer state
  const [wordToFind, setWordToFind] = useState("");
  const [wordToReplace, setWordToReplace] = useState("");
  const [replaceNotice, setReplaceNotice] = useState<string | null>(null);

  // Stop audition audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleToggleAudition = (track: LibraryBgmTrack) => {
    if (track.id === "none") {
      if (audioRef.current) audioRef.current.pause();
      setPlayingTrackId(null);
      return;
    }

    if (playingTrackId === track.id) {
      if (audioRef.current) audioRef.current.pause();
      setPlayingTrackId(null);
    } else {
      if (audioRef.current) audioRef.current.pause();
      const url = getBgmTrackAudioUrl(track);
      const audio = new Audio(url);
      audio.volume = Math.max(0.1, Math.min(1, bgmVolume * 2.5));
      audio.play().catch(() => {});
      audio.onended = () => setPlayingTrackId(null);
      audioRef.current = audio;
      setPlayingTrackId(track.id);
    }
  };

  // Primary media handlers
  const handlePrimaryMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newItems: UploadedMediaItem[] = Array.from(files).map((f: File): UploadedMediaItem => ({
      id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file: f,
      type: (f.type.startsWith("image/") ? "image" : "video") as "image" | "video",
      previewUrl: URL.createObjectURL(f),
      name: f.name,
      size: f.size,
      trimStart: 0,
      trimEnd: 0,
    }));

    onPrimaryMediaListChange([...primaryMediaList, ...newItems]);
    if (e.target) e.target.value = "";
  };

  const removePrimaryMedia = (id: string) => {
    const target = primaryMediaList.find((m) => m.id === id);
    if (target?.previewUrl) {
      try {
        URL.revokeObjectURL(target.previewUrl);
      } catch {}
    }
    onPrimaryMediaListChange(primaryMediaList.filter((m) => m.id !== id));
  };

  const moveMediaUp = (idx: number) => {
    if (idx <= 0) return;
    const copy = [...primaryMediaList];
    const temp = copy[idx - 1];
    copy[idx - 1] = copy[idx];
    copy[idx] = temp;
    onPrimaryMediaListChange(copy);
  };

  const moveMediaDown = (idx: number) => {
    if (idx >= primaryMediaList.length - 1) return;
    const copy = [...primaryMediaList];
    const temp = copy[idx + 1];
    copy[idx + 1] = copy[idx];
    copy[idx] = temp;
    onPrimaryMediaListChange(copy);
  };

  // Overlay layer handlers (PIP)
  const handleLayerSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newLayers: UploadedLayerItem[] = Array.from(files).map((f: File): UploadedLayerItem => ({
      id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file: f,
      type: (f.type.startsWith("video/") ? "video" : "image") as "image" | "video",
      previewUrl: URL.createObjectURL(f),
      name: f.name,
      title: f.name.replace(/\.[^/.]+$/, ""),
      position: "top-right",
      startSeconds: 3,
      durationSeconds: 4,
    }));

    onOverlayLayerListChange([...overlayLayerList, ...newLayers]);
    if (e.target) e.target.value = "";
  };

  const removeLayerItem = (id: string) => {
    const target = overlayLayerList.find((l) => l.id === id);
    if (target?.previewUrl) {
      try {
        URL.revokeObjectURL(target.previewUrl);
      } catch {}
    }
    onOverlayLayerListChange(overlayLayerList.filter((l) => l.id !== id));
  };

  // Filtered Music Tracks
  const filteredTracks = useMemo(() => {
    if (musicCategory === "All") return AWS_BGM_TRACKS;
    return AWS_BGM_TRACKS.filter((t) => t.category.toLowerCase() === musicCategory.toLowerCase());
  }, [musicCategory]);

  const musicCategories = useMemo(() => {
    const cats = Array.from(new Set(AWS_BGM_TRACKS.map((t) => t.category))).filter((c) => c !== "Mute");
    return ["All", ...cats, "Mute"];
  }, []);

  // Filtered Caption Styles
  const filteredCaptionStyles = useMemo(() => {
    let result = THIRTY_TWO_CAPTION_STYLES;
    if (captionCategoryTab !== "All") {
      result = result.filter((s) => (s.category || "").toLowerCase() === captionCategoryTab.toLowerCase());
    }
    if (captionSearchQuery.trim()) {
      const q = captionSearchQuery.toLowerCase();
      result = result.filter(
        (s) => s.name.toLowerCase().includes(q) || ((s as { description?: string }).description || "").toLowerCase().includes(q)
      );
    }
    return result;
  }, [captionCategoryTab, captionSearchQuery]);

  const captionCategories = useMemo(() => {
    const cats = Array.from(new Set(THIRTY_TWO_CAPTION_STYLES.map((s) => s.category)));
    return ["All", ...cats];
  }, []);

  // Word Replacer
  const applyWordReplacement = () => {
    if (!wordToFind.trim()) return;
    const pattern = new RegExp(wordToFind.trim(), "gi");
    const updated = editorialTranscript.replace(pattern, wordToReplace.trim());
    if (updated !== editorialTranscript) {
      onEditorialTranscriptChange(updated);
      setReplaceNotice(`Replaced "${wordToFind}" with "${wordToReplace}"`);
      setTimeout(() => setReplaceNotice(null), 3000);
      setWordToFind("");
      setWordToReplace("");
    } else {
      setReplaceNotice(`"${wordToFind}" was not found in transcript.`);
      setTimeout(() => setReplaceNotice(null), 3000);
    }
  };

  // Preview Helpers
  const activePrimary = primaryMediaList[0];
  const activeOverlay = overlayLayerList[0];
  const selectedTrackObj = useMemo(() => {
    return AWS_BGM_TRACKS.find((t) => t.id === bgmTrackId) || AWS_BGM_TRACKS[0];
  }, [bgmTrackId]);

  const liveZoomScale = smartPunchIns
    ? punchInIntensity === "subtle"
      ? 1.05
      : punchInIntensity === "dramatic"
      ? 1.18
      : 1.12
    : 1.0;

  const canProceedToMusic = primaryMediaList.length > 0;
  const canProceedToStyle = true;
  const canProceedToPreview = true;

  return (
    <div className="w-full h-full flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-50/70 text-slate-800">
      {/* Unified Stepper + Creators vs Manual Switcher */}
      <div className="w-full border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8 py-2.5 shrink-0">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex-1 flex items-center justify-center min-w-0 overflow-x-auto scrollbar-none">
            <StudioStepper
              steps={activeSteps}
              currentStep={currentStep}
              onStepClick={(step) => {
                if (step >= 3 && primaryMediaList.length === 0) return;
                setCurrentStep(step);
              }}
              allowJumpAhead={primaryMediaList.length > 0}
            />
          </div>

          <div
            className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200/90 shrink-0 mx-auto sm:mx-0"
            role="group"
            aria-label="YouTube Video workflow mode"
          >
            <button
              type="button"
              onClick={() => {
                setWorkflowMode("creators");
                if (currentStep === 3) setCurrentStep(2);
              }}
              className={`px-3 py-1.5 rounded-[10px] text-[11px] font-extrabold transition cursor-pointer ${
                workflowMode === "creators"
                  ? "bg-white text-orange-600 shadow-xs border border-orange-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Creators
            </button>
            <button
              type="button"
              onClick={() => setWorkflowMode("manual")}
              className={`px-3 py-1.5 rounded-[10px] text-[11px] font-extrabold transition cursor-pointer ${
                workflowMode === "manual"
                  ? "bg-white text-slate-900 shadow-xs border border-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Manual
            </button>
          </div>
        </div>
      </div>

      {/* Main Studio Body */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 pb-28">
        <div className="max-w-5xl mx-auto space-y-6">

          {/* STEP 0: OVERVIEW */}
          {currentStep === 0 && (
            <div className="space-y-4">
              {/* Clear Up-Front Creators vs Manual Entry Bar */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-orange-600">
                    YouTube Video | Facecam · Talking Head Video (16:9)
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5">
                    Choose how you want to edit your facecam video:
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setWorkflowMode("creators");
                      setCurrentStep(1);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-600 text-white text-xs font-black shadow-md shadow-orange-500/20 transition cursor-pointer"
                  >
                    <Sparkles size={14} />
                    <span>Start with Creators</span>
                    <ArrowRight size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkflowMode("manual");
                      setCurrentStep(2);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-orange-300 text-slate-800 text-xs font-extrabold transition cursor-pointer"
                  >
                    <Sliders size={14} className="text-orange-600" />
                    <span>Start Manual</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              <StudioOverviewStep
                badgeTop="⚡ 5h Facecam Edit → 60s"
                planBadge="Paid Plan • 1 Credit/min"
                pipelineBadge="YouTube Video | Facecam · Talking Head (16:9)"
                titlePrefix="YouTube Video – "
                titleHighlight="Facecam (16:9)"
                description="Pick a Creator style or edit manually: upload your facecam talking-head video, apply smart zoom punch-ins, silence jump-cuts, BGM, and kinetic captions."
                aspectRatio="16:9"
                timelineMarkers={["0:00", "1:00", "2:30", "3:45", "5:00 Max"]}
                timelineHandNote="Up to 5 Minutes"
                totalTimeLabel="~50s"
                onStartCreating={() => {
                  setWorkflowMode("creators");
                  setCurrentStep(1);
                }}
                onSelectStep={(s) => setCurrentStep(s)}
                pipelineCards={[
                  {
                    stepNumber: 1,
                    phase: "Creators",
                    title: "Pick Creator Style",
                    time: "~5s",
                    icon: Sparkles,
                    tone: "orange",
                    sticker: "✨ 1-Click Preset",
                    bullets: ["Zoom & Pacing Presets", "Captions & Audio Ready"],
                  },
                  {
                    stepNumber: 2,
                    phase: "Upload",
                    title: "Facecam & Assets",
                    time: "~15s",
                    icon: Video,
                    tone: "sky",
                    sticker: "🎥 Required",
                    bullets: ["Raw Facecam Video", "Optional Screen / Overlays"],
                  },
                  {
                    stepNumber: 4,
                    phase: "Edit & Download",
                    title: "Review & Cloud Export",
                    time: "~20s",
                    icon: Film,
                    tone: "emerald",
                    sticker: "🚀 1080p MP4",
                    bullets: ["Smart Punch-Ins & Cuts", "16:9 YouTube Render"],
                  },
                ]}
              />
            </div>
          )}

          {/* STEP 1: CREATORS (1-Click Creator Style Selection) */}
          {currentStep === 1 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {workflowMode === "creators" ? "Choose a Creator Style" : "Optional Creator Preset"}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Click a creator to apply their captions, zoom intensity, silence-cut pacing, and audio mix, then upload your facecam video.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLocalCreatorBundleId(null);
                    onCreatorStyleChange?.(null);
                    setCurrentStep(2);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer shrink-0 self-start sm:self-center"
                >
                  <span>Skip to Upload</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {CREATOR_STYLE_BUNDLES.map((bundle) => {
                  const isSelected = activeCreatorBundleId === bundle.id;
                  return (
                    <div
                      key={bundle.id}
                      className={`rounded-2xl border-2 p-5 transition-all flex flex-col justify-between gap-4 ${
                        isSelected
                          ? "border-orange-500 bg-orange-50/25 shadow-md ring-2 ring-orange-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300 shadow-xs"
                      }`}
                    >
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
                          <p className="text-xs font-medium text-slate-500">
                            {bundle.inspiredBy} · {bundle.id === "sara-finance" ? "Dynamic Punch-Ins" : "Clean Editorial Zooms"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 capitalize">
                          {bundle.subtitleStyle.replace(/-/g, " ")}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
                          {bundle.id === "sara-finance" ? "Tight Cuts" : "Natural Cuts"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => applyCreatorBundle(bundle, true)}
                        className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-black transition cursor-pointer shadow-sm shadow-orange-600/20"
                      >
                        Use {bundle.name} &amp; Upload Video →
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Upload (Facecam Video & Overlays) */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-fadeIn">
              {/* Project Title Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <Tag size={14} className="text-orange-600" />
                    Project Headline / YouTube Topic
                  </label>
                  <span className="text-[11px] font-semibold text-slate-400">Optional</span>
                </div>
                <input
                  type="text"
                  value={videoTitle}
                  onChange={(e) => onVideoTitleChange(e.target.value)}
                  placeholder="e.g. Master Next.js 16 in 10 Minutes (Complete Guide)"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 text-xs font-medium focus:bg-white focus:border-orange-500 focus:outline-none transition shadow-2xs"
                />
              </div>

              {/* Primary 16:9 Media Takes */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 border border-orange-200 text-orange-600">
                      <Film size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        Primary A-Roll (Talking Head Footage)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Upload raw talking-head webcam/camera footage or shoot takes (MP4/MOV/WebM)
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {primaryMediaList.length} Clip{primaryMediaList.length !== 1 ? "s" : ""}
                  </span>
                </div>

                {/* Upload Box */}
                <label className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 hover:border-orange-500 bg-slate-50/60 hover:bg-orange-50/20 p-8 text-center transition cursor-pointer group">
                  <input
                    type="file"
                    multiple
                    accept="video/mp4,video/quicktime,video/webm,image/png,image/jpeg"
                    onChange={handlePrimaryMediaSelect}
                    className="hidden"
                  />
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-slate-200 text-orange-600 shadow-xs group-hover:scale-105 transition mb-2.5">
                    <Upload size={20} />
                  </div>
                  <p className="text-xs font-black text-slate-800">
                    Click to browse or drop 16:9 video takes here
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Supports up to 5 minutes total runtime • 1920×1080 Full HD
                  </p>
                </label>

                {/* Primary Takes List */}
                {primaryMediaList.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 px-1">
                      <span>Clip Order &amp; Sequence</span>
                      <span>{primaryMediaList.length} Total</span>
                    </div>

                    {primaryMediaList.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-3 hover:border-slate-300 transition shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {/* Reorder Buttons */}
                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveMediaUp(idx)}
                              disabled={idx === 0}
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed text-slate-600 transition"
                              title="Move Up"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveMediaDown(idx)}
                              disabled={idx === primaryMediaList.length - 1}
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed text-slate-600 transition"
                              title="Move Down"
                            >
                              <ArrowDown size={12} />
                            </button>
                          </div>

                          {/* Thumbnail / Icon */}
                          <div className="relative h-12 w-16 rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center">
                            {item.type === "video" ? (
                              <video
                                src={item.previewUrl}
                                className="h-full w-full object-cover"
                                muted
                                playsInline
                              />
                            ) : (
                              <img
                                src={item.previewUrl}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            )}
                            <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-[9px] font-bold text-white">
                              #{idx + 1}
                            </span>
                          </div>

                          {/* Info */}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {(item.size / (1024 * 1024)).toFixed(1)} MB • {item.type.toUpperCase()}
                            </p>
                          </div>
                        </div>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => removePrimaryMedia(item.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Remove Take"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <AssetUsageSelector
                value={assetUsageMode}
                onChange={(nextMode) => {
                  onAssetUsageModeChange?.(nextMode);
                  if (!allowsCustomUploads(nextMode) && overlayLayerList.length > 0) {
                    onOverlayLayerListChange([]);
                  }
                }}
              />

              {/* Picture-in-Picture (PIP) Callout Overlays */}
              {allowsCustomUploads(assetUsageMode) && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 border border-orange-200 text-orange-600">
                      <Layers size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        Additional Assets (Screen Recordings, Walkthroughs & B-Roll)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Add screen recordings, terminal walkthroughs, software demos, slides, or B-roll photos
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold transition cursor-pointer shadow-2xs">
                    <Plus size={14} />
                    <span>Add Overlay</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      onChange={handleLayerSelect}
                      className="hidden"
                    />
                  </label>
                </div>

                {overlayLayerList.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                    <p className="text-xs font-semibold text-slate-500">
                      No overlay callouts added. Click &quot;Add Overlay&quot; above to insert floating proof screenshots or reaction clips.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {overlayLayerList.map((layer) => (
                      <div
                        key={layer.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-10 w-14 rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center">
                            {layer.type === "video" ? (
                              <video
                                src={layer.previewUrl}
                                className="h-full w-full object-cover"
                                muted
                                playsInline
                              />
                            ) : (
                              <img
                                src={layer.previewUrl}
                                alt={layer.name}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {layer.name}
                            </p>
                            <span className="text-[10px] font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-100">
                              PIP Overlay
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 self-end sm:self-center">
                          {/* Position Selector */}
                          <select
                            value={layer.position || "top-right"}
                            onChange={(e) => {
                              const pos = e.target.value as OverlayPosition;
                              onOverlayLayerListChange(
                                overlayLayerList.map((l) =>
                                  l.id === layer.id ? { ...l, position: pos } : l
                                )
                              );
                            }}
                            className="text-xs font-bold rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-orange-500"
                          >
                            <option value="top-right">Top Right</option>
                            <option value="top-left">Top Left</option>
                            <option value="bottom-right">Bottom Right</option>
                            <option value="bottom-left">Bottom Left</option>
                            <option value="center">Center / Split</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => removeLayerItem(layer.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Remove Overlay"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              )}

              {/* AI Speech & Micro-Template Beat Planner */}
              {primaryMediaList.length > 0 && onPlanFacecamBeats && (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <Sparkles size={14} className="text-orange-600 shrink-0" />
                      <span>AI Speech &amp; Face-Safe Visual Beats</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {facecamBeats.length > 0
                        ? `${facecamBeats.length} transparent-alpha Micro-Template beats planned in face-safe zones.`
                        : "Transcribe speech and map approved Micro-Templates to lower-third, side-split, and corner zones."}
                    </p>
                    {planningBeatsError && (
                      <p className="text-[11px] font-semibold text-rose-600 mt-1">{planningBeatsError}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isPlanningBeats}
                    onClick={() => void onPlanFacecamBeats(primaryMediaList[0], activeCreatorBundleId || undefined)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-black transition cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {isPlanningBeats ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Planning Beats...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 size={14} />
                        <span>{facecamBeats.length > 0 ? "Re-Plan Visual Beats" : "Plan Visual Beats"}</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Editorial Paragraph Transcript Reader & Editor */}
              <EditorialTranscriptPanel
                transcript={editorialTranscript}
                onTranscriptChange={(next) => onEditorialTranscriptChange(next)}
                title="Talking Head Transcript"
                subtitle="Read paragraph by paragraph and fix any words before polishing"
              />

              {/* Next Button */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={!canProceedToMusic || isPlanningBeats}
                  onClick={async () => {
                    if (workflowMode === "creators" && facecamBeats.length === 0 && onPlanFacecamBeats && primaryMediaList[0]) {
                      await onPlanFacecamBeats(primaryMediaList[0], activeCreatorBundleId || undefined);
                    }
                    setCurrentStep(workflowMode === "creators" ? 4 : 3);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-xs shadow-md shadow-orange-600/20 transition cursor-pointer active:scale-98"
                >
                  <span>
                    {isPlanningBeats
                      ? "Analyzing Speech..."
                      : workflowMode === "creators"
                        ? "Continue to Edit & Download"
                        : "Next: Soundtrack & Audio"}
                  </span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Music (Soundtrack & Audio Design — Manual Mode) */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-fadeIn">
              <BackgroundMusic
                enabled={bgmTrackId !== "none"}
                onEnabledChange={(en) => {
                  if (!en) onBgmTrackIdChange("none");
                  else if (bgmTrackId === "none") onBgmTrackIdChange(AWS_BGM_TRACKS[0].id);
                }}
                sourceMode={bgmSourceMode}
                onSourceModeChange={setBgmSourceMode}
                selectedTrackId={bgmTrackId || "parasail"}
                onSelectTrack={(trackId) => onBgmTrackIdChange(trackId)}
                volume={Math.round(bgmVolume * 100)}
                onVolumeChange={(v) => onBgmVolumeChange(v / 100)}
                customUrl={customBgmUrl}
                customName={customBgmFile?.name || ""}
                onCustomUpload={(file) => {
                  onCustomBgmFileSelect(file);
                  setCustomBgmUrl(URL.createObjectURL(file));
                  setBgmSourceMode("custom");
                }}
                onClearCustom={() => {
                  onCustomBgmFileSelect(null);
                  setCustomBgmUrl("");
                }}
              />

              <AudioDucking
                autoDucking={autoDucking}
                onAutoDuckingChange={setAutoDucking}
                duckingStrength={duckingStrength}
                onDuckingStrengthChange={setDuckingStrength}
                isBgmActive={bgmTrackId !== "none"}
                selectedBgmTrack={bgmTrackId || "parasail"}
                bgmSourceMode={bgmSourceMode}
                customBgmUrl={customBgmUrl}
              />

              <StudioSfxToggle
                enabled={enableSfx}
                onChange={onEnableSfxChange}
              />

              <SoundEffects
                enabled={enableSfx}
                onToggle={onEnableSfxChange}
              />

              {/* Next to Edit & Download */}
              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer"
                >
                  ← Back to Upload
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-xs shadow-md shadow-orange-600/20 transition cursor-pointer"
                >
                  <span>Next: Edit &amp; Download</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: EDIT & DOWNLOAD */}
          {currentStep === 4 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      Edit &amp; Download
                    </h2>
                    {activeCreatorBundleId && (() => {
                      const activeBundle = CREATOR_STYLE_BUNDLES.find((b) => b.id === activeCreatorBundleId);
                      if (!activeBundle) return null;
                      return (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-bold text-orange-800">
                          <Sparkles size={11} className="text-orange-600" />
                          <span>{activeBundle.name} Preset Active</span>
                        </span>
                      );
                    })()}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Review your facecam cuts, zoom punch-ins, captions, and audio before exporting your 1080p MP4.
                  </p>
                </div>

                <div className="text-xs font-bold text-slate-600 bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200 shrink-0 self-start sm:self-center">
                  {primaryMediaList.length} {primaryMediaList.length === 1 ? "Clip" : "Clips"} Ready
                </div>
              </div>

              {/* Cohesive Facecam Controls Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Smart Punch-Ins */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <ZoomIn size={14} className="text-orange-600" />
                      <span>Smart Zoom Punch-Ins</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={smartPunchIns}
                      onChange={(e) => onSmartPunchInsChange(e.target.checked)}
                      className="accent-orange-600 cursor-pointer"
                    />
                  </div>
                  <select
                    value={punchInIntensity}
                    disabled={!smartPunchIns}
                    onChange={(e) => onPunchInIntensityChange(e.target.value as "subtle" | "medium" | "dramatic")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 disabled:opacity-50"
                  >
                    <option value="subtle">Subtle (1.05x)</option>
                    <option value="medium">Medium (1.12x)</option>
                    <option value="dramatic">Dramatic (1.18x)</option>
                  </select>
                </div>

                {/* Silence Jump-Cuts */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Scissors size={14} className="text-orange-600" />
                      <span>Silence Jump-Cuts</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={silenceJumpCuts}
                      onChange={(e) => onSilenceJumpCutsChange(e.target.checked)}
                      className="accent-orange-600 cursor-pointer"
                    />
                  </div>
                  <select
                    value={silenceSensitivity}
                    disabled={!silenceJumpCuts}
                    onChange={(e) => onSilenceSensitivityChange(e.target.value as "tight" | "normal" | "gentle")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 disabled:opacity-50"
                  >
                    <option value="tight">Tight Pacing</option>
                    <option value="normal">Natural Pacing</option>
                    <option value="gentle">Gentle Pauses</option>
                  </select>
                </div>

                {/* Captions */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Type size={14} className="text-orange-600" />
                      <span>Caption Style</span>
                    </span>
                  </div>
                  <select
                    value={captionStyle}
                    onChange={(e) => onCaptionStyleChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                  >
                    {THIRTY_TWO_CAPTION_STYLES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Audio & SFX Quick Summary */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Music size={14} className="text-orange-600" />
                      <span>Soundtrack &amp; SFX</span>
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enableSfx}
                        onChange={(e) => onEnableSfxChange(e.target.checked)}
                        className="accent-orange-600 cursor-pointer"
                      />
                      <span>SFX</span>
                    </label>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                    <span>Music:</span>
                    <button
                      type="button"
                      onClick={() => onBgmTrackIdChange(bgmTrackId === "none" ? "custom" : "none")}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-800 cursor-pointer"
                    >
                      {bgmTrackId === "none" ? "No Background Music" : "Custom Music Enabled"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Planned Face-Safe Visual Beats (Transparent-Alpha Micro-Templates) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                      <Layers size={14} className="text-orange-600" />
                      <span>Face-Safe Visual Beats &amp; Micro-Templates</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Transparent-alpha overlays positioned in lower-third, side-split, or corner zones so the speaker&apos;s face stays clear.
                    </p>
                  </div>
                  {onPlanFacecamBeats && primaryMediaList[0] && (
                    <button
                      type="button"
                      disabled={isPlanningBeats}
                      onClick={() => void onPlanFacecamBeats(primaryMediaList[0], activeCreatorBundleId || undefined)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 transition cursor-pointer disabled:opacity-50"
                    >
                      {isPlanningBeats ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
                      <span>{facecamBeats.length > 0 ? "Re-plan Beats" : "Plan Beats"}</span>
                    </button>
                  )}
                </div>

                {facecamBeats.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    No visual beats planned yet — click &quot;Plan Beats&quot; above to automatically match approved Micro-Templates to your speech.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {facecamBeats.map((beat) => (
                      <div
                        key={beat.id}
                        className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white ${
                          beat.enabled ? "border-slate-200" : "border-slate-200/60 opacity-60"
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              {beat.startSec.toFixed(1)}s – {beat.endSec.toFixed(1)}s
                            </span>
                            <span className="text-[10px] font-black text-orange-700 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded">
                              {beat.templateName}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {beat.headline}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={beat.placement}
                            disabled={!beat.enabled}
                            onChange={(e) => {
                              const nextPlacement = e.target.value as FaceSafePlacement;
                              onFacecamBeatsChange?.(
                                facecamBeats.map((b) =>
                                  b.id === beat.id ? { ...b, placement: nextPlacement } : b
                                )
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700 disabled:opacity-50"
                          >
                            {(
                              [
                                "lower-third",
                                "side-split-right",
                                "side-split-left",
                                "corner-top-right",
                                "corner-bottom-right",
                              ] as FaceSafePlacement[]
                            ).map((pos) => (
                              <option key={pos} value={pos}>
                                {formatFaceSafePlacementLabel(pos)}
                              </option>
                            ))}
                          </select>

                          <input
                            type="checkbox"
                            checked={beat.enabled}
                            aria-label={`Toggle ${beat.templateName} beat`}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              onFacecamBeatsChange?.(
                                facecamBeats.map((b) =>
                                  b.id === beat.id ? { ...b, enabled: checked } : b
                                )
                              );
                            }}
                            className="accent-orange-600 cursor-pointer"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cloud Render Action Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(workflowMode === "creators" ? 2 : 3)}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer"
                >
                  {workflowMode === "creators" ? "← Back to Upload" : "← Back to Music"}
                </button>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  {onRemoveAiWatermarkChange && (
                    <WatermarkRemoverToggle
                      enabled={removeAiWatermark}
                      onChange={onRemoveAiWatermarkChange}
                      mediaType="video"
                    />
                  )}

                  <button
                    type="button"
                    disabled={isGenerating || primaryMediaList.length === 0}
                    onClick={onGenerate}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-sm shadow-md shadow-orange-600/25 transition cursor-pointer active:scale-98"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Submitting Render...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={16} />
                        <span>Render 1080p Cloud Video</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

</div>
      </div>

      <StudioBottomBar
        steps={activeSteps}
        currentStep={currentStep}
        onBack={() => {
          if (workflowMode === "creators" && currentStep === 4) {
            setCurrentStep(2);
          } else {
            setCurrentStep(Math.max(0, currentStep - 1));
          }
        }}
        onNext={() => {
          if (workflowMode === "creators" && currentStep === 2) {
            setCurrentStep(4);
          } else {
            setCurrentStep(Math.min(4, currentStep + 1));
          }
        }}
        onGenerate={onGenerate}
        generateLabel="Render 1080p Cloud Video"
        generateDisabled={Boolean(isGenerating) || primaryMediaList.length === 0}
        isGenerating={Boolean(isGenerating)}
        leftContent={
          <span className="text-xs font-bold text-slate-600">
            YouTube Video | Facecam · Talking Head Video (16:9)
          </span>
        }
      />
    </div>
  );
}

export const YouTubeVideoStudio = TalkingHeadVideoStudio;
