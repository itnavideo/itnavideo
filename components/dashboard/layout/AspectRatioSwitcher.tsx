"use client";

import React from "react";
import Link from "next/link";
import { Monitor, Smartphone, ArrowUpRight } from "lucide-react";
import { STUDIO_CHIP_ACTIVE, STUDIO_CHIP_INACTIVE } from "@/components/dashboard/shared/studioDesignSystem";

export interface AspectRatioSwitcherProps {
  aspectRatio: "16:9" | "9:16";
  onChange?: (ratio: "16:9" | "9:16") => void;
  alternateFormatHref?: string;
  alternateFormatLabel?: string;
  locked?: boolean;
  className?: string;
}

/**
 * Standardized 16:9 Widescreen vs 9:16 Vertical Shorts format selector/indicator.
 */
export function AspectRatioSwitcher({
  aspectRatio,
  onChange,
  alternateFormatHref,
  alternateFormatLabel,
  locked = false,
  className = "",
}: AspectRatioSwitcherProps) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        disabled={locked || !onChange}
        onClick={() => onChange?.("16:9")}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition-all ${
          aspectRatio === "16:9" ? STUDIO_CHIP_ACTIVE : STUDIO_CHIP_INACTIVE
        } ${locked ? "cursor-default" : "cursor-pointer"}`}
      >
        <Monitor size={14} />
        <span>16:9 Widescreen</span>
      </button>

      <button
        type="button"
        disabled={locked || !onChange}
        onClick={() => onChange?.("9:16")}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition-all ${
          aspectRatio === "9:16" ? STUDIO_CHIP_ACTIVE : STUDIO_CHIP_INACTIVE
        } ${locked ? "cursor-default" : "cursor-pointer"}`}
      >
        <Smartphone size={14} />
        <span>9:16 Vertical</span>
      </button>

      {alternateFormatHref && (
        <Link
          href={alternateFormatHref}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-50 transition-all"
        >
          <span>{alternateFormatLabel || "Switch Studio"}</span>
          <ArrowUpRight size={13} />
        </Link>
      )}
    </div>
  );
}

export default AspectRatioSwitcher;

