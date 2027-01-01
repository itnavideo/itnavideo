"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Palette, Plus } from "lucide-react";
import {
  CANVA_PALETTE_SWATCHES,
  CURATED_GRADIENT_PRESETS,
  resolveCanvasDetails,
  type CanvasTexture,
} from "@/video-components/backgrounds/backgroundColors";

export type SupportedAspectRatio = "16:9" | "9:16" | "1:1" | "4:5" | "4:3";

export interface RecommendedColorOption {
  value: string;
  name: string;
  preview?: string;
  isDark?: boolean;
}

export interface VideoBackgroundColorPickerProps {
  /** Active theme ID (e.g. "solid-cream", "grad-obsidian") or custom #hex color */
  value: string;
  /** Called whenever user picks a swatch, gradient, or valid custom hex */
  onChange: (themeOrHex: string) => void;
  /** Optional canvas texture state (kept for studio compatibility) */
  texture?: CanvasTexture;
  onTextureChange?: (texture: CanvasTexture) => void;
  /** Preview frame aspect ratio */
  aspectRatio?: SupportedAspectRatio;
  /** Optional Creator Kit recommended background colors (suggestions only, never forced) */
  recommendedColors?: RecommendedColorOption[];
  /** Label for the recommended colors row (e.g. "Ali Abdaal Recommended") */
  recommendedLabel?: string;
  /** Legacy optional flags kept for backwards compatibility */
  showTextures?: boolean;
  showRecommended?: boolean;
  /** Optional heading override */
  title?: string;
  subtitle?: string;
}

const ASPECT_RATIO_CLASSES: Record<SupportedAspectRatio, string> = {
  "16:9": "aspect-video w-full max-w-[460px]",
  "9:16": "aspect-[9/16] w-[200px] sm:w-[220px]",
  "1:1": "aspect-square w-[260px] sm:w-[280px]",
  "4:5": "aspect-[4/5] w-[230px] sm:w-[250px]",
  "4:3": "aspect-[4/3] w-full max-w-[360px]",
};

/**
 * Shared Canva-style circular background color picker + pure aspect-ratio preview.
 * Reused across creator studios and the internal developer preview.
 */
