"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Clock, Eye, Film, Palette, Volume2 } from "lucide-react";
import { StudioStateCard } from "@/components/dashboard/shared/StudioStateCard";
import type { CanvasTexture } from "@/video-components/backgrounds/backgroundColors";
import type { SceneTransitionStyle } from "@/components/studio/videoscenes";
import { MicroTemplateRenderer } from "@/video-components/visualLibraryIndex";
import {
  buildMainPipelineMicroTemplateBeat,
  createDefaultMainPipelineCaptionConfig,
  createDefaultMainPipelineVisualStyleConfig,
} from "@/lib/main-pipeline";
import {
  buildFrameByFramePlan,
  type StyleDirectionOption,
} from "@/services/ai/video-planner/frameByFramePlanner";

export interface FrameByFramePreviewPanelProps {
  scenes: Array<{
    sceneNumber?: number;
    heading?: string;
    duration?: number;
    narrationSegment?: { text?: string; startSeconds?: number; endSeconds?: number };
    visualStartFrame?: number;
    visualEndFrame?: number;
    bulletItems?: unknown[];
    steps?: unknown[];
    graphicZonePlan?: {
      reservedSlot?: string;
      allowFloatingStickers?: boolean;
    };
  }>;
  sfxEvents?: Array<{ startFrame: number; sfxType?: string }>;
  selectedSceneNum: number | null;
  currentBackgroundTheme: string;
  fontFamily?: string;
  aspectRatio?: "16:9" | "9:16";
  fps?: number;
  onSeekToFrame: (frame: number, sceneNum?: number) => void;
  onTestStyleDirection: (direction: {
    version: number;
    backgroundTheme: string;
    canvasTexture: CanvasTexture;
    transitionStyle: SceneTransitionStyle;
    visualTheme: "modern-saas" | "dark-editorial" | "minimal-editorial";
    fontFamily: string;
    directionId: string;
  }) => void;
  onGoToUpload?: () => void;
}

