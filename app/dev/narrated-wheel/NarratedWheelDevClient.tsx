"use client";

import React, { useEffect, useMemo, useState } from "react";
import { EngineContext } from "@/services/engine/runtime";
import { NarratedWheel, type Step } from "@/video-components/components/NarratedWheel";

const DEFAULT_STEPS: Step[] = Array.from({ length: 12 }, (_, i) => ({
  title: `Step ${i + 1}`,
  text: "Short line about this step",
  start: 1 + i * 2,
}));

export function NarratedWheelDevClient() {
  const fps = 30;
  const [stepsJson, setStepsJson] = useState<string>(JSON.stringify(DEFAULT_STEPS, null, 2));
  const [audioSrc, setAudioSrc] = useState<string>("");
  const [frame, setFrame] = useState<number>(Math.round(7 * fps));
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  const parsedSteps = useMemo<Step[] | undefined>(() => {
    try {
      const arr = JSON.parse(stepsJson);
      return Array.isArray(arr) && arr.length > 0 ? arr : undefined;
    } catch {
      return undefined;
    }
  }, [stepsJson]);

  const maxStart = useMemo(() => {
    const list = parsedSteps || DEFAULT_STEPS;
    return Math.max(6, ...list.map((s) => Number(s.start) || 0)) + 2;
  }, [parsedSteps]);

  const durationInFrames = Math.round(maxStart * fps);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId: number;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt >= 1 / fps) {
        last = now;
        setFrame((f) => (f + 1 >= durationInFrames ? 0 : f + 1));
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, durationInFrames]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;700&display=swap"
      />
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Original As-Is Component Demo
            </span>
            <h1 className="text-2xl font-bold tracking-tight">NarratedWheel</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => {
                setFrame(0);
                setIsPlaying(true);
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold cursor-pointer"
            >
              Replay
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live 16:9 Stage */}
          <div className="lg:col-span-8 space-y-3">
            <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative bg-[#F4F6F8] [&_svg]:w-full [&_svg]:h-full">
              <EngineContext.Provider
                value={{
                  frame,
                  fps,
                  width: 1920,
                  height: 1080,
                  durationInFrames,
                  offsetFrame: 0,
                }}
              >
                <NarratedWheel
                  steps={parsedSteps}
                  audioSrc={audioSrc.trim() || undefined}
                />
              </EngineContext.Provider>
            </div>

            {/* Frame Scrubber */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
              <span className="text-xs font-mono text-slate-500 w-16">
                {(frame / fps).toFixed(2)}s
              </span>
              <input
                type="range"
                min={0}
                max={durationInFrames - 1}
                step={1}
                value={Math.min(durationInFrames - 1, frame)}
                onChange={(e) => {
                  setIsPlaying(false);
                  setFrame(Number(e.target.value));
                }}
                className="flex-1 cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-500 w-12 text-right">
                {maxStart}s
              </span>
            </div>
          </div>

          {/* Original Props & Customization Controls */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Props &amp; Options</h2>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                audioSrc (optional URL)
              </label>
              <input
                type="text"
                placeholder="https://..."
                value={audioSrc}
                onChange={(e) => setAudioSrc(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                steps (JSON array: title, text, start)
              </label>
              <textarea
                rows={14}
                value={stepsJson}
                onChange={(e) => setStepsJson(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-mono"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