export function VideoBackgroundColorPicker({
  value,
  onChange,
  aspectRatio = "16:9",
  recommendedColors,
  recommendedLabel = "Recommended for this Creator Kit",
  title = "Background Color",
  subtitle = "Select a solid color, gradient, or custom brand color",
}: VideoBackgroundColorPickerProps) {
  const activeCanvas = resolveCanvasDetails(value);
  const [customHexInput, setCustomHexInput] = useState<string>(
    value?.startsWith("#") ? value.toUpperCase() : activeCanvas.hex.toUpperCase()
  );
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCustomHexInput(
      value?.startsWith("#") ? value.toUpperCase() : activeCanvas.hex.toUpperCase()
    );
  }, [value, activeCanvas.hex]);

  const isSolidSelected = (id: string, hex: string) =>
    !activeCanvas.isGradient &&
    (value === id || activeCanvas.hex.toLowerCase() === hex.toLowerCase());

  const isGradientSelected = (id: string) =>
    value?.toLowerCase() === id.toLowerCase();

  const isCustomSelected =
    value?.startsWith("#") &&
    !CANVA_PALETTE_SWATCHES.some(
      (s) => s.hex.toLowerCase() === value.toLowerCase()
    );

  const handleCustomHexChange = (raw: string) => {
    let formatted = raw.trim().toUpperCase();
    if (formatted && !formatted.startsWith("#")) {
      formatted = "#" + formatted;
    }
    setCustomHexInput(formatted);
    if (/^#[0-9A-F]{6}$/.test(formatted)) {
      onChange(formatted);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-6">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-950 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Palette size={18} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-snug">
              {title}
            </h2>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50/90 text-xs font-medium text-slate-700 shadow-2xs">
          <span
            className="w-3.5 h-3.5 rounded-full border border-slate-300/90 shrink-0"
            style={{ background: activeCanvas.cssBackground }}
          />
          <span className="font-semibold text-slate-900">{activeCanvas.name}</span>
          <span className="text-slate-300">•</span>
          <span className="font-mono text-[11px] text-slate-500">
            {activeCanvas.hex.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Main Content: Left = Circular Swatch Selector | Right = Pure Aspect-Ratio Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Canva-Style Circular Swatches */}
        <div className="lg:col-span-6 space-y-5">
          {/* Optional Creator Kit Recommendations */}
          {recommendedColors && recommendedColors.length > 0 && (
            <div className="space-y-2.5 pb-4 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  {recommendedLabel}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                  Optional
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {recommendedColors.map((rec) => {
                  const details = resolveCanvasDetails(rec.value);
                  const bgStyle = rec.preview || details.cssBackground;
                  const isDark = rec.isDark ?? details.isDark;
                  const selected =
                    value?.toLowerCase() === rec.value.toLowerCase() ||
                    (!activeCanvas.isGradient &&
                      activeCanvas.hex.toLowerCase() === details.hex.toLowerCase());
                  return (
                    <button
                      key={rec.value}
                      type="button"
                      onClick={() => onChange(rec.value)}
                      title={`${rec.name} (Recommended)`}
                      aria-label={`${rec.name} (Recommended)`}
                      aria-pressed={selected}
                      className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center hover:scale-110 active:scale-95 ${
                        selected
                          ? "ring-2 ring-orange-600 ring-offset-2 scale-105 shadow-sm"
                          : !isDark
                          ? "border border-slate-300 hover:border-slate-400"
                          : "border border-black/10"
                      }`}
                      style={{ background: bgStyle }}
                    >
                      {selected && (
                        <Check
                          size={15}
                          strokeWidth={3}
                          className={isDark ? "text-white drop-shadow-xs" : "text-slate-900"}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Default Solid Colours */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Default solid colours
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {CANVA_PALETTE_SWATCHES.length}
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-7 gap-2.5 justify-items-start">
              {CANVA_PALETTE_SWATCHES.map((swatch) => {
                const selected = isSolidSelected(swatch.id, swatch.hex);
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => onChange(swatch.hex)}
                    title={`${swatch.name} (${swatch.hex})`}
                    aria-label={swatch.name}
                    aria-pressed={selected}
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center hover:scale-110 active:scale-95 ${
                      selected
                        ? "ring-2 ring-orange-600 ring-offset-2 scale-105 shadow-sm"
                        : !swatch.isDark
                        ? "border border-slate-300 hover:border-slate-400"
                        : "border border-black/10"
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {selected && (
                      <Check
                        size={15}
                        strokeWidth={3}
                        className={swatch.isDark ? "text-white drop-shadow-xs" : "text-slate-900"}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Default Gradient Colours */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Default gradient colours
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {CURATED_GRADIENT_PRESETS.length}
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-7 gap-2.5 justify-items-start">
              {CURATED_GRADIENT_PRESETS.map((grad) => {
                const selected = isGradientSelected(grad.id);
                return (
                  <button
                    key={grad.id}
                    type="button"
                    onClick={() => onChange(grad.id)}
                    title={grad.name}
                    aria-label={grad.name}
                    aria-pressed={selected}
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center hover:scale-110 active:scale-95 ${
                      selected
                        ? "ring-2 ring-orange-600 ring-offset-2 scale-105 shadow-sm"
                        : !grad.isDark
                        ? "border border-slate-300 hover:border-slate-400"
                        : "border border-black/10"
                    }`}
                    style={{ background: grad.cssBackground }}
                  >
                    {selected && (
                      <Check
                        size={15}
                        strokeWidth={3}
                        className={grad.isDark ? "text-white drop-shadow-xs" : "text-slate-900"}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Color Picker */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <span className="text-xs font-semibold text-slate-800 block">
              Custom color
            </span>
            <div className="flex items-center gap-3">
              {/* Rainbow Circle Trigger */}
              <button
                type="button"
                onClick={() => colorInputRef.current?.click()}
                title="Pick custom color"
                aria-label="Pick custom color"
                className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full cursor-pointer flex items-center justify-center transition-all hover:scale-110 active:scale-95 shrink-0 ${
                  isCustomSelected ? "ring-2 ring-orange-600 ring-offset-2 shadow-sm" : ""
                }`}
                style={{
                  background:
                    "conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)",
                }}
              >
                <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-xs">
                  <Plus size={13} strokeWidth={2.5} className="text-slate-900" />
                </span>
              </button>

              <input
                ref={colorInputRef}
                type="color"
                value={activeCanvas.hex.startsWith("#") ? activeCanvas.hex : "#FAF6F2"}
                onChange={(e) => {
                  const hex = e.target.value.toUpperCase();
                  setCustomHexInput(hex);
                  onChange(hex);
                }}
                className="sr-only"
                aria-hidden="true"
                tabIndex={-1}
              />

              <div className="flex items-center gap-2 flex-1 max-w-[210px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 focus-within:border-slate-900 focus-within:bg-white transition">
                <span
                  className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                  style={{ background: activeCanvas.cssBackground }}
                />
                <input
                  type="text"
                  value={customHexInput}
                  onChange={(e) => handleCustomHexChange(e.target.value)}
                  placeholder="#FAF6F2"
                  maxLength={7}
                  aria-label="Custom hex color"
                  className="w-full bg-transparent font-mono text-xs font-semibold text-slate-900 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Format-Specific Pure Color Preview (ONLY background color, zero text/icons/graphics) */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5 sm:p-6 min-h-[280px]">
          <div
            aria-label={`${aspectRatio} background color preview`}
            className={`${ASPECT_RATIO_CLASSES[aspectRatio]} rounded-xl border border-slate-300/80 shadow-sm transition-all duration-200`}
            style={{ background: activeCanvas.cssBackground }}
          />
          <span className="mt-3 text-[11px] font-mono font-medium text-slate-500">
            {aspectRatio} Format Preview
          </span>
        </div>
      </div>
    </div>
  );
}
