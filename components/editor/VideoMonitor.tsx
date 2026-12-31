'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { EngineContext } from '@/services/engine/runtime';
import { FacelessLongVideoTemplate } from '@/VideoTypes/FACELESS_LONG_VIDEO/VideoBuilder';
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
    patch: Partial<{ x: number; y: number; scale: number; rotation: number }>,
    commit?: boolean
  ) => void;
}

function formatMinSec(frame: number, fps: number): string {
  const safeFrame = Math.max(0, Math.round(frame));
  const totalSec = Math.floor(safeFrame / fps);
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export const VideoMonitor: React.FC<FacelessMonitorProps> = ({
  project,
  currentFrame,
  isPlaying,
  selectedLayerIds,
  onFrameChange,
  onTogglePlay,
  onSelectLayer,
  onUpdateLayerTransform,
}) => {
  const monitorRootRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [scale, setScale] = useState<number>(0.45);
  const [monitorMuted, setMonitorMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const triggeredSfxRef = useRef<Set<string>>(new Set());

  // Refs for seamless seeking during playback
  const frameAccRef = useRef<number>(currentFrame);
  const lastEmittedFrameRef = useRef<number>(currentFrame);
  const onFrameChangeRef = useRef(onFrameChange);
  onFrameChangeRef.current = onFrameChange;

  const fps = project.fps || 30;
  const totalFrames = Math.max(30, Math.round(project.durationSeconds * fps));
  const compiledProps = useMemo(() => projectToFacelessProps(project), [project]);
  const engineContextValue = useMemo(
    () => ({
      frame: currentFrame,
      fps,
      width: 1920,
      height: 1080,
      durationInFrames: totalFrames,
      offsetFrame: 0,
    }),
    [currentFrame, fps, totalFrames]
  );

  // Sync external seek into playback accumulator while playing
  useEffect(() => {
    if (currentFrame !== lastEmittedFrameRef.current) {
      frameAccRef.current = currentFrame;
      lastEmittedFrameRef.current = currentFrame;
    }
  }, [currentFrame]);

  // Track fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement && document.fullscreenElement === monitorRootRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    const root = monitorRootRef.current;
    if (!root) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      root.requestFullscreen?.().catch(() => {});
    }
  };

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
  }, [isFullscreen]);

  // Playback loop (30 fps requestAnimationFrame clock)
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();
    frameAccRef.current = currentFrame;

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      frameAccRef.current += dt * fps;
      if (frameAccRef.current >= totalFrames) {
        frameAccRef.current = 0;
        triggeredSfxRef.current.clear();
      }
      const nextFrame = Math.floor(frameAccRef.current);
      if (nextFrame !== lastEmittedFrameRef.current) {
        lastEmittedFrameRef.current = nextFrame;
        onFrameChangeRef.current(nextFrame);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, fps, totalFrames]);

  // Build merged speech intervals for auto-ducking parity with AudioRenderer.tsx
  const mergedSpeechIntervals = useMemo(() => {
    const raw: Array<{ start: number; end: number }> = [];
    const propWords = (compiledProps as { words?: Array<{ start?: number; end?: number }> }).words;
    const words = Array.isArray(propWords) ? propWords : [];
    for (const w of words) {
      if (typeof w?.start === 'number' && typeof w?.end === 'number' && w.end > w.start) {
        raw.push({ start: w.start, end: w.end });
      }
    }
    const propCaptions =
      (compiledProps as { approvedCaptions?: Array<{ start?: number; end?: number }>; captions?: Array<{ start?: number; end?: number }> })
        .approvedCaptions ?? compiledProps.captions;
    if (raw.length === 0 && Array.isArray(propCaptions)) {
      for (const c of propCaptions) {
        if (typeof c?.start === 'number' && typeof c?.end === 'number' && c.end > c.start) {
          raw.push({ start: c.start, end: c.end });
        }
      }
    }
    if (raw.length === 0 && Array.isArray(compiledProps.sceneBlueprint)) {
      for (const sc of compiledProps.sceneBlueprint) {
        const seg = sc?.narrationSegment;
        if (seg && typeof seg.startSeconds === 'number' && typeof seg.endSeconds === 'number' && seg.endSeconds > seg.startSeconds) {
          raw.push({ start: seg.startSeconds, end: seg.endSeconds });
        }
      }
    }
    if (raw.length === 0) return [];
    const sorted = [...raw].sort((a, b) => a.start - b.start);
    const merged: Array<{ start: number; end: number }> = [{ ...sorted[0] }];
    for (let i = 1; i < sorted.length; i++) {
      const prev = merged[merged.length - 1];
      if (sorted[i].start - prev.end <= 0.35) {
        prev.end = Math.max(prev.end, sorted[i].end);
      } else {
        merged.push({ ...sorted[i] });
      }
    }
    return merged;
  }, [compiledProps]);

  // Compute BGM volume with fade-in/out & speech auto-ducking matching AudioRenderer.tsx
  const computeDuckedBgmVolume = (frame: number, baseVol: number): number => {
    if (baseVol <= 0) return 0;
    const currentSec = frame / fps;
    const inGain = Math.min(1, Math.max(0, frame) / Math.max(1, fps));
    const outGain = Math.min(1, Math.max(0, totalFrames - 1 - frame) / Math.max(1, 2 * fps));
    const fadeEnvelope = Math.max(0, Math.min(1, inGain, outGain));

    let speechDuckDb = 0;
    if (compiledProps.autoDucking !== false && mergedSpeechIntervals.length > 0) {
      let minDist = Infinity;
      for (const s of mergedSpeechIntervals) {
        if (currentSec >= s.start && currentSec <= s.end) {
          minDist = 0;
          break;
        }
        const d = Math.max(s.start - currentSec, currentSec - s.end, 0);
        if (d < minDist) minDist = d;
      }
      const clampedDuckDb = Math.min(-3, Math.max(-24, Number(compiledProps.duckingDb ?? -14)));
      const duckFactor = 1 - Math.min(1, minDist / 0.4);
      speechDuckDb = clampedDuckDb * duckFactor;
    }

    return fadeEnvelope * Math.max(0, Math.min(1, baseVol * Math.pow(10, speechDuckDb / 20)));
  };

  // Synchronize Voiceover, Looping BGM (with auto-ducking), & SFX playback
  useEffect(() => {
    const currentSec = currentFrame / fps;
    const syncEl = (
      el: HTMLAudioElement | null,
      src: string | undefined,
      vol: number,
      trimStart = 0,
      loopAudio = false
    ) => {
      if (!el) return;
      if (!src || monitorMuted || vol <= 0) {
        if (!el.paused) el.pause();
        return;
      }
      el.volume = Math.max(0, Math.min(1, vol));
      const rawTime = Math.max(0, currentSec + trimStart);
      const targetTime =
        loopAudio && Number.isFinite(el.duration) && el.duration > 0
          ? rawTime % el.duration
          : rawTime;
      if (Math.abs(el.currentTime - targetTime) > 0.28) {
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
      compiledProps.mediaTrimStartSeconds ?? 0,
      false
    );

    const baseBgmVol = compiledProps.bgmVolume ?? 0.22;
    const duckedBgmVol = computeDuckedBgmVolume(currentFrame, baseBgmVol);
    syncEl(bgmAudioRef.current, compiledProps.bgmUrl, duckedBgmVol, 0, true);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFrame, isPlaying, monitorMuted, compiledProps, fps, mergedSpeechIntervals]);

  const currentSec = currentFrame / fps;
  const activeTransformLayer: EditorLayer | undefined = useMemo(() => {
    return project.layers.find(
      (l) =>
        selectedLayerIds.includes(l.id) &&
        l.visible &&
        currentSec >= l.startSec &&
        currentSec <= l.endSec &&
        l.capabilities.canTransform &&
        (l.kind === 'text' || l.kind === 'media')
    );
  }, [project.layers, selectedLayerIds, currentSec]);

  // Drag-to-reposition ONLY the selected box (mouse + touch, single undo step, stays selected)
  const handleSelectedBoxPointerDown = (e: React.PointerEvent) => {
    if (!activeTransformLayer || activeTransformLayer.locked) return;
    e.stopPropagation();
    e.preventDefault();

    const layerId = activeTransformLayer.id;
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = activeTransformLayer.transform.x;
    const origY = activeTransformLayer.transform.y;
    let latestX = origX;
    let latestY = origY;

    const computePos = (clientX: number, clientY: number) => {
      const dxPct = ((clientX - startClientX) / (1920 * scale)) * 100;
      const dyPct = ((clientY - startClientY) / (1080 * scale)) * 100;
      return {
        x: Math.round(Math.max(-50, Math.min(50, origX + dxPct))),
        y: Math.round(Math.max(-50, Math.min(50, origY + dyPct))),
      };
    };

    const onMove = (ev: PointerEvent) => {
      const pos = computePos(ev.clientX, ev.clientY);
      latestX = pos.x;
      latestY = pos.y;
      onUpdateLayerTransform(layerId, pos, false);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      onUpdateLayerTransform(layerId, { x: latestX, y: latestY }, true);
      onSelectLayer(layerId);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Draggable progress bar seeking (mouse + touch)
  const seekFromProgressClientX = (clientX: number) => {
    const bar = progressBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const nextFrame = Math.min(totalFrames - 1, Math.round(ratio * totalFrames));
    onFrameChange(nextFrame);
  };

  const handleProgressPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    seekFromProgressClientX(e.clientX);
    const onMove = (ev: PointerEvent) => seekFromProgressClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const scaledW = Math.round(1920 * scale);
  const scaledH = Math.round(1080 * scale);
  const progressPct = totalFrames > 0 ? Math.min(100, Math.max(0, (currentFrame / totalFrames) * 100)) : 0;

  return (
    <div
      ref={monitorRootRef}
      className="flex flex-col h-full bg-[#0B0D12] border border-zinc-800/80 rounded-xl overflow-hidden select-none"
    >
      {/* Hidden synchronized audio elements */}
      {compiledProps.audioSrc ? (
        <audio ref={voiceAudioRef} src={compiledProps.audioSrc} preload="auto" />
      ) : null}
      {compiledProps.bgmUrl ? (
        <audio ref={bgmAudioRef} src={compiledProps.bgmUrl} loop preload="auto" />
      ) : null}

      {/* Simplified Top Monitor Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800/80 bg-[#11141C] text-xs text-zinc-300">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Preview
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMonitorMuted((m) => !m)}
            title={monitorMuted ? 'Unmute Preview' : 'Mute Preview'}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            {monitorMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* 16:9 Live Preview Viewport (Click video to play/pause) */}
      <div
        ref={viewportRef}
        className="flex-1 flex items-center justify-center bg-[#07090D] p-2 overflow-hidden relative"
        onClick={onTogglePlay}
      >
        <div
          className="relative rounded-md overflow-hidden shadow-2xl ring-1 ring-white/10 bg-black cursor-pointer"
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
            <EngineContext.Provider value={engineContextValue}>
              <FacelessLongVideoTemplate {...compiledProps} />
            </EngineContext.Provider>
          </div>

          {/* Interactive Transform Box — ONLY the selected box is draggable */}
          {activeTransformLayer ? (
            <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 60 }}>
              <div
                onPointerDown={handleSelectedBoxPointerDown}
                onClick={(e) => e.stopPropagation()}
                title="Drag to move"
                className="pointer-events-auto touch-none cursor-move absolute border-2 border-sky-400/90 bg-sky-500/15 rounded px-2.5 py-1 text-xs font-semibold text-sky-100 shadow-lg"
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

      {/* Draggable Progress Bar + Simple Transport Controls */}
      <div className="border-t border-zinc-800/80 bg-[#11141C] px-3 sm:px-4 pt-2 pb-2.5 space-y-2">
        <div
          ref={progressBarRef}
          onPointerDown={handleProgressPointerDown}
          className="relative h-2 w-full rounded-full bg-zinc-800 cursor-pointer touch-none group"
        >
          <div
            className="h-full rounded-full bg-orange-500 transition-none"
            style={{ width: `${progressPct}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-white shadow ring-2 ring-orange-500 opacity-90 group-hover:scale-110 transition-transform"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="font-mono text-xs font-semibold text-zinc-300 tabular-nums">
            <span>{formatMinSec(currentFrame, fps)}</span>
            <span className="text-zinc-600 mx-1">/</span>
            <span className="text-zinc-400">{formatMinSec(totalFrames, fps)}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onFrameChange(Math.max(0, currentFrame - Math.round(5 * fps)))}
              title="Back 5 seconds"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>5s</span>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              title="Play / Pause (Space)"
              className="flex items-center justify-center h-10 w-10 rounded-full bg-orange-600 hover:bg-orange-500 text-white shadow-md cursor-pointer transition-colors"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => onFrameChange(Math.min(totalFrames - 1, currentFrame + Math.round(5 * fps)))}
              title="Forward 5 seconds"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 text-xs font-semibold cursor-pointer"
            >
              <span>5s</span>
              <RotateCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="w-16 hidden sm:block" />
        </div>
      </div>
    </div>
  );
};
