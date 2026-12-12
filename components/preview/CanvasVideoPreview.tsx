"use client";

/**
 * Pure HTML5 <canvas> + <audio> Video Preview Player
 *
 * Replaces @remotion/player overhead for fast, lightweight browser previews
 * of scene cards, 60-30-10 palettes, transitions, and synced audio.
 */

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import {
  drawCanvasAnimatedMapRoute,
  drawCanvasCleanLowerThird,
  drawCanvasDynamicChart,
  drawCanvasNumberCounter,
  type CanvasPalette,
} from "@/components/preview/CinematicCanvasGraphics";
import { LottieMotionOverlay } from "@/components/preview/LottieMotionOverlay";

export type CanvasGraphicMode =
  | "editorial"
  | "stat_counter"
  | "map_route"
  | "lower_third"
  | "dynamic_chart";

export interface CanvasPreviewScene {
  sceneNumber: number;
  heading: string;
  supportingText?: string;
  startSec: number;
  durationSec: number;
  imageUrl?: string;
  graphicMode?: CanvasGraphicMode;
  statNumber?: number;
  statPrefix?: string;
  statSuffix?: string;
  chartValues?: number[];
  originLabel?: string;
  destinationLabel?: string;
}

export interface CanvasVideoPreviewProps {
  scenes: CanvasPreviewScene[];
  audioUrl?: string;
  lottiePath?: string;
  bgHex?: string;
  surfaceHex?: string;
  textHex?: string;
  accentHex?: string;
  aspectRatio?: "16:9" | "9:16";
}

export function CanvasVideoPreview({
  scenes,
  audioUrl,
  lottiePath,
  bgHex = "#0F172A",
  surfaceHex = "#1E293B",
  textHex = "#F8FAFC",
  accentHex = "#EA580C",
  aspectRatio = "16:9",
}: CanvasVideoPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);

  const totalDurationSec = scenes.reduce((acc, s) => acc + Math.max(1, s.durationSec), 0) || 10;
  const width = aspectRatio === "9:16" ? 540 : 960;
  const height = aspectRatio === "9:16" ? 960 : 540;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const activeScene =
      scenes.find((s) => currentTimeSec >= s.startSec && currentTimeSec < s.startSec + s.durationSec) ||
      scenes[0];

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, width, height);

    // Subtle 10% accent progress bar at top
    const pct = Math.min(1, Math.max(0, currentTimeSec / totalDurationSec));
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, width * pct, 6);

    if (activeScene) {
      const sceneProgress = Math.max(
        0,
        Math.min(1, (currentTimeSec - activeScene.startSec) / Math.max(0.5, activeScene.durationSec))
      );
      const palette: CanvasPalette = { bgHex, surfaceHex, textHex, accentHex };
      const mode = activeScene.graphicMode || "editorial";

      if (mode === "stat_counter") {
        drawCanvasNumberCounter(ctx, width, height, sceneProgress, palette, {
          targetNumber: activeScene.statNumber ?? 24813,
          prefix: activeScene.statPrefix,
          suffix: activeScene.statSuffix,
          label: activeScene.heading,
        });
      } else if (mode === "map_route") {
        drawCanvasAnimatedMapRoute(ctx, width, height, sceneProgress, palette, {
          originLabel: activeScene.originLabel || "Origin",
          destinationLabel: activeScene.destinationLabel || activeScene.heading,
        });
      } else if (mode === "dynamic_chart") {
        drawCanvasDynamicChart(ctx, width, height, sceneProgress, palette, {
          values: activeScene.chartValues || [18, 34, 29, 58, 76, 94],
          label: activeScene.heading,
        });
      } else if (mode === "lower_third") {
        drawCanvasCleanLowerThird(ctx, width, height, sceneProgress, palette, {
          title: activeScene.heading,
          subtitle: activeScene.supportingText,
        });
      } else {
        ctx.fillStyle = accentHex;
        ctx.font = "bold 18px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`SCENE ${activeScene.sceneNumber}`, width / 2, height * 0.36);

        ctx.fillStyle = textHex;
        ctx.font = "800 38px Inter, sans-serif";
        ctx.fillText(activeScene.heading.slice(0, 42), width / 2, height * 0.48);

        if (activeScene.supportingText) {
          ctx.globalAlpha = 0.78;
          ctx.font = "500 20px Inter, sans-serif";
          ctx.fillText(activeScene.supportingText.slice(0, 68), width / 2, height * 0.58);
          ctx.globalAlpha = 1;
        }
      }
    }
  }, [scenes, currentTimeSec, totalDurationSec, bgHex, surfaceHex, textHex, accentHex, width, height]);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentTimeSec((prev) => {
        const next = prev + dt;
        if (next >= totalDurationSec) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDurationSec]);

  const togglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (audioRef.current) {
      if (next) {
        audioRef.current.currentTime = currentTimeSec;
        audioRef.current.play().catch(() => undefined);
      } else {
        audioRef.current.pause();
      }
    }
  };

  const resetPreview = () => {
    setIsPlaying(false);
    setCurrentTimeSec(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 shadow-sm">
        <canvas ref={canvasRef} width={width} height={height} className="w-full h-auto block" />
        {lottiePath && <LottieMotionOverlay path={lottiePath} className="absolute inset-0" />}
        {audioUrl && <audio ref={audioRef} src={audioUrl} preload="metadata" />}
      </div>
      <div className="flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold cursor-pointer"
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>{isPlaying ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            onClick={resetPreview}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
            title="Restart preview"
          >
            <RotateCcw size={13} />
          </button>
        </div>
        <span className="font-mono font-bold">
          {currentTimeSec.toFixed(1)}s / {totalDurationSec.toFixed(1)}s
        </span>
      </div>
    </div>
  );
}

