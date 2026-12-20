'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Maximize2,
} from 'lucide-react';
import { EngineContext } from '@/services/engine/runtime';
import { FacelessLongVideoTemplate } from '@/remotion/templates/FACELESS_LONG_VIDEO/template';
import type { EditorLayer, FacelessEditorProject } from '@/lib/editor/facelessProjectTypes';
import { projectToFacelessProps } from '@/lib/editor/facelessProjectCompiler';

interface FacelessMonitorProps {
  project: FacelessEditorProject;
  currentFrame: number;
  isPlaying: boolean;
  selectedLayerIds: string[];
  onFrameChange: (frame: number) => void;
  onTogglePlay: () => void;
  onSelectLayer: (layerId: string) => void;
  onUpdateLayerTransform: (
    layerId: string,
    patch: Partial<{ x: number; y: number; scale: number; rotation: number }>
  ) => void;
}

function formatTimecode(frame: number, fps: number): string {
  const safeFrame = Math.max(0, Math.round(frame));
  const totalSec = Math.floor(safeFrame / fps);
  const ff = safeFrame % fps;
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
}

export const FacelessMonitor: React.FC<FacelessMonitorProps> = ({
  project,
  currentFrame,
  isPlaying,
  selectedLayerIds,
  onFrameChange,
  onTogglePlay,
  onSelectLayer,
  onUpdateLayerTransform,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(0.45);
  const [monitorMuted, setMonitorMuted] = useState<boolean>(false);

  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const triggeredSfxRef = useRef<Set<string>>(new Set());

  const fps = project.fps || 30;
  const totalFrames = Math.max(30, Math.round(project.durationSeconds * fps));
  const compiledProps = useMemo(() => projectToFacelessProps(project), [project]);

  // Measure monitor container and scale 1920x1080 canvas cleanly
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const s = Math.min((rect.width - 16) / 1920, (rect.height - 16) / 1080);
      if (Number.isFinite(s) && s > 0.05) {
        setScale(s);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Playback loop (30 fps requestAnimationFrame clock)
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();
    let frameAcc = currentFrame;

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      frameAcc += dt * fps;
      if (frameAcc >= totalFrames) {
        frameAcc = 0;
        triggeredSfxRef.current.clear();
      }
      onFrameChange(Math.floor(frameAcc));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, fps, totalFrames]);

  // Synchronize Voiceover & BGM audio playback with currentFrame & isPlaying
  useEffect(() => {
    const currentSec = currentFrame / fps;
    const syncEl = (
      el: HTMLAudioElement | null,
      src: string | undefined,
      vol: number,
      trimStart = 0
    ) => {
      if (!el) return;
      if (!src || monitorMuted) {
        if (!el.paused) el.pause();
        return;
      }
      el.volume = Math.max(0, Math.min(1, vol));
      const targetTime = Math.max(0, currentSec + trimStart);
      if (Math.abs(el.currentTime - targetTime) > 0.25) {
        try {
          el.currentTime = targetTime;
        } catch {
          // Ignore seek before metadata ready
        }
      }
      if (isPlaying && el.paused) {
        el.play().catch(() => {});
      } else if (!isPlaying && !el.paused) {
        el.pause();
      }
    };

    syncEl(
      voiceAudioRef.current,
      compiledProps.audioSrc,
      compiledProps.sourceAudioVolume ?? 1,
      compiledProps.mediaTrimStartSeconds ?? 0
    );
    syncEl(
      bgmAudioRef.current,
      compiledProps.bgmUrl,
      compiledProps.bgmVolume ?? 0.22,
      0
    );

    if (!isPlaying) {
      triggeredSfxRef.current.clear();
    } else if (!monitorMuted && Array.isArray(compiledProps.sfxEvents)) {
      for (const sfx of compiledProps.sfxEvents) {
        const sfxSec = (sfx.startFrame || 0) / fps;
        if (
          sfx.sfxUrl &&
          Math.abs(currentSec - sfxSec) < 0.12 &&
          !triggeredSfxRef.current.has(sfx.id)
        ) {
          triggeredSfxRef.current.add(sfx.id);
          const a = new Audio(sfx.sfxUrl);
          a.volume = Math.max(0, Math.min(1, sfx.volume ?? 0.45));
          a.play().catch(() => {});
        }
      }
    }
  }, [currentFrame, isPlaying, monitorMuted, compiledProps, fps]);

  const currentSec = currentFrame / fps;
  const activeTransformLayer: EditorLayer | undefined = useMemo(() => {
    const selected = project.layers.find(
      (l) =>
        selectedLayerIds.includes(l.id) &&
        l.visible &&
        currentSec >= l.startSec &&
        currentSec <= l.endSec &&
        l.capabilities.canTransform &&
        (l.kind === 'text' || l.kind === 'media')
    );
    return selected;
  }, [project.layers, selectedLayerIds, currentSec]);

  // Drag-to-reposition selected overlay layer directly on the monitor
  const dragStateRef = useRef<{
    layerId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const handleOverlayMouseDown = (e: React.MouseEvent) => {
    if (!activeTransformLayer || activeTransformLayer.locked) return;
    e.stopPropagation();
    dragStateRef.current = {
      layerId: activeTransformLayer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: activeTransformLayer.transform.x,
      origY: activeTransformLayer.transform.y,
    };

    const onMove = (ev: MouseEvent) => {
      const d = dragStateRef.current;
      if (!d) return;
      const dxPct = ((ev.clientX - d.startClientX) / (1920 * scale)) * 100;
      const dyPct = ((ev.clientY - d.startClientY) / (1080 * scale)) * 100;
      onUpdateLayerTransform(d.layerId, {
        x: Math.round(Math.max(-50, Math.min(50, d.origX + dxPct))),
        y: Math.round(Math.max(-50, Math.min(50, d.origY + dyPct))),
      });
    };
    const onUp = () => {
      dragStateRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const scaledW = Math.round(1920 * scale);
  const scaledH = Math.round(1080 * scale);

  return (
    <div className="flex flex-col h-full bg-[#0B0D12] border border-zinc-800/80 rounded-xl overflow-hidden select-none">
      {/* Hidden synchronized audio elements */}
      {compiledProps.audioSrc ? (
        <audio ref={voiceAudioRef} src={compiledProps.audioSrc} preload="auto" />
      ) : null}
      {compiledProps.bgmUrl ? (
        <audio ref={bgmAudioRef} src={compiledProps.bgmUrl} loop preload="auto" />
      ) : null}

      {/* Top Monitor Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800/80 bg-[#11141C] text-[11px] text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            16:9 Program Monitor
          </span>
          <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px]">
            1920×1080 · {fps}fps
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-zinc-400">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            onClick={() => setMonitorMuted((m) => !m)}
            title={monitorMuted ? 'Unmute Monitor Audio' : 'Mute Monitor Audio'}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            {monitorMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <Maximize2 className="h-3.5 w-3.5 text-zinc-500" />
        </div>
      </div>

      {/* 16:9 Live Native Engine Canvas Viewport */}
      <div
        ref={viewportRef}
        className="flex-1 flex items-center justify-center bg-[#07090D] p-2 overflow-hidden relative"
        onClick={() => {
          const activeScene = project.layers.find(
            (l) =>
              (l.kind === 'scene' || l.kind === 'graphic' || l.kind === 'webgl') &&
              currentSec >= l.startSec &&
              currentSec <= l.endSec
          );
          if (activeScene) onSelectLayer(activeScene.id);
        }}
      >
        <div
          className="relative rounded-md overflow-hidden shadow-2xl ring-1 ring-white/10 bg-black"
          style={{ width: scaledW, height: scaledH }}
        >
          <div
            style={{
              width: 1920,
              height: 1080,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <EngineContext.Provider
              value={{
                frame: currentFrame,
                fps,
                width: 1920,
                height: 1080,
                durationInFrames: totalFrames,
                offsetFrame: 0,
              }}
            >
              <FacelessLongVideoTemplate {...compiledProps} />
            </EngineContext.Provider>
          </div>

          {/* Interactive Transform Selection Box for Text / Media Overlays */}
          {activeTransformLayer ? (
            <div
              onMouseDown={handleOverlayMouseDown}
              title="Drag to reposition layer"
              className="absolute inset-0 pointer-events-auto cursor-move"
              style={{ zIndex: 60 }}
            >
              <div
                className="absolute border-2 border-sky-400/90 bg-sky-500/10 rounded px-2 py-1 text-[10px] font-semibold text-sky-200 shadow-lg"
                style={{
                  left: `${50 + activeTransformLayer.transform.x}%`,
                  top: `${50 + activeTransformLayer.transform.y}%`,
                  transform: `translate(-50%, -50%) scale(${activeTransformLayer.transform.scale}) rotate(${activeTransformLayer.transform.rotation}deg)`,
                }}
              >
                {activeTransformLayer.name}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Transport & Frame Controls */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-zinc-800/80 bg-[#11141C]">
        <div className="flex items-center gap-1.5 font-mono text-xs">
          <span className="text-sky-400 font-semibold">{formatTimecode(currentFrame, fps)}</span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400">{formatTimecode(totalFrames, fps)}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onFrameChange(0)}
            title="Jump to Start"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onFrameChange(Math.max(0, currentFrame - 1))}
            title="Previous Frame (Left Arrow)"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            title="Play / Pause (Space)"
            className="flex items-center justify-center h-8 w-8 rounded-full bg-orange-600 hover:bg-orange-500 text-white shadow cursor-pointer transition-colors"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => onFrameChange(Math.min(totalFrames - 1, currentFrame + 1))}
            title="Next Frame (Right Arrow)"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onFrameChange(totalFrames - 1)}
            title="Jump to End"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <div className="text-[11px] text-zinc-500 font-mono">
          Frame {currentFrame} / {totalFrames}
        </div>
      </div>
    </div>
  );
};

