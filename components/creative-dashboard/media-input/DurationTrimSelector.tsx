"use client";

import React from "react";
import { RotateCcw, Scissors } from "lucide-react";
import {
  STUDIO_CARD_COMPACT,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";
import { MAX_LONG_UPLOAD_SECONDS, clampSelectedDurationWindow } from "@/lib/media/durationPolicy";

export interface DurationTrimSelectorProps {
  totalDurationSeconds: number;
  maxAllowedSeconds: number;
  startSeconds: number;
  endSeconds: number;
  onChange: (startSeconds: number, endSeconds: number) => void;
  className?: string;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/**
 * Explicit start/end segment selector for Creative Dashboard.
 * Accepts uploads up to 50 minutes (3000s) and lets creators pick any 90s (9:16)
 * or 5-minute (16:9) section, defaulting to the first window if untouched.
 */
export function DurationTrimSelector({
  totalDurationSeconds,
  maxAllowedSeconds,
  startSeconds,
  endSeconds,
  onChange,
  className = "",
}: DurationTrimSelectorProps) {
  if (!totalDurationSeconds || totalDurationSeconds <= maxAllowedSeconds) {
    return null;
  }

  const effectiveTotal = Math.min(totalDurationSeconds, MAX_LONG_UPLOAD_SECONDS);
  const maxStart = Math.max(0, Math.floor(effectiveTotal - 1));
  const clamped = clampSelectedDurationWindow({
    totalDurationSeconds: effectiveTotal,
    maxWindowSeconds: maxAllowedSeconds,
    startSeconds,
    endSeconds,
  });

  const maxEndForCurrentStart = Math.min(effectiveTotal, clamped.startSeconds + maxAllowedSeconds);

  return (
    <div className={`${STUDIO_CARD_COMPACT} border-amber-200 bg-amber-50/40 space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className={STUDIO_SECTION_TITLE}>
            <Scissors size={14} className="text-amber-600" />
            <span>Select {formatSec(maxAllowedSeconds)} Window (Max 50m Upload)</span>
          </h4>
          <p className={STUDIO_SECTION_SUBTITLE}>
            Source is {formatSec(totalDurationSeconds)} long. Only the selected{" "}
            {formatSec(clamped.durationSeconds)} section will be trimmed &amp; transcribed.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-white border border-amber-200 px-2.5 py-1 text-xs font-bold text-amber-800 tabular-nums">
            {formatSec(clamped.startSeconds)} – {formatSec(clamped.endSeconds)}
          </span>
          {clamped.startSeconds > 0 && (
            <button
              type="button"
              onClick={() => onChange(0, Math.min(effectiveTotal, maxAllowedSeconds))}
              className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-amber-50"
              title="Reset to first default window"
            >
              <RotateCcw size={12} />
              <span>First {formatSec(maxAllowedSeconds)}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
            <span>Start Timestamp</span>
            <span className="tabular-nums">{formatSec(clamped.startSeconds)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={maxStart}
            step={1}
            value={clamped.startSeconds}
            onChange={(e) => {
              const next = clampSelectedDurationWindow({
                totalDurationSeconds: effectiveTotal,
                maxWindowSeconds: maxAllowedSeconds,
                startSeconds: Number(e.target.value),
              });
              onChange(next.startSeconds, next.endSeconds);
            }}
            className="w-full accent-orange-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
            <span>End Timestamp (max +{formatSec(maxAllowedSeconds)})</span>
            <span className="tabular-nums">{formatSec(clamped.endSeconds)}</span>
          </div>
          <input
            type="range"
            min={Math.min(effectiveTotal, clamped.startSeconds + 5)}
            max={maxEndForCurrentStart}
            step={1}
            value={clamped.endSeconds}
            onChange={(e) => {
              const next = clampSelectedDurationWindow({
                totalDurationSeconds: effectiveTotal,
                maxWindowSeconds: maxAllowedSeconds,
                startSeconds: clamped.startSeconds,
                endSeconds: Number(e.target.value),
              });
              onChange(next.startSeconds, next.endSeconds);
            }}
            className="w-full accent-orange-500 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}

export default DurationTrimSelector;
