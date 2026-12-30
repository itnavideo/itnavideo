"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { EditorialTranscriptPanel } from "@/components/dashboard";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  FileText,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";

export interface VideoNarrationInputProps {
  /** Optional video title / topic */
  topicTitle?: string;
  onTopicTitleChange?: (title: string) => void;
  showTitleInput?: boolean;

  /** Active audio/video file */
  selectedFile: File | null;
  hasNarrationSource: boolean;
  audioDurationSec: number;
  wasAudioTrimmed?: boolean;
  originalAudioDurationSec?: number;
  maxDurationLabel?: string; // e.g. "5:00" or "90s"
  allowOverLimitAutoTrim?: boolean;
  acceptVideo?: boolean;
  simplifiedStep1?: boolean;
  readyLabel?: string; // e.g. "Ready for 16:9 Cinema" or "Ready for 9:16 Short"
  aspectRatio?: "16:9" | "9:16";
  onLoadSampleAudio?: () => void;
  sampleAudioLoading?: boolean;

  /** Upload & Record handlers */
  onTriggerFileBrowse: () => void;
  onDropFile: (e: React.DragEvent<HTMLElement>) => void;
  onRecordedFile?: (file: File, durationHintSec?: number) => void;
  onReplaceSource: () => void;
  onClearSource: () => void;

  /** Audio waveform playback */
  isPlayingAudio: boolean;
  audioCurrentTime: number;
  audioPlaybackRate: 1 | 1.5;
  isAudioMuted: boolean;
  onTogglePlayAudio: () => void;
  onSkipAudio: (deltaSec: number) => void;
  onTogglePlaybackRate: () => void;
  onToggleMuteAudio: () => void;
  onWaveformSeek: (ratio: number) => void;

  /** Planning & error states */
  isPlanning?: boolean;
  planningMessage?: string;
  planningError?: string | null;
  onRetryPlanning?: () => void;
  onClearPlanningError?: () => void;

  /** Transcript review & editing */
  transcriptText: string;
  editableTranscript: string;
  onEditableTranscriptChange: (text: string) => void;
  hasSceneBlueprint?: boolean;
  isReplanningFromTranscript?: boolean;
  transcriptSavedFeedback?: boolean;
  transcriptReplanError?: string | null;
  onSaveEditedTranscript: () => void;
  onApplyAndReplanTranscript?: () => void;

  formatSec: (sec: number) => string;
}

/**
 * Shared, studio-agnostic Audio/Video Upload, Voice Recorder,
 * Waveform Scrubber & Transcript Editor.
 */
