"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import { prefetch } from "remotion";
import {
  ArrowRight,
  BookmarkPlus,
  Edit3,
  Film,
  FolderHeart,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  filterSavedBrollLibrary,
  isPersistableBrollUrl,
  type SavedBrollItem,
} from "@/lib/brollLibrary";
import {
  classifySceneColorLabel,
  TIMELINE_COLOR_LEGEND,
  TIMELINE_COLOR_SPECS,
  type TimelineTrackColorKey,
} from "@/lib/timelineColorLabels";

export type SceneTransitionStyle =
  | "crossfade"
  | "slide-push"
  | "zoom-whip"
  | "hard-cut"
  | "jump-cut"
  | "match-cut"
  | "action-cut"
  | "cross-cut"
  | "smash-cut"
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
  savedBrollLibrary?: SavedBrollItem[];
  onSaveSceneBrollToLibrary?: (sceneNum: number, url: string, defaultLabel: string) => void;
  onAssignBrollFromLibrary?: (sceneNum: number, url: string) => void;
  onDeleteBrollFromLibrary?: (id: string) => void;
  sfxEvents?: Array<{ id?: string; sfxType?: string; startFrame: number }>;
  bgmEnabled?: boolean;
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
  savedBrollLibrary = [],
  onSaveSceneBrollToLibrary,
  onAssignBrollFromLibrary,
  onDeleteBrollFromLibrary,
  sfxEvents = [],
  bgmEnabled = true,
}: VideoScenesProps) {
  const isVertical = compositionHeight > compositionWidth;
  const [brollSearch, setBrollSearch] = useState("");
  const [showBrollBank, setShowBrollBank] = useState(false);
  const [activeColorFilter, setActiveColorFilter] = useState<"all" | "motion-comp" | "broll-angle" | "text-beat">("all");
  const filteredSavedBroll = useMemo(
    () => filterSavedBrollLibrary(savedBrollLibrary, brollSearch),
    [savedBrollLibrary, brollSearch]
  );
  const activeTargetSceneNum = selectedSceneNum || Number(sceneBlueprint[0]?.sceneNumber || 1);
  const [isPreviewReady, setIsPreviewReady] = useState(false);
  const [preloadTimedOut, setPreloadTimedOut] = useState(false);

  // Preload all scene images, background video/audio, SFX, and fonts before Player playback
  useEffect(() => {
    if (sceneBlueprint.length === 0) return;
    let cancelled = false;
    let settled = false;
    const handles: Array<{ free: () => void }> = [];
    const urls = new Set<string>();

    Object.values(brollUrls || {}).forEach((u) => {
      if (u && /^https?:\/\//i.test(u)) urls.add(u);
    });
    sceneBlueprint.forEach((sc) => {
      if (sc?.assetUrl && /^https?:\/\//i.test(sc.assetUrl)) urls.add(sc.assetUrl);
      if (sc?.brollUrl && /^https?:\/\//i.test(sc.brollUrl)) urls.add(sc.brollUrl);
    });
    const extraAudio = [inputProps?.audioSrc, inputProps?.bgmUrl, inputProps?.musicUrl];
    extraAudio.forEach((u) => {
      if (typeof u === "string" && /^https?:\/\//i.test(u)) urls.add(u);
    });
    (sfxEvents || []).forEach((ev) => {
      const sfxUrl = (ev as { sfxUrl?: string })?.sfxUrl;
      if (sfxUrl && /^https?:\/\//i.test(sfxUrl)) urls.add(sfxUrl);
    });

    const waitTasks: Promise<unknown>[] = [];
    if (typeof document !== "undefined" && document.fonts?.ready) {
      waitTasks.push(document.fonts.ready.catch(() => {}));
    }
    Array.from(urls)
      .slice(0, 24)
      .forEach((url) => {
        try {
          const pf = prefetch(url, { method: "blob-url" });
          handles.push(pf);
          waitTasks.push(pf.waitUntilDone().catch(() => {}));
        } catch {
          // ignore invalid URL
        }
      });

    const timeoutTimer = setTimeout(() => {
      if (!cancelled && !settled) {
        setPreloadTimedOut(true);
      }
    }, 15000);

    Promise.all(waitTasks).finally(() => {
      settled = true;
      clearTimeout(timeoutTimer);
      if (!cancelled) {
        setPreloadTimedOut(false);
        setIsPreviewReady(true);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(timeoutTimer);
      handles.forEach((h) => {
        try {
          h.free();
        } catch {
          // ignore
        }
      });
    };
  }, [sceneBlueprint, brollUrls, sfxEvents, inputProps?.audioSrc, inputProps?.bgmUrl, inputProps?.musicUrl]);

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
      {/* Color Labels Legend & Quick Scan Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 mr-1">
            Color Labels:
          </span>
          <button
            type="button"
            onClick={() => setActiveColorFilter("all")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
              activeColorFilter === "all"
                ? "border-slate-800 bg-slate-800 text-white"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
            }`}
          >
            All ({sceneBlueprint.length})
          </button>
          {TIMELINE_COLOR_LEGEND.map((spec) => {
            const isFilterable = spec.key === "motion-comp" || spec.key === "broll-angle" || spec.key === "text-beat";
            const isActive = activeColorFilter === spec.key;
            if (!isFilterable) {
              return (
                <span
                  key={spec.key}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${spec.badgeClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${spec.dotClass}`} />
                  <span>{spec.label}</span>
                </span>
              );
            }
            return (
              <button
                key={spec.key}
                type="button"
                onClick={() =>
                  setActiveColorFilter((cur) =>
                    cur === spec.key ? "all" : (spec.key as "motion-comp" | "broll-angle" | "text-beat")
                  )
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white"
                    : `${spec.badgeClass} hover:opacity-85`
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${spec.dotClass}`} />
                <span>{spec.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          Shortcuts: Space Play · J/L Prev/Next · E Edit
        </span>
      </div>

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
              const hasVisual = Boolean(brollUrls[sceneNum] || sc.assetUrl || sc.brollUrl);
              const colorKey = classifySceneColorLabel(sc, hasVisual);
              const colorSpec = TIMELINE_COLOR_SPECS[colorKey];
              if (activeColorFilter !== "all" && activeColorFilter !== colorKey) {
                return null;
              }

              return (
                <div
                  key={`storyboard-row-${sceneNum}`}
                  onClick={() => onSelectAndSeekScene(sceneNum, sceneStartSec)}
                  className={`rounded-xl border p-3 transition-all cursor-pointer space-y-1.5 ${colorSpec.leftBorderClass} ${
                    isSelected || isPlayingThisScene
                      ? "border-orange-400 bg-white shadow-sm ring-1 ring-orange-500/20"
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
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${colorSpec.badgeClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${colorSpec.dotClass}`} />
                        <span>{colorSpec.label}</span>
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
              renderLoading={() => (
                <div className="flex h-full w-full items-center justify-center bg-slate-950 text-xs font-semibold text-slate-300">
                  Preparing preview...
                </div>
              )}
              style={{ width: "100%", height: "100%" }}
            />
            {!isPreviewReady && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-slate-950/80 backdrop-blur-xs text-xs font-semibold text-white">
                <span>{preloadTimedOut ? "Still loading media assets..." : "Preparing preview..."}</span>
                {preloadTimedOut && (
                  <span className="text-[11px] font-normal text-slate-300">
                    Slow network detected — waiting for assets before starting playback
                  </span>
                )}
              </div>
            )}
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
            const filmColorKey = classifySceneColorLabel(sc, Boolean(assetUrl && !assetUrl.endsWith(".html")));
            const filmColorSpec = TIMELINE_COLOR_SPECS[filmColorKey];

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
                <div className={`h-1.5 w-full ${filmColorSpec.dotClass}`} title={filmColorSpec.label} />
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
                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      {onSaveSceneBrollToLibrary && isPersistableBrollUrl(assetUrl) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSaveSceneBrollToLibrary(
                              sceneNum,
                              assetUrl,
                              String(sc.heading || sc.title || `Scene ${sceneNum}`)
                            );
                          }}
                          className="p-1 rounded bg-slate-950/85 hover:bg-orange-600 text-white transition cursor-pointer"
                          title="Save & label in B-Roll Library"
                        >
                          <BookmarkPlus size={10} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveSceneAsset(sceneNum);
                        }}
                        className="p-1 rounded bg-slate-950/85 hover:bg-red-600 text-white transition cursor-pointer"
                        title="Remove visual"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Color-Coded Multi-Track Timeline Overview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-black text-slate-900">Color-Coded Track Overview</span>
          <span className="font-mono text-slate-500">
            Visuals + Motion Comps · {sfxEvents.length} SFX · {bgmEnabled ? "Music ON" : "Music OFF"}
          </span>
        </div>

        {/* Track 1: Visual / Motion Comps / B-Roll */}
        <div className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-[10px] font-bold text-slate-500">Visuals</span>
          <div className="flex-1 h-4 rounded-md bg-slate-100 overflow-hidden flex gap-0.5 p-0.5">
            {sceneBlueprint.map((sc, idx) => {
              const sceneNum = sc.sceneNumber || idx + 1;
              const dur = Math.max(1, Number(sc.duration || 5));
              const pct = totalDurationSec > 0 ? Math.max(2, (dur / totalDurationSec) * 100) : 100 / Math.max(1, sceneBlueprint.length);
              const startSec = Number(sc.narrationSegment?.startSeconds ?? sc.startSeconds ?? 0);
              const hasVis = Boolean(brollUrls[sceneNum] || sc.assetUrl || sc.brollUrl);
              const spec = TIMELINE_COLOR_SPECS[classifySceneColorLabel(sc, hasVis)];
              return (
                <button
                  key={`track-vis-${sceneNum}`}
                  type="button"
                  onClick={() => onSelectAndSeekScene(sceneNum, startSec)}
                  style={{ width: `${pct}%` }}
                  title={`#${sceneNum} (${spec.label}): ${sc.heading || "Scene"}`}
                  className={`h-full rounded-xs transition cursor-pointer ${spec.barClass}`}
                />
              );
            })}
          </div>
        </div>

        {/* Track 2: SFX Cues */}
        <div className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-[10px] font-bold text-orange-700">SFX Cues</span>
          <div className="relative flex-1 h-3 rounded-md bg-orange-50/70 border border-orange-100 overflow-hidden">
            {sfxEvents.map((ev, idx) => {
              const leftPct = durationInFrames > 0 ? Math.min(98, Math.max(0, (ev.startFrame / durationInFrames) * 100)) : 0;
              return (
                <span
                  key={ev.id || `sfx-marker-${idx}`}
                  style={{ left: `${leftPct}%` }}
                  title={`SFX: ${ev.sfxType || "cue"} @ ${formatSec(Math.round(ev.startFrame / fps))}`}
                  className="absolute top-0.5 bottom-0.5 w-1.5 rounded-full bg-orange-500"
                />
              );
            })}
          </div>
        </div>

        {/* Track 3: Music Bed */}
        <div className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-[10px] font-bold text-emerald-700">Music Bed</span>
          <div className="flex-1 h-2.5 rounded-md bg-slate-100 overflow-hidden">
            <div
              className={`h-full w-full ${bgmEnabled ? TIMELINE_COLOR_SPECS["music-bed"].barClass : "bg-slate-300"}`}
              title={bgmEnabled ? "Background Music Bed (Auto-ducked on speech)" : "Background Music Muted"}
            />
          </div>
        </div>
      </div>

      {/* Reusable B-Roll Library Bank */}
      {onAssignBrollFromLibrary && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowBrollBank((prev) => !prev)}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <FolderHeart size={15} className="text-orange-600" />
              <span className="text-xs font-black text-slate-900">
                Reusable B-Roll Library ({savedBrollLibrary.length})
              </span>
              <span className="text-[11px] text-slate-500">
                {showBrollBank ? "Hide bank" : "Click to reuse saved clips on Scene #" + activeTargetSceneNum}
              </span>
            </button>

            {showBrollBank && savedBrollLibrary.length > 0 && (
              <div className="relative w-full sm:w-56">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={brollSearch}
                  onChange={(e) => setBrollSearch(e.target.value)}
                  placeholder="Search label or tag..."
                  className="w-full rounded-lg border border-slate-200 bg-white pl-7 pr-2.5 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-orange-500"
                />
              </div>
            )}
          </div>

          {showBrollBank && (
            savedBrollLibrary.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                Hover any scene thumbnail above and click the bookmark icon to save & label strong clips for future projects.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {filteredSavedBroll.map((item) => (
                  <div
                    key={item.id}
                    className="group relative rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-orange-400 transition"
                  >
                    <button
                      type="button"
                      onClick={() => onAssignBrollFromLibrary(activeTargetSceneNum, item.url)}
                      className="w-full text-left cursor-pointer"
                      title={`Apply "${item.label}" to Scene #${activeTargetSceneNum}`}
                    >
                      <div className="aspect-video w-full bg-slate-900 overflow-hidden">
                        <img
                          src={item.url}
                          alt={item.label}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                        />
                      </div>
                      <div className="p-1.5">
                        <div className="text-[10px] font-bold text-slate-800 truncate">{item.label}</div>
                        <div className="text-[9px] text-slate-400 truncate">
                          Apply to #{activeTargetSceneNum}
                        </div>
                      </div>
                    </button>
                    {onDeleteBrollFromLibrary && (
                      <button
                        type="button"
                        onClick={() => onDeleteBrollFromLibrary(item.id)}
                        className="absolute top-1 right-1 p-1 rounded bg-slate-950/75 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                        title="Remove from B-Roll Library"
                      >
                        <Trash2 size={10} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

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
              { id: "hard-cut" as const, label: "Standard Cut", desc: "Instant straight cut" },
              { id: "jump-cut" as const, label: "Jump Cut", desc: "112% punch-in fast pace" },
              { id: "match-cut" as const, label: "Match Cut", desc: "Shared focal shape link" },
              { id: "action-cut" as const, label: "Action Cut", desc: "Mid-motion carry cut" },
              { id: "cross-cut" as const, label: "Cross Cut", desc: "Parallel A/B story weave" },
              { id: "smash-cut" as const, label: "Smash Cut", desc: "Abrupt contrast impact" },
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
