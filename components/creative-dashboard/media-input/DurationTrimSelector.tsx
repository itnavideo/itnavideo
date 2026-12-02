"use client";

import React from "react";
import { Scissors } from "lucide-react";
import {
  STUDIO_CARD_COMPACT,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface DurationTrimSelectorProps {
  totalDurationSeconds: number;
  maxAllowedSeconds: number;
  startSeconds: number;
  endSeconds: number;
  onChange: (startSeconds: number, endSeconds: number) => void;
  className?: string;
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/**
 * Explicit segment trim selector when uploaded media exceeds the studio's max window (90s Shorts / 300s Cinema).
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

  const maxStart = Math.max(0, Math.floor(totalDurationSeconds - maxAllowedSeconds));

  return (
    <div className={`${STUDIO_CARD_COMPACT} border-amber-200 bg-amber-50/40 space-y-3 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className={STUDIO_SECTION_TITLE}>
            <Scissors size={14} className="text-amber-600" />
            <span>Select {Math.round(maxAllowedSeconds)}s Segment</span>
          </h4>
          <p className={STUDIO_SECTION_SUBTITLE}>
            Source is {formatSec(totalDurationSeconds)} long. Choose which{" "}
            {formatSec(maxAllowedSeconds)} window to process.
          </p>
        </div>
        <span className="rounded-lg bg-white border border-amber-200 px-2.5 py-1 text-xs font-bold text-amber-800">
          {formatSec(startSeconds)} – {formatSec(endSeconds)}
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={maxStart}
        step={1}
        value={Math.min(startSeconds, maxStart)}
        onChange={(e) => {
          const nextStart = Number(e.target.value);
          const nextEnd = Math.min(totalDurationSeconds, nextStart + maxAllowedSeconds);
          onChange(nextStart, nextEnd);
        }}
        className="w-full accent-orange-500 cursor-pointer"
      />
    </div>
  );
}

export default DurationTrimSelector;

