"use client";

import React, { useEffect, useRef, useState } from "react";
import type gsap from "gsap";
import {
  CP_PALETTES,
  ComparisonCanvas,
  type ComparisonPaletteKey,
  type ComparisonVariant,
  type ComparisonWinner,
} from "@/video-components/components/Comparison";

const PALETTE_KEYS = Object.keys(CP_PALETTES) as ComparisonPaletteKey[];
const VARIANTS: ComparisonVariant[] = ["auto", 0, 1, 2];
const WINNERS: ComparisonWinner[] = ["right", "left", "none"];

export function ComparisonDevClient() {
  const [left, setLeft] = useState("Traditional Grind");
  const [right, setRight] = useState("Modern System");
  const [leftPointsText, setLeftPointsText] = useState(
    "Manual editing for hours\nInconsistent quality\nBurnout in 90 days"
  );
  const [rightPointsText, setRightPointsText] = useState(
    "Automated in minutes\nConsistent every time\nSustainable growth"
  );
  const [winner, setWinner] = useState<ComparisonWinner>("right");
  const [palette, setPalette] = useState<ComparisonPaletteKey>("blue");
  const [variant, setVariant] = useState<ComparisonVariant>("auto");
  const [seed, setSeed] = useState<number>(7);
  const [durationSec, setDurationSec] = useState<number>(7);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);

  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const tick = () => {
      if (tlRef.current) {
        setCurrentTime(tlRef.current.time());
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleTogglePlay = () => {
    const tl = tlRef.current;
    if (!tl) return;
    if (tl.isActive()) {
      tl.pause();
      setIsPlaying(false);
    } else {
      if (tl.progress() >= 0.999) tl.seek(0);
      tl.play();
      setIsPlaying(true);
    }
  };

  const handleReplay = () => {
    const tl = tlRef.current;
    if (!tl) return;
    tl.restart();
    setIsPlaying(true);
  };

  const handleScrub = (t: number) => {
    const tl = tlRef.current;
    if (!tl) return;
    tl.pause();
    tl.time(t);
    setIsPlaying(false);
    setCurrentTime(t);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Component 5 • Original As-Is Demo
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Comparison (GSAP)</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold cursor-pointer"
            >
              Replay
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live 16:9 Comparison Stage */}
          <div className="lg:col-span-8 space-y-3">
            <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative">
              <ComparisonCanvas
                left={left}
                right={right}
                leftPoints={leftPointsText}
                rightPoints={rightPointsText}
                winner={winner}
                palette={palette}
                variant={variant}
                seed={seed}
                durationSec={durationSec}
                autoPlay
                onTimelineReady={(tl) => {
                  tlRef.current = tl;
                  setIsPlaying(true);
                }}
              />
            </div>

            {/* Frame-exact timeline scrubber: tl.time(t) */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
              <span className="text-xs font-mono text-slate-500 w-16">
                {currentTime.toFixed(2)}s
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(4, durationSec)}
                step={0.01}
                value={Math.min(Math.max(4, durationSec), currentTime)}
                onChange={(e) => handleScrub(parseFloat(e.target.value))}
                className="flex-1 cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-500 w-12 text-right">
                {Math.max(4, durationSec)}s
              </span>
            </div>
          </div>

          {/* Original Props & Customization Controls */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Props &amp; Options</h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">left</label>
                <input
                  type="text"
                  value={left}
                  onChange={(e) => setLeft(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">right</label>
                <input
                  type="text"
                  value={right}
                  onChange={(e) => setRight(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">leftPoints</label>
              <textarea
                rows={3}
                value={leftPointsText}
                onChange={(e) => setLeftPointsText(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">rightPoints</label>
              <textarea
                rows={3}
                value={rightPointsText}
                onChange={(e) => setRightPointsText(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 block">winner</label>
              <div className="flex flex-wrap gap-2">
                {WINNERS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWinner(w)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize cursor-pointer ${
                      winner === w
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 block">palette</label>
              <div className="flex flex-wrap gap-2">
                {PALETTE_KEYS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPalette(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize cursor-pointer ${
                      palette === p
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 block">variant</label>
              <div className="flex flex-wrap gap-2">
                {VARIANTS.map((v) => (
                  <button
                    key={String(v)}
                    type="button"
                    onClick={() => setVariant(v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      variant === v
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    {String(v)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">seed</label>
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">durationSec</label>
                <input
                  type="number"
                  min={4}
                  max={20}
                  value={durationSec}
                  onChange={(e) => setDurationSec(Number(e.target.value) || 7)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

