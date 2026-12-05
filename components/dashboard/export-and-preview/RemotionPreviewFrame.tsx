"use client";

import React, { useState } from "react";
import { Eye } from "lucide-react";
import { STUDIO_CHIP_ACTIVE, STUDIO_CHIP_INACTIVE } from "@/components/dashboard/shared/studioDesignSystem";

export interface RemotionPreviewFrameProps {
  aspectRatio: "16:9" | "9:16";
  showSafeZoneToggle?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Aspect-ratio-aware preview container (16:9 widescreen or 9:16 vertical)
 * with optional TikTok / Reels / Shorts safe-zone guide overlay.
 */
export function RemotionPreviewFrame({
  aspectRatio,
  showSafeZoneToggle = false,
  children,
  className = "",
}: RemotionPreviewFrameProps) {
  const [showSafeZone, setShowSafeZone] = useState(false);

  return (
    <div className={`space-y-2.5 ${className}`}>
      {showSafeZoneToggle && aspectRatio === "9:16" && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowSafeZone((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-all cursor-pointer ${
              showSafeZone ? STUDIO_CHIP_ACTIVE : STUDIO_CHIP_INACTIVE
            }`}
          >
            <Eye size={13} />
            <span>{showSafeZone ? "Hide Shorts Safe Zone" : "Show Shorts Safe Zone"}</span>
          </button>
        </div>
      )}

      <div
        className={`relative mx-auto overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm ${
          aspectRatio === "9:16" ? "max-w-[340px] aspect-[9/16]" : "w-full aspect-video"
        }`}
      >
        {children}

        {showSafeZone && aspectRatio === "9:16" && (
          <div className="pointer-events-none absolute inset-0 border-[14px] border-rose-500/20">
            <div className="absolute right-2 bottom-20 flex flex-col gap-2 opacity-60">
              <div className="h-7 w-7 rounded-full bg-white/40" />
              <div className="h-7 w-7 rounded-full bg-white/40" />
              <div className="h-7 w-7 rounded-full bg-white/40" />
            </div>
            <div className="absolute left-3 right-12 bottom-5 h-10 rounded-lg bg-white/20" />
          </div>
        )}
      </div>
    </div>
  );
}

export default RemotionPreviewFrame;