export function VideoNarrationInput({
  topicTitle = "",
  onTopicTitleChange,
  showTitleInput = true,
  selectedFile,
  hasNarrationSource,
  audioDurationSec,
  wasAudioTrimmed = false,
  originalAudioDurationSec = 0,
  maxDurationLabel = "5:00",
  allowOverLimitAutoTrim = true,
  acceptVideo = true,
  simplifiedStep1 = false,
  readyLabel,
  aspectRatio = "16:9",
  onLoadSampleAudio,
  sampleAudioLoading = false,
  onTriggerFileBrowse,
  onDropFile,
  onRecordedFile,
  onReplaceSource,
  onClearSource,
  isPlayingAudio,
  audioCurrentTime,
  audioPlaybackRate,
  isAudioMuted,
  onTogglePlayAudio,
  onSkipAudio,
  onTogglePlaybackRate,
  onToggleMuteAudio,
  onWaveformSeek,
  isPlanning = false,
  planningMessage,
  planningError,
  onRetryPlanning,
  onClearPlanningError,
  transcriptText,
  editableTranscript,
  onEditableTranscriptChange,
  hasSceneBlueprint = false,
  isReplanningFromTranscript = false,
  transcriptSavedFeedback = false,
  transcriptReplanError,
  onSaveEditedTranscript,
  onApplyAndReplanTranscript,
  formatSec,
}: VideoNarrationInputProps) {
  const [inputSourceTab, setInputSourceTab] = useState<"upload" | "record">("upload");
  const [isDraggingNarration, setIsDraggingNarration] = useState(false);
  const uploadZoneRef = useRef<HTMLDivElement | null>(null);
  const uploadBorderRef = useRef<HTMLDivElement | null>(null);
  const uploadBadgeRef = useRef<HTMLDivElement | null>(null);
  const uploadedCardRef = useRef<HTMLDivElement | null>(null);

  // Meaningful GSAP state transitions (drag-over & uploaded state entrance; no idle bouncing/pulsing)
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    if (hasNarrationSource && uploadedCardRef.current) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          uploadedCardRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "transform,opacity" }
        );
      });
      return () => ctx.revert();
    }
  }, [hasNarrationSource]);

  useEffect(() => {
    if (!uploadBorderRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    gsap.to(uploadBorderRef.current, {
      scale: isDraggingNarration ? 1.01 : 1,
      duration: 0.18,
      ease: "power2.out",
    });
  }, [isDraggingNarration]);
  const [showTranscriptEditor, setShowTranscriptEditor] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  // In-browser voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordedDurationRef = useRef<number>(0);

  const cleanupRecording = () => {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      cleanupRecording();
    };
  }, []);

  const startVoiceRecording = async () => {
    setRecordingError(null);
    if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecordingError("Microphone recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      recordingChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordingChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        cleanupRecording();
        setIsRecording(false);
        const cleanMime = (recorder.mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
        const blob = new Blob(recordingChunksRef.current, { type: cleanMime });
        if (blob.size > 0 && onRecordedFile) {
          const ext = cleanMime.includes("mp4") ? "m4a" : "webm";
          const file = new File([blob], `voice-recording-${Date.now()}.${ext}`, {
            type: cleanMime,
          });
          onRecordedFile(file, Math.max(1, recordedDurationRef.current));
        }
      };

      recorder.start(250);
      recordedDurationRef.current = 0;
      setRecordingSec(0);
      setIsRecording(true);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSec((prev) => {
          const next = prev + 1;
          recordedDurationRef.current = next;
          if (next >= 300) {
            stopVoiceRecording();
          }
          return next;
        });
      }, 1000);
    } catch (err) {
      cleanupRecording();
      setIsRecording(false);
      setRecordingError(
        err instanceof Error ? err.message : "Could not access microphone. Please allow mic permission."
      );
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecording();
      setIsRecording(false);
    }
  };

  const resolvedReadyLabel =
    readyLabel || (aspectRatio === "9:16" ? "Ready for 9:16 Short" : "Ready for 16:9 Cinema");

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Optional Video Title */}
      {showTitleInput && onTopicTitleChange && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div className="space-y-0.5 shrink-0">
            <label
              htmlFor="studio-video-title"
              className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5"
            >
              <Edit3 size={13} className="text-orange-500" />
              <span>Video Topic / Title</span>
              <span className="text-[10px] font-bold lowercase text-slate-400 font-sans">(optional)</span>
            </label>
            <p className="text-[11px] text-slate-500">Guides AI scene visuals and names your export</p>
          </div>
          <input
            id="studio-video-title"
            type="text"
            value={topicTitle}
            onChange={(e) => onTopicTitleChange(e.target.value)}
            placeholder="e.g., How to Build Better Habits"
            maxLength={120}
            className="w-full sm:max-w-md px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:outline-none transition"
          />
        </div>
      )}

      {!hasNarrationSource ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-xs relative overflow-hidden group space-y-4">
          {/* Source Mode Toggle */}
          <div className="flex items-center justify-center relative z-10">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setInputSourceTab("upload")}
                className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                  inputSourceTab === "upload"
                    ? "bg-white text-orange-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Upload size={13} />
                <span>{acceptVideo ? "Upload Audio / Video" : "Upload Audio"}</span>
              </button>
              {onRecordedFile && (
                <button
                  type="button"
                  onClick={() => setInputSourceTab("record")}
                  className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                    inputSourceTab === "record"
                      ? "bg-white text-orange-600 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Mic size={13} />
                  <span>Record Voice</span>
                </button>
              )}
            </div>
          </div>

          {inputSourceTab === "record" && onRecordedFile ? (
            <div className="py-10 sm:py-14 px-4 sm:px-8 border-2 border-dashed border-slate-300 rounded-3xl bg-slate-50/70 flex flex-col items-center justify-center gap-5 relative z-10">
              <div className="text-center space-y-1.5 max-w-md">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Record Voiceover Directly
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  Speak directly into your microphone (up to {maxDurationLabel}). We automatically upload, transcribe, and generate your {aspectRatio} scenes.
                </p>
              </div>

              <div className="flex flex-col items-center gap-3">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={() => void startVoiceRecording()}
                    disabled={isPlanning}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-600 text-white text-sm font-black shadow-lg shadow-orange-500/25 active:scale-95 transition cursor-pointer disabled:opacity-50"
                  >
                    <Mic size={16} />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" />
                      <span>Recording • {formatSec(recordingSec)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={stopVoiceRecording}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-black shadow-lg active:scale-95 transition cursor-pointer"
                    >
                      <Square size={14} className="fill-white" />
                      <span>Stop &amp; Use Recording</span>
                    </button>
                  </div>
                )}
              </div>

              {recordingError && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                  <AlertCircle size={14} />
                  <span>{recordingError}</span>
                </div>
              )}
            </div>
          ) : (
            <div ref={uploadBorderRef} className="relative z-10">
              <div
                ref={uploadZoneRef}
                role="button"
                tabIndex={0}
                onClick={onTriggerFileBrowse}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onTriggerFileBrowse();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingNarration(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingNarration(false);
                }}
                onDrop={(e) => {
                  setIsDraggingNarration(false);
                  onDropFile(e);
                }}
                className={`relative overflow-hidden w-full py-7 sm:py-10 px-4 rounded-2xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center gap-3.5 sm:gap-4 cursor-pointer min-h-[175px] sm:min-h-[205px] touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  isDraggingNarration
                    ? "border-orange-500 bg-orange-50/90 shadow-md shadow-orange-500/15"
                    : "border-slate-300 bg-slate-50/40 hover:border-orange-400 hover:bg-orange-50/25"
                }`}
              >
                {simplifiedStep1 ? (
                  <>
                    <div className="h-12 w-12 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
                      <Upload size={22} />
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                      {acceptVideo ? "Upload Audio / Voiceover" : "Upload Voiceover Audio"}
                    </h2>
                    <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950 group-hover:bg-orange-600 text-white text-xs sm:text-sm font-black shadow-sm transition-colors">
                      <Upload size={14} />
                      <span>{acceptVideo ? "Tap to Choose Audio / Video" : "Choose Audio File"}</span>
                    </span>
                    <p className="text-xs font-medium text-slate-500">
                      {acceptVideo
                        ? `MP3, WAV, M4A, or MP4 • Max ${maxDurationLabel}`
                        : `MP3, WAV, M4A, AAC, OGG • Max 5 minutes`}
                    </p>
                  </>
                ) : (
                  <>
                  {/* Subtle Animated Background Waveform */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-center gap-1.5 sm:gap-2 opacity-20"
                  >
                    {[28, 44, 64, 38, 76, 52, 88, 60, 88, 52, 76, 38, 64, 44, 28].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}px` }}
                        className="narration-bg-wave-bar w-1 sm:w-1.5 rounded-full bg-gradient-to-t from-orange-500 to-amber-400 origin-center"
                      />
                    ))}
                  </div>
                  <div ref={uploadBadgeRef} className="relative z-10">
                  <div className="absolute -inset-3 bg-gradient-to-tr from-orange-500/20 via-amber-500/25 to-orange-500/20 rounded-3xl blur-xl opacity-75 group-hover:opacity-100 group-hover:scale-110 transition duration-500" />
                  <div className="relative h-18 w-18 sm:h-24 sm:w-24 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 p-0.5 shadow-xl shadow-orange-500/25 group-hover:scale-105 group-hover:shadow-orange-500/40 transition-all duration-300">
                    <div className="w-full h-full rounded-[14px] sm:rounded-[22px] bg-gradient-to-b from-white/15 to-transparent flex items-center justify-center relative overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center gap-1 sm:gap-1.5 opacity-25 pointer-events-none">
                        <span className="w-1 h-5 sm:h-7 bg-white rounded-full animate-pulse" style={{ animationDelay: "0ms" }} />
                        <span className="w-1 h-8 sm:h-11 bg-white rounded-full animate-pulse" style={{ animationDelay: "150ms" }} />
                        <span className="w-1 h-12 sm:h-16 bg-white rounded-full animate-pulse" style={{ animationDelay: "300ms" }} />
                        <span className="w-1 h-9 sm:h-12 bg-white rounded-full animate-pulse" style={{ animationDelay: "450ms" }} />
                        <span className="w-1 h-6 sm:h-8 bg-white rounded-full animate-pulse" style={{ animationDelay: "600ms" }} />
                      </div>
                      <div className="relative z-10 text-white flex items-center justify-center">
                        <Mic size={34} className="sm:hidden drop-shadow-md" strokeWidth={2.4} />
                        <Mic size={44} className="hidden sm:block drop-shadow-md" strokeWidth={2.4} />
                      </div>
                      <div className="absolute bottom-1 right-1 sm:bottom-2 sm:right-2 h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-white text-orange-600 shadow-md flex items-center justify-center border border-orange-100 group-hover:scale-110 group-hover:-translate-y-0.5 transition-transform duration-300">
                        <Upload size={12} className="sm:hidden" strokeWidth={2.6} />
                        <Upload size={14} className="hidden sm:block" strokeWidth={2.6} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-center px-2 sm:px-4 space-y-1">
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight group-hover:text-orange-600 transition-colors flex items-center justify-center gap-2">
                    <span>{acceptVideo ? "Upload Audio / Voiceover" : "Upload Voiceover Audio"}</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    {allowOverLimitAutoTrim
                      ? `Drag & drop audio file here or tap to browse (files over ${maxDurationLabel} auto-trim to first ${maxDurationLabel})`
                      : `Drag & drop your audio file here or tap to browse (up to ${maxDurationLabel})`}
                  </p>
                </div>
                <div className="flex flex-col items-center gap-2.5 relative z-10">
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950 group-hover:bg-orange-600 text-white text-xs sm:text-sm font-black shadow-sm transition-colors">
                      <Upload size={14} />
                      <span>{acceptVideo ? "Tap to Choose Audio / Video" : "Choose Audio File"}</span>
                    </span>
                    {onLoadSampleAudio && (
                      <button
                        type="button"
                        disabled={sampleAudioLoading || isPlanning}
                        onClick={(e) => {
                          e.stopPropagation();
                          onLoadSampleAudio();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles size={13} />
                        <span>{sampleAudioLoading ? "Loading Sample..." : "Try Sample Voiceover"}</span>
                      </button>
                    )}
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-600">
                    <span>
                      {allowOverLimitAutoTrim
                        ? acceptVideo
                          ? "MP3, WAV, M4A, or MP4 • Any length accepted"
                          : "MP3, WAV, M4A, AAC • Any length accepted"
                        : acceptVideo
                          ? `MP3, WAV, M4A, or MP4 • Max ${maxDurationLabel}`
                          : `MP3, WAV, M4A, AAC, OGG • Max ${maxDurationLabel}`}
                    </span>
                  </div>
                </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div ref={uploadedCardRef} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-8 shadow-sm space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-orange-500/25 shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900 truncate">
                    {selectedFile?.name || "Uploaded Audio"}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs">
                    <span className="font-mono font-bold text-slate-700">
                      {formatSec(audioDurationSec)}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-emerald-600 font-extrabold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {resolvedReadyLabel}
                    </span>
                    {wasAudioTrimmed && originalAudioDurationSec > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-bold text-[11px]">
                        Original {formatSec(originalAudioDurationSec)} → First {maxDurationLabel} used
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onReplaceSource}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw size={12} />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={onClearSource}
                  className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-600 transition cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 size={13} />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            {/* Waveform Scrubber */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-slate-500 font-mono">
                <div className="flex items-center gap-1.5 sm:gap-2 font-bold text-slate-800">
                  <button
                    type="button"
                    onClick={onTogglePlayAudio}
                    title={isPlayingAudio ? "Pause audio" : "Play audio"}
                    className="h-8 w-8 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white flex items-center justify-center transition cursor-pointer shadow-xs shadow-orange-500/30"
                  >
                    {isPlayingAudio ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                  </button>
                  {!simplifiedStep1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => onSkipAudio(-5)}
                        title="Rewind 5 seconds"
                        className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-600 transition cursor-pointer"
                      >
                        -5s
                      </button>
                      <button
                        type="button"
                        onClick={() => onSkipAudio(5)}
                        title="Forward 5 seconds"
                        className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-600 transition cursor-pointer"
                      >
                        +5s
                      </button>
                      <button
                        type="button"
                        onClick={onTogglePlaybackRate}
                        title="Toggle playback speed"
                        className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                          audioPlaybackRate === 1.5
                            ? "border-orange-300 bg-orange-50 text-orange-700"
                            : "border-slate-200 hover:bg-slate-100 text-slate-600"
                        }`}
                      >
                        {audioPlaybackRate}x
                      </button>
                      <button
                        type="button"
                        onClick={onToggleMuteAudio}
                        title={isAudioMuted ? "Unmute" : "Mute"}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                      >
                        {isAudioMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      </button>
                      {isPlayingAudio && (
                        <div className="flex items-end gap-0.5 h-3 px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-600">
                          <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2.5" />
                          <span className="w-0.5 bg-orange-500 rounded-full animate-bounce h-3" />
                          <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2" />
                        </div>
                      )}
                    </>
                  )}
                  <span className="ml-1">{formatSec(audioCurrentTime)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline font-sans text-[11px] font-semibold text-slate-400">
                    Tap waveform to scrub
                  </span>
                  <span>{formatSec(audioDurationSec)}</span>
                </div>
              </div>

              {(() => {
                const currentProgress =
                  audioDurationSec > 0 ? Math.min(1, Math.max(0, audioCurrentTime / audioDurationSec)) : 0;
                const totalBars = 140;
                const svgWidth = totalBars * 4;
                const svgHeight = 56;
                const midY = svgHeight / 2;
                const bars = Array.from({ length: totalBars }, (_, i) => {
                  const phrase = Math.max(0.15, Math.sin(i * 0.14) * 0.5 + 0.55);
                  const syllable = Math.abs(Math.sin(i * 0.63 + 0.7) * Math.cos(i * 0.29));
                  const microPause = i % 27 >= 23 && i % 27 <= 25 ? 0.18 : 1;
                  const amp = Math.min(0.95, Math.max(0.12, (0.22 + syllable * 0.78) * phrase * microPause));
                  return Math.round(amp * (svgHeight - 8));
                });
                return (
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                      onWaveformSeek(ratio);
                    }}
                    className="relative h-14 w-full px-2 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center cursor-pointer overflow-hidden select-none group"
                  >
                    <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none" className="w-full h-11 overflow-visible">
                      <defs>
                        <linearGradient id="narrationWavePlayed" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F59E0B" />
                          <stop offset="50%" stopColor="#EA580C" />
                          <stop offset="100%" stopColor="#F59E0B" />
                        </linearGradient>
                        <clipPath id="narrationPlayedClip">
                          <rect x="0" y="0" width={currentProgress * svgWidth} height={svgHeight} />
                        </clipPath>
                      </defs>
                      <g fill="#CBD5E1" className="group-hover:fill-slate-400 transition-colors">
                        {bars.map((h, i) => (
                          <rect key={i} x={i * 4} y={midY - h / 2} width="2.4" height={h} rx="1.2" />
                        ))}
                      </g>
                      <g fill="url(#narrationWavePlayed)" clipPath="url(#narrationPlayedClip)">
                        {bars.map((h, i) => (
                          <rect key={i} x={i * 4} y={midY - h / 2} width="2.4" height={h} rx="1.2" />
                        ))}
                      </g>
                      <line
                        x1={currentProgress * svgWidth}
                        y1="2"
                        x2={currentProgress * svgWidth}
                        y2={svgHeight - 2}
                        stroke="#EA580C"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Planning or Error Banner (hidden in simplifiedStep1 since modal handles both in one place) */}
      {!simplifiedStep1 && isPlanning && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4 flex items-center gap-3 text-sm font-bold text-slate-800 shadow-xs">
          <Sparkles size={18} className="animate-spin text-orange-500" />
          <span>{planningMessage || `Transcribing speech and structuring ${aspectRatio} visual scene beats...`}</span>
        </div>
      )}

      {!simplifiedStep1 && planningError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-red-800 text-sm font-bold shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle size={18} className="text-red-500 shrink-0" />
            <div className="min-w-0">
              <div>{planningError}</div>
              <div className="text-[11px] font-medium text-red-600 mt-0.5">
                No credits were used. You can safely retry.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {onRetryPlanning && (
              <button
                type="button"
                onClick={onRetryPlanning}
                disabled={isPlanning}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black transition cursor-pointer shadow-xs disabled:opacity-50"
              >
                <RefreshCw size={12} />
                <span>Retry</span>
              </button>
            )}
            {onClearPlanningError && (
              <button
                type="button"
                onClick={onClearPlanningError}
                className="text-xs text-red-600 hover:text-red-800 underline font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      {/* Generated Editorial Paragraph Transcription Card (Visible Immediately Below Upload) */}
      {(transcriptText || editableTranscript) && (
        <EditorialTranscriptPanel
          transcript={editableTranscript || transcriptText}
          onTranscriptChange={(next) => onEditableTranscriptChange(next)}
          error={transcriptReplanError || null}
          onReset={() => onEditableTranscriptChange(transcriptText)}
          onGenerateAiJson={
            !simplifiedStep1 && !isPlanning && Boolean((editableTranscript || transcriptText).trim()) && onApplyAndReplanTranscript
              ? () => onApplyAndReplanTranscript()
              : undefined
          }
          isGeneratingAiJson={isReplanningFromTranscript}
          aiJsonButtonLabel="Continue"
          isAiJsonReady={hasSceneBlueprint && editableTranscript.trim() === transcriptText.trim()}
          aiJsonReadyLabel="Scenes Synced"
          title="Generated Transcription"
          subtitle="Read paragraph by paragraph and fix any words or names before AI builds your scenes"
        />
      )}
    </div>
  );
}
