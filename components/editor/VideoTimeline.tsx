'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Plus,
  Copy,
  Trash2,
  Type,
  Scissors,
  Layers,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Film,
  Image as ImageIcon,
  Subtitles,
  Music,
  Mic,
  Sparkles,
} from 'lucide-react';
import type { EditorLayer, EditorTrack, EditorTrackKind, FacelessEditorProject } from '@/lib/editor/facelessProjectTypes';

interface FacelessTimelineProps {
  project: FacelessEditorProject;
  currentFrame: number;
  isPlaying?: boolean;
  selectedLayerIds: string[];
  onFrameChange: (frame: number) => void;
  onSelectLayers: (ids: string[]) => void;
  onToggleTrackProp: (trackId: string, prop: 'visible' | 'locked' | 'muted') => void;
  onMoveOrTrimLayer: (layerId: string, startSec: number, endSec: number, commit?: boolean) => void;
  onAddTextLayer: () => void;
  onAddTrack: (kind: EditorTrackKind) => void;
  onSplitSelected: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onToggleLayerVisibility: (layerId: string) => void;
  onToggleLayerLock: (layerId: string) => void;
}

const CLIP_COLORS: Record<EditorLayer['kind'], string> = {
  text: 'bg-slate-800/95 border-amber-500/40 text-slate-100',
  media: 'bg-slate-800/95 border-sky-500/40 text-slate-100',
  scene: 'bg-slate-800/95 border-slate-600/80 text-slate-100',
  graphic: 'bg-slate-800/95 border-slate-600/80 text-slate-200',
  webgl: 'bg-slate-800/95 border-slate-600/80 text-slate-200',
  caption: 'bg-slate-800/95 border-emerald-500/40 text-slate-100',
  effect: 'bg-slate-800/95 border-slate-600/80 text-slate-200',
  transition: 'bg-slate-800/95 border-slate-600/80 text-slate-200',
  background: 'bg-slate-900/95 border-slate-700/80 text-slate-300',
  voiceover: 'bg-slate-800/95 border-teal-500/40 text-slate-100',
  music: 'bg-slate-800/95 border-cyan-500/40 text-slate-100',
  sfx: 'bg-slate-800/90 border-slate-600/75 text-slate-200',
};

const TRACK_STYLE_MAP: Record<string, { dot: string; iconColor: string; Icon: React.ElementType }> = {
  text: { dot: 'bg-slate-400', iconColor: 'text-slate-300', Icon: Type },
  media: { dot: 'bg-sky-400', iconColor: 'text-sky-400', Icon: ImageIcon },
  'video-scene': { dot: 'bg-slate-300', iconColor: 'text-slate-200', Icon: Film },
  scene: { dot: 'bg-slate-300', iconColor: 'text-slate-200', Icon: Film },
  graphic: { dot: 'bg-slate-400', iconColor: 'text-slate-300', Icon: Sparkles },
  caption: { dot: 'bg-emerald-400', iconColor: 'text-emerald-400', Icon: Subtitles },
  effects: { dot: 'bg-slate-400', iconColor: 'text-slate-300', Icon: Sparkles },
  effect: { dot: 'bg-slate-400', iconColor: 'text-slate-300', Icon: Sparkles },
  background: { dot: 'bg-slate-500', iconColor: 'text-slate-400', Icon: Layers },
  voiceover: { dot: 'bg-teal-400', iconColor: 'text-teal-400', Icon: Mic },
  music: { dot: 'bg-cyan-400', iconColor: 'text-cyan-400', Icon: Music },
  sfx: { dot: 'bg-slate-400', iconColor: 'text-slate-300', Icon: Volume2 },
};

