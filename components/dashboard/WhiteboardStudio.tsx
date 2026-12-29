/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { transcribeViaMainPipeline } from "@/lib/main-pipeline";
import { EditorialTranscriptPanel } from "@/components/dashboard/script-and-scenes/EditorialTranscriptPanel";
import {
  Sparkles,
  Upload,
  UploadCloud,
  Check,
  CheckCircle2,
  Trash2,
  Play,
  Pause,
  AlertCircle,
  RefreshCw,
  FileText,
  Volume2,
  VolumeX,
  Sliders,
  Layers,
  Film,
  Eye,
  Edit3,
  ChevronRight,
  ChevronLeft,
  Music,
  Hand,
  Palette,
  RotateCcw,
  Clock,
  AudioWaveform,
  Headphones,
  PenTool,
  Search,
  X,
  Plus,
  ArrowLeft,
  Settings2,
  Download,
} from "lucide-react";
import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import StudioSfxToggle from "@/components/dashboard/shared/StudioSfxToggle";
import { StudioStepper, StudioBottomBar } from "@/components/dashboard/shared/StudioStepper";
import { StudioOverviewStep } from "@/components/dashboard/shared/StudioOverviewStep";
import { BackgroundMusic } from "@/UILibrary/BackgroundMusic";
import { AudioDucking } from "@/UILibrary/AudioDucking";
import { SoundEffects } from "@/UILibrary/SoundEffects";
import { AWS_BGM_TRACKS, getBgmTrackAudioUrl } from "@/UILibrary/BackgroundMusic";
import type { WhiteboardScene } from "@/services/ai/whiteboardPlanner";
import { MASTER_THEMES, type VideoVisualTheme } from "@/services/design/visualDesignSystem";

import {
  WHITEBOARD_FONTS_CATALOG,
  MARKER_COLOR_PALETTE,
  HAND_DRAWING_STYLES,
} from "@/video-components/9x16/whiteboardCatalog";
export { WHITEBOARD_FONTS_CATALOG, MARKER_COLOR_PALETTE, HAND_DRAWING_STYLES };

export const WHITEBOARD_STEPS = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Upload", desc: "Audio & Script" },
  { step: 2, title: "Music", desc: "Soundtrack & SFX" },
  { step: 3, title: "Style", desc: "Hand, Marker & Fonts" },
  { step: 4, title: "Preview", desc: "Review & Render" },
] as const;

import { WAVE_BARS } from "@/UILibrary/waveformBars";

export interface WhiteboardStudioProps {
  selectedFile: File | null;
  restoredMedia?: { key: string; fileName: string; contentType: string } | null;
  onSelectFile: (file: File | null) => void;
  topicTitle?: string;
  onTopicTitleChange?: (val: string) => void;
  fontPersonality: string;
  onFontPersonalityChange: (val: string) => void;
  markerColor: string;
  onMarkerColorChange: (val: string) => void;
  handStyle?: string;
  onHandStyleChange?: (val: string) => void;
  bgmTrackId: string;
  onBgmTrackIdChange: (trackId: string) => void;
  bgmVolume: number;
  onBgmVolumeChange: (vol: number) => void;
  customBgmFile?: File | null;
  onCustomBgmFileSelect?: (file: File | null) => void;
  enableSfx: boolean;
  onEnableSfxChange: (val: boolean) => void;
  autoDucking?: boolean;
  onAutoDuckingChange?: (val: boolean) => void;
  duckingStrength?: "gentle" | "balanced" | "podcast";
  onDuckingStrengthChange?: (val: "gentle" | "balanced" | "podcast") => void;
  editorialTranscript: string;
  hasUserEditedTranscript?: boolean;
  onEditorialTranscriptChange: (text: string, isManual?: boolean) => void;
  onGenerate: (customScenes?: WhiteboardScene[]) => void;
  isGenerating: boolean;
  renderedVideoUrl?: string;
  removeAiWatermark?: boolean;
  onRemoveAiWatermarkChange?: (enabled: boolean) => void;
  visualTheme?: string;
  onVisualThemeChange?: (themeId: string) => void;
}

type TranscribeState = "idle" | "uploading" | "processing" | "transcribing" | "ready" | "error";

