"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import { getBgmTrackAudioUrl, type LibraryBgmTrack } from "@/Visual Library/ui/BackgroundMusic";
import { THIRTY_TWO_CAPTION_STYLES, renderPreviewCaptionWords } from "@/Visual Library/ui/CaptionPreviewWords";
import { EditorialTranscriptPanel } from "@/components/dashboard/script-and-scenes/EditorialTranscriptPanel";
import {
  Sparkles, Upload, Video, Smartphone, Check, Loader2, Play, Pause, Layers, Music, Volume2, VolumeX, FileText, Eye, X, Wand2, Scissors, ZoomIn, Plus, ArrowUp, ArrowDown, Sliders, Activity, CornerDownLeft, Calculator, Columns, Clock, Search, ShieldCheck, Maximize2, Minimize2, Zap, ArrowRight, Tv, } from "lucide-react";
import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import StudioSfxToggle from "@/components/dashboard/shared/StudioSfxToggle";
import { StudioStepper, StudioBottomBar } from "@/components/dashboard/shared/StudioStepper";
import { StudioOverviewStep } from "@/components/dashboard/shared/StudioOverviewStep";
import { KINETIC_ANIMATION_CATALOG } from "@/services/ai/aiPolisherDirector";
import { AWS_BGM_TRACKS } from "@/Visual Library/ui/BackgroundMusic";

export const SHORTS_POLISHER_STEPS = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Upload", desc: "Talking Head & Screen Overlays" },
  { step: 2, title: "Music", desc: "Soundtrack & Audio" },
  { step: 3, title: "AI Director", desc: "Kinetic Style & Cinema Grade" },
] as const;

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
  isCutaway?: boolean;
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
  left: { tag: string; title: string; description: string; isWinner?: boolean };
  right: { tag: string; title: string; description: string; isWinner?: boolean };
  atSeconds: number;
  durationSeconds?: number;
}

export interface AiShortsPolisherStudioProps {
  primaryMediaList: UploadedMediaItem[];
  onPrimaryMediaListChange: (items: UploadedMediaItem[]) => void;

  overlayLayerList: UploadedLayerItem[];
  onOverlayLayerListChange: (layers: UploadedLayerItem[]) => void;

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

  captionPosition: "bottom" | "center" | "top";
  onCaptionPositionChange: (val: "bottom" | "center" | "top") => void;

  faceFraming: "center" | "left" | "right";
  onFaceFramingChange: (val: "center" | "left" | "right") => void;

  bgmTrackId: string;
  onBgmTrackIdChange: (val: string) => void;

  bgmVolume: number;
  onBgmVolumeChange: (val: number) => void;

  customBgmFile?: File | null;
  onCustomBgmFileSelect?: (file: File | null) => void;

  enableSfx: boolean;
  onEnableSfxChange: (val: boolean) => void;

  editorialTranscript: string;
  onEditorialTranscriptChange: (val: string) => void;

  curvedArrowConfig: ArrowCalloutConfig;
  onCurvedArrowConfigChange: (val: ArrowCalloutConfig) => void;

  equationFormulaConfig: EquationFormulaConfig;
  onEquationFormulaConfigChange: (val: EquationFormulaConfig) => void;

  comparisonBannerConfig: ComparisonBannerConfig;
  onComparisonBannerConfigChange: (val: ComparisonBannerConfig) => void;

  onGenerate: () => void;
  isGenerating: boolean;

  removeAiWatermark?: boolean;
  onRemoveAiWatermarkChange?: (val: boolean) => void;
}

