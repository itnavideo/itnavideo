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
  badge: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    id: "platform",
    title: "Platform Assets Only",
    description: "Use only Itnavideo's built-in assets (images, video clips, etc.).",
    badge: "Built-In",
    icon: Sparkles,
  },
  {
    id: "custom",
    title: "Custom Assets Only",
    description: "Disable Itnavideo assets and use only user-uploaded images and video clips.",
    badge: "Your Media",
    icon: Upload,
  },
  {
    id: "hybrid",
    title: "Hybrid Mode",
    description: "Use both Itnavideo's built-in assets and user-uploaded assets.",
    badge: "Best Mix",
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
    <div ref={containerRef} className="rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-5 shadow-xs space-y-3">
      <div>
        <h3 className="text-sm sm:text-base font-black text-slate-900">{title}</h3>
        <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3" role="radiogroup" aria-label={title}>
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
              className={`asset-usage-card group relative text-left rounded-xl border p-3 sm:p-4 sm:min-h-[104px] transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2 sm:gap-3 touch-manipulation active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                isSelected
                  ? "border-orange-500 bg-orange-50/75 ring-2 ring-orange-500/20 shadow-sm"
                  : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50/60 hover:shadow-md shadow-2xs"
              }`}
            >
              {/* Top row: Icon container + top-right animated checkmark */}
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`asset-usage-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isSelected
                      ? "bg-orange-600 border-orange-600 text-white shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-700 group-hover:border-orange-300 group-hover:text-orange-600"
                  }`}
                >
                  <Icon size={18} />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
                      isSelected
                        ? "bg-orange-100 text-orange-800 border border-orange-200"
                        : "bg-slate-100 border border-slate-200 text-slate-600"
                    }`}
                  >
                    {opt.badge}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all ${
                      isSelected
                        ? "asset-usage-check border-orange-600 bg-orange-600 text-white shadow-xs"
                        : "border-slate-300 bg-white group-hover:border-orange-300"
                    }`}
                  >
                    {isSelected && <Check size={12} strokeWidth={3} />}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="min-w-0">
                <span
                  className={`block text-xs sm:text-sm font-black truncate ${
                    isSelected ? "text-slate-950" : "text-slate-900"
                  }`}
                >
                  {displayTitle}
                </span>
                <p className="text-xs text-slate-600 leading-snug mt-1">
                  {opt.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

