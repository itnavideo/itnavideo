"use client";

import React from "react";
import { Player, type PlayerRef } from "@remotion/player";
import {
  ArrowRight,
  Edit3,
  Film,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

export type SceneTransitionStyle =
  | "crossfade"
  | "slide-push"
  | "zoom-whip"
  | "hard-cut"
  | "whip-pan"
  | "zoom-through"
  | "flash-cut"
  | "glitch-cut"
  | "blur-dissolve"
  | "iris-circle";

export interface VideoScenesProps {
  /** Remotion composition component to render inside the Player */
  compositionComponent: React.ComponentType<any>;
  inputProps: Record<string, unknown>;
  durationInFrames: number;
  compositionWidth?: number;
  compositionHeight?: number;
  fps?: number;
  playerRef?: React.RefObject<PlayerRef | null>;
  currentFrame: number;
  sceneBlueprint: any[];
  brollUrls: Record<number, string>;
  totalDurationSec: number;
  selectedSceneNum: number | null;
  replanningSceneIndex: number | null;
  isPlanning: boolean;
  planningMessage?: string;
  hasSelectedFile?: boolean;
  transitionStyle: SceneTransitionStyle;
  onTransitionStyleChange: (style: SceneTransitionStyle) => void;
  onSelectAndSeekScene: (sceneNum: number, startSec: number) => void;
  onReplanScene: (sceneIdx: number) => void;
  onEditScene: (sceneIdx: number) => void;
  onUploadSceneImage: (sceneNum: number) => void;
  onRemoveSceneAsset: (sceneNum: number) => void;
  onTriggerPlanning?: () => void;
  onGoToUploadStep?: () => void;
  formatSec: (sec: number) => string;
  showCardEditButton?: boolean;
  showTransitionSelector?: boolean;
}

/**
 * Shared, studio-agnostic Scenes Storyboard + Remotion Player Live Preview + Filmstrip + Transitions.
 */
export function VideoScenes({
  compositionComponent,
  inputProps,
  durationInFrames,
  compositionWidth = 1920,
  compositionHeight = 1080,
  fps = 30,
  playerRef,
  currentFrame,
  sceneBlueprint,
  brollUrls,
  totalDurationSec,
  selectedSceneNum,
  replanningSceneIndex,
  isPlanning,
  planningMessage,
  hasSelectedFile = false,
  transitionStyle,
  onTransitionStyleChange,
  onSelectAndSeekScene,
  onReplanScene,
  onEditScene,
  onUploadSceneImage,
  onRemoveSceneAsset,
  onTriggerPlanning,
  onGoToUploadStep,
  formatSec,
  showCardEditButton = true,
  showTransitionSelector = true,
}: VideoScenesProps) {
  const isVertical = compositionHeight > compositionWidth;

  if (sceneBlueprint.length === 0) {
    if (isPlanning) {
      return (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 sm:p-12 text-center space-y-3">
          <Sparkles size={32} className="mx-auto text-orange-500 animate-spin" />
          <p className="text-sm font-black text-slate-800">
            {planningMessage || "Creating your real video scenes from audio..."}
          </p>
          <p className="text-xs text-slate-500">
            Your storyboard and live preview will appear automatically once planning completes.
          </p>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="text-xs font-black uppercase tracking-wider text-slate-500">
              Storyboard
            </div>
            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-xs text-slate-500 leading-relaxed">
              No scenes generated yet. Upload your real voiceover or video in Step 1 so AI can build your timestamped storyboard scenes.
            </div>
          </div>
          <div className="lg:col-span-7">
            <div
              className={`${
                isVertical ? "aspect-[9/16] max-w-[260px] mx-auto" : "aspect-video w-full"
              } rounded-2xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center gap-2.5 p-6 text-center`}
            >
              <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <Film size={22} />
              </div>
              <p className="text-sm font-black text-slate-800">
                Live Preview Ready After Upload
              </p>
              <p className="text-xs text-slate-500 max-w-sm">
                We never show fake or sample footage here — your preview will reflect your actual uploaded audio, captions, and scenes.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-center pt-1">
          {hasSelectedFile && onTriggerPlanning ? (
            <button
              type="button"
              onClick={onTriggerPlanning}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition shadow-xs cursor-pointer"
            >
              <Sparkles size={14} />
              <span>Generate Video Scenes</span>
            </button>
          ) : onGoToUploadStep ? (
            <button
              type="button"
              onClick={onGoToUploadStep}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <span>Upload Audio in Step 1</span>
              <ArrowRight size={13} />
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 2-Column Workspace: Left Storyboard List + Right Remotion Player */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 flex flex-col rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white">
            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Storyboard
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              Click a scene to preview
            </span>
          </div>

          <div className="p-2.5 space-y-2 max-h-[430px] overflow-y-auto">
            {sceneBlueprint.map((sc, idx) => {
              const sceneNum = sc.sceneNumber || idx + 1;
              const cumulativeStart = sceneBlueprint
                .slice(0, idx)
                .reduce((acc, s) => acc + Number(s.duration || 5), 0);
              const sceneStartSec = Number(
                sc.narrationSegment?.startSeconds ?? sc.startSeconds ?? cumulativeStart
              );
              const sceneDurSec = Number(sc.duration || 5);
              const sceneEndSec = sceneStartSec + sceneDurSec;
              const isSelected = selectedSceneNum === sceneNum;
              const playbackSec = currentFrame / fps;
              const isPlayingThisScene =
                playbackSec >= sceneStartSec && playbackSec < sceneEndSec;
              const isReplanningThis = replanningSceneIndex === idx;
              const layoutLabel = String(sc.layoutType || "card_concept").replace(/_/g, " ");

              return (
                <div
                  key={`storyboard-row-${sceneNum}`}
                  onClick={() => onSelectAndSeekScene(sceneNum, sceneStartSec)}
                  className={`rounded-xl border p-3 transition-all cursor-pointer space-y-1.5 ${
                    isSelected || isPlayingThisScene
                      ? "border-orange-400 border-l-4 border-l-orange-600 bg-white shadow-sm"
                      : "border-slate-200/80 bg-white/85 hover:border-orange-300 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[11px] font-mono font-black shrink-0 ${
                          isSelected || isPlayingThisScene
                            ? "bg-orange-600 text-white"
                            : "bg-slate-800 text-white"
                        }`}
                      >
                        {sceneNum}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0">
                        {formatSec(Math.round(sceneStartSec))}–{formatSec(Math.round(sceneEndSec))}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 truncate">
                        {layoutLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReplanScene(idx);
                        }}
                        disabled={replanningSceneIndex !== null}
                        className="p-1 rounded-md text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition cursor-pointer disabled:opacity-50"
                        title="Re-plan scene with AI"
                      >
                        <Sparkles
                          size={12}
                          className={isReplanningThis ? "animate-spin text-orange-600" : ""}
                        />
                      </button>
                      {showCardEditButton && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditScene(idx);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold text-slate-600 hover:text-orange-700 hover:bg-orange-50 transition cursor-pointer"
                          title="Edit scene text & layout"
                        >
                          <Edit3 size={11} />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUploadSceneImage(sceneNum);
                        }}
                        className="p-1 rounded-md text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition cursor-pointer"
                        title="Upload image for this scene"
                      >
                        <Upload size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs font-black text-slate-900 line-clamp-1">
                    {sc.heading || sc.title || `Scene ${sceneNum}`}
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                    {sc.narrationSegment?.text || sc.supportingText || sc.keyTakeaway}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Live Remotion Player */}
        <div className="lg:col-span-7 space-y-2.5">
          <div
            className={`relative ${
              isVertical ? "aspect-[9/16] max-w-[320px] mx-auto" : "aspect-video w-full"
            } rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 shadow-md`}
          >
            <Player
              ref={playerRef}
              component={compositionComponent}
              inputProps={inputProps}
              durationInFrames={durationInFrames}
              fps={fps}
              compositionWidth={compositionWidth}
              compositionHeight={compositionHeight}
              controls
              style={{ width: "100%", height: "100%" }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
            <span className="font-mono font-bold text-slate-700">
              Preview: {formatSec(Math.floor(currentFrame / fps))} / {formatSec(totalDurationSec)}
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {(() => {
                const activeIdx = selectedSceneNum
                  ? Math.max(0, sceneBlueprint.findIndex((s, i) => (s.sceneNumber || i + 1) === selectedSceneNum))
                  : 0;
                const activeNum = sceneBlueprint[activeIdx]?.sceneNumber || activeIdx + 1;
                return (
                  <button
                    type="button"
                    onClick={() => onEditScene(activeIdx)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:border-orange-300 hover:text-orange-700 text-[11px] font-bold text-slate-700 transition cursor-pointer"
                  >
                    <Edit3 size={11} />
                    <span>Edit Scene #{activeNum}</span>
                  </button>
                );
              })()}
              {onGoToUploadStep && (
                <button
                  type="button"
                  onClick={onGoToUploadStep}
                  className="text-[11px] font-bold text-slate-600 hover:text-orange-600 hover:underline transition cursor-pointer"
                >
                  Edit Transcription →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Scene Filmstrip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-900">Scene Filmstrip</span>
          <span className="text-[11px] text-slate-500">
            Click any thumbnail to jump preview &amp; assign visuals
          </span>
        </div>

        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 pt-0.5">
          {sceneBlueprint.map((sc, idx) => {
            const sceneNum = sc.sceneNumber || idx + 1;
            const assetUrl = brollUrls[sceneNum] || sc.assetUrl;
            const cumulativeStart = sceneBlueprint
              .slice(0, idx)
              .reduce((acc, s) => acc + Number(s.duration || 5), 0);
            const sceneStartSec = Number(
              sc.narrationSegment?.startSeconds ?? sc.startSeconds ?? cumulativeStart
            );
            const sceneDurSec = Number(sc.duration || 5);
            const isSelected = selectedSceneNum === sceneNum;
            const playbackSec = currentFrame / fps;
            const isPlayingThisScene =
              playbackSec >= sceneStartSec && playbackSec < sceneStartSec + sceneDurSec;

            return (
              <div
                key={`filmstrip-thumb-${sceneNum}`}
                onClick={() => onSelectAndSeekScene(sceneNum, sceneStartSec)}
                className={`group relative ${isVertical ? "w-24" : "w-40"} shrink-0 rounded-xl border overflow-hidden cursor-pointer transition-all ${
                  isSelected || isPlayingThisScene
                    ? "border-orange-600 ring-2 ring-orange-500/30 shadow-md"
                    : "border-slate-200 hover:border-orange-300"
                }`}
              >
                <div className={`relative ${isVertical ? "aspect-[9/16]" : "aspect-video"} w-full bg-slate-900 flex items-center justify-center overflow-hidden`}>
                  {assetUrl && !assetUrl.endsWith(".html") ? (
                    <img
                      src={assetUrl}
                      alt={sc.heading || `Scene ${sceneNum}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full p-2 flex flex-col justify-center bg-slate-800 text-left">
                      <span className="text-[9px] font-bold uppercase text-orange-400 truncate">
                        {String(sc.layoutType || "scene").replace(/_/g, " ")}
                      </span>
                      <span className="text-[10px] font-bold text-white line-clamp-2 leading-tight mt-0.5">
                        {sc.heading || `Scene ${sceneNum}`}
                      </span>
                    </div>
                  )}

                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[10px] font-mono font-black">
                    #{sceneNum}
                  </span>
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[9px] font-mono">
                    {sceneDurSec.toFixed(1)}s
                  </span>

                  {assetUrl && !assetUrl.endsWith(".html") && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveSceneAsset(sceneNum);
                      }}
                      className="absolute top-1.5 right-1.5 p-1 rounded bg-slate-950/80 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      title="Remove visual"
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scene Transition Selector (hidden when AI auto-manages transitions) */}
      {showTransitionSelector && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-900">Scene Transition Style</span>
            <span className="text-[11px] text-slate-500">Applied between every scene change</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "crossfade" as const, label: "Smooth Crossfade", desc: "Clean cinema blend" },
              { id: "slide-push" as const, label: "Slide Push", desc: "Dynamic lateral move" },
              { id: "zoom-whip" as const, label: "Zoom Whip", desc: "High-energy YouTube cut" },
              { id: "hard-cut" as const, label: "Hard Cut", desc: "Instant documentary snap" },
              { id: "whip-pan" as const, label: "Whip Pan", desc: "Fast motion-blur swipe" },
              { id: "zoom-through" as const, label: "Zoom Through", desc: "Forward camera push cut" },
              { id: "blur-dissolve" as const, label: "Blur Dissolve", desc: "Soft focus-pull blend" },
              { id: "glitch-cut" as const, label: "Glitch Cut", desc: "Crisp tech slice cut" },
            ].map((tr) => {
              const isTrActive = transitionStyle === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => onTransitionStyleChange(tr.id)}
                  className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                    isTrActive
                      ? "border-orange-500 bg-white ring-2 ring-orange-500/20 shadow-2xs"
                      : "border-slate-200 bg-white/70 hover:border-orange-300"
                  }`}
                >
                  <div className={`text-xs font-black ${isTrActive ? "text-orange-700" : "text-slate-800"}`}>
                    {tr.label}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{tr.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