export function AiShortsPolisherStudio({
  primaryMediaList,
  onPrimaryMediaListChange,
  overlayLayerList,
  onOverlayLayerListChange,
  videoTitle,
  onVideoTitleChange,
  silenceJumpCuts,
  onSilenceJumpCutsChange,
  silenceSensitivity,
  onSilenceSensitivityChange,
  smartPunchIns,
  onSmartPunchInsChange,
  punchInIntensity,
  onPunchInIntensityChange,
  captionStyle,
  onCaptionStyleChange,
  captionPosition,
  onCaptionPositionChange,
  faceFraming,
  onFaceFramingChange,
  bgmTrackId,
  onBgmTrackIdChange,
  bgmVolume,
  onBgmVolumeChange,
  customBgmFile,
  onCustomBgmFileSelect,
  enableSfx,
  onEnableSfxChange,
  editorialTranscript,
  onEditorialTranscriptChange,
  curvedArrowConfig,
  onCurvedArrowConfigChange,
  equationFormulaConfig,
  onEquationFormulaConfigChange,
  comparisonBannerConfig,
  onComparisonBannerConfigChange,
  onGenerate,
  isGenerating,
  removeAiWatermark = true,
  onRemoveAiWatermarkChange,
}: AiShortsPolisherStudioProps) {
  // 4-Step Stepper state
  const [currentStep, setCurrentStep] = useState<number>(0);

  // Caption filtering
  const [captionCategoryTab, setCaptionCategoryTab] = useState<string>("All");
  const [captionSearch, setCaptionSearch] = useState<string>("");

  const filteredCaptionStyles = useMemo(() => {
    return THIRTY_TWO_CAPTION_STYLES.filter((style) => {
      const matchesCategory = captionCategoryTab === "All" || style.category === captionCategoryTab;
      const matchesSearch =
        style.name.toLowerCase().includes(captionSearch.toLowerCase()) ||
        ((style as { description?: string }).description || "").toLowerCase().includes(captionSearch.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [captionCategoryTab, captionSearch]);

  // Audio / BGM auditioning
  const [auditioningTrack, setAuditioningTrack] = useState<string | null>(null);
  const audioAuditionRef = useRef<HTMLAudioElement | null>(null);

  const toggleAudition = (track: LibraryBgmTrack) => {
    if (track.path === "none") return;
    if (auditioningTrack === track.id) {
      if (audioAuditionRef.current) {
        audioAuditionRef.current.pause();
        audioAuditionRef.current = null;
      }
      setAuditioningTrack(null);
    } else {
      if (audioAuditionRef.current) {
        audioAuditionRef.current.pause();
      }
      const audioUrl = getBgmTrackAudioUrl(track);
      const audio = new window.Audio(audioUrl);
      audio.volume = Math.max(0.05, Math.min(1, (bgmVolume || 0.12) * 2));
      audio.play().catch(() => { });
      audio.onended = () => setAuditioningTrack(null);
      audioAuditionRef.current = audio;
      setAuditioningTrack(track.id);
    }
  };

  useEffect(() => {
    return () => {
      if (audioAuditionRef.current) {
        audioAuditionRef.current.pause();
        audioAuditionRef.current = null;
      }
    };
  }, []);

  // Primary video file drop / selection
  const handlePrimaryFileSelect = (files: FileList | null) => {
    if (!files) return;
    const newItems: UploadedMediaItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const isVid = f.type.startsWith("video/") || f.name.match(/\.(mp4|mov|webm)$/i);
      const isImg = f.type.startsWith("image/");
      if (isVid || isImg) {
        const previewUrl = URL.createObjectURL(f);
        newItems.push({
          id: `take-${Date.now()}-${i}`,
          file: f,
          type: isVid ? "video" : "image",
          previewUrl,
          name: f.name,
          size: f.size,
          trimStart: 0,
          trimEnd: 0,
        });
      }
    }
    if (newItems.length > 0) {
      onPrimaryMediaListChange([...primaryMediaList, ...newItems]);
      if (!videoTitle && newItems[0]) {
        onVideoTitleChange(newItems[0].name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const removePrimaryTake = (id: string) => {
    onPrimaryMediaListChange(primaryMediaList.filter((item) => item.id !== id));
  };

  const movePrimaryTake = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= primaryMediaList.length) return;
    const clone = [...primaryMediaList];
    const [moved] = clone.splice(index, 1);
    clone.splice(target, 0, moved);
    onPrimaryMediaListChange(clone);
  };

  // Overlay layer file selection
  const handleOverlayFileSelect = (files: FileList | null) => {
    if (!files) return;
    const newLayers: UploadedLayerItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const isVid = f.type.startsWith("video/") || f.name.match(/\.(mp4|mov|webm)$/i);
      const isImg = f.type.startsWith("image/");
      if (isVid || isImg) {
        const previewUrl = URL.createObjectURL(f);
        newLayers.push({
          id: `layer-${Date.now()}-${i}`,
          file: f,
          type: isVid ? "video" : "image",
          previewUrl,
          name: f.name,
          title: f.name.replace(/\.[^/.]+$/, ""),
          position: "top-right",
          startSeconds: 2,
          durationSeconds: 4,
        });
      }
    }
    if (newLayers.length > 0) {
      onOverlayLayerListChange([...overlayLayerList, ...newLayers]);
    }
  };

  const removeOverlayLayer = (id: string) => {
    onOverlayLayerListChange(overlayLayerList.filter((layer) => layer.id !== id));
  };

  // Compulsory review confirmation gate
  const [previewConfirmed, setPreviewConfirmed] = useState<boolean>(false);

  const hasPrimaryMedia = primaryMediaList.length > 0;

  return (
    <div className="h-full flex flex-col bg-slate-50/70 overflow-hidden text-slate-800">
      <StudioHeader
        studioName="AI Shorts Polisher"
        badgeLabel="AWS Lambda"
        aspectRatioLabel="9:16"
        isWorking={isGenerating}
      />

      {/* Unified Shared Studio Stepper */}
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 shrink-0">
        <StudioStepper
          steps={SHORTS_POLISHER_STEPS}
          currentStep={currentStep}
          onStepClick={setCurrentStep}
        />
      </div>

      {/* ── ROW 2: STEP CONTENT (SCROLLABLE WORKSPACE) ── */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-28">
        <div className="max-w-5xl mx-auto space-y-6">

          {/* STEP 0: OVERVIEW */}
          {currentStep === 0 && (
            <StudioOverviewStep
              badgeTop="⚡ 3h Reel Edit → 40s with AI"
              planBadge="Paid Plan • 1 Credit"
              pipelineBadge="9:16 AI Shorts Polisher"
              titlePrefix="Talking Head Shorts – "
              titleHighlight="9:16 Vertical"
              description="Upload your vertical smartphone takes and overlays, mix background music, and let AI Director polish your reel with dynamic zooms, captions, and color grade."
              aspectRatio="9:16"
              timelineMarkers={["0:00", "0:20", "0:45", "1:10", "90s Max"]}
              timelineHandNote="Up to 90 Seconds"
              totalTimeLabel="~40s"
              onStartCreating={() => setCurrentStep(1)}
              onSelectStep={(s) => setCurrentStep(s)}
              pipelineCards={[
                {
                  stepNumber: 1,
                  phase: "Upload",
                  title: "Takes & Overlays",
                  time: "~15s",
                  icon: Video,
                  tone: "orange",
                  sticker: "📱 9:16 Video",
                  bullets: ["Smartphone Takes", "Screen / Image Overlays"],
                },
                {
                  stepNumber: 2,
                  phase: "Music",
                  title: "Soundtrack & Audio",
                  time: "~10s",
                  icon: Music,
                  tone: "sky",
                  sticker: "🎵 14 Tracks",
                  bullets: ["Mood-Filtered BGM", "Auto Volume Balance"],
                },
                {
                  stepNumber: 3,
                  phase: "AI Director",
                  title: "Kinetic Style & Grade",
                  time: "~15s",
                  icon: Sparkles,
                  tone: "emerald",
                  sticker: "✨ Viral Polish",
                  bullets: ["Dynamic Captions", "Export 9:16 Short"],
                },
              ]}
            />
          )}

          {/* ──────────────── STEP 1: UPLOAD TAKES & OVERLAYS ──────────────── */}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Primary Smartphone Takes Dropzone */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600 border border-orange-200">
                      <Video size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900">
                        1. Primary Smartphone Takes (Vertical 9:16)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Upload your raw vertical video takes. Videos and audio longer than 90 seconds are supported. Only the first 90 seconds will be used.
                      </p>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer shadow-2xs">
                    <Plus size={14} className="text-orange-600" />
                    <span>Add Takes</span>
                    <input
                      type="file"
                      multiple
                      accept="video/*,image/*"
                      className="hidden"
                      onChange={(e) => handlePrimaryFileSelect(e.target.files)}
                    />
                  </label>
                </div>

                {primaryMediaList.length > 0 ? (
                  <div className="space-y-2.5">
                    {primaryMediaList.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition hover:border-slate-300"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-[11px] font-black text-purple-800 shrink-0">
                            #{idx + 1}
                          </span>
                          <div className="relative h-12 w-9 rounded-lg overflow-hidden bg-black shrink-0 border border-slate-200">
                            {item.type === "video" ? (
                              <video src={item.previewUrl} className="h-full w-full object-cover" />
                            ) : (
                              <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
                            )}
                          </div>
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {(item.size / (1024 * 1024)).toFixed(1)} MB • {item.type.toUpperCase()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePrimaryTake(idx, "up")}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === primaryMediaList.length - 1}
                            onClick={() => movePrimaryTake(idx, "down")}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePrimaryTake(item.id)}
                            className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 cursor-pointer ml-1"
                            title="Remove Take"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 hover:bg-slate-50 hover:border-orange-400 p-8 text-center transition cursor-pointer">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600 border border-orange-200 mb-2">
                      <Smartphone size={22} />
                    </div>
                    <p className="text-xs font-bold text-slate-800">
                      Click to browse or drop your smartphone vertical takes
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">MP4, MOV, or WEBM up to 90 seconds total</p>
                    <input
                      type="file"
                      multiple
                      accept="video/*,image/*"
                      className="hidden"
                      onChange={(e) => handlePrimaryFileSelect(e.target.files)}
                    />
                  </label>
                )}
              </div>

              {/* Editorial Paragraph Transcript Reader & Editor */}
              <EditorialTranscriptPanel
                transcript={editorialTranscript}
                onTranscriptChange={(next: string) => onEditorialTranscriptChange(next)}
                title="Talking Head Shorts Transcript"
                subtitle="Read paragraph by paragraph and edit any words before polishing"
              />

              {/* Floating PIP / Overlay Layers */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600 border border-orange-200">
                      <Layers size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900">
                        2. Picture-in-Picture (PIP) &amp; Overlay Graphics (Optional)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Add screenshots, tweets, reaction cards, or secondary b-roll cutaways
                      </p>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer shadow-2xs">
                    <Plus size={14} className="text-orange-600" />
                    <span>Add Layer</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => handleOverlayFileSelect(e.target.files)}
                    />
                  </label>
                </div>

                {overlayLayerList.length > 0 && (
                  <div className="space-y-3">
                    {overlayLayerList.map((layer) => (
                      <div
                        key={layer.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg overflow-hidden bg-black shrink-0 border border-slate-200">
                              <img src={layer.previewUrl} alt={layer.name} className="h-full w-full object-cover" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">{layer.name}</p>
                              <p className="text-[10px] text-slate-500">Starts at {layer.startSeconds ?? 2}s</p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeOverlayLayer(layer.id)}
                            className="text-xs font-bold text-rose-600 hover:text-rose-700 transition cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>

                        {/* Position Selector */}
                        <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60">
                          <span className="text-[11px] font-bold text-slate-600">Position:</span>
                          {(["top-right", "top-left", "bottom-right", "bottom-left", "center"] as const).map((pos) => (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => {
                                onOverlayLayerListChange(
                                  overlayLayerList.map((l) => (l.id === layer.id ? { ...l, position: pos } : l))
                                );
                              }}
                              className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${(layer.position || "top-right") === pos
                                  ? "bg-orange-600 text-white"
                                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                                }`}
                            >
                              {pos.replace("-", " ")}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Video Title */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                <label className="text-xs font-bold text-slate-800 block mb-1.5">Shorts Title / Topic</label>
                <input
                  type="text"
                  maxLength={70}
                  value={videoTitle}
                  onChange={(e) => onVideoTitleChange(e.target.value)}
                  placeholder="e.g. 3 Habits That Doubled My Productivity in 30 Days"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <StudioSfxToggle
                enabled={enableSfx}
                onChange={onEnableSfxChange}
                title="Dynamic Punch-In & Transition SFX"
                subtitle="Syncs subtle whooshes, ticks, and impacts with jump cuts and overlays"
              />

              {/* Cloud Render Action Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 transition"
                >
                  ← Back to Music
                </button>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  {onRemoveAiWatermarkChange && (
                    <WatermarkRemoverToggle
                      enabled={removeAiWatermark}
                      onChange={onRemoveAiWatermarkChange}
                    />
                  )}

                  <button
                    type="button"
                    disabled={!hasPrimaryMedia || isGenerating}
                    onClick={onGenerate}
                    className="group relative flex h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 px-8 text-xs font-black text-white shadow-md shadow-orange-500/20 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Submitting Render Job...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={15} className="transition group-hover:rotate-12" />
                        <span>Render Polished Shorts (1 Credit)</span>
                        <ArrowRight size={14} />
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
        steps={SHORTS_POLISHER_STEPS}
        currentStep={currentStep}
        onBack={() => setCurrentStep(Math.max(0, currentStep - 1))}
        onNext={() => setCurrentStep(Math.min(SHORTS_POLISHER_STEPS.length - 1, currentStep + 1))}
        onGenerate={onGenerate}
        generateLabel="Render Polished Shorts (1 Credit)"
        generateDisabled={!hasPrimaryMedia || isGenerating}
        isGenerating={isGenerating}
        leftContent={
          <span className="text-xs font-bold text-slate-600">
            9:16 AI Shorts Polisher · AWS Lambda
          </span>
        }
      />
    </div>
  );
}
