"use client";

import React from "react";
import { Layers, Upload, Sparkles, Ban, CheckCircle2 } from "lucide-react";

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
  if (disableCustomUploads) return "no-uploads";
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
  {
    id: "no-uploads",
    title: "No Custom Uploads",
    description: "Use Itnavideo's assets by default without uploading any custom assets.",
    badge: "Zero Upload",
    icon: Ban,
  },
];

export interface AssetUsageSelectorProps {
  value: AssetUsageMode;
  onChange: (mode: AssetUsageMode) => void;
  title?: string;
  subtitle?: string;
}

export function AssetUsageSelector({
  value,
  onChange,
  title = "Asset Usage Options",
  subtitle = "Choose whether to use Itnavideo's built-in assets, your own uploads, or both.",
}: AssetUsageSelectorProps) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
      <div>
        <h3 className="text-sm font-black text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {ASSET_USAGE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`group text-left rounded-xl border p-3 transition-all cursor-pointer flex items-start gap-3 ${
                isSelected
                  ? "border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/20 shadow-xs"
                  : "border-slate-200 bg-slate-50/50 hover:border-orange-300 hover:bg-white"
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  isSelected
                    ? "bg-orange-600 border-orange-600 text-white"
                    : "bg-white border-slate-200 text-slate-600 group-hover:text-orange-600"
                }`}
              >
                <Icon size={15} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-black truncate ${
                      isSelected ? "text-orange-950" : "text-slate-900"
                    }`}
                  >
                    {opt.title}
                  </span>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      isSelected
                        ? "bg-orange-600 text-white"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {isSelected && <CheckCircle2 size={10} />}
                    {opt.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug mt-1">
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

