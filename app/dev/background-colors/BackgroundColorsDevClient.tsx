"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  VideoBackgroundColorPicker,
  type SupportedAspectRatio,
} from "@/components/studio/VideoBackgroundColorPicker";
import { CREATOR_STYLE_BUNDLES } from "@/video-components/16x9/catalogs/facelessVideoCatalog";

const ASPECT_RATIOS: { id: SupportedAspectRatio; label: string }[] = [
  { id: "16:9", label: "16:9 Landscape" },
  { id: "9:16", label: "9:16 Vertical" },
  { id: "1:1", label: "1:1 Square" },
  { id: "4:5", label: "4:5 Portrait" },
  { id: "4:3", label: "4:3 Classic" },
];

export function BackgroundColorsDevClient() {
  const [selectedColor, setSelectedColor] = useState<string>("#FAF6F2");
  const [aspectRatio, setAspectRatio] = useState<SupportedAspectRatio>("16:9");
  const [selectedKitId, setSelectedKitId] = useState<string>("ali-abdaal");

  const activeKit = CREATOR_STYLE_BUNDLES.find((k) => k.id === selectedKitId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-orange-600 mb-1">
              Internal Developer Preview
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Video Background Colors
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Inspect every solid color, gradient, custom color, and Creator Kit recommendation across all video aspect ratios.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/video-components"
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Video Components
            </Link>
            <Link
              href="/dashboard"
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Dashboard
            </Link>
          </div>
        </div>

        {/* Controls: Video Format & Creator Kit (never auto-overrides selectedColor) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 mr-1">
              Video Format:
            </span>
            {ASPECT_RATIOS.map((ratio) => {
              const active = aspectRatio === ratio.id;
              return (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => setAspectRatio(ratio.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {ratio.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 mr-1">
              Creator Kit:
            </span>
            <button
              type="button"
              onClick={() => setSelectedKitId("")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                !selectedKitId
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
              }`}
            >
              None
            </button>
            {CREATOR_STYLE_BUNDLES.map((kit) => {
              const active = selectedKitId === kit.id;
              return (
                <button
                  key={kit.id}
                  type="button"
                  onClick={() => setSelectedKitId(kit.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? "bg-orange-600 text-white border-orange-600"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {kit.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Shared Picker & Pure Format Preview */}
        <VideoBackgroundColorPicker
          value={selectedColor}
          onChange={setSelectedColor}
          aspectRatio={aspectRatio}
          recommendedColors={activeKit?.recommendedBackgrounds}
          recommendedLabel={
            activeKit ? `${activeKit.name} — Recommended` : undefined
          }
          title="Background Color Inspector"
          subtitle="Click any circular swatch or pick a custom color to preview it in the selected aspect ratio"
        />
      </div>
    </div>
  );
}