export function WhiteboardStudio({
  selectedFile,
  restoredMedia = null,
  onSelectFile,
  topicTitle = "",
  onTopicTitleChange = () => { },
  fontPersonality = "balsamiq",
  onFontPersonalityChange,
  markerColor = "auto",
  onMarkerColorChange,
  handStyle = "right",
  onHandStyleChange = () => { },
  bgmTrackId = "none",
  onBgmTrackIdChange,
  bgmVolume = 0.12,
  onBgmVolumeChange,
  customBgmFile = null,
  onCustomBgmFileSelect,
  enableSfx = true,
  onEnableSfxChange,
  autoDucking: controlledAutoDucking,
  onAutoDuckingChange,
  duckingStrength: controlledDuckingStrength,
  onDuckingStrengthChange,
  editorialTranscript,
  hasUserEditedTranscript = false,
  onEditorialTranscriptChange,
  onGenerate,
  isGenerating,
  renderedVideoUrl,
  removeAiWatermark = true,
  onRemoveAiWatermarkChange,
  visualTheme = "educational",
  onVisualThemeChange,
}: WhiteboardStudioProps) {
  // ── Flexible Step State (supports any number of steps) ──
  const [currentStep, setCurrentStep] = useState<number>(0);

  const [activeVisualTheme, setActiveVisualTheme] = useState<string>(visualTheme || "educational");

  useEffect(() => {
    if (visualTheme) {
      setActiveVisualTheme(visualTheme);
    }
  }, [visualTheme]);

  // Audio Playback State for Voiceover
  const [voiceoverAudioUrl, setVoiceoverAudioUrl] = useState<string | null>(null);
  const [isVoiceoverPlaying, setIsVoiceoverPlaying] = useState<boolean>(false);
  const [voiceoverDuration, setVoiceoverDuration] = useState<number>(0);
  const [voiceoverCurrentTime, setVoiceoverCurrentTime] = useState<number>(0);
  const [isVoiceoverMuted, setIsVoiceoverMuted] = useState<boolean>(false);
  const voiceoverAudioRef = useRef<HTMLAudioElement | null>(null);

  // Step 2 BGM State
  const [bgmCategory, setBgmCategory] = useState<string>("All");
  const [playingBgmId, setPlayingBgmId] = useState<string | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const [bgmSourceMode, setBgmSourceMode] = useState<"library" | "custom">("custom");
  const [customBgmUrl, setCustomBgmUrl] = useState<string>("");
  const [customBgmName, setCustomBgmName] = useState<string>("");

  // Sync preview blob URL with parent-owned customBgmFile & revoke on change/unmount
  useEffect(() => {
    if (!customBgmFile) {
      setCustomBgmUrl((prev) => {
        if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return "";
      });
      setCustomBgmName("");
      return;
    }
    const nextUrl = URL.createObjectURL(customBgmFile);
    setCustomBgmUrl((prev) => {
      if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setCustomBgmName(customBgmFile.name);
    setBgmSourceMode("custom");
    return () => {
      URL.revokeObjectURL(nextUrl);
    };
  }, [customBgmFile]);
  const [localDuckingStrength, setLocalDuckingStrength] = useState<"gentle" | "balanced" | "podcast">("balanced");
  const [localAutoDucking, setLocalAutoDucking] = useState<boolean>(true);
  const autoDucking = controlledAutoDucking !== undefined ? controlledAutoDucking : localAutoDucking;
  const duckingStrength = controlledDuckingStrength !== undefined ? controlledDuckingStrength : localDuckingStrength;
  const setAutoDucking = (val: boolean) => {
    setLocalAutoDucking(val);
    onAutoDuckingChange?.(val);
  };
  const setDuckingStrength = (val: "gentle" | "balanced" | "podcast") => {
    setLocalDuckingStrength(val);
    onDuckingStrengthChange?.(val);
  };

  // Step 3 Font Search & State
  const [fontSearch, setFontSearch] = useState<string>("");

  // Step 4 Scene Monitor State
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);
  const [isMonitorPlaying, setIsMonitorPlaying] = useState<boolean>(true);
  const [monitorTime, setMonitorTime] = useState<number>(0);

  // Transcription State
  const [transcribeState, setTranscribeState] = useState<TranscribeState>("idle");
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const transcribeReqVersionRef = useRef<number>(0);
  const transcribeAbortRef = useRef<AbortController | null>(null);

  // Create voiceover audio object URL & guard against stale transcription races
  useEffect(() => {
    // Reset playback state & currentTime whenever file changes
    if (voiceoverAudioRef.current) {
      voiceoverAudioRef.current.pause();
      voiceoverAudioRef.current.currentTime = 0;
    }
    setIsVoiceoverPlaying(false);
    setVoiceoverCurrentTime(0);

    if (selectedFile) {
      const url = URL.createObjectURL(selectedFile);
      setVoiceoverAudioUrl(url);

      const audio = new Audio();
      audio.src = url;
      audio.onloadedmetadata = () => {
        if (audio.duration && !isNaN(audio.duration)) {
          setVoiceoverDuration(Math.min(300, Math.round(audio.duration)));
        }
      };

      triggerDirectTranscription(selectedFile);

      return () => {
        transcribeAbortRef.current?.abort();
        transcribeReqVersionRef.current += 1;
        URL.revokeObjectURL(url);
      };
    } else {
      transcribeAbortRef.current?.abort();
      transcribeReqVersionRef.current += 1;
      setVoiceoverAudioUrl(null);
      setVoiceoverDuration(0);
      setTranscribeState("idle");
      setTranscribeError(null);
    }
  }, [selectedFile]);

  // Transcribe audio using /api/videos/transcribe
  const triggerDirectTranscription = async (file: File) => {
    transcribeAbortRef.current?.abort();
    const controller = new AbortController();
    transcribeAbortRef.current = controller;
    const reqVersion = ++transcribeReqVersionRef.current;

    setTranscribeState("transcribing");
    setTranscribeError(null);

    try {
      const data = await transcribeViaMainPipeline({
        file,
        fileName: file.name,
        maxSeconds: 300,
        mode: "whiteboardVideo",
      });
      if (controller.signal.aborted || reqVersion !== transcribeReqVersionRef.current) {
        return;
      }
      if (data.transcript) {
        // Never overwrite a user-edited or restored manual transcript
        if (!hasUserEditedTranscript || !editorialTranscript.trim()) {
          onEditorialTranscriptChange(data.transcript, false);
        }
        setTranscribeState("ready");
      } else {
        setTranscribeState("error");
        setTranscribeError("Could not transcribe audio. You can type or paste script manually.");
      }
    } catch (err: any) {
      if (controller.signal.aborted || reqVersion !== transcribeReqVersionRef.current) {
        return;
      }
      setTranscribeState("error");
      setTranscribeError(err?.message || "Transcription failed. Please check network connection.");
    }
  };

  // Cleanup BGM audition audio on unmount
  useEffect(() => {
    return () => {
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        bgmAudioRef.current.src = "";
        bgmAudioRef.current = null;
      }
    };
  }, []);

  // Validate audio file (type + 100MB max) for both file picker and drag-and-drop
  const handleValidatedFileSelect = (file: File | null) => {
    if (!file) {
      onSelectFile(null);
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const allowedExts = new Set(["mp3", "wav", "m4a", "aac", "ogg", "flac", "webm"]);
    const isAudioMime = file.type.startsWith("audio/");
    if (!isAudioMime && !allowedExts.has(ext)) {
      setTranscribeState("error");
      setTranscribeError(`Unsupported file "${file.name}". Please upload MP3, WAV, M4A, AAC, or OGG audio.`);
      return;
    }
    const maxBytes = 100 * 1024 * 1024; // 100 MB
    if (file.size > maxBytes) {
      setTranscribeState("error");
      setTranscribeError(`Audio file is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max allowed is 100 MB.`);
      return;
    }
    setTranscribeError(null);
    onSelectFile(file);
  };

  // Toggle Voiceover Play/Pause
  const togglePlayVoiceover = () => {
    if (!voiceoverAudioRef.current) return;
    if (isVoiceoverPlaying) {
      voiceoverAudioRef.current.pause();
      setIsVoiceoverPlaying(false);
    } else {
      voiceoverAudioRef.current.play().catch(() => { });
      setIsVoiceoverPlaying(true);
    }
  };

  // Toggle BGM Auditioning
  const handleTogglePlayBgm = (track: { id: string; path: string }) => {
    if (track.id === "none") {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
      setPlayingBgmId(null);
      onBgmTrackIdChange("none");
      return;
    }

    if (playingBgmId === track.id) {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
      setPlayingBgmId(null);
    } else {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
      const audioUrl = getBgmTrackAudioUrl(track.path);
      const audio = new Audio(audioUrl);
      audio.volume = bgmVolume;
      audio.onended = () => setPlayingBgmId(null);
      audio.play().catch((e) => console.warn("Audio playback failed:", e));
      bgmAudioRef.current = audio;
      setPlayingBgmId(track.id);
      onBgmTrackIdChange(track.id);
    }
  };

  useEffect(() => {
    return () => {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
    };
  }, []);

  // Filtered BGM tracks
  const filteredBgmTracks = useMemo(() => {
    return AWS_BGM_TRACKS.filter((t) => {
      if (bgmCategory !== "All" && t.category !== bgmCategory) return false;
      return true;
    });
  }, [bgmCategory]);

  // Filtered Fonts
  const filteredFonts = useMemo(() => {
    return WHITEBOARD_FONTS_CATALOG.filter((f) => {
      if (fontSearch.trim()) {
        const q = fontSearch.toLowerCase().trim();
        return f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q);
      }
      return true;
    });
  }, [fontSearch]);

  // Storyboard Scene Generation from Transcript
  const generatedScenes: WhiteboardScene[] = useMemo(() => {
    const rawText = editorialTranscript.trim();
    if (!rawText) return [];

    const lines = rawText
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 5);

    if (lines.length === 0) return [];

    const colors = ["#2563EB", "#DC2626", "#059669", "#D97706", "#7C3AED", "#0891B2"];
    const icons = [
      "growth_chart",
      "target_bullseye",
      "handshake_deal",
      "savings_jar",
      "lightbulb_idea",
      "character_happy",
    ];

    const sceneDuration = Math.max(5, Math.round((voiceoverDuration || 30) / Math.max(1, lines.length)));

    return lines.slice(0, 24).map((line, idx) => ({
      id: `scene-${idx}`,
      sceneIndex: idx,
      startTime: idx * sceneDuration,
      endTime: (idx + 1) * sceneDuration,
      duration: sceneDuration,
      archetype: "hero_center" as const,
      modality: "illustrative_doodle" as const,
      visualIntent: {
        beatIndex: idx,
        role: "explain" as const,
        takeaway: line,
        type: "concept" as const,
        entities: [],
        action: "draw",
        emotion: "inspirational",
        metaphors: [],
        soundOffTest: line,
      },
      headline: line,
      heroVisual: {
        drawingId: icons[idx % icons.length],
        label: line.slice(0, 24),
      },
      transition: "erase_wipe" as const,
      accentColor: colors[idx % colors.length],
    }));
  }, [editorialTranscript, voiceoverDuration]);

  // Active scene for monitor preview
  const currentScene: WhiteboardScene = generatedScenes[activeSceneIndex] || generatedScenes[0] || {
    id: "demo",
    sceneIndex: 0,
    startTime: 0,
    endTime: 10,
    duration: 10,
    archetype: "hero_center" as const,
    modality: "illustrative_doodle" as const,
    visualIntent: {
      beatIndex: 0,
      role: "explain" as const,
      takeaway: "Transform your ideas with whiteboard drawings",
      type: "concept" as const,
      entities: [],
      action: "draw",
      emotion: "inspirational",
      metaphors: [],
      soundOffTest: "Transform your ideas with whiteboard drawings",
    },
    headline: "Transform your ideas with whiteboard drawings",
    heroVisual: { drawingId: "lightbulb_idea", label: "Core Concept" },
    transition: "erase_wipe" as const,
    accentColor: "#2563EB",
  };

  const selectedFontObj =
    WHITEBOARD_FONTS_CATALOG.find((f) => f.id === fontPersonality) || WHITEBOARD_FONTS_CATALOG[0];

  const formatTime = (sec: number) => {
    if (isNaN(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const isReadyToCreate = Boolean(
    (selectedFile || (restoredMedia?.key && editorialTranscript.trim().length > 0)) &&
    transcribeState !== "transcribing"
  );

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-slate-50/70 text-slate-900 select-text font-sans">
      {/* Hidden Voiceover Audio Element */}
      {voiceoverAudioUrl && (
        <audio
          ref={voiceoverAudioRef}
          src={voiceoverAudioUrl}
          onTimeUpdate={() => {
            if (voiceoverAudioRef.current) {
              setVoiceoverCurrentTime(voiceoverAudioRef.current.currentTime);
            }
          }}
          onEnded={() => setIsVoiceoverPlaying(false)}
        />
      )}

      {/* Hidden File Input */}
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
        onChange={(e) => {
          if (e.target.files?.[0]) handleValidatedFileSelect(e.target.files[0]);
          e.currentTarget.value = "";
        }}
        className="hidden"
      />

      {/* ========================================================================= */}
      {/* ROW 1: GUIDED STEPPER NAVIGATION BAR (Unified Creative Dashboard Stepper) */}
      {/* ========================================================================= */}
      {/* Unified Shared Studio Stepper */}
      <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 shrink-0">
        <StudioStepper
          steps={WHITEBOARD_STEPS}
          currentStep={currentStep}
          onStepClick={setCurrentStep}
        />
      </div>

      {/* ========================================================================= */}
      {/* ROW 2: ACTIVE STEP CONTENT REGION (Internal scroll with smooth clearance)  */}
      {/* ========================================================================= */}
      <main className="flex-1 overflow-y-auto overscroll-contain scroll-smooth px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 sm:pb-32 w-full">
        {/* STEP 0: OVERVIEW */}
        {currentStep === 0 && (
          <div className="max-w-6xl mx-auto w-full">
            <StudioOverviewStep
              badgeTop="⚡ 4h Drawing Edit → 45s with AI"
              planBadge="Paid Plan • 1 Credit"
              pipelineBadge="9:16 Hand-Drawn Whiteboard"
              titlePrefix="Whiteboard Animation – "
              titleHighlight="9:16 Explainer"
              description="Upload your explainer voiceover, add background music and SFX, customize the drawing hand, marker, and board theme, and generate a synced 9:16 whiteboard reel."
              aspectRatio="9:16"
              timelineMarkers={["0:00", "1:00", "2:30", "4:00", "5:00 Max"]}
              timelineHandNote="Up to 5 Minutes"
              totalTimeLabel="~45s"
              onStartCreating={() => setCurrentStep(1)}
              onSelectStep={(s) => setCurrentStep(s)}
              pipelineCards={[
                {
                  stepNumber: 1,
                  phase: "Upload",
                  title: "Audio & Script",
                  time: "~15s",
                  icon: PenTool,
                  tone: "orange",
                  sticker: "✍️ Required",
                  bullets: ["Voiceover Narration", "AI Lesson Director"],
                },
                {
                  stepNumber: 2,
                  phase: "Music",
                  title: "Soundtrack & SFX",
                  time: "~10s",
                  icon: Music,
                  tone: "sky",
                  sticker: "🎵 14 Tracks",
                  bullets: ["Background Track", "Drawing Sound FX"],
                },
                {
                  stepNumber: 3,
                  phase: "Style",
                  title: "Hand, Marker & Fonts",
                  time: "~15s",
                  icon: Palette,
                  tone: "emerald",
                  sticker: "🎨 Board Themes",
                  bullets: ["Drawing Hand Style", "Marker & Export"],
                },
              ]}
            />
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 1: UPLOAD (Voiceover Audio & Script)                               */}
        {/* ======================================================================= */}
        {currentStep === 1 && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                1. Upload your voiceover &amp; script
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Upload your explainer voiceover to automatically transcribe speech, generate scene layouts, and calibrate drawing speeds.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Main Media Upload Card (Col 8) */}
              <div className="lg:col-span-8 space-y-4">
                <div className="rounded-[28px] sm:rounded-[32px] border-2 border-orange-500/30 bg-gradient-to-b from-orange-50/20 via-white to-white p-4 sm:p-8 shadow-sm space-y-4 sm:space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-md shadow-orange-500/25 shrink-0">
                        <AudioWaveform size={20} className="stroke-[2.5]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
                            Spoken Voiceover Audio
                          </h2>
                          <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-700 text-[10px] font-black uppercase tracking-wider">
                            Required
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Explainer narration, business pitch, or tutorial voiceover track
                        </p>
                      </div>
                    </div>

                    {selectedFile && (
                      <span className="inline-flex items-center self-start sm:self-auto gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-700 text-xs font-mono font-bold shadow-xs">
                        <Check size={13} className="stroke-[3]" />
                        <span>{formatTime(voiceoverDuration)} · 1 Credit</span>
                      </span>
                    )}
                  </div>

                  {/* Restored Draft Audio Banner (when resuming draft without browser File) */}
                  {!selectedFile && restoredMedia?.key && (
                    <div className="mb-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                          <Headphones size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-emerald-950 truncate">
                            Restored Audio: {restoredMedia.fileName}
                          </p>
                          <p className="text-[11px] text-emerald-700">
                            Saved cloud voiceover ready to render or edit transcript below.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => audioInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-xs font-bold text-emerald-800 cursor-pointer transition"
                      >
                        Replace Audio
                      </button>
                    </div>
                  )}

                  {/* Dropzone */}
                  {!selectedFile ? (
                    <div
                      onClick={() => !isGenerating && audioInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(false);
                        if (e.dataTransfer.files?.[0]) handleValidatedFileSelect(e.dataTransfer.files[0]);
                      }}
                      className={`group relative flex flex-col items-center justify-center rounded-[24px] sm:rounded-[28px] border-2 border-dashed min-h-[200px] sm:min-h-[240px] p-5 sm:p-10 text-center transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md ${isDraggingFile
                        ? "border-orange-500 bg-orange-50/70 scale-[1.005]"
                        : "border-orange-300 hover:border-orange-500 bg-white hover:bg-orange-50/40"
                        }`}
                    >
                      <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-orange-100 group-hover:bg-orange-500 text-orange-600 group-hover:text-white transition-all duration-200 shadow-sm mb-3 sm:mb-4">
                        <UploadCloud size={28} className="stroke-[2.5]" />
                      </div>

                      <p className="text-sm sm:text-lg font-black text-slate-900 mb-1">
                        Drop your narration audio here, or{" "}
                        <span className="text-orange-600 underline underline-offset-4">Browse File</span>
                      </p>

                      <p className="text-[11px] sm:text-xs text-slate-500 max-w-sm leading-relaxed mb-3 sm:mb-4">
                        Supports MP3, WAV, M4A, AAC · Up to 5 minutes (300s) per whiteboard video.
                      </p>

                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-black text-white px-4 sm:px-5 py-2 sm:py-2.5 text-xs font-bold transition shadow-sm">
                          <Upload size={14} />
                          <span>Select Voiceover Audio</span>
                        </div>
                        <div
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              const res = await fetch("/assets/reusable/testing1.mp3");
                              const blob = await res.blob();
                              const sampleFile = new File([blob], "whiteboard_sample.mp3", {
                                type: "audio/mpeg",
                              });
                              onSelectFile(sampleFile);
                            } catch (err) {
                              console.warn("Could not load sample audio:", err);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-xs font-bold text-orange-600 px-3.5 py-2 sm:py-2.5 transition shadow-2xs"
                        >
                          <Sparkles size={13} />
                          <span>Try Sample Voiceover</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl sm:rounded-3xl border-2 border-orange-300/80 bg-gradient-to-b from-orange-50/40 via-white to-white p-4 sm:p-6 shadow-xs space-y-4">
                      {/* File Info Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/25">
                            <Headphones size={22} className="stroke-[2.5]" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-black text-slate-900 truncate max-w-[200px] sm:max-w-xs">
                                {selectedFile.name}
                              </p>
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider shrink-0">
                                Verified
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB · Duration:{" "}
                              <strong className="text-slate-900 font-bold">{formatTime(voiceoverDuration)}</strong> · 9:16 Whiteboard
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => audioInputRef.current?.click()}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer shadow-xs"
                          >
                            Replace Audio
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectFile(null)}
                            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 transition cursor-pointer shadow-xs"
                            title="Remove audio"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>

                      {/* Custom Audio Waveform Visualizer */}
                      <div className="space-y-2 pt-2">
                        <div className="relative flex items-center justify-between gap-0.5 sm:gap-1 h-14 sm:h-16 w-full px-2.5 sm:px-3 py-2 rounded-2xl bg-slate-50/80 border border-slate-200/80 select-none shadow-inner">
                          {WAVE_BARS.map((barHeight, idx) => {
                            const totalBars = WAVE_BARS.length;
                            const barPct = (idx / (totalBars - 1)) * 100;
                            const currentPct = voiceoverDuration > 0 ? (voiceoverCurrentTime / voiceoverDuration) * 100 : 0;
                            const isPlayed = barPct <= currentPct;
                            return (
                              <div key={idx} className="flex-1 flex items-center justify-center h-full">
                                <div
                                  style={{ height: `${barHeight}%` }}
                                  className={`w-full max-w-[4px] sm:max-w-[6px] rounded-full transition-all duration-150 ${isPlayed
                                    ? "bg-gradient-to-t from-orange-600 to-amber-500 shadow-2xs"
                                    : "bg-slate-200"
                                    }`}
                                />
                              </div>
                            );
                          })}
                        </div>

                        {/* Scrubber & Audio Controls Bar */}
                        <div className="flex items-center justify-between gap-3 px-1 pt-1">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={togglePlayVoiceover}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white shadow-md shadow-orange-500/25 active:scale-95 transition cursor-pointer"
                              title={isVoiceoverPlaying ? "Pause voiceover" : "Play voiceover"}
                            >
                              {isVoiceoverPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                            </button>

                            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-700">
                              <span>{formatTime(voiceoverCurrentTime)}</span>
                              <span className="text-slate-400">/</span>
                              <span>{formatTime(voiceoverDuration)}</span>
                            </div>
                          </div>

                          <div className="flex-1 max-w-xs hidden sm:block">
                            <input
                              type="range"
                              min="0"
                              max={voiceoverDuration || 60}
                              step="0.1"
                              value={voiceoverCurrentTime}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                setVoiceoverCurrentTime(val);
                                if (voiceoverAudioRef.current) voiceoverAudioRef.current.currentTime = val;
                              }}
                              className="w-full accent-orange-500 cursor-pointer"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (voiceoverAudioRef.current) {
                                voiceoverAudioRef.current.muted = !isVoiceoverMuted;
                                setIsVoiceoverMuted(!isVoiceoverMuted);
                              }
                            }}
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                            title={isVoiceoverMuted ? "Unmute" : "Mute"}
                          >
                            {isVoiceoverMuted ? <VolumeX size={16} className="text-red-500" /> : <Volume2 size={16} />}
                          </button>
                        </div>
                      </div>

                      {/* AI Speech Transcription Status Banner */}
                      {transcribeState === "transcribing" ? (
                        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5 text-amber-900 font-bold min-w-0">
                            <RefreshCw size={16} className="text-amber-600 animate-spin shrink-0" />
                            <span className="truncate">
                              Transcribing voiceover with Groq Whisper Cloud AI...
                            </span>
                          </div>
                          <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-md shrink-0">
                            Please wait
                          </span>
                        </div>
                      ) : transcribeState === "error" ? (
                        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5 text-red-900 font-bold min-w-0">
                            <AlertCircle size={16} className="text-red-600 shrink-0" />
                            <span className="truncate">
                              {transcribeError || "Transcription failed. You can retry or edit script manually below."}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectedFile && triggerDirectTranscription(selectedFile)}
                            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold shrink-0 cursor-pointer transition"
                          >
                            Retry
                          </button>
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5 text-emerald-900 font-bold min-w-0">
                            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                            <span className="truncate">
                              Speech Transcribed &amp; Scene Storyboard Ready (Groq Whisper Cloud AI)
                            </span>
                          </div>
                          <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-md shrink-0">
                            30 FPS Hand Sync
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Editorial Paragraph Transcript Reader & Editor */}
                  {(selectedFile || restoredMedia?.key) && (
                    <EditorialTranscriptPanel
                      transcript={editorialTranscript}
                      onTranscriptChange={(next: string) => onEditorialTranscriptChange(next, true)}
                      isLoading={transcribeState === "transcribing"}
                      loadingMessage="Transcribing voiceover into clean paragraphs for whiteboard scenes..."
                      title="Transcript & Scene Dialogue Review"
                      subtitle="Read paragraph by paragraph and edit any sentence before AI builds your whiteboard scenes"
                      showWhenEmpty={true}
                      emptyPlaceholder="Transcription from your audio will appear here in clean paragraphs."
                    />
                  )}
                </div>
              </div>

              {/* Sidebar Project Title & Video Info (Col 4) */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Settings2 size={16} className="text-orange-600" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Project Settings
                    </h3>
                  </div>

                  {/* Topic Title */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Project Title / Topic</label>
                    <input
                      type="text"
                      value={topicTitle}
                      onChange={(e) => onTopicTitleChange(e.target.value)}
                      placeholder="e.g. The 1% Rule for Growth"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none transition shadow-2xs"
                    />
                  </div>

                  {/* Canvas Format Info */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Aspect Ratio</span>
                      <strong className="text-slate-900">9:16 Vertical</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Resolution</span>
                      <strong className="text-slate-900">1080×1920 Full HD</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>FPS</span>
                      <strong className="text-slate-900">30 Frames/Sec</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Drawing Speed</span>
                      <strong className="text-emerald-600">Dynamic Voice-Synced</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 1 Continue Bar */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-500 font-medium">
                Step 1 of 4 completed · Next: Select backing soundtrack and sound effects.
              </p>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-xs px-7 py-3.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
              >
                <span>Continue to Step 2: Music &amp; SFX</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 2: MUSIC & AUDIO (SOUNDTRACK & SFX)                                */}
        {/* ======================================================================= */}
        {currentStep === 2 && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <BackgroundMusic
              hideLibrary={true}
              enabled={bgmTrackId !== "none" || Boolean(customBgmFile || customBgmUrl)}
              onEnabledChange={(en) => {
                if (!en) {
                  onCustomBgmFileSelect?.(null);
                  if (customBgmUrl.startsWith("blob:")) URL.revokeObjectURL(customBgmUrl);
                  setCustomBgmUrl("");
                  setCustomBgmName("");
                  onBgmTrackIdChange("none");
                } else {
                  setBgmSourceMode("custom");
                  onBgmTrackIdChange("custom");
                }
              }}
              sourceMode="custom"
              onSourceModeChange={() => setBgmSourceMode("custom")}
              selectedTrackId={bgmTrackId || "none"}
              onSelectTrack={(trackId) => onBgmTrackIdChange(trackId)}
              volume={Math.round((bgmVolume ?? 0.12) * 100)}
              onVolumeChange={(v) => onBgmVolumeChange(v / 100)}
              customUrl={customBgmUrl}
              customName={customBgmName || customBgmFile?.name || ""}
              onCustomUpload={(file) => {
                onCustomBgmFileSelect?.(file);
                if (!onCustomBgmFileSelect) {
                  if (customBgmUrl.startsWith("blob:")) URL.revokeObjectURL(customBgmUrl);
                  const url = URL.createObjectURL(file);
                  setCustomBgmUrl(url);
                  setCustomBgmName(file.name);
                }
                setBgmSourceMode("custom");
                onBgmTrackIdChange("custom");
              }}
              onClearCustom={() => {
                onCustomBgmFileSelect?.(null);
                if (customBgmUrl.startsWith("blob:")) URL.revokeObjectURL(customBgmUrl);
                setCustomBgmUrl("");
                setCustomBgmName("");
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
              title="Dynamic Drawing & Whoosh SFX"
              subtitle="Syncs subtle marker strokes, pops, and swipe transitions to scenes"
            />

            <SoundEffects
              enabled={enableSfx}
              onToggle={onEnableSfxChange}
            />

            {/* Navigation Action Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 px-5 py-3 transition cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to Step 1</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-xs px-7 py-3.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
              >
                <span>Continue to Step 3: Drawing Style</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 3: STYLE (HAND, MARKER & TYPOGRAPHY)                               */}
        {/* ======================================================================= */}
        {currentStep === 3 && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                3. Choose Drawing Hand, Marker &amp; Handwriting Typography
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Customize your executive whiteboard aesthetic: pick a unified visual theme, drawing hand, marker ink palette, and handwriting font.
              </p>
            </div>

            {/* SECTION 0: UNIFIED VISUAL DESIGN SYSTEM (6 MASTER THEMES) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-orange-500" />
                    Unified Visual Design Themes
                  </label>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Harmonizes canvas tones, marker ink, accents, and typography hierarchy.
                  </p>
                </div>
                <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
                  6 Master Themes
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.values(MASTER_THEMES).map((theme) => {
                  const isSelected = activeVisualTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        setActiveVisualTheme(theme.id);
                        onVisualThemeChange?.(theme.id);
                      }}
                      className={`group relative flex flex-col p-4 rounded-xl border text-left transition cursor-pointer ${isSelected
                        ? "border-orange-500 bg-orange-50/40 shadow-xs ring-2 ring-orange-400/40"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                        }`}
                    >
                      <div className="flex items-center justify-between w-full mb-2.5">
                        <span className="text-xs font-black text-slate-900 tracking-tight">
                          {theme.name}
                        </span>
                        {isSelected ? (
                          <div className="h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                            <Check size={11} strokeWidth={3} />
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                            {theme.colors.mode}
                          </span>
                        )}
                      </div>

                      {/* Color Palette Swatches */}
                      <div className="flex items-center gap-1.5 mb-2.5">
                        {[
                          theme.colors.primary,
                          theme.colors.secondary,
                          theme.colors.accent,
                          theme.colors.background,
                          theme.colors.text,
                        ].map((hex, i) => (
                          <span
                            key={i}
                            className="h-3.5 w-6 rounded-md border border-slate-300/60 shadow-2xs"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>

                      {/* Typography & Background details */}
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium border-t border-slate-100 pt-2 w-full mt-auto">
                        <span className="truncate">{theme.typography.headingFont}</span>
                        <span className="capitalize font-semibold text-slate-700">{theme.background.category}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SECTION 1: 12 POPULAR WHITEBOARD FONTS */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                  12 Handwriting Typography Personalities
                </label>
                <div className="relative w-full sm:w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search handwriting font..."
                    value={fontSearch}
                    onChange={(e) => setFontSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:border-orange-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredFonts.map((font) => {
                  const isSelected = fontPersonality === font.id;

                  return (
                    <div
                      key={font.id}
                      onClick={() => onFontPersonalityChange(font.id)}
                      className={`rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 text-left ${isSelected
                        ? "border-orange-500 bg-orange-50/40 ring-2 ring-orange-500/20 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-slate-900">{font.name}</p>
                          <span className="text-[10px] text-slate-400 font-medium">{font.desc}</span>
                        </div>
                        {isSelected && (
                          <span className="h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                            <Check size={12} className="stroke-[3]" />
                          </span>
                        )}
                      </div>

                      {/* Font Sample Text */}
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center min-h-[48px]">
                        <span
                          style={{ fontFamily: font.cssFamily }}
                          className="text-sm font-bold text-slate-900 text-center truncate"
                        >
                          {font.sample}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION 2: DRAWING HAND & MARKER PALETTE */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
              {/* Drawing Hand Style */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
                <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Drawing Hand Style
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {HAND_DRAWING_STYLES.map((hand) => {
                    const isSelected = handStyle === hand.id;

                    return (
                      <div
                        key={hand.id}
                        onClick={() => onHandStyleChange(hand.id)}
                        className={`rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center ${isSelected
                          ? "border-orange-500 bg-orange-50/50 ring-2 ring-orange-500/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                      >
                        <span className="text-2xl">{hand.icon}</span>
                        <p className="text-xs font-black text-slate-900">{hand.name}</p>
                        <span className="text-[9px] font-bold text-slate-400">{hand.desc}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Marker Ink Color Palette */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
                <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Marker Ink Palette
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {MARKER_COLOR_PALETTE.map((color) => {
                    const isSelected = markerColor === color.id;

                    return (
                      <div
                        key={color.id}
                        onClick={() => onMarkerColorChange(color.id)}
                        className={`rounded-xl border p-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 text-center ${isSelected
                          ? "border-orange-500 ring-2 ring-orange-500/30 scale-105"
                          : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/20"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span className="text-[10px] font-bold text-slate-700 truncate">{color.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Navigation Action Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 px-5 py-3 transition cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to Step 2</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-xs px-7 py-3.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
              >
                <span>Continue to Step 4: Live Whiteboard Monitor</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 4 (final): PREVIEW (STUDIO MONITOR & SCENE STORYBOARD)             */}
        {/* ======================================================================= */}
        {currentStep === WHITEBOARD_STEPS[WHITEBOARD_STEPS.length - 1].step && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                  4. Studio Monitor &amp; Scene Storyboard
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Concept Storyboard Preview — Final 1080×1920 video renders with hand-drawn SVG &amp; 2D assets.
                </p>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Inspect simulated whiteboard scenes, fine-tune headlines and visual drawings, and launch 1080p render.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="text-xs font-mono font-bold text-slate-600 px-3 py-1 rounded-xl bg-slate-100 border border-slate-200">
                  1080×1920 · 30 FPS
                </span>
                <span className="text-xs font-black text-orange-600 px-3 py-1 rounded-xl bg-orange-50 border border-orange-200">
                  1 Video Credit
                </span>
              </div>
            </div>

            {/* 2-Column Stage */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left Column: 9:16 Vertical Boardroom Whiteboard Monitor (5 cols) */}
              <div className="lg:col-span-5 flex flex-col items-center justify-between rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
                <div className="w-full flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
                    <span className="font-black text-slate-900 uppercase tracking-wider text-[11px]">
                      9:16 Whiteboard Canvas
                    </span>
                  </div>
                  <span className="font-mono text-slate-500 text-xs font-bold">
                    Scene {activeSceneIndex + 1} of {Math.max(1, generatedScenes.length)}
                  </span>
                </div>

                {/* Dry-Erase Whiteboard Canvas Frame */}
                <div className="relative aspect-[9/16] w-full max-w-[280px] sm:max-w-[300px] rounded-[32px] overflow-hidden border-[8px] border-slate-300 shadow-2xl flex flex-col items-center justify-between p-6 bg-[#FCFDFE]">
                  {/* Subtle Whiteboard Grid Texture */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#00000005_1px,transparent_1px),linear-gradient(to_bottom,#00000005_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

                  {/* Top Scene Headline in Hand-Drawn Font */}
                  <div className="relative z-10 w-full text-center mt-6">
                    <span
                      style={{ fontFamily: selectedFontObj.cssFamily }}
                      className="text-base sm:text-lg font-bold text-slate-900 leading-snug block"
                    >
                      {currentScene.headline || "Transform your vision with hand-drawn visuals"}
                    </span>
                    {/* Hand-Drawn Underline */}
                    <div
                      className="h-1 mx-auto mt-2 rounded-full transition-all"
                      style={{
                        width: "65%",
                        backgroundColor: currentScene.accentColor || "#2563EB",
                      }}
                    />
                  </div>

                  {/* Hero Visual Icon in Center */}
                  <div className="relative z-10 flex flex-col items-center justify-center gap-3 my-auto">
                    <div className="w-20 h-20 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-center justify-center text-4xl shadow-inner">
                      {currentScene.heroVisual?.drawingId === "growth_chart"
                        ? "📈"
                        : currentScene.heroVisual?.drawingId === "target_bullseye"
                          ? "🎯"
                          : currentScene.heroVisual?.drawingId === "savings_jar"
                            ? "💰"
                            : currentScene.heroVisual?.drawingId === "character_happy"
                              ? "😊"
                              : "💡"}
                    </div>
                    <span
                      style={{ fontFamily: selectedFontObj.cssFamily }}
                      className="text-xs font-bold text-slate-600 uppercase tracking-wider"
                    >
                      {currentScene.heroVisual?.label || "Key Concept"}
                    </span>
                  </div>

                  {/* Active Drawing Hand in Bottom Corner */}
                  <div className="relative z-10 w-full flex items-center justify-between pt-4 border-t border-slate-100">
                    <span className="text-[10px] font-mono text-slate-400">
                      Font: {selectedFontObj.name}
                    </span>
                    <span className="text-xl">
                      {handStyle === "left" ? "🤚" : handStyle === "none" ? "⚡" : "✋"}
                    </span>
                  </div>
                </div>

                {/* Scene Controls & Scrubber */}
                <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveSceneIndex((prev) => Math.max(0, prev - 1))}
                    disabled={activeSceneIndex === 0}
                    className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <div className="flex items-center gap-1 font-mono text-xs font-bold text-slate-700">
                    <span>Scene {activeSceneIndex + 1}</span>
                    <span className="text-slate-400">/</span>
                    <span>{Math.max(1, generatedScenes.length)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveSceneIndex((prev) => Math.min(generatedScenes.length - 1, prev + 1))
                    }
                    disabled={activeSceneIndex >= generatedScenes.length - 1}
                    className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Right Column: Scene Storyboard & Transcript Review (7 cols) */}
              <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Layers size={16} className="text-orange-500" />
                      <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                        Whiteboard Scene Beats
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-slate-500 font-mono">
                      {generatedScenes.length} Animated Beats
                    </span>
                  </div>

                  {/* Scene Beats List */}
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {generatedScenes.map((sc, idx) => {
                      const isActive = activeSceneIndex === idx;

                      return (
                        <div
                          key={sc.id}
                          onClick={() => setActiveSceneIndex(idx)}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${isActive
                            ? "border-orange-500 bg-orange-50/40 ring-2 ring-orange-500/20 shadow-xs"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                            }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 text-white shadow-xs"
                              style={{ backgroundColor: sc.accentColor || "#2563EB" }}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {sc.headline}
                              </p>
                              <span className="text-[10px] text-slate-400 font-mono">
                                Beat {idx + 1} · {sc.duration}s duration
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm">
                              {sc.heroVisual?.drawingId === "growth_chart"
                                ? "📈"
                                : sc.heroVisual?.drawingId === "target_bullseye"
                                  ? "🎯"
                                  : sc.heroVisual?.drawingId === "savings_jar"
                                    ? "💰"
                                    : "💡"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Watermark Remover Toggle */}
                  {onRemoveAiWatermarkChange && (
                    <div className="pt-2 border-t border-slate-100">
                      <WatermarkRemoverToggle
                        enabled={removeAiWatermark}
                        onChange={onRemoveAiWatermarkChange}
                      />
                    </div>
                  )}
                </div>

                {/* Cloud Render Ready Banner */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 flex items-center gap-3">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold text-emerald-900">Whiteboard Render Engine Ready</p>
                    <p className="text-emerald-700 font-medium">
                      High-resolution 1080×1920 MP4 • 1 Video Credit per Master Rule 4.1
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Bottom Action Bar */}
            <div className="sticky bottom-4 z-30 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-xl p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shrink-0 shadow-xs">
                  <Download size={18} />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900 font-jakarta truncate max-w-xs">
                    {topicTitle || selectedFile?.name || "Whiteboard Explainer"}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                    <span className="text-orange-600 font-bold">1 Credit</span>
                    <span>•</span>
                    <span>1080×1920 MP4</span>
                    <span>•</span>
                    <span className="text-slate-700 font-bold">{selectedFontObj.name}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Change Style
                </button>

                <button
                  type="button"
                  onClick={() => onGenerate()}
                  disabled={!isReadyToCreate || isGenerating}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-xs font-black transition cursor-pointer ${!isReadyToCreate
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                    : isGenerating
                      ? "bg-orange-500 text-white cursor-wait animate-pulse"
                      : "bg-gradient-to-r from-amber-500 via-orange-500 to-orange-600 hover:brightness-110 text-white shadow-lg shadow-orange-500/25"
                    }`}
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw size={15} className="animate-spin text-white" />
                      <span>Generating Whiteboard...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} className="fill-white text-white" />
                      <span>Create Whiteboard Video (1 Cr)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <StudioBottomBar
        steps={WHITEBOARD_STEPS}
        currentStep={currentStep}
        onBack={() => setCurrentStep(Math.max(0, currentStep - 1))}
        onNext={() => setCurrentStep(Math.min(WHITEBOARD_STEPS.length - 1, currentStep + 1))}
        onGenerate={() => onGenerate()}
        generateLabel="Create Whiteboard Video (1 Cr)"
        generateDisabled={!isReadyToCreate || isGenerating}
        isGenerating={isGenerating}
        leftContent={
          <span className="text-xs font-bold text-slate-600">
            9:16 Whiteboard · {handStyle} · AWS Lambda
          </span>
        }
      />
    </div>
  );
}

export default WhiteboardStudio;