function formatTick(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const VideoTimeline: React.FC<FacelessTimelineProps> = ({
  project,
  currentFrame,
  isPlaying = false,
  selectedLayerIds,
  onFrameChange,
  onSelectLayers,
  onToggleTrackProp,
  onMoveOrTrimLayer,
  onAddTextLayer,
  onAddTrack,
  onSplitSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onToggleLayerVisibility,
  onToggleLayerLock,
}) => {
  const [pxPerSec, setPxPerSec] = useState<number>(28);
  const [addTrackKind, setAddTrackKind] = useState<EditorTrackKind>('text');
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [showAdvancedTracks, setShowAdvancedTracks] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const fps = project.fps || 30;
  const totalSec = Math.max(10, project.durationSeconds);
  const timelineWidth = Math.max(760, Math.ceil((totalSec + 4) * pxPerSec));
  const currentSec = currentFrame / fps;
  const playheadX = currentSec * pxPerSec;

  const activeLayer = project.layers.find((l) => selectedLayerIds.includes(l.id));
  const activeTrack = activeLayer ? project.tracks.find((t) => t.id === activeLayer.trackId) : undefined;
  const isActiveLocked = Boolean(activeLayer?.locked || activeTrack?.locked);

  // Auto-scroll horizontally to keep playhead visible during playback
  useEffect(() => {
    if (!isPlaying || !scrollRef.current) return;
    const el = scrollRef.current;
    const headerW = window.innerWidth >= 640 ? 192 : 128;
    const visibleLaneW = Math.max(120, el.clientWidth - headerW);
    const leftEdge = el.scrollLeft;
    const rightEdge = leftEdge + visibleLaneW;
    if (playheadX > rightEdge - 36) {
      el.scrollLeft = Math.max(0, playheadX - visibleLaneW * 0.25);
    } else if (playheadX < leftEdge + 12) {
      el.scrollLeft = Math.max(0, playheadX - 36);
    }
  }, [isPlaying, playheadX]);

  // Close More menu on outside pointerdown
  useEffect(() => {
    if (!showMoreMenu) return;
    const onDown = (e: PointerEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [showMoreMenu]);

  const seekFromClientX = (clientX: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const headerW = window.innerWidth >= 640 ? 192 : 128;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left - headerW + el.scrollLeft;
    const sec = Math.max(0, Math.min(totalSec, x / pxPerSec));
    onFrameChange(Math.round(sec * fps));
  };

  const handleFitZoom = () => {
    const el = scrollRef.current;
    if (!el) return;
    const headerW = window.innerWidth >= 640 ? 192 : 128;
    const availableW = Math.max(240, el.clientWidth - headerW - 24);
    const nextPx = Math.max(8, Math.min(90, Math.floor(availableW / (totalSec + 1))));
    setPxPerSec(nextPx);
    el.scrollLeft = 0;
  };

  const handleRulerPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    seekFromClientX(e.clientX);
    const onMove = (ev: PointerEvent) => seekFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startClipDrag = (
    e: React.PointerEvent,
    layer: EditorLayer,
    mode: 'move' | 'trim-left' | 'trim-right'
  ) => {
    e.stopPropagation();
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      if (selectedLayerIds.includes(layer.id)) {
        onSelectLayers(selectedLayerIds.filter((id) => id !== layer.id));
      } else {
        onSelectLayers([...selectedLayerIds, layer.id]);
      }
      return;
    }
    onSelectLayers([layer.id]);

    const track = project.tracks.find((t) => t.id === layer.trackId);
    if (layer.locked || track?.locked) return;
    if (mode === 'move' && !layer.capabilities.canMove) return;
    if ((mode === 'trim-left' || mode === 'trim-right') && !layer.capabilities.canTrim) return;

    const startX = e.clientX;
    const origStart = layer.startSec;
    const origEnd = layer.endSec;
    const minDur = 0.5;
    let latestStart = origStart;
    let latestEnd = origEnd;

    const computeBounds = (clientX: number) => {
      const dxSec = (clientX - startX) / pxPerSec;
      if (mode === 'move') {
        const dur = origEnd - origStart;
        const nextStart = Math.max(0, Math.min(300 - dur, Number((origStart + dxSec).toFixed(2))));
        return { start: nextStart, end: Number((nextStart + dur).toFixed(2)) };
      }
      if (mode === 'trim-left') {
        const nextStart = Math.max(0, Math.min(origEnd - minDur, Number((origStart + dxSec).toFixed(2))));
        return { start: nextStart, end: origEnd };
      }
      const nextEnd = Math.min(300, Math.max(origStart + minDur, Number((origEnd + dxSec).toFixed(2))));
      return { start: origStart, end: nextEnd };
    };

    const onMove = (ev: PointerEvent) => {
      const { start, end } = computeBounds(ev.clientX);
      latestStart = start;
      latestEnd = end;
      onMoveOrTrimLayer(layer.id, start, end, false);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      onMoveOrTrimLayer(layer.id, latestStart, latestEnd, true);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const tickStep = pxPerSec >= 45 ? 1 : pxPerSec >= 20 ? 5 : 10;
  const ticks: number[] = [];
  for (let s = 0; s <= totalSec + 2; s += tickStep) {
    ticks.push(s);
  }

  const allOrderedTracks: EditorTrack[] = [...project.tracks].sort((a, b) => a.order - b.order);
  const defaultTrackKinds = new Set(['scene', 'video-scene', 'caption', 'voiceover']);
  const isDefaultVisibleTrack = (tr: EditorTrack): boolean => {
    const trLayers = project.layers.filter((l) => l.trackId === tr.id);
    if (trLayers.some((l) => selectedLayerIds.includes(l.id))) return true;
    if (defaultTrackKinds.has(tr.kind)) return trLayers.length > 0 || tr.kind === 'video-scene' || tr.kind === 'voiceover' || tr.kind === 'caption';
    if (tr.kind === 'music') {
      return trLayers.some((l) => l.visible !== false && Boolean(l.audio?.src));
    }
    return false;
  };
  const orderedTracks: EditorTrack[] = showAdvancedTracks
    ? allOrderedTracks
    : allOrderedTracks.filter(isDefaultVisibleTrack);
  const hiddenTrackCount = Math.max(0, allOrderedTracks.length - allOrderedTracks.filter(isDefaultVisibleTrack).length);
  const sceneLayers = [...project.layers]
    .filter((l) => l.kind === 'scene')
    .sort((a, b) => a.startSec - b.startSec);

  const jumpToAdjacentScene = (dir: -1 | 1) => {
    if (sceneLayers.length === 0) return;
    const currentIdx = sceneLayers.findIndex(
      (s) => currentSec >= s.startSec - 0.05 && currentSec < s.endSec - 0.05
    );
    const targetIdx =
      currentIdx === -1
        ? 0
        : Math.max(0, Math.min(sceneLayers.length - 1, currentIdx + dir));
    const target = sceneLayers[targetIdx];
    if (target) {
      onFrameChange(Math.round(target.startSec * fps));
      onSelectLayers([target.id]);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0E1117] border border-zinc-800/80 rounded-xl overflow-hidden select-none">
      {/* Timeline Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-zinc-800/80 bg-[#131720] text-xs overflow-x-auto">
        <div className="flex items-center gap-1.5 shrink-0">
          {sceneLayers.length > 0 && (
            <div className="inline-flex items-center rounded-lg border border-zinc-700/80 bg-zinc-900/80 overflow-hidden">
              <button
                type="button"
                onClick={() => jumpToAdjacentScene(-1)}
                title="Previous Scene"
                className="p-1.5 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-[11px] font-semibold text-zinc-300">Scenes</span>
              <button
                type="button"
                onClick={() => jumpToAdjacentScene(1)}
                title="Next Scene"
                className="p-1.5 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onAddTextLayer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <Type className="h-3.5 w-3.5" />
            <span>Add Text</span>
          </button>

          {hiddenTrackCount > 0 || showAdvancedTracks ? (
            <button
              type="button"
              onClick={() => setShowAdvancedTracks((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap transition ${
                showAdvancedTracks
                  ? 'bg-zinc-700 border-zinc-500 text-white'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700/80 text-zinc-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{showAdvancedTracks ? 'Hide Advanced' : `Advanced (${hiddenTrackCount})`}</span>
            </button>
          ) : null}

          {/* More Menu (+ Track moved inside) */}
          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900/80 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold cursor-pointer"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
              <span>More</span>
            </button>
            {showMoreMenu && (
              <div className="absolute left-0 top-full mt-1.5 z-40 w-60 rounded-xl border border-zinc-700 bg-zinc-900 p-2.5 shadow-xl space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 px-1">
                  Add New Track
                </p>
                <div className="flex items-center gap-1.5">
                  <select
                    value={addTrackKind}
                    onChange={(e) => setAddTrackKind(e.target.value as EditorTrackKind)}
                    aria-label="Track component type"
                    className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200 outline-none cursor-pointer"
                  >
                    <option value="text">Text Track</option>
                    <option value="media">Media Track</option>
                    <option value="video-scene">Scene / Graphic Track</option>
                    <option value="effects">Effects Track</option>
                    <option value="sfx">SFX Track</option>
                    <option value="music">Music Track</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      onAddTrack(addTrackKind);
                      setShowMoreMenu(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>
            )}
          </div>

          {activeLayer ? (
            <>
              <button
                type="button"
                disabled={
                  isActiveLocked ||
                  !activeLayer.capabilities.canTrim ||
                  currentSec <= activeLayer.startSec + 0.2 ||
                  currentSec >= activeLayer.endSec - 0.2
                }
                onClick={onSplitSelected}
                title={isActiveLocked ? 'Locked clip cannot be split' : 'Split Layer at Playhead'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 text-zinc-200 disabled:opacity-35 cursor-pointer"
              >
                <Scissors className="h-3.5 w-3.5 text-sky-400" />
                <span className="text-xs font-medium">Split</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleLayerVisibility(activeLayer.id)}
                title={activeLayer.visible ? 'Hide Layer' : 'Show Layer'}
                className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
              >
                {activeLayer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-zinc-500" />}
              </button>
              <button
                type="button"
                onClick={() => onToggleLayerLock(activeLayer.id)}
                title={activeLayer.locked ? 'Unlock Layer' : 'Lock Layer'}
                className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
              >
                {activeLayer.locked ? <Lock className="h-3.5 w-3.5 text-amber-400" /> : <Unlock className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                disabled={!activeLayer.capabilities.canDuplicate}
                onClick={onDuplicateSelected}
                title="Duplicate Selected"
                className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-35 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={isActiveLocked || !activeLayer.capabilities.canDelete}
                onClick={onDeleteSelected}
                title={isActiveLocked ? 'Locked clip cannot be deleted' : 'Delete Selected'}
                className="p-1.5 rounded-lg hover:bg-rose-950/60 text-rose-400 disabled:opacity-35 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <span className="text-xs text-zinc-300 ml-1 hidden md:inline whitespace-nowrap">
              Click a clip to edit · Shift/Ctrl+Click for multi-select
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleFitZoom}
            title="Fit full video in timeline"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-[11px] font-semibold cursor-pointer"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Fit</span>
          </button>
          <button
            type="button"
            onClick={() => setPxPerSec((p) => Math.max(8, p - 6))}
            title="Zoom Out Timeline"
            className="p-1 rounded hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <input
            type="range"
            min={8}
            max={90}
            value={pxPerSec}
            onChange={(e) => setPxPerSec(Number(e.target.value))}
            className="w-20 sm:w-24 accent-orange-500 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => setPxPerSec((p) => Math.min(90, p + 6))}
            title="Zoom In Timeline"
            className="p-1 rounded hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Unified Scroll Container: Track Headers (sticky left) & Track Lanes scroll vertically together */}
      <div ref={scrollRef} className="flex-1 overflow-auto relative bg-[#0B0E14]">
        <div style={{ width: timelineWidth + (typeof window !== 'undefined' && window.innerWidth >= 640 ? 192 : 128), minWidth: '100%' }} className="flex flex-col min-h-full relative">
          {/* Sticky Top Row: Tracks Header + Time Ruler */}
          <div className="flex sticky top-0 z-30 bg-[#131720] border-b border-zinc-800/80 h-8 shrink-0">
            <div className="w-32 sm:w-48 shrink-0 sticky left-0 z-40 bg-[#11151E] border-r border-zinc-800/80 px-3 flex items-center text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Tracks ({orderedTracks.length})
            </div>
            <div
              onPointerDown={handleRulerPointerDown}
              style={{ width: timelineWidth }}
              className="relative cursor-ew-resize touch-none shrink-0"
            >
              {ticks.map((s) => (
                <div
                  key={s}
                  style={{ left: s * pxPerSec }}
                  className="absolute top-0 bottom-0 border-l border-zinc-700/70 pl-1.5 text-[11px] font-mono text-zinc-400 flex items-center"
                >
                  {formatTick(s)}
                </div>
              ))}
            </div>
          </div>

          {/* Track Rows (Headers + Lanes side-by-side so vertical scroll is 100% locked) */}
          <div className="relative flex-1">
            {orderedTracks.map((tr) => {
              const isAudio = tr.kind === 'voiceover' || tr.kind === 'music' || tr.kind === 'sfx';
              const trackLayers = project.layers.filter((l) => l.trackId === tr.id);
              const styleMeta = TRACK_STYLE_MAP[tr.kind] || {
                dot: 'bg-slate-500',
                iconColor: 'text-slate-400',
                Icon: Layers,
              };
              const TrackIcon = styleMeta.Icon;

              return (
                <div key={tr.id} className="flex h-12 border-b border-zinc-800/60">
                  {/* Sticky Left Track Header */}
                  <div className="w-32 sm:w-48 shrink-0 sticky left-0 z-20 bg-[#11151E] border-r border-zinc-800/80 px-2.5 flex items-center justify-between text-xs text-zinc-200">
                    <span className="flex items-center gap-1.5 min-w-0 pr-1">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${styleMeta.dot}`} />
                      <TrackIcon className={`h-3.5 w-3.5 shrink-0 ${styleMeta.iconColor}`} />
                      <span className="truncate font-semibold">{tr.name}</span>
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {isAudio ? (
                        <button
                          type="button"
                          onClick={() => onToggleTrackProp(tr.id, 'muted')}
                          title={tr.muted ? 'Unmute Track' : 'Mute Track'}
                          className="p-1 rounded hover:bg-zinc-800 cursor-pointer"
                        >
                          {tr.muted ? (
                            <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5 text-zinc-400" />
                          )}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => onToggleTrackProp(tr.id, 'visible')}
                        title={tr.visible !== false ? 'Hide Track' : 'Show Track'}
                        className="p-1 rounded hover:bg-zinc-800 cursor-pointer"
                      >
                        {tr.visible !== false ? (
                          <Eye className="h-3.5 w-3.5 text-zinc-400" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-zinc-600" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleTrackProp(tr.id, 'locked')}
                        title={tr.locked ? 'Unlock Track' : 'Lock Track'}
                        className="p-1 rounded hover:bg-zinc-800 cursor-pointer"
                      >
                        {tr.locked ? (
                          <Lock className="h-3.5 w-3.5 text-amber-400" />
                        ) : (
                          <Unlock className="h-3.5 w-3.5 text-zinc-500" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Right Track Lane (Click empty lane to seek) */}
                  <div
                    onPointerDown={(e) => {
                      if (e.target === e.currentTarget) {
                        seekFromClientX(e.clientX);
                      }
                    }}
                    style={{ width: timelineWidth }}
                    className={`relative shrink-0 cursor-pointer ${tr.visible === false ? 'opacity-40' : ''}`}
                  >
                    {trackLayers.map((layer) => {
                      const left = Math.max(0, layer.startSec * pxPerSec);
                      const width = Math.max(24, (layer.endSec - layer.startSec) * pxPerSec);
                      const isSelected = selectedLayerIds.includes(layer.id);
                      const colorClass = CLIP_COLORS[layer.kind] || CLIP_COLORS.scene;

                      return (
                        <div
                          key={layer.id}
                          onPointerDown={(e) => startClipDrag(e, layer, 'move')}
                          onClick={(e) => e.stopPropagation()}
                          style={{ left, width }}
                          className={`absolute top-1.5 bottom-1.5 rounded-lg border px-2 flex items-center justify-between gap-1.5 text-xs font-semibold overflow-hidden transition-shadow touch-none ${colorClass} ${
                            isSelected ? 'ring-2 ring-orange-500 border-orange-500 bg-orange-600/25 text-white shadow-xl z-10' : 'opacity-95 hover:opacity-100'
                          } ${!layer.visible ? 'opacity-40 saturate-50' : ''} ${
                            layer.locked || tr.locked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
                          }`}
                          title={`${layer.name} (${layer.startSec.toFixed(1)}s – ${layer.endSec.toFixed(1)}s)`}
                        >
                          {/* Left Trim Handle */}
                          {layer.capabilities.canTrim && !layer.locked && !tr.locked ? (
                            <div
                              onPointerDown={(e) => startClipDrag(e, layer, 'trim-left')}
                              className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/40 rounded-l touch-none"
                            />
                          ) : null}

                          {layer.kind === 'sfx' ? (
                            <span className="flex items-center justify-center w-full pointer-events-none">
                              <Volume2 className="h-3.5 w-3.5 text-zinc-200 shrink-0" />
                            </span>
                          ) : layer.kind === 'media' && layer.media?.src ? (
                            <span className="flex items-center gap-1.5 min-w-0 pointer-events-none">
                              {layer.media.mediaType === 'video' ? (
                                <Film className="h-3.5 w-3.5 text-sky-300 shrink-0" />
                              ) : (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={layer.media.src}
                                  alt={layer.name}
                                  className="h-6 w-9 rounded object-cover shrink-0 border border-white/15"
                                />
                              )}
                              {width > 72 ? (
                                <span className="truncate text-[11px] text-slate-200">{layer.name}</span>
                              ) : null}
                            </span>
                          ) : layer.kind === 'scene' && layer.sceneData?.assetUrl ? (
                            <span className="flex items-center gap-1.5 min-w-0 pointer-events-none">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={layer.sceneData.assetUrl}
                                alt={layer.name}
                                className="h-6 w-9 rounded object-cover shrink-0 border border-white/15"
                              />
                              <span className="truncate">
                                {layer.locked ? '🔒 ' : ''}
                                {layer.name}
                              </span>
                            </span>
                          ) : (
                            <span className="truncate pointer-events-none">
                              {layer.locked ? '🔒 ' : ''}
                              {layer.name}
                            </span>
                          )}

                          {/* Right Trim Handle */}
                          {layer.capabilities.canTrim && !layer.locked && !tr.locked ? (
                            <div
                              onPointerDown={(e) => startClipDrag(e, layer, 'trim-right')}
                              className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/40 rounded-r touch-none"
                            />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Playhead Line (offset by sticky left header width on desktop/mobile via left calc) */}
            <div
              style={{ left: `calc(${playheadX}px + var(--tl-header-w, 128px))` }}
              className="tl-playhead absolute top-0 bottom-0 w-0.5 bg-orange-500 z-20 pointer-events-none shadow-[0_0_8px_rgba(249,115,22,0.9)]"
            >
              <div className="w-3 h-3 -ml-[5px] bg-orange-500 rotate-45 -mt-1 rounded-[1px]" />
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @media (min-width: 640px) {
          .tl-playhead {
            --tl-header-w: 192px;
          }
        }
      `}</style>
    </div>
  );
};
