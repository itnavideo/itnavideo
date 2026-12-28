'use client';

import React, { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  Plus,
  Copy,
  Trash2,
  Type,
  Scissors,
  Layers,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { EditorLayer, EditorTrack, EditorTrackKind, FacelessEditorProject } from '@/lib/editor/facelessProjectTypes';

interface FacelessTimelineProps {
  project: FacelessEditorProject;
  currentFrame: number;
  selectedLayerIds: string[];
  onFrameChange: (frame: number) => void;
  onSelectLayers: (ids: string[]) => void;
  onToggleTrackProp: (trackId: string, prop: 'visible' | 'locked' | 'muted') => void;
  onMoveOrTrimLayer: (layerId: string, startSec: number, endSec: number) => void;
  onAddTextLayer: () => void;
  onAddTrack: (kind: EditorTrackKind) => void;
  onSplitSelected: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onToggleLayerVisibility: (layerId: string) => void;
  onToggleLayerLock: (layerId: string) => void;
}

const CLIP_COLORS: Record<EditorLayer['kind'], string> = {
  text: 'bg-amber-600/85 border-amber-400/70 text-white',
  media: 'bg-sky-600/85 border-sky-400/70 text-white',
  scene: 'bg-orange-600/85 border-orange-400/70 text-white',
  graphic: 'bg-violet-600/85 border-violet-400/70 text-white',
  webgl: 'bg-fuchsia-600/85 border-fuchsia-400/70 text-white',
  caption: 'bg-emerald-600/85 border-emerald-400/70 text-white',
  effect: 'bg-indigo-600/85 border-indigo-400/70 text-white',
  transition: 'bg-pink-600/85 border-pink-400/70 text-white',
  background: 'bg-slate-700/85 border-slate-500/70 text-slate-200',
  voiceover: 'bg-teal-600/85 border-teal-400/70 text-white',
  music: 'bg-cyan-700/85 border-cyan-400/70 text-white',
  sfx: 'bg-lime-700/85 border-lime-400/70 text-white',
};

function formatTick(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const VideoTimeline: React.FC<FacelessTimelineProps> = ({
  project,
  currentFrame,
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
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fps = project.fps || 30;
  const totalSec = Math.max(10, project.durationSeconds);
  const timelineWidth = Math.max(900, Math.ceil((totalSec + 4) * pxPerSec));
  const currentSec = currentFrame / fps;
  const playheadX = currentSec * pxPerSec;

  const activeLayer = project.layers.find((l) => selectedLayerIds.includes(l.id));

  const seekFromClientX = (clientX: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left + el.scrollLeft;
    const sec = Math.max(0, Math.min(totalSec, x / pxPerSec));
    onFrameChange(Math.round(sec * fps));
  };

  const handleRulerMouseDown = (e: React.MouseEvent) => {
    seekFromClientX(e.clientX);
    const onMove = (ev: MouseEvent) => seekFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startClipDrag = (
    e: React.MouseEvent,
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

    const onMove = (ev: MouseEvent) => {
      const dxSec = (ev.clientX - startX) / pxPerSec;
      if (mode === 'move') {
        const dur = origEnd - origStart;
        const nextStart = Math.max(0, Math.min(300 - dur, Number((origStart + dxSec).toFixed(2))));
        onMoveOrTrimLayer(layer.id, nextStart, Number((nextStart + dur).toFixed(2)));
      } else if (mode === 'trim-left') {
        const nextStart = Math.max(0, Math.min(origEnd - minDur, Number((origStart + dxSec).toFixed(2))));
        onMoveOrTrimLayer(layer.id, nextStart, origEnd);
      } else {
        const nextEnd = Math.min(300, Math.max(origStart + minDur, Number((origEnd + dxSec).toFixed(2))));
        onMoveOrTrimLayer(layer.id, origStart, nextEnd);
      }
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const tickStep = pxPerSec >= 45 ? 1 : pxPerSec >= 20 ? 5 : 10;
  const ticks: number[] = [];
  for (let s = 0; s <= totalSec + 2; s += tickStep) {
    ticks.push(s);
  }

  const orderedTracks: EditorTrack[] = [...project.tracks].sort((a, b) => a.order - b.order);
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
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 sm:px-3 py-1.5 border-b border-zinc-800/80 bg-[#131720] text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {sceneLayers.length > 0 && (
            <div className="inline-flex items-center rounded-md border border-zinc-700/80 bg-zinc-900/80 overflow-hidden">
              <button
                type="button"
                onClick={() => jumpToAdjacentScene(-1)}
                title="Previous Scene"
                className="p-1.5 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 text-[10px] font-semibold text-zinc-400">Scenes</span>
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
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 font-medium cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <Type className="h-3.5 w-3.5" />
            Add Text
          </button>

          <div className="inline-flex items-center rounded-md border border-zinc-700/80 bg-zinc-900/80 overflow-hidden">
            <select
              value={addTrackKind}
              onChange={(e) => setAddTrackKind(e.target.value as EditorTrackKind)}
              aria-label="Track component type"
              className="bg-transparent px-2 py-1 text-[11px] text-zinc-200 outline-none cursor-pointer"
            >
              <option value="text" className="bg-zinc-900">Text Track</option>
              <option value="media" className="bg-zinc-900">Media Track</option>
              <option value="video-scene" className="bg-zinc-900">Scene / Graphic Track</option>
              <option value="effects" className="bg-zinc-900">Effects Track</option>
              <option value="sfx" className="bg-zinc-900">SFX Track</option>
              <option value="music" className="bg-zinc-900">Music Track</option>
            </select>
            <button
              type="button"
              onClick={() => onAddTrack(addTrackKind)}
              title="Add new layer track for selected component"
              className="inline-flex items-center gap-1 px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-[11px] font-semibold border-l border-zinc-700/80 cursor-pointer"
            >
              <Layers className="h-3 w-3 text-orange-400" />
              + Track
            </button>
          </div>

          {activeLayer ? (
            <>
              <button
                type="button"
                disabled={
                  !activeLayer.capabilities.canTrim ||
                  currentSec <= activeLayer.startSec + 0.2 ||
                  currentSec >= activeLayer.endSec - 0.2
                }
                onClick={onSplitSelected}
                title="Split Layer at Playhead"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-zinc-800 text-zinc-200 disabled:opacity-35 cursor-pointer"
              >
                <Scissors className="h-3.5 w-3.5 text-sky-400" />
                <span className="text-[11px]">Split</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleLayerVisibility(activeLayer.id)}
                title={activeLayer.visible ? 'Hide Layer' : 'Show Layer'}
                className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-300 cursor-pointer"
              >
                {activeLayer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-zinc-500" />}
              </button>
              <button
                type="button"
                onClick={() => onToggleLayerLock(activeLayer.id)}
                title={activeLayer.locked ? 'Unlock Layer' : 'Lock Layer'}
                className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-300 cursor-pointer"
              >
                {activeLayer.locked ? <Lock className="h-3.5 w-3.5 text-amber-400" /> : <Unlock className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                disabled={!activeLayer.capabilities.canDuplicate}
                onClick={onDuplicateSelected}
                title="Duplicate Selected"
                className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-300 disabled:opacity-35 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={!activeLayer.capabilities.canDelete}
                onClick={onDeleteSelected}
                title="Delete Selected"
                className="p-1.5 rounded-md hover:bg-rose-950/60 text-rose-400 disabled:opacity-35 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <span className="text-[11px] text-zinc-500 ml-2">
              Click a clip to edit · Shift+Click for multi-select
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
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
            className="w-24 accent-orange-500 cursor-pointer"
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

      {/* Main Split: Track Headers + Scrollable Track Lanes */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Track Headers */}
        <div className="w-28 sm:w-44 lg:w-48 shrink-0 border-r border-zinc-800/80 bg-[#11151E] flex flex-col">
          <div className="h-7 border-b border-zinc-800/80 px-3 flex items-center text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Tracks ({orderedTracks.length})
          </div>
          <div className="flex-1 overflow-y-auto">
            {orderedTracks.map((tr) => {
              const isAudio = tr.kind === 'voiceover' || tr.kind === 'music' || tr.kind === 'sfx';
              return (
                <div
                  key={tr.id}
                  className="h-10 px-2.5 border-b border-zinc-800/60 flex items-center justify-between text-[11px] text-zinc-300"
                >
                  <span className="truncate font-medium pr-1">{tr.name}</span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {isAudio ? (
                      <button
                        type="button"
                        onClick={() => onToggleTrackProp(tr.id, 'muted')}
                        title={tr.muted ? 'Unmute Track' : 'Mute Track'}
                        className="p-1 rounded hover:bg-zinc-800 cursor-pointer"
                      >
                        {tr.muted ? (
                          <VolumeX className="h-3 w-3 text-rose-400" />
                        ) : (
                          <Volume2 className="h-3 w-3 text-zinc-400" />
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
                        <Eye className="h-3 w-3 text-zinc-400" />
                      ) : (
                        <EyeOff className="h-3 w-3 text-zinc-600" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleTrackProp(tr.id, 'locked')}
                      title={tr.locked ? 'Unlock Track' : 'Lock Track'}
                      className="p-1 rounded hover:bg-zinc-800 cursor-pointer"
                    >
                      {tr.locked ? (
                        <Lock className="h-3 w-3 text-amber-400" />
                      ) : (
                        <Unlock className="h-3 w-3 text-zinc-500" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Scrollable Ruler + Clips */}
        <div ref={scrollRef} className="flex-1 overflow-auto relative bg-[#0B0E14]">
          <div style={{ width: timelineWidth, minHeight: '100%', position: 'relative' }}>
            {/* Time Ruler */}
            <div
              onMouseDown={handleRulerMouseDown}
              className="h-7 border-b border-zinc-800/80 bg-[#131720] sticky top-0 z-20 cursor-ew-resize"
            >
              {ticks.map((s) => (
                <div
                  key={s}
                  style={{ left: s * pxPerSec }}
                  className="absolute top-0 bottom-0 border-l border-zinc-700/70 pl-1 text-[10px] font-mono text-zinc-400 flex items-center"
                >
                  {formatTick(s)}
                </div>
              ))}
            </div>

            {/* Track Lanes */}
            {orderedTracks.map((tr) => {
              const trackLayers = project.layers.filter((l) => l.trackId === tr.id);
              return (
                <div
                  key={tr.id}
                  className={`h-10 border-b border-zinc-800/50 relative ${
                    tr.visible === false ? 'opacity-40' : ''
                  }`}
                >
                  {trackLayers.map((layer) => {
                    const left = Math.max(0, layer.startSec * pxPerSec);
                    const width = Math.max(22, (layer.endSec - layer.startSec) * pxPerSec);
                    const isSelected = selectedLayerIds.includes(layer.id);
                    const colorClass = CLIP_COLORS[layer.kind] || CLIP_COLORS.scene;

                    return (
                      <div
                        key={layer.id}
                        onMouseDown={(e) => startClipDrag(e, layer, 'move')}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLayers([layer.id]);
                        }}
                        style={{ left, width }}
                        className={`absolute top-1 bottom-1 rounded-md border px-2 flex items-center justify-between text-[11px] font-medium truncate transition-shadow touch-manipulation ${colorClass} ${
                          isSelected ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0E1117] shadow-xl z-20' : 'opacity-90 hover:opacity-100'
                        } ${!layer.visible ? 'opacity-40 saturate-50' : ''} ${
                          layer.locked || tr.locked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
                        }`}
                        title={`${layer.name} (${layer.startSec.toFixed(1)}s – ${layer.endSec.toFixed(1)}s)`}
                      >
                        {/* Left Trim Handle */}
                        {layer.capabilities.canTrim && !layer.locked && !tr.locked ? (
                          <div
                            onMouseDown={(e) => startClipDrag(e, layer, 'trim-left')}
                            className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-white/40 rounded-l"
                          />
                        ) : null}

                        <span className="truncate pointer-events-none">
                          {layer.locked ? '🔒 ' : ''}
                          {layer.name}
                        </span>

                        {/* Right Trim Handle */}
                        {layer.capabilities.canTrim && !layer.locked && !tr.locked ? (
                          <div
                            onMouseDown={(e) => startClipDrag(e, layer, 'trim-right')}
                            className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-white/40 rounded-r"
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Playhead Line */}
            <div
              style={{ left: playheadX }}
              className="absolute top-0 bottom-0 w-0.5 bg-orange-500 z-30 pointer-events-none shadow-[0_0_8px_rgba(249,115,22,0.9)]"
            >
              <div className="w-3 h-3 -ml-[5px] bg-orange-500 rotate-45 -mt-1 rounded-[1px]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

