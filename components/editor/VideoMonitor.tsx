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
import { safeResolveMediaSrc } from '@/VideoTypes/utils/safeMedia';
import { detectIntentionalSilenceWindows } from '@/services/ai/sfxEngine';
import type { EditorLayer, FacelessEditorProject } from '@/lib/editor/facelessProjectTypes';
import { projectToFacelessProps } from '@/lib/editor/facelessProjectCompiler';

function resolvePreviewSfxUrl(rawUrl?: string): string {
  const clean = String(rawUrl || '').trim().replace(/\\/g, '/');
  if (!clean || clean.includes('reusable/sound-effects')) return '';
  if (/^https?:\/\//i.test(clean) || /^blob:/i.test(clean)) return clean;
  const normalized = clean.replace(/^\/+/, '');
  if (normalized.startsWith('assets/sound-effects/')) return `/${normalized}`;
  return safeResolveMediaSrc(clean, '16:9');
}

function resolvePreviewAudioUrl(rawUrl?: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean || clean === 'none') return '';
  if (/^(https?:|blob:|data:)/i.test(clean)) return clean;
  if (clean.startsWith('/')) return clean;
  return safeResolveMediaSrc(clean, '16:9');
}

interface FacelessMonitorProps {
  project: FacelessEditorProject;
  currentFrame: number;
  isPlaying: boolean;
  selectedLayerIds: string[];
  onFrameChange: (frame: number) => void;
  onTogglePlay: () => void;
  onSelectLayer: (layerId: string) => void;
  onRefreshAudioSrc?: () => Promise<string | null>;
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
  onRefreshAudioSrc,
  onUpdateLayerTransform,
}) => {
  const monitorRootRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [scale, setScale] = useState<number>(0.45);
  const [monitorMuted, setMonitorMuted] = useState<boolean>(false);
  const [monitorVolume, setMonitorVolume] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const triggeredSfxRef = useRef<Set<string>>(new Set());
  const sfxPoolRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const prevFrameRef = useRef<number>(currentFrame);
  const autoRefreshAttemptedRef = useRef<string>('');

  // Refs for seamless seeking during playback
  const frameAccRef = useRef<number>(currentFrame);
  const lastEmittedFrameRef = useRef<number>(currentFrame);
  const onFrameChangeRef = useRef(onFrameChange);
  onFrameChangeRef.current = onFrameChange;

  const fps = project.fps || 30;
  const totalFrames = Math.max(30, Math.round(project.durationSeconds * fps));
  const compiledProps = useMemo(() => projectToFacelessProps(project), [project]);
  const resolvedVoiceSrc = useMemo(() => resolvePreviewAudioUrl(compiledProps.audioSrc), [compiledProps.audioSrc]);
  const resolvedBgmSrc = useMemo(() => resolvePreviewAudioUrl(compiledProps.bgmUrl), [compiledProps.bgmUrl]);
  const silenceDropWindows = useMemo(
    () => detectIntentionalSilenceWindows(compiledProps.sceneBlueprint || []),
    [compiledProps.sceneBlueprint]
  );
  const engineContextValue = useMemo(
    () => ({
      frame: currentFrame === 0 ? Math.min(12, Math.max(0, totalFrames - 1)) : currentFrame,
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

  // Preload SFX audio elements so playback triggers immediately without network delay
  useEffect(() => {
    const events = Array.isArray(compiledProps.sfxEvents) ? compiledProps.sfxEvents : [];
    const pool = sfxPoolRef.current;
    const activeUrls = new Set<string>();
    for (const ev of events) {
      const url = resolvePreviewSfxUrl(ev?.sfxUrl);
      if (!url) continue;
      activeUrls.add(url);
      if (!pool.has(url)) {
        const audio = new Audio(url);
        audio.preload = 'auto';
        pool.set(url, audio);
      }
    }
    for (const [url, audio] of pool.entries()) {
      if (!activeUrls.has(url)) {
        audio.pause();
        pool.delete(url);
      }
    }
  }, [compiledProps.sfxEvents]);

  // Compute BGM volume with fade-in/out, speech auto-ducking, & dramatic silence drops matching AudioRenderer.tsx
  const computeDuckedBgmVolume = (frame: number, baseVol: number): number => {
    if (baseVol <= 0) return 0;
    const currentSec = frame / fps;
    const inGain = Math.min(1, Math.max(0, frame) / Math.max(1, fps));
    const outGain = Math.min(1, Math.max(0, totalFrames - 1 - frame) / Math.max(1, 2 * fps));
    const fadeEnvelope = Math.max(0, Math.min(1, inGain, outGain));

    let speechDuckDb = 0;
    let isSpeechActiveNow = false;
    if (mergedSpeechIntervals.length > 0) {
      let minDist = Infinity;
      for (const s of mergedSpeechIntervals) {
        if (currentSec >= s.start && currentSec <= s.end) {
          isSpeechActiveNow = true;
          minDist = 0;
          break;
        }
        const d = Math.max(s.start - currentSec, currentSec - s.end, 0);
        if (d < minDist) minDist = d;
      }
      if (compiledProps.autoDucking !== false) {
        const clampedDuckDb = Math.min(-3, Math.max(-24, Number(compiledProps.duckingDb ?? -14)));
        const duckFactor = 1 - Math.min(1, minDist / 0.4);
        speechDuckDb = clampedDuckDb * duckFactor;
      }
    }

    let silenceDropFactor = 0;
    if (!isSpeechActiveNow) {
      for (const w of silenceDropWindows) {
        const dist = Math.max(w.startSec - currentSec, currentSec - w.endSec, 0);
        const factor = 1 - Math.min(1, dist / 0.25);
        if (factor > silenceDropFactor) silenceDropFactor = factor;
      }
    }
    const effectiveDuckDb = Math.min(speechDuckDb, -28 * silenceDropFactor);

    return fadeEnvelope * Math.max(0, Math.min(1, baseVol * Math.pow(10, effectiveDuckDb / 20)));
  };

  // Synchronize Voiceover, Looping BGM (with auto-ducking), & SFX playback
  useEffect(() => {
    const currentSec = currentFrame / fps;
    const prevSec = prevFrameRef.current / fps;
    prevFrameRef.current = currentFrame;

    // Reset triggered SFX when seeking backwards or looping
    if (currentSec + 0.25 < prevSec) {
      triggeredSfxRef.current.clear();
    }

    const syncEl = (
      el: HTMLAudioElement | null,
      src: string | undefined,
      vol: number,
      trimStart = 0,
      loopAudio = false,
      isVoice = false
    ) => {
      if (!el) return;
      if (!src || monitorMuted || vol <= 0) {
        if (!el.paused) el.pause();
        return;
      }
      el.muted = false;
      el.volume = Math.max(0, Math.min(1, vol));
      const rawTime = Math.max(0, currentSec + trimStart);
      const targetTime =
        loopAudio && Number.isFinite(el.duration) && el.duration > 0
          ? rawTime % el.duration
          : rawTime;
      const driftThreshold = isPlaying ? 0.45 : 0.12;
      if (el.readyState >= 1 && !el.seeking && Math.abs(el.currentTime - targetTime) > driftThreshold) {
        try {
          el.currentTime = targetTime;
        } catch {
          // Ignore seek before metadata ready
        }
      }
      if (isPlaying && el.paused && el.readyState >= 2) {
        el.play().catch((err) => {
          if (isVoice && err?.name === 'NotAllowedError') {
            setAudioError('Click Play to enable preview audio');
          }
        });
      } else if (!isPlaying && !el.paused) {
        el.pause();
      }
    };

    syncEl(
      voiceAudioRef.current,
      resolvedVoiceSrc,
      (compiledProps.sourceAudioVolume ?? 1) * monitorVolume,
      compiledProps.mediaTrimStartSeconds ?? 0,
      false,
      true
    );

    const baseBgmVol = compiledProps.bgmVolume ?? 0.22;
    const duckedBgmVol = computeDuckedBgmVolume(currentFrame, baseBgmVol);
    syncEl(bgmAudioRef.current, resolvedBgmSrc, duckedBgmVol * monitorVolume, 0, true, false);

    if (!isPlaying) {
      triggeredSfxRef.current.clear();
    } else if (!monitorMuted && Array.isArray(compiledProps.sfxEvents) && compiledProps.enableSfx !== false && compiledProps.facelessEnableSfx !== false) {
      for (const sfx of compiledProps.sfxEvents) {
        const sfxSec = (sfx.startFrame || 0) / fps;
        const sfxId = sfx.id || `${sfx.startFrame}-${sfx.sfxUrl}`;
        const url = resolvePreviewSfxUrl(sfx.sfxUrl);
        if (
          url &&
          currentSec >= sfxSec - 0.05 &&
          currentSec <= sfxSec + 0.25 &&
          !triggeredSfxRef.current.has(sfxId)
        ) {
          triggeredSfxRef.current.add(sfxId);
          const pooled = sfxPoolRef.current.get(url);
          const player = pooled ? (pooled.paused ? pooled : (pooled.cloneNode(true) as HTMLAudioElement)) : new Audio(url);
          player.muted = false;
          player.volume = Math.max(0, Math.min(1, (sfx.volume ?? 0.45) * monitorVolume));
          try {
            player.currentTime = 0;
          } catch {
            // Ignore seek before ready
          }
          player.play().catch(() => {});
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFrame, isPlaying, monitorMuted, monitorVolume, compiledProps, resolvedVoiceSrc, resolvedBgmSrc, fps, mergedSpeechIntervals, silenceDropWindows]);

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

  const handlePlayToggleWithGesture = () => {
    if (!isPlaying && !monitorMuted) {
      setAudioError(null);
      if (voiceAudioRef.current && resolvedVoiceSrc) {
        voiceAudioRef.current.muted = false;
        voiceAudioRef.current.volume = Math.max(0, Math.min(1, (compiledProps.sourceAudioVolume ?? 1) * monitorVolume));
        voiceAudioRef.current.play().catch((err) => {
          if (err?.name === 'NotAllowedError') {
            setAudioError('Click Play to enable preview audio');
          }
        });
      }
      if (bgmAudioRef.current && resolvedBgmSrc) {
        bgmAudioRef.current.muted = false;
        bgmAudioRef.current.play().catch(() => {});
      }
      // Prime preloaded SFX elements inside user gesture
      for (const audio of sfxPoolRef.current.values()) {
        if (audio.readyState === 0) {
          audio.load();
        }
      }
    }
    onTogglePlay();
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
      {resolvedVoiceSrc ? (
        <audio
          ref={voiceAudioRef}
          src={resolvedVoiceSrc}
          preload="auto"
          onCanPlay={() => {
            setAudioError(null);
            if (isPlaying && !monitorMuted && voiceAudioRef.current?.paused) {
              voiceAudioRef.current.play().catch(() => {});
            }
          }}
          onError={() => {
            if (onRefreshAudioSrc && autoRefreshAttemptedRef.current !== resolvedVoiceSrc) {
              autoRefreshAttemptedRef.current = resolvedVoiceSrc;
              void onRefreshAudioSrc().then((freshUrl) => {
                if (!freshUrl) {
                  setAudioError('Voiceover audio failed to load');
                }
              });
            } else {
              setAudioError('Voiceover audio failed to load');
            }
          }}
        />
      ) : null}
      {resolvedBgmSrc ? (
        <audio
          ref={bgmAudioRef}
          src={resolvedBgmSrc}
          loop
          preload="auto"
          onCanPlay={() => {
            if (isPlaying && !monitorMuted && bgmAudioRef.current?.paused) {
              bgmAudioRef.current.play().catch(() => {});
            }
          }}
        />
      ) : null}

      {/* Simplified Top Monitor Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800/80 bg-[#11141C] text-xs text-zinc-300">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Preview
          {!compiledProps.audioSrc ? (
            <span className="ml-2 text-xs font-medium text-amber-300">No voiceover source</span>
          ) : null}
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
          <input
            type="range"
            min={0}
            max={100}
            value={monitorMuted ? 0 : Math.round(monitorVolume * 100)}
            onChange={(e) => {
              const v = Number(e.target.value) / 100;
              setMonitorVolume(v);
              if (v > 0 && monitorMuted) setMonitorMuted(false);
            }}
            title="Preview Volume"
            className="w-16 accent-orange-500 cursor-pointer"
          />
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
        onClick={handlePlayToggleWithGesture}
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
            {compiledProps.sceneBlueprint && compiledProps.sceneBlueprint.length > 0 ? (
              <EngineContext.Provider value={engineContextValue}>
                <FacelessLongVideoTemplate {...compiledProps} />
              </EngineContext.Provider>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-slate-300 gap-4">
                <div className="h-14 w-14 rounded-full border-4 border-slate-700 border-t-orange-500 animate-spin" />
                <p className="text-3xl font-bold tracking-tight">Loading preview...</p>
              </div>
            )}
          </div>

          {/* Clear Audio Error Banner with Retry on Preview */}
          {audioError ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-950/95 border border-rose-500/50 shadow-2xl backdrop-blur-sm max-w-[92%]"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                {audioError}
              </span>
              <button
                type="button"
                onClick={() => {
                  setAudioError(null);
                  if (onRefreshAudioSrc) {
                    autoRefreshAttemptedRef.current = '';
                    void onRefreshAudioSrc().then(() => {
                      voiceAudioRef.current?.load();
                    });
                  } else if (voiceAudioRef.current) {
                    voiceAudioRef.current.load();
                  }
                }}
                className="px-3 py-1 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          ) : null}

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
              onClick={handlePlayToggleWithGesture}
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
