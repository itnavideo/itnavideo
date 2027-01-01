"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { Layers, Upload, Sparkles, Check } from "lucide-react";

export type AssetUsageMode = "platform" | "custom" | "hybrid" | "no-uploads";

export function toBackendAssetMode(mode: AssetUsageMode): "library" | "upload" | "mix" {
  if (mode === "custom") return "upload";
  if (mode === "hybrid") return "mix";
  return "library";
}

export function fromBackendAssetMode(
  mode?: string | null,
  disableCustomUploads?: boolean
): AssetUsageMode {
  if (disableCustomUploads) return "platform";
  if (mode === "upload") return "custom";
  if (mode === "mix") return "hybrid";
  return "platform";
}

export function allowsCustomUploads(mode: AssetUsageMode): boolean {
  return mode === "custom" || mode === "hybrid";
}

const ASSET_USAGE_OPTIONS: Array<{
  id: AssetUsageMode;
  title: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    id: "platform",
    title: "Itnavideo library",
    description: "Built-in images and video clips.",
    icon: Sparkles,
  },
  {
    id: "custom",
    title: "My uploads",
    description: "Only your own images and clips.",
    icon: Upload,
  },
  {
    id: "hybrid",
    title: "Mix both",
    description: "Blend your uploads with our library.",
    icon: Layers,
  },
];

export interface AssetUsageSelectorProps {
  value: AssetUsageMode;
  onChange: (mode: AssetUsageMode) => void;
  title?: string;
  subtitle?: string;
  optionLabels?: {
    platform?: string;
    custom?: string;
    hybrid?: string;
  };
}

export function AssetUsageSelector({
  value,
  onChange,
  title = "Asset Usage Options",
  subtitle = "Choose whether to use Itnavideo's built-in assets, your own uploads, or both.",
  optionLabels,
}: AssetUsageSelectorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const ctx = gsap.context(() => {
      const cards = root.querySelectorAll(".asset-usage-card");
      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.24, stagger: 0.04, ease: "power2.out", clearProps: "transform,opacity" }
        );
      }
    }, root);
    return () => ctx.revert();
  }, []);

  const activeValue: AssetUsageMode = value === "no-uploads" ? "platform" : value;

  const handleSelect = (mode: AssetUsageMode, el: HTMLButtonElement) => {
    onChange(mode);
    if (typeof window !== "undefined" && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const checkEl = el.querySelector(".asset-usage-check");
      if (checkEl) {
        gsap.fromTo(
          checkEl,
          { scale: 0.75, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.18, ease: "power2.out", clearProps: "transform,opacity" }
        );
      }
    }
  };

  return (
    <div ref={containerRef} className="rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-xs space-y-2.5">
      <div>
        <h3 className="text-sm font-black text-slate-900">{title}</h3>
        <p className="text-[11px] sm:text-xs text-slate-500">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5" role="radiogroup" aria-label={title}>
        {ASSET_USAGE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = activeValue === opt.id;
          const displayTitle =
            opt.id === "platform" && optionLabels?.platform
              ? optionLabels.platform
              : opt.id === "custom" && optionLabels?.custom
                ? optionLabels.custom
                : opt.id === "hybrid" && optionLabels?.hybrid
                  ? optionLabels.hybrid
                  : opt.title;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={(e) => handleSelect(opt.id, e.currentTarget)}
              className={`asset-usage-card group relative text-left rounded-xl border px-3 py-2.5 sm:p-3 transition-all duration-200 cursor-pointer flex flex-row sm:flex-col items-center sm:items-stretch justify-between gap-3 sm:gap-2 touch-manipulation active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                isSelected
                  ? "border-orange-500 bg-orange-50/75 ring-2 ring-orange-500/20 shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60 shadow-2xs"
              }`}
            >
              <div className="flex items-center sm:justify-between gap-2.5 min-w-0 flex-1 sm:flex-initial">
                <div
                  className={`asset-usage-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    isSelected
                      ? "bg-orange-600 border-orange-600 text-white shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-700 group-hover:border-orange-300 group-hover:text-orange-600"
                  }`}
                >
                  <Icon size={15} />
                </div>

                <div className="min-w-0 sm:hidden">
                  <span className="block text-xs font-bold text-slate-900 truncate">
                    {displayTitle}
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className={`hidden sm:flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all ${
                    isSelected
                      ? "asset-usage-check border-orange-600 bg-orange-600 text-white shadow-xs"
                      : "border-slate-300 bg-white group-hover:border-orange-300"
                  }`}
                >
                  {isSelected && <Check size={10} strokeWidth={3} />}
                </span>
              </div>

              <div className="hidden sm:block min-w-0">
                <span className="block text-xs font-black text-slate-900 truncate">
                  {displayTitle}
                </span>
                <p className="text-[11px] text-slate-600 leading-snug mt-0.5 line-clamp-1">
                  {opt.description}
                </p>
              </div>

              <span
                aria-hidden="true"
                className={`sm:hidden flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all ${
                  isSelected
                    ? "asset-usage-check border-orange-600 bg-orange-600 text-white"
                    : "border-slate-300 bg-white"
                }`}
              >
                {isSelected && <Check size={10} strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

