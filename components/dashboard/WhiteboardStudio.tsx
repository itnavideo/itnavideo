/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { transcribeViaMainPipeline } from "@/lib/main-pipeline";
import { trackEvent } from "@/components/analytics/PostHogProvider";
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
  ArrowRight,
  Mic,
  Square,
  Settings2,
  Download,
} from "lucide-react";
import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import StudioSfxToggle from "@/components/dashboard/shared/StudioSfxToggle";
import { StudioStepper, StudioBottomBar } from "@/components/dashboard/shared/StudioStepper";
import { StudioOverviewStep } from "@/components/dashboard/shared/StudioOverviewStep";
import { BackgroundMusic } from "@/components/studio/BackgroundMusic";
import { AudioDucking } from "@/components/studio/AudioDucking";
import { SoundEffects } from "@/components/studio/SoundEffects";
import { AWS_BGM_TRACKS, getBgmTrackAudioUrl } from "@/components/studio/BackgroundMusic";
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

import { WAVE_BARS } from "@/components/studio/waveformBars";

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

  useEffect(() => {
    const stepDef = WHITEBOARD_STEPS.find((s) => s.step === currentStep);
    trackEvent("studio_step_viewed", {
      mode: "whiteboardVideo",
      step: currentStep,
      title: stepDef?.title || `Step ${currentStep}`,
    });
  }, [currentStep]);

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

  // Step 1 Voice Recording State (Chrome WebM safe + 5-min auto-stop)
  const [uploadSubMode, setUploadSubMode] = useState<"upload" | "record">("upload");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);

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
        if (audio.duration && Number.isFinite(audio.duration) && !isNaN(audio.duration)) {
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
        signal: controller.signal,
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
        trackEvent("transcription_completed", { mode: "whiteboardVideo" });
      } else {
        setTranscribeState("error");
        setTranscribeError("Could not transcribe audio. You can type or paste script manually.");
        trackEvent("transcription_failed", { mode: "whiteboardVideo", error: "empty_transcript" });
      }
    } catch (err: any) {
      if (controller.signal.aborted || reqVersion !== transcribeReqVersionRef.current) {
        return;
      }
      setTranscribeState("error");
      const msg = err?.message || "Transcription failed. Please check network connection.";
      setTranscribeError(msg);
      trackEvent("transcription_failed", { mode: "whiteboardVideo", error: msg });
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

  // Cancel active transcription
  const handleCancelTranscription = () => {
    transcribeAbortRef.current?.abort();
    transcribeReqVersionRef.current += 1;
    setTranscribeState("idle");
    setTranscribeError(null);
  };

  // Confirm before replacing/removing existing transcript
  const confirmReplaceIfNeeded = () => {
    if (editorialTranscript.trim().length > 0) {
      return window.confirm("Replacing or removing this audio will clear your current transcript. Continue?");
    }
    return true;
  };

  // Browser Voice Recording (auto-stops at 5 minutes / 300s)
  const stopVoiceRecording = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startVoiceRecording = async () => {
    if (!confirmReplaceIfNeeded()) return;
    setTranscribeError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      recordChunksRef.current = [];
      recordStartMsRef.current = Date.now();
      setRecordingSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const elapsedSec = Math.max(1, Math.min(300, Math.round((Date.now() - recordStartMsRef.current) / 1000)));
        const blob = new Blob(recordChunksRef.current, { type: mimeType });
        const recordedFile = new File([blob], `voice-recording-${Date.now()}.webm`, { type: mimeType });
        setVoiceoverDuration(elapsedSec);
        handleValidatedFileSelect(recordedFile);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);

      recordTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - recordStartMsRef.current) / 1000);
        setRecordingSeconds(secs);
        if (secs >= 300) {
          stopVoiceRecording();
        }
      }, 500);
    } catch {
      setTranscribeState("error");
      setTranscribeError("Microphone access denied. Please allow microphone permission or upload an audio file.");
    }
  };

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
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

  // Step 4 per-scene headline & marker color overrides
  const [sceneOverrides, setSceneOverrides] = useState<
    Record<string, { headline?: string; accentColor?: string }>
  >({});

  const resolvedScenes = useMemo(
    () =>
      generatedScenes.map((sc) => {
        const ov = sceneOverrides[sc.id];
        if (!ov) return sc;
        return {
          ...sc,
          headline: ov.headline !== undefined ? ov.headline : sc.headline,
          accentColor: ov.accentColor !== undefined ? ov.accentColor : sc.accentColor,
        };
      }),
    [generatedScenes, sceneOverrides]
  );

  const activeScene = resolvedScenes[activeSceneIndex] || resolvedScenes[0] || currentScene;
  const selectedThemeObj =
    (MASTER_THEMES as Record<string, VideoVisualTheme>)[activeVisualTheme] ||
    Object.values(MASTER_THEMES)[0];
  const firstTranscriptLine =
    editorialTranscript
      .trim()
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .find((s) => s.length > 3) || "Small daily steps create big results over time";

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
          <div className="max-w-5xl mx-auto w-full py-2 sm:py-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-xs space-y-6 sm:space-y-8">
              {/* Main Hero: Copy + 9:16 Sample Video Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                    Whiteboard 9:16 Videos
                  </h1>

                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Turn your voiceover into a hand-drawn 9:16 whiteboard video.
                  </p>

                  <p
                    style={{ fontFamily: 'var(--font-handwritten), "Caveat", cursive' }}
                    className="text-lg sm:text-xl font-bold text-orange-700 bg-orange-50/80 border border-orange-200/80 rounded-xl px-4 py-2.5 leading-snug tracking-wide"
                  >
                    You need your own voiceover. Videos up to 5 minutes. 1 video = 1 credit.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-black shadow-sm shadow-orange-600/20 active:scale-[0.985] transition cursor-pointer"
                    >
                      <span>Start Creating</span>
                      <ArrowRight size={16} />
                    </button>

                    <a
                      href="https://www.youtube.com/@Itnavideo"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 underline underline-offset-4 px-2 py-2 transition"
                    >
                      <span>Watch Demo Videos</span>
                    </a>
                  </div>
                </div>

                {/* 9:16 Sample Video Preview Slot */}
                <div className="lg:col-span-5">
                  <div className="aspect-[9/16] max-w-[230px] mx-auto w-full rounded-2xl border border-slate-200 bg-slate-950 text-white flex flex-col items-center justify-center p-5 text-center shadow-sm">
                    <div className="h-12 w-12 rounded-full bg-white/10 border border-white/15 flex items-center justify-center mb-3">
                      <Film size={22} className="text-orange-400" />
                    </div>
                    <p className="text-sm sm:text-base font-bold text-white">
                      9:16 Sample Video Preview
                    </p>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">
                      Add a 9:16 sample video to preview an example right here.
                    </p>
                  </div>
                </div>
              </div>

              {/* 3 Simple Non-Clickable Steps */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 border-t border-slate-100">
                {[
                  { num: "1", label: "Add your voice" },
                  { num: "2", label: "Choose your style" },
                  { num: "3", label: "Edit and download" },
                ].map((item) => (
                  <div
                    key={item.num}
                    className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5 select-none"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white text-xs font-black">
                      {item.num}
                    </span>
                    <span className="text-sm font-bold text-slate-800">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 1: UPLOAD (Voiceover Audio & Script)                               */}
        {/* ======================================================================= */}
        {currentStep === 1 && (
          <div className="max-w-6xl mx-auto w-full space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                1. Add Your Voiceover
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Upload an audio file or record your voice to build your whiteboard scenes.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Main Upload & Transcript Column */}
              <div className="lg:col-span-8 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
                  {/* Upload vs Record Tabs */}
                  {!selectedFile && (
                    <div className="inline-flex rounded-xl bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setUploadSubMode("upload")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                          uploadSubMode === "upload"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Upload size={14} />
                        <span>Upload Audio</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUploadSubMode("record")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                          uploadSubMode === "record"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Mic size={14} />
                        <span>Record Voice</span>
                      </button>
                    </div>
                  )}

                  {/* Restored Draft Audio Banner */}
                  {!selectedFile && restoredMedia?.key && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                          <Headphones size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-emerald-950 truncate">
                            Saved Audio: {restoredMedia.fileName}
                          </p>
                          <p className="text-[11px] text-emerald-700">
                            Ready to use, or upload a new file to replace it.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirmReplaceIfNeeded()) audioInputRef.current?.click();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-xs font-bold text-emerald-800 cursor-pointer transition"
                      >
                        Replace
                      </button>
                    </div>
                  )}

                  {/* Clean Upload Box or Voice Recorder */}
                  {!selectedFile ? (
                    uploadSubMode === "upload" ? (
                      <div
                        onClick={() => !isGenerating && audioInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingFile(true);
                        }}
                        onDragLeave={() => setIsDraggingFile(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingFile(false);
                          if (e.dataTransfer.files?.[0]) handleValidatedFileSelect(e.dataTransfer.files[0]);
                        }}
                        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 sm:p-10 text-center transition cursor-pointer ${
                          isDraggingFile
                            ? "border-orange-500 bg-orange-50/60"
                            : "border-slate-300 hover:border-orange-400 bg-slate-50/50"
                        }`}
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600 mb-3">
                          <UploadCloud size={24} />
                        </div>
                        <p className="text-base font-bold text-slate-900">
                          Upload your voiceover
                        </p>
                        <p className="text-xs text-slate-500 mt-1 mb-4">
                          MP3, WAV, M4A, AAC · Max 5 minutes
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              audioInputRef.current?.click();
                            }}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 text-xs font-bold transition cursor-pointer"
                          >
                            <Upload size={14} />
                            <span>Choose Audio File</span>
                          </button>
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                const res = await fetch("/assets/reusable/testing1.mp3");
                                const blob = await res.blob();
                                const sampleFile = new File([blob], "whiteboard_sample.mp3", {
                                  type: "audio/mpeg",
                                });
                                handleValidatedFileSelect(sampleFile);
                              } catch {
                                setTranscribeState("error");
                                setTranscribeError("Could not load sample audio.");
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 px-3.5 py-2.5 transition cursor-pointer"
                          >
                            <Sparkles size={13} className="text-orange-600" />
                            <span>Try Sample</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 sm:p-10 text-center space-y-4">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-full ${
                          isRecording ? "bg-red-100 text-red-600" : "bg-orange-100 text-orange-600"
                        }`}>
                          {isRecording ? <Square size={20} /> : <Mic size={22} />}
                        </div>
                        <div>
                          <p className="text-base font-bold text-slate-900">
                            {isRecording ? "Recording your voice..." : "Record your voiceover"}
                          </p>
                          <p className="text-xs text-slate-500 mt-1 font-mono">
                            {isRecording ? `${formatTime(recordingSeconds)} / 5:00` : "Up to 5 minutes"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => (isRecording ? stopVoiceRecording() : startVoiceRecording())}
                          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer ${
                            isRecording
                              ? "bg-red-600 hover:bg-red-700"
                              : "bg-orange-600 hover:bg-orange-700"
                          }`}
                        >
                          {isRecording ? <Square size={14} /> : <Mic size={14} />}
                          <span>{isRecording ? "Stop Recording" : "Start Recording"}</span>
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate max-w-xs">
                            {selectedFile.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB · {formatTime(voiceoverDuration)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (confirmReplaceIfNeeded()) audioInputRef.current?.click();
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirmReplaceIfNeeded()) onSelectFile(null);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-xs font-bold text-slate-600 hover:text-red-600 transition cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      {/* Simple Audio Player: Play/Pause, Progress Bar, Time */}
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={togglePlayVoiceover}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-600 hover:bg-orange-700 text-white transition cursor-pointer"
                          title={isVoiceoverPlaying ? "Pause" : "Play"}
                        >
                          {isVoiceoverPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
                        </button>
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
                          className="flex-1 accent-orange-600 cursor-pointer"
                        />
                        <span className="font-mono text-xs font-bold text-slate-700 shrink-0">
                          {formatTime(voiceoverCurrentTime)} / {formatTime(voiceoverDuration)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Single Loading / Error Status Area */}
                  {transcribeState === "transcribing" && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-amber-900 font-bold min-w-0">
                        <RefreshCw size={15} className="text-amber-600 animate-spin shrink-0" />
                        <span className="truncate">Transcribing your voiceover...</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelTranscription}
                        className="px-3 py-1 rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-bold shrink-0 cursor-pointer transition"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {transcribeState === "error" && transcribeError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-red-900 font-bold min-w-0">
                        <AlertCircle size={15} className="text-red-600 shrink-0" />
                        <span className="truncate">{transcribeError}</span>
                      </div>
                      {selectedFile && (
                        <button
                          type="button"
                          onClick={() => triggerDirectTranscription(selectedFile)}
                          className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold shrink-0 cursor-pointer transition"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  )}

                  {/* Transcript Editor */}
                  {(selectedFile || restoredMedia?.key) && (
                    <EditorialTranscriptPanel
                      transcript={editorialTranscript}
                      onTranscriptChange={(next: string) => onEditorialTranscriptChange(next, true)}
                      isLoading={transcribeState === "transcribing"}
                      loadingMessage="Turning your voice into whiteboard scenes..."
                      title="Your Script"
                      subtitle="Check or edit your text before choosing your style"
                      showWhenEmpty={true}
                      emptyPlaceholder="Your transcript will appear here."
                    />
                  )}
                </div>
              </div>

              {/* Sidebar Project Title & Format Info */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Settings2 size={15} className="text-orange-600" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Video Details
                    </h3>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Title (optional)</label>
                    <input
                      type="text"
                      value={topicTitle}
                      onChange={(e) => onTopicTitleChange(e.target.value)}
                      placeholder="e.g. Why Saving Money Matters"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Size</span>
                      <strong className="text-slate-900">9:16 Vertical (1080×1920)</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Max Length</span>
                      <strong className="text-slate-900">5 minutes</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Cost</span>
                      <strong className="text-orange-600">1 Credit</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 2: MUSIC & AUDIO (SOUNDTRACK & SFX)                                */}
        {/* ======================================================================= */}
        {currentStep === 2 && (
          <div className="max-w-6xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                2. Music &amp; Sound Effects
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Add optional background music and drawing sound effects.
              </p>
            </div>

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

            {Boolean(customBgmFile || customBgmUrl) && (
              <AudioDucking
                autoDucking={autoDucking}
                onAutoDuckingChange={setAutoDucking}
                duckingStrength={duckingStrength}
                onDuckingStrengthChange={setDuckingStrength}
                isBgmActive={bgmTrackId !== "none"}
                selectedBgmTrack={bgmTrackId || "custom"}
                bgmSourceMode={bgmSourceMode}
                customBgmUrl={customBgmUrl}
                voiceoverUrl={voiceoverAudioUrl || undefined}
                bgmVolume={Math.round((bgmVolume ?? 0.12) * 100)}
              />
            )}

            <StudioSfxToggle
              enabled={enableSfx}
              onChange={onEnableSfxChange}
              title="Drawing & Transition Sounds"
              subtitle="Adds subtle marker strokes and pop sounds to match your scenes"
            />

            <SoundEffects
              enabled={enableSfx}
              onToggle={onEnableSfxChange}
            />
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 3: STYLE (HAND, MARKER, FONTS & LIVE 9:16 PREVIEW)                 */}
        {/* ======================================================================= */}
        {currentStep === 3 && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                3. Drawing Style &amp; Fonts
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Pick your board theme, handwriting font, marker color, and drawing hand.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Right on Desktop, Top on Mobile: Sticky 9:16 Live Preview */}
              <div className="lg:col-span-4 order-first lg:order-last lg:sticky lg:top-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">Live 9:16 Preview</span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {selectedFontObj.name}
                    </span>
                  </div>

                  <div
                    className="aspect-[9/16] max-w-[240px] mx-auto w-full rounded-2xl border-4 border-slate-200 p-5 flex flex-col items-center justify-between shadow-inner relative overflow-hidden"
                    style={{ backgroundColor: selectedThemeObj?.colors?.background || "#FCFDFE" }}
                  >
                    <div className="text-center mt-4 space-y-2 relative z-10">
                      <p
                        style={{
                          fontFamily: selectedFontObj.cssFamily,
                          color: selectedThemeObj?.colors?.text || "#0F172A",
                        }}
                        className="text-sm font-bold leading-snug line-clamp-3"
                      >
                        {firstTranscriptLine}
                      </p>
                      <div
                        className="h-1 mx-auto rounded-full w-16"
                        style={{
                          backgroundColor:
                            MARKER_COLOR_PALETTE.find((c) => c.id === markerColor)?.hex ||
                            selectedThemeObj?.colors?.primary ||
                            "#2563EB",
                        }}
                      />
                    </div>

                    <div className="text-4xl my-auto">💡</div>

                    <div className="w-full flex items-center justify-between text-[11px] pt-2 border-t border-black/10">
                      <span style={{ color: selectedThemeObj?.colors?.text || "#475569" }}>
                        {selectedThemeObj?.name}
                      </span>
                      <span className="text-lg">
                        {handStyle === "left" ? "🤚" : handStyle === "none" ? "⚡" : "✋"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Left Column: Style Controls */}
              <div className="lg:col-span-8 space-y-6">
                {/* Board Themes */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Board Theme
                  </label>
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
                          className={`flex flex-col p-3.5 rounded-xl border text-left transition cursor-pointer ${
                            isSelected
                              ? "border-orange-500 bg-orange-50/40 ring-2 ring-orange-400/30"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-2">
                            <span className="text-xs font-bold text-slate-900">{theme.name}</span>
                            {isSelected && (
                              <span className="h-4 w-4 rounded-full bg-orange-500 text-white flex items-center justify-center">
                                <Check size={10} strokeWidth={3} />
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {[
                              theme.colors.primary,
                              theme.colors.secondary,
                              theme.colors.accent,
                              theme.colors.background,
                            ].map((hex, i) => (
                              <span
                                key={i}
                                className="h-3 w-5 rounded border border-slate-300/60"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Handwriting Fonts */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Handwriting Font
                    </label>
                    <div className="relative w-full sm:w-56">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search font..."
                        value={fontSearch}
                        onChange={(e) => setFontSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {filteredFonts.map((font) => {
                      const isSelected = fontPersonality === font.id;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => onFontPersonalityChange(font.id)}
                          className={`rounded-xl border p-3 transition text-left cursor-pointer space-y-2 ${
                            isSelected
                              ? "border-orange-500 bg-orange-50/40 ring-2 ring-orange-500/20"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">{font.name}</span>
                            {isSelected && (
                              <span className="h-4 w-4 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                                <Check size={10} strokeWidth={3} />
                              </span>
                            )}
                          </div>
                          <div className="px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-100 text-center truncate">
                            <span style={{ fontFamily: font.cssFamily }} className="text-sm font-bold text-slate-900">
                              {font.sample}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Drawing Hand & Marker Color */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                    <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Drawing Hand
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {HAND_DRAWING_STYLES.map((hand) => {
                        const isSelected = handStyle === hand.id;
                        return (
                          <button
                            key={hand.id}
                            type="button"
                            onClick={() => onHandStyleChange(hand.id)}
                            className={`rounded-xl border p-3 transition flex flex-col items-center gap-1 cursor-pointer ${
                              isSelected
                                ? "border-orange-500 bg-orange-50/50 ring-2 ring-orange-500/20"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <span className="text-xl">{hand.icon}</span>
                            <span className="text-xs font-bold text-slate-900">{hand.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                    <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Marker Color
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {MARKER_COLOR_PALETTE.map((color) => {
                        const isSelected = markerColor === color.id;
                        return (
                          <button
                            key={color.id}
                            type="button"
                            onClick={() => onMarkerColorChange(color.id)}
                            className={`rounded-xl border p-2 transition flex flex-col items-center gap-1 cursor-pointer ${
                              isSelected
                                ? "border-orange-500 ring-2 ring-orange-500/25 bg-orange-50/30"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded-full border border-black/20"
                              style={{ backgroundColor: color.hex }}
                            />
                            <span className="text-[10px] font-bold text-slate-700 truncate">{color.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 4 (final): EDIT & EXPORT                                           */}
        {/* ======================================================================= */}
        {currentStep === WHITEBOARD_STEPS[WHITEBOARD_STEPS.length - 1].step && (
          <div className="w-full space-y-4 animate-in fade-in duration-200">
            {/* Top Bar with Single Export Video Button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                  4. Edit &amp; Export
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Review your whiteboard scenes, edit any headline, and export your 9:16 video.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onGenerate(resolvedScenes)}
                disabled={!isReadyToCreate || isGenerating}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black transition cursor-pointer ${
                  !isReadyToCreate
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                    : isGenerating
                      ? "bg-orange-500 text-white cursor-wait"
                      : "bg-orange-600 hover:bg-orange-700 text-white shadow-sm"
                }`}
              >
                {isGenerating ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
                <span>{isGenerating ? "Exporting..." : "Export Video (1 Cr)"}</span>
              </button>
            </div>

            {/* 3-Column Full-Control Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left: AI Team Status (Col 3) */}
              <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                <p className="text-xs font-black uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-100">
                  AI Team
                </p>
                {[
                  {
                    label: "Voice",
                    status: selectedFile || restoredMedia?.key ? "Ready" : "Needed",
                    ok: Boolean(selectedFile || restoredMedia?.key),
                    step: 1,
                  },
                  {
                    label: "Scenes",
                    status: `${resolvedScenes.length} beats`,
                    ok: resolvedScenes.length > 0,
                    step: 1,
                  },
                  {
                    label: "Music",
                    status: bgmTrackId !== "none" || customBgmFile ? "Added" : "Off",
                    ok: bgmTrackId !== "none" || Boolean(customBgmFile),
                    step: 2,
                  },
                  {
                    label: "Sounds",
                    status: enableSfx ? "On" : "Off",
                    ok: enableSfx,
                    step: 2,
                  },
                  {
                    label: "Style",
                    status: selectedFontObj.name,
                    ok: true,
                    step: 3,
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setCurrentStep(item.step)}
                    className="w-full flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-100 px-3 py-2 text-left transition cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-800">{item.label}</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        item.ok
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {item.status}
                    </span>
                  </button>
                ))}

                {onRemoveAiWatermarkChange && (
                  <div className="pt-2 border-t border-slate-100">
                    <WatermarkRemoverToggle
                      enabled={removeAiWatermark}
                      onChange={onRemoveAiWatermarkChange}
                    />
                  </div>
                )}
              </div>

              {/* Middle: Editable Scene List & Selected Scene Editor (Col 5) */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Scenes ({resolvedScenes.length})
                  </span>
                  <span className="text-[11px] text-slate-500">Click any scene to edit</span>
                </div>

                {/* Inline Editor for Active Scene */}
                <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-orange-900">
                      Edit Scene {activeSceneIndex + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {["#2563EB", "#059669", "#D97706", "#DC2626", "#7C3AED"].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            setSceneOverrides((prev) => ({
                              ...prev,
                              [activeScene.id]: { ...prev[activeScene.id], accentColor: hex },
                            }))
                          }
                          className={`h-4 w-4 rounded-full border cursor-pointer ${
                            activeScene.accentColor === hex ? "ring-2 ring-slate-900 border-white" : "border-black/20"
                          }`}
                          style={{ backgroundColor: hex }}
                          title="Scene marker color"
                        />
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={activeScene.headline || ""}
                    onChange={(e) =>
                      setSceneOverrides((prev) => ({
                        ...prev,
                        [activeScene.id]: { ...prev[activeScene.id], headline: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                    placeholder="Scene headline..."
                  />
                </div>

                {/* Scene Beats List */}
                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {resolvedScenes.map((sc, idx) => {
                    const isActive = activeSceneIndex === idx;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setActiveSceneIndex(idx)}
                        className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                          isActive
                            ? "border-orange-500 bg-orange-50/40"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-black shrink-0 text-white"
                            style={{ backgroundColor: sc.accentColor || "#2563EB" }}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{sc.headline}</p>
                            <span className="text-[10px] text-slate-500 font-mono">{sc.duration}s</span>
                          </div>
                        </div>
                        <Edit3 size={13} className="text-slate-400 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Large 9:16 Live Whiteboard Preview (Col 4) */}
              <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">9:16 Preview</span>
                  <span className="font-mono text-slate-500">
                    Scene {activeSceneIndex + 1} / {Math.max(1, resolvedScenes.length)}
                  </span>
                </div>

                <div
                  className="aspect-[9/16] max-w-[270px] mx-auto w-full rounded-2xl border-4 border-slate-300 shadow-lg flex flex-col items-center justify-between p-5 relative overflow-hidden"
                  style={{ backgroundColor: selectedThemeObj?.colors?.background || "#FCFDFE" }}
                >
                  <div className="relative z-10 w-full text-center mt-4">
                    <span
                      style={{
                        fontFamily: selectedFontObj.cssFamily,
                        color: selectedThemeObj?.colors?.text || "#0F172A",
                      }}
                      className="text-base font-bold leading-snug block"
                    >
                      {activeScene.headline || "Transform your vision with hand-drawn visuals"}
                    </span>
                    <div
                      className="h-1 mx-auto mt-2 rounded-full"
                      style={{
                        width: "60%",
                        backgroundColor: activeScene.accentColor || "#2563EB",
                      }}
                    />
                  </div>

                  <div className="relative z-10 flex flex-col items-center justify-center gap-2 my-auto">
                    <div className="w-16 h-16 rounded-2xl bg-white/80 border border-slate-200 flex items-center justify-center text-3xl shadow-inner">
                      {activeScene.heroVisual?.drawingId === "growth_chart"
                        ? "📈"
                        : activeScene.heroVisual?.drawingId === "target_bullseye"
                          ? "🎯"
                          : activeScene.heroVisual?.drawingId === "savings_jar"
                            ? "💰"
                            : activeScene.heroVisual?.drawingId === "character_happy"
                              ? "😊"
                              : "💡"}
                    </div>
                    <span
                      style={{ fontFamily: selectedFontObj.cssFamily }}
                      className="text-[11px] font-bold text-slate-600 uppercase tracking-wider"
                    >
                      {activeScene.heroVisual?.label || "Key Concept"}
                    </span>
                  </div>

                  <div className="relative z-10 w-full flex items-center justify-between pt-3 border-t border-black/10">
                    <span className="text-[10px] font-mono text-slate-500">{selectedFontObj.name}</span>
                    <span className="text-lg">
                      {handStyle === "left" ? "🤚" : handStyle === "none" ? "⚡" : "✋"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveSceneIndex((prev) => Math.max(0, prev - 1))}
                    disabled={activeSceneIndex === 0}
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className="font-mono text-xs font-bold text-slate-700">
                    {activeSceneIndex + 1} / {Math.max(1, resolvedScenes.length)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSceneIndex((prev) => Math.min(resolvedScenes.length - 1, prev + 1))
                    }
                    disabled={activeSceneIndex >= resolvedScenes.length - 1}
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {currentStep > 0 && (
        <StudioBottomBar
          steps={WHITEBOARD_STEPS}
          currentStep={currentStep}
          onBack={() => setCurrentStep(Math.max(0, currentStep - 1))}
          onNext={() => setCurrentStep(Math.min(WHITEBOARD_STEPS.length - 1, currentStep + 1))}
          onGenerate={() => onGenerate(resolvedScenes)}
          generateLabel="Export Video (1 Cr)"
          generateDisabled={!isReadyToCreate || isGenerating}
          isGenerating={isGenerating}
          leftContent={
            <span className="text-xs font-bold text-slate-600">
              9:16 Whiteboard · {handStyle}
            </span>
          }
        />
      )}
    </div>
  );
}

export default WhiteboardStudio;
