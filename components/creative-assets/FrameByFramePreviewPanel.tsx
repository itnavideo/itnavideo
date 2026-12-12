"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Clock, Eye, Film, Palette, Volume2 } from "lucide-react";
import type { CanvasTexture } from "@/remotion/creative-assets/backgrounds/backgroundColors";
import type { SceneTransitionStyle } from "@/components/creative-assets/videoscenes";
import {
  buildFrameByFramePlan,
  type StyleDirectionOption,
} from "@/services/ai/frameByFramePlanner";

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
  fps?: number;
  onSeekToFrame: (frame: number, sceneNum?: number) => void;
  onTestStyleDirection: (direction: {
    backgroundTheme: string;
    canvasTexture: CanvasTexture;
    transitionStyle: SceneTransitionStyle;
    directionId: string;
  }) => void;
}

export function FrameByFramePreviewPanel({
  scenes,
  sfxEvents = [],
  selectedSceneNum,
  currentBackgroundTheme,
  fps = 30,
  onSeekToFrame,
  onTestStyleDirection,
}: FrameByFramePreviewPanelProps) {
  const [activeDirectionId, setActiveDirectionId] = useState<string | null>(null);
  const [showAllScenes, setShowAllScenes] = useState(false);

  const plan = useMemo(
    () => buildFrameByFramePlan(scenes, fps, sfxEvents, currentBackgroundTheme),
    [scenes, fps, sfxEvents, currentBackgroundTheme]
  );

  if (scenes.length === 0) return null;

  const targetSceneNum = selectedSceneNum || Number(scenes[0]?.sceneNumber || 1);
  const activeScene = scenes.find((s, i) => Number(s.sceneNumber || i + 1) === targetSceneNum) || scenes[0];
  const reservedZoneLabel = activeScene?.graphicZonePlan?.reservedSlot
    ? activeScene.graphicZonePlan.reservedSlot.replace(/-/g, " ")
    : "center hero clean";
  const floatingAllowed = activeScene?.graphicZonePlan?.allowFloatingStickers !== false;
  const visibleBeats = showAllScenes
    ? plan.beats
    : plan.beats.filter((b) => b.sceneNumber === targetSceneNum);

  const handleApplyDirection = (dir: StyleDirectionOption) => {
    setActiveDirectionId(dir.id);
    onTestStyleDirection({
      backgroundTheme: dir.backgroundTheme,
      canvasTexture: dir.canvasTexture,
      transitionStyle: dir.transitionStyle,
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
            <h3 className="text-sm sm:text-base font-black text-slate-900">
              Frame-by-Frame Plan &amp; 3-Direction Preview
            </h3>
            <p className="text-[11px] text-slate-500">
              Second-by-second timing, light ripple / audio-drop cues, and instant 3-direction style testing before rendering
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
                <p className="text-[11px] text-slate-600 leading-snug">{dir.reason}</p>
                <div className="text-[10px] font-mono text-slate-500">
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
