"use client";

import React, { useState } from "react";
import {
  MonitorPlay,
  Smartphone,
  Upload,
  Trash2,
  Sparkles,
  Scissors,
  ZoomIn,
  Film,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  StudioStepperRow,
  StudioBottomBar,
  type StepDefinition as StudioStepConfig,
} from "@/components/creative-dashboard";
import { StudioOverviewStep } from "@/components/dashboard/shared/StudioOverviewStep";
import type { ScreenRecordingCategory } from "@/services/ai/screenRecordingCleaner";

export interface ScreenRecordingClipDraft {
  id: string;
  file: File;
  title: string;
  durationSec: number;
  width?: number;
  height?: number;
  sourceDevice: "desktop" | "mobile";
}

export const SCREEN_RECORDING_STEPS: readonly StudioStepConfig[] = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Recordings", desc: "Upload 1+ Clips" },
  { step: 2, title: "AI Setup", desc: "Topic & Smart Trim" },
  { step: 3, title: "Format", desc: "16:9 or 9:16" },
  { step: 4, title: "Render", desc: "Review & Export" },
] as const;

const CATEGORY_OPTIONS: Array<{
  id: ScreenRecordingCategory | "auto";
  label: string;
  desc: string;
}> = [
  { id: "auto", label: "Auto Detect", desc: "AI picks treatment from topic" },
  { id: "coding", label: "Coding Tutorial", desc: "IDE/terminal crisp zoom" },
  { id: "howto-apply", label: "How-To Apply", desc: "Forms, instructions & Apply CTA" },
  { id: "walkthrough", label: "Website / App", desc: "Full view + button click zoom" },
  { id: "software", label: "Software Tutorial", desc: "Toolbar & menu focus zoom" },
  { id: "educational", label: "Educational", desc: "Calmer pacing & note highlights" },
];