export function FrameByFramePreviewPanel({
  scenes,
  sfxEvents = [],
  selectedSceneNum,
  currentBackgroundTheme,
  fontFamily = "Montserrat",
  aspectRatio = "16:9",
  fps = 30,
  onSeekToFrame,
  onTestStyleDirection,
  onGoToUpload,
}: FrameByFramePreviewPanelProps) {
  const [activeDirectionId, setActiveDirectionId] = useState<string | null>(null);
  const [showAllScenes, setShowAllScenes] = useState(false);
  const [beatTimeSec, setBeatTimeSec] = useState<number>(1.2);

  const plan = useMemo(
    () => buildFrameByFramePlan(scenes, fps, sfxEvents, currentBackgroundTheme),
    [scenes, fps, sfxEvents, currentBackgroundTheme]
  );

  const targetSceneNum = selectedSceneNum || Number(scenes[0]?.sceneNumber || 1);
  const activeScene = scenes.find((s, i) => Number(s.sceneNumber || i + 1) === targetSceneNum) || scenes[0];

  const activeItems = useMemo(() => {
    const rawList = activeScene?.bulletItems?.length
      ? activeScene.bulletItems
      : activeScene?.steps?.length
        ? activeScene.steps
        : [];
    return rawList
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          const rec = item as Record<string, unknown>;
          return String(rec.title ?? rec.text ?? rec.label ?? "").trim();
        }
        return "";
      })
      .filter(Boolean);
  }, [activeScene]);

  const beatPreview = useMemo(() => {
    if (!activeScene) return null;
    const durationSec = Math.max(1.5, Number(activeScene.duration || 3.5));
    const text =
      (activeScene.heading || activeScene.narrationSegment?.text || "Key Visual Beat").trim();
    return buildMainPipelineMicroTemplateBeat({
      aspectRatio,
      creativeConfig: {
        visualStyle: createDefaultMainPipelineVisualStyleConfig(aspectRatio, {
          fontFamily,
          backgroundTheme: currentBackgroundTheme || "dark-studio",
        }),
        captions: createDefaultMainPipelineCaptionConfig(aspectRatio),
      },
      text,
      items: activeItems.length > 0 ? activeItems : undefined,
      timeSeconds: Math.min(durationSec, Math.max(0, beatTimeSec)),
      durationSeconds: durationSec,
      stepNumber: targetSceneNum,
      totalSteps: Math.max(1, scenes.length),
      beatIndex: Math.max(0, targetSceneNum - 1),
    });
  }, [activeItems, activeScene, aspectRatio, beatTimeSec, currentBackgroundTheme, fontFamily, scenes.length, targetSceneNum]);

  if (scenes.length === 0) {
    return (
      <StudioStateCard
        variant="empty"
        title="Scene Design Preview"
        description="Your frame-by-frame preview will appear after your narration has been planned."
        actionLabel={onGoToUpload ? "Go to Step 1: Upload" : undefined}
        onAction={onGoToUpload}
      />
    );
  }
  const reservedZoneLabel = activeScene?.graphicZonePlan?.reservedSlot
    ? activeScene.graphicZonePlan.reservedSlot.replace(/-/g, " ")
    : "center hero clean";
  const floatingAllowed = activeScene?.graphicZonePlan?.allowFloatingStickers !== false;
  const visibleBeats = showAllScenes
    ? plan.beats
    : plan.beats.filter((b) => b.sceneNumber === targetSceneNum);

  const handleApplyDirection = (dir: StyleDirectionOption) => {
    setActiveDirectionId(dir.id);
    const isDarkDir = /black|dark|navy|midnight|slate|obsidian/i.test(`${dir.id} ${dir.backgroundTheme}`);
    const resolvedVisualTheme = isDarkDir
      ? "dark-editorial"
      : dir.canvasTexture === "paper" || dir.canvasTexture === "dot-grid"
        ? "minimal-editorial"
        : "modern-saas";
    onTestStyleDirection({
      version: 1,
      backgroundTheme: dir.backgroundTheme,
      canvasTexture: dir.canvasTexture,
      transitionStyle: dir.transitionStyle,
      visualTheme: resolvedVisualTheme,
      fontFamily: fontFamily || "Montserrat",
      directionId: dir.id,
    });
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      {/* Header + Preview Frame Quick Jump */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
            <Film size={18} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Scene Design Preview &amp; 3-Direction Plan
              </h3>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800">
                Scene Design Preview — Final rendering may differ.
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Concept-level beat timing &amp; 3-direction style testing. Use the Timeline Monitor above for full layer/caption preview before 1080p MP4 export.
            </p>
          </div>
        </div>

        {/* Preview Sample Frames */}
        <div className="flex flex-wrap items-center gap-1.5">
          {plan.previewSampleFrames.map((sample) => (
            <button
              key={`${sample.label}-${sample.frame}`}
              type="button"
              onClick={() => onSeekToFrame(sample.frame, sample.sceneNumber)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-bold transition cursor-pointer"
            >
              <Eye size={11} />
              <span>
                {sample.label} ({sample.sec}s)
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Clutter / Too-Red Warning Banner if triggered */}
      {plan.clutterOrRedWarning && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 flex items-center gap-2.5 text-xs text-amber-900">
          <AlertTriangle size={15} className="text-amber-600 shrink-0" />
          <span className="font-semibold">{plan.clutterOrRedWarning}</span>
        </div>
      )}

      {/* Reserved Graphic Zone Strip */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold capitalize">
          Reserved Zone: {reservedZoneLabel}
        </span>
        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-bold">
          Captions Protected (Bottom 14%)
        </span>
        <span
          className={`px-2.5 py-1 rounded-full border font-bold ${
            floatingAllowed
              ? "bg-sky-50 text-sky-800 border-sky-200"
              : "bg-amber-50 text-amber-800 border-amber-200"
          }`}
        >
          {floatingAllowed ? "Floating Overlays: Clear" : "Floating Overlays: Suppressed (Dense Scene)"}
        </span>
      </div>

      {/* Frame-by-Frame Breakdown */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-900">
            {showAllScenes
              ? `All ${plan.beats.length} Frame Beats`
              : `Scene #${targetSceneNum} Frame Breakdown`}
          </span>
          <button
            type="button"
            onClick={() => setShowAllScenes((prev) => !prev)}
            className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
          >
            {showAllScenes ? `Focus Scene #${targetSceneNum}` : "Show All Scenes"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
          {visibleBeats.map((beat) => (
            <button
              key={beat.id}
              type="button"
              onClick={() => onSeekToFrame(beat.startFrame, beat.sceneNumber)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 hover:border-sky-400 hover:bg-white p-2.5 text-left transition cursor-pointer space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold text-slate-500">
                <span className="inline-flex items-center gap-1 text-slate-800">
                  <Clock size={10} className="text-sky-600" />
                  #{beat.sceneNumber} · {beat.startSec}s–{beat.endSec}s
                </span>
                <span>
                  f{beat.startFrame}–f{beat.endFrame}
                </span>
              </div>
              <div className="text-[11px] font-black text-slate-900">{beat.beatLabel}</div>
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200 font-bold">
                  {beat.visualAction}
                </span>
                <span className="inline-flex items-center gap-1 text-orange-700 font-bold">
                  <Volume2 size={10} />
                  {beat.audioCue} ({beat.audioDuckDb} dB)
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Live 16:9 Micro-Template Beat Preview */}
      {beatPreview && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black text-slate-900">
              Scene {targetSceneNum} Live Micro-Template ({beatPreview.template.name})
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
              <span>{aspectRatio}</span>
              <span>·</span>
              <span>{beatTimeSec.toFixed(1)}s</span>
              <input
                type="range"
                min={0}
                max={beatPreview.renderProps.durationSeconds ?? 3.5}
                step={0.05}
                value={beatTimeSec}
                onChange={(e) => setBeatTimeSec(Number(e.target.value))}
                aria-label="Scrub scene micro-template preview"
                className="w-28 accent-orange-600"
              />
            </div>
          </div>
          <div
            className="w-full max-w-[540px] mx-auto rounded-xl overflow-hidden border border-slate-200 shadow-sm"
            style={{
              aspectRatio: aspectRatio === "16:9" ? "16 / 9" : "9 / 16",
              backgroundColor: beatPreview.visualContext.palette.bg,
            }}
          >
            <MicroTemplateRenderer {...beatPreview.renderProps} />
          </div>
          <p className="text-center text-[10px] font-medium text-slate-500">
            Scene Design Preview — Final rendering may differ.
          </p>
        </div>
      )}

      {/* Test 3 Style Directions */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-900">
            <Palette size={13} className="text-orange-600" />
            <span>Test 3 Style Directions on Preview Frames</span>
          </span>
          <span className="text-[11px] text-slate-500">Click to preview live before rendering</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {plan.styleDirections.map((dir) => {
            const isActive = activeDirectionId === dir.id;
            return (
              <button
                key={dir.id}
                type="button"
                onClick={() => handleApplyDirection(dir)}
                className={`rounded-2xl border p-3.5 text-left transition cursor-pointer space-y-2 ${
                  isActive
                    ? "border-orange-500 bg-orange-50/40 ring-2 ring-orange-500/20"
                    : "border-slate-200 bg-slate-50/50 hover:border-orange-300 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900">{dir.label}</span>
                  <div className="flex items-center gap-1">
                    {dir.previewSwatches.map((hex) => (
                      <span
                        key={hex}
                        style={{ backgroundColor: hex }}
                        className="w-3.5 h-3.5 rounded-full border border-slate-300"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-snug">{dir.reason}</p>
                <div className="text-[11px] font-mono text-slate-500">
                  {dir.canvasTexture} · {dir.transitionStyle}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