export interface ScreenRecordingStudioProps {
  clips: ScreenRecordingClipDraft[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveClip: (id: string) => void;
  onMoveClip: (id: string, dir: -1 | 1) => void;
  topicTitle: string;
  onTopicTitleChange: (val: string) => void;
  category: ScreenRecordingCategory | "auto";
  onCategoryChange: (val: ScreenRecordingCategory | "auto") => void;
  aspectRatio: "16:9" | "9:16";
  onAspectRatioChange: (val: "16:9" | "9:16") => void;
  aiSmartTrim: boolean;
  onAiSmartTrimChange: (val: boolean) => void;
  aiSmartZoom: boolean;
  onAiSmartZoomChange: (val: boolean) => void;
  isSubmitting: boolean;
  onSubmit: () => void;
}

export function ScreenRecordingStudio({
  clips,
  onAddFiles,
  onRemoveClip,
  onMoveClip,
  topicTitle,
  onTopicTitleChange,
  category,
  onCategoryChange,
  aspectRatio,
  onAspectRatioChange,
  aiSmartTrim,
  onAiSmartTrimChange,
  aiSmartZoom,
  onAiSmartZoomChange,
  isSubmitting,
  onSubmit,
}: ScreenRecordingStudioProps) {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const completedSteps = [
    ...(clips.length > 0 ? [1] : []),
    ...(topicTitle.trim().length > 0 ? [2] : []),
    3,
  ];

  const canProceed =
    currentStep === 1
      ? clips.length > 0
      : currentStep === 2
        ? topicTitle.trim().length > 0
        : true;

  const totalSec = clips.reduce((s, c) => s + c.durationSec, 0);

  return (
    <div className="space-y-6">
      <StudioStepperRow
        steps={SCREEN_RECORDING_STEPS}
        currentStep={currentStep}
        onStepClick={(s: number) => setCurrentStep(s)}
      />

      {currentStep === 0 && (
        <StudioOverviewStep
          badgeTop="⚡ 3h Screen Edit → 40s with AI"
          planBadge="Paid Plan • 1 Credit/min"
          pipelineBadge="Multi-Clip AI Screen Studio"
          titlePrefix="Screen Recording Cleaner – "
          titleHighlight="16:9 & 9:16"
          description="Upload one or more desktop or mobile screen recordings, let AI trim dead air, add smart cursor/UI zooms, and export a polished tutorial."
          aspectRatio="16:9"
          timelineMarkers={["0:00", "1:00", "2:30", "3:45", "5:00 Max"]}
          timelineHandNote="Up to 5 Minutes"
          totalTimeLabel="~40s"
          onStartCreating={() => setCurrentStep(1)}
          onSelectStep={(s) => setCurrentStep(s)}
          pipelineCards={[
            {
              stepNumber: 1,
              phase: "Recordings",
              title: "Upload 1+ Clips",
              time: "~15s",
              icon: Upload,
              tone: "orange",
              sticker: "🖥️ Multi-Clip",
              bullets: ["MP4, MOV, WebM", "Reorder Clips Easily"],
            },
            {
              stepNumber: 2,
              phase: "AI Setup",
              title: "Topic & Smart Trim",
              time: "~10s",
              icon: Sparkles,
              tone: "sky",
              sticker: "✂️ Auto Dead-Air",
              bullets: ["Smart Trim & Zoom", "Category Detection"],
            },
            {
              stepNumber: 3,
              phase: "Format",
              title: "16:9 or 9:16",
              time: "~5s",
              icon: Monitor,
              tone: "emerald",
              sticker: "📐 Dual Aspect",
              bullets: ["YouTube Widescreen", "Or Vertical Shorts"],
            },
            {
              stepNumber: 4,
              phase: "Render",
              title: "Review & Export",
              time: "~10s",
              icon: CheckCircle2,
              tone: "amber",
              sticker: "🚀 1080p HD",
              bullets: ["Summary Check", "Cloud Render"],
            },
          ]}
        />
      )}

      {/* Step 1: Upload Multiple Screen Recordings */}
      {currentStep === 1 && (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">
                Upload Screen Recordings
              </h2>
              <p className="text-sm text-slate-400">
                Upload multiple desktop or mobile recordings — AI automatically trims dead air, setup screens, and combines them in order.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-700/20 border border-violet-700/40 px-3 py-1 text-xs font-semibold text-violet-300">
              <Sparkles className="w-3.5 h-3.5" /> Multi-Clip AI Setup
            </span>
          </div>

          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-orange-600/50 bg-orange-600/5 hover:bg-orange-600/10 transition p-8 cursor-pointer text-center">
            <Upload className="w-8 h-8 text-orange-500 mb-2" />
            <span className="text-sm font-semibold text-white">
              Click to add screen recording clips (MP4, MOV, WebM)
            </span>
            <span className="text-xs text-slate-400 mt-1">
              Supports both Laptop/Desktop (16:9) & Mobile (9:16) recordings
            </span>
            <input
              type="file"
              accept="video/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) onAddFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>

          {clips.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>{clips.length} Clip(s) Selected</span>
                <span>Total Raw Duration: {Math.round(totalSec)}s</span>
              </div>
              {clips.map((clip, idx) => (
                <div
                  key={clip.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-orange-600/20 text-orange-400 font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    {clip.sourceDevice === "mobile" ? (
                      <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
                    ) : (
                      <MonitorPlay className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {clip.title}
                      </p>
                      <p className="text-xs text-slate-400">
                        {clip.sourceDevice === "mobile" ? "Mobile (9:16)" : "Desktop (16:9)"} • {Math.round(clip.durationSec)}s
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMoveClip(clip.id, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveClip(clip.id, 1)}
                      disabled={idx === clips.length - 1}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveClip(clip.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 2: Topic & AI Correction */}
      {currentStep === 2 && (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              Tutorial Topic / Title
            </label>
            <input
              type="text"
              value={topicTitle}
              onChange={(e) => onTopicTitleChange(e.target.value)}
              placeholder="e.g., How to Apply for Passport Online, or VS Code Setup Tutorial"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
            />
            <p className="text-xs text-slate-400 mt-1.5">
              Topic helps AI keep essential steps (e.g., login steps are preserved if your tutorial is about logging in).
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              Recording Treatment Style
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CATEGORY_OPTIONS.map((opt) => {
                const active = category === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onCategoryChange(opt.id)}
                    className={`text-left rounded-xl border p-3.5 transition ${
                      active
                        ? "border-orange-500 bg-orange-600/15"
                        : "border-slate-700 bg-slate-800/50 hover:border-slate-600"
                    }`}
                  >
                    <div className="text-sm font-bold text-white">{opt.label}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => onAiSmartTrimChange(!aiSmartTrim)}
              className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
                aiSmartTrim
                  ? "border-violet-600 bg-violet-700/15"
                  : "border-slate-700 bg-slate-800/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <Scissors className="w-5 h-5 text-violet-400" />
                <div>
                  <div className="text-sm font-bold text-white">AI Unwanted Part Cleaner</div>
                  <div className="text-xs text-slate-400">
                    Cuts launch, loading, recording UI & idle pauses
                  </div>
                </div>
              </div>
              <CheckCircle2
                className={`w-5 h-5 ${aiSmartTrim ? "text-emerald-500" : "text-slate-600"}`}
              />
            </button>

            <button
              type="button"
              onClick={() => onAiSmartZoomChange(!aiSmartZoom)}
              className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
                aiSmartZoom
                  ? "border-violet-600 bg-violet-700/15"
                  : "border-slate-700 bg-slate-800/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <ZoomIn className="w-5 h-5 text-violet-400" />
                <div>
                  <div className="text-sm font-bold text-white">Semantic Smart Zoom</div>
                  <div className="text-xs text-slate-400">
                    Auto-zooms on clicks, forms & instructions
                  </div>
                </div>
              </div>
              <CheckCircle2
                className={`w-5 h-5 ${aiSmartZoom ? "text-emerald-500" : "text-slate-600"}`}
              />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Output Format */}
      {currentStep === 3 && (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">Select Output Aspect Ratio</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onAspectRatioChange("16:9")}
              className={`rounded-xl border p-5 text-left transition ${
                aspectRatio === "16:9"
                  ? "border-orange-500 bg-orange-600/15"
                  : "border-slate-700 bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-2.5 text-white font-bold">
                <MonitorPlay className="w-5 h-5 text-orange-400" />
                16:9 Widescreen (1920×1080)
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                Best for YouTube tutorials. Mobile recordings appear inside a clean centered phone mockup.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onAspectRatioChange("9:16")}
              className={`rounded-xl border p-5 text-left transition ${
                aspectRatio === "9:16"
                  ? "border-orange-500 bg-orange-600/15"
                  : "border-slate-700 bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-2.5 text-white font-bold">
                <Smartphone className="w-5 h-5 text-sky-400" />
                9:16 Vertical Shorts (1080×1920)
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                Best for Reels, Shorts & TikTok. Desktop recordings auto-pan onto active clicks & forms.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Review & Render */}
      {currentStep === SCREEN_RECORDING_STEPS.length && (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Film className="w-5 h-5 text-emerald-500" />
            <h2 className="text-lg font-bold text-white">Ready for AI Cloud Render</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-800/70 p-3">
              <div className="text-slate-400">Clips</div>
              <div className="text-sm font-bold text-white mt-0.5">{clips.length} Recording(s)</div>
            </div>
            <div className="rounded-xl bg-slate-800/70 p-3">
              <div className="text-slate-400">Treatment</div>
              <div className="text-sm font-bold text-white mt-0.5 capitalize">{category}</div>
            </div>
            <div className="rounded-xl bg-slate-800/70 p-3">
              <div className="text-slate-400">Format</div>
              <div className="text-sm font-bold text-white mt-0.5">{aspectRatio}</div>
            </div>
            <div className="rounded-xl bg-slate-800/70 p-3">
              <div className="text-slate-400">AI Tools</div>
              <div className="text-sm font-bold text-emerald-400 mt-0.5">
                {[aiSmartTrim && "Trim", aiSmartZoom && "Smart Zoom"].filter(Boolean).join(" + ") || "Standard"}
              </div>
            </div>
          </div>
        </div>
      )}

      {currentStep > 0 && (
        <StudioBottomBar
          steps={SCREEN_RECORDING_STEPS}
          currentStep={currentStep}
          generateDisabled={!canProceed}
          isGenerating={isSubmitting}
          onBack={() => setCurrentStep((s) => Math.max(0, s - 1))}
          onNext={() => setCurrentStep((s) => Math.min(4, s + 1))}
          onGenerate={onSubmit}
          generateLabel="Generate Screen Recording Video"
        />
      )}
    </div>
  );
}
