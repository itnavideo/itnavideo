"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Layers, Palette, Pipette } from "lucide-react";
import {
  CANVA_PALETTE_SWATCHES,
  CANVAS_TEXTURE_OPTIONS,
  RECOMMENDED_BACKGROUND_PRESETS,
  isVibrantHexColor,
  resolveCanvasDetails,
  type CanvasTexture,
} from "@/remotion/creative-assets/backgrounds/backgroundColors";

export interface VideoBackgroundColorPickerProps {
  /** Active theme ID (e.g. "solid-white") or custom #hex color */
  value: string;
  /** Called whenever user picks a swatch, preset, or valid custom hex */
  onChange: (themeOrHex: string) => void;
  /** Optional canvas texture state */
  texture?: CanvasTexture;
  onTextureChange?: (texture: CanvasTexture) => void;
  /** Preview frame aspect ratio ("16:9" for widescreen studios, "9:16" for shorts) */
  aspectRatio?: "16:9" | "9:16";
  /** Show the 4 texture style buttons (default true when onTextureChange is provided) */
  showTextures?: boolean;
  /** Show the 5 recommended studio backdrop presets (default true) */
  showRecommended?: boolean;
  /** Optional heading override */
  title?: string;
  subtitle?: string;
}

/**
 * Shared, studio-agnostic background color & canvas texture picker
 * backed by Creative Assets (`remotion/creative-assets/backgrounds/backgroundColors.ts`).
 */
export function VideoBackgroundColorPicker({
  value,
  onChange,
  texture = "solid",
  onTextureChange,
  aspectRatio = "16:9",
  showTextures = Boolean(onTextureChange),
  showRecommended = true,
  title = "Background Color & Canvas",
  subtitle = "Choose from Canva standard color swatches, signature creator document backdrops, or enter a custom hex",
}: VideoBackgroundColorPickerProps) {
  const activeCanvas = resolveCanvasDetails(value);
  const [customHexInput, setCustomHexInput] = useState<string>(
    value?.startsWith("#") ? value : activeCanvas.hex
  );
  const [copiedHexFeedback, setCopiedHexFeedback] = useState<boolean>(false);

  useEffect(() => {
    setCustomHexInput(value?.startsWith("#") ? value : activeCanvas.hex);
  }, [value, activeCanvas.hex]);

  const isSwatchSelected = (hex: string) => activeCanvas.hex.toLowerCase() === hex.toLowerCase();
  const isVibrantCanvas = isVibrantHexColor(activeCanvas.hex);

  const handleCustomHexChange = (hexVal: string) => {
    let formatted = hexVal.trim();
    if (!formatted.startsWith("#")) formatted = "#" + formatted;
    setCustomHexInput(formatted);
    if (/^#[0-9A-Fa-f]{6}$/.test(formatted)) {
      onChange(formatted);
    }
  };

  const handleCopyHex = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(activeCanvas.hex);
      setCopiedHexFeedback(true);
      setTimeout(() => setCopiedHexFeedback(false), 2000);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 lg:p-10 shadow-sm space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0 mt-0.5">
            <Palette size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {title}
              </h2>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 font-mono">
                Canva Palette (28 Swatches)
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* LEFT PANEL: Live Canvas Preview, Textures & Custom Hex (Sticky on mobile) */}
        <div className="lg:col-span-5 space-y-3 sm:space-y-4 sticky top-0 z-10 lg:static bg-white/95 backdrop-blur-sm pb-2 lg:pb-0 rounded-xl">
          <div
            className={`${
              aspectRatio === "9:16" ? "aspect-[9/16] max-w-[240px] mx-auto" : "aspect-[16/9] w-full"
            } rounded-xl border-[1.2px] border-orange-500/75 flex items-center justify-center relative overflow-hidden transition-colors duration-200`}
            style={{ backgroundColor: activeCanvas.hex }}
          >
            {texture === "dot-grid" && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage: `radial-gradient(${
                    activeCanvas.isDark ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.14)"
                  } 1px, transparent 1px)`,
                  backgroundSize: "16px 16px",
                }}
              />
            )}
            {texture === "vignette" && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: activeCanvas.isDark
                    ? "radial-gradient(circle at center, transparent 45%, rgba(0,0,0,0.45) 100%)"
                    : "radial-gradient(circle at center, transparent 50%, rgba(15,23,42,0.12) 100%)",
                }}
              />
            )}
            {texture === "paper" && (
              <div
                className="absolute inset-0 pointer-events-none opacity-45"
                style={{
                  backgroundImage: `repeating-linear-gradient(0deg, ${
                    activeCanvas.isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.025)"
                  } 0px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, ${
                    activeCanvas.isDark ? "rgba(255,255,255,0.025)" : "rgba(15,23,42,0.02)"
                  } 0px, transparent 1px, transparent 4px)`,
                }}
              />
            )}
          </div>

          {showTextures && onTextureChange && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900 tracking-tight">
                  Background Texture Style
                </span>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                  4 Styles
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {CANVAS_TEXTURE_OPTIONS.map((tex) => {
                  const isTexActive = texture === tex.id;
                  return (
                    <button
                      key={tex.id}
                      type="button"
                      onClick={() => onTextureChange(tex.id)}
                      className={`group p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        isTexActive
                          ? "border-orange-500 bg-white shadow-sm ring-2 ring-orange-500/20"
                          : "border-slate-200 bg-white/85 hover:bg-white hover:border-orange-300"
                      }`}
                    >
                      <div
                        className="h-10 w-12 rounded-lg shrink-0 relative overflow-hidden border border-black/10"
                        style={{ backgroundColor: activeCanvas.hex }}
                      >
                        {tex.id === "dot-grid" && (
                          <div
                            className="absolute inset-0"
                            style={{
                              backgroundImage: `radial-gradient(${
                                activeCanvas.isDark ? "rgba(255,255,255,0.42)" : "rgba(15,23,42,0.32)"
                              } 1.2px, transparent 1.2px)`,
                              backgroundSize: "7px 7px",
                            }}
                          />
                        )}
                        {tex.id === "vignette" && (
                          <div
                            className="absolute inset-0"
                            style={{
                              background: activeCanvas.isDark
                                ? "radial-gradient(circle at center, rgba(255,255,255,0.14) 20%, rgba(0,0,0,0.65) 100%)"
                                : "radial-gradient(circle at center, transparent 30%, rgba(15,23,42,0.28) 100%)",
                            }}
                          />
                        )}
                        {tex.id === "paper" && (
                          <div
                            className="absolute inset-0"
                            style={{
                              backgroundImage: `repeating-linear-gradient(0deg, ${
                                activeCanvas.isDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.09)"
                              } 0px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, ${
                                activeCanvas.isDark ? "rgba(255,255,255,0.1)" : "rgba(15,23,42,0.08)"
                              } 0px, transparent 1px, transparent 4px)`,
                            }}
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-black text-slate-900 truncate">
                            {tex.label}
                          </span>
                          {isTexActive && (
                            <Check size={12} strokeWidth={3} className="text-orange-600 shrink-0" />
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 block truncate">{tex.hint}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Auto-Contrast Indicator */}
          <div
            className={`text-[11px] leading-snug px-3 py-2.5 rounded-xl border space-y-1.5 ${
              isVibrantCanvas
                ? "bg-amber-50 border-amber-200 text-amber-800 font-semibold"
                : "bg-slate-50 border-slate-200/80 text-slate-600"
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-bold text-slate-800">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-3 w-3 rounded-full border ${
                    activeCanvas.isDark
                      ? "bg-white border-slate-300"
                      : "bg-slate-900 border-slate-700"
                  }`}
                />
                <span>Text Color: {activeCanvas.isDark ? "Crisp White" : "Deep Charcoal"}</span>
              </span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 border border-emerald-200">
                Auto-Contrast
              </span>
            </div>
            <p className="text-[11px] opacity-90">
              AI automatically adapts scene &amp; subject colors to this background so nothing blends in or disappears.
            </p>
          </div>

          {/* Active Color Details & Custom Picker */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full border border-slate-200 shrink-0"
                  style={{ backgroundColor: activeCanvas.hex }}
                />
                <div>
                  <h4 className="text-xs font-black text-slate-900">{activeCanvas.name}</h4>
                  <p className="text-[11px] font-mono font-bold text-slate-500 flex items-center gap-1.5">
                    <span>{activeCanvas.hex}</span>
                    <span>•</span>
                    <span className={activeCanvas.isDark ? "text-slate-700 font-extrabold" : "text-amber-600 font-extrabold"}>
                      {activeCanvas.isDark ? "Dark Canvas" : "Light Canvas"}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyHex}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 transition cursor-pointer flex items-center gap-1.5 shrink-0"
                title="Copy Hex Code"
              >
                <Copy size={12} />
                <span>{copiedHexFeedback ? "Copied!" : "Copy"}</span>
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center gap-2">
              <label className="text-[11px] font-bold text-slate-600 shrink-0 flex items-center gap-1">
                <Pipette size={13} className="text-orange-500" />
                <span>Custom:</span>
              </label>

              <div className="relative flex-1">
                <input
                  type="text"
                  value={customHexInput}
                  onChange={(e) => handleCustomHexChange(e.target.value)}
                  placeholder="#FAF6F2"
                  maxLength={7}
                  className="w-full pl-3 pr-8 py-1.5 rounded-xl border border-slate-200 bg-white font-mono text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500 transition"
                />
                <input
                  type="color"
                  value={activeCanvas.hex.startsWith("#") ? activeCanvas.hex : "#FAF6F2"}
                  onChange={(e) => {
                    setCustomHexInput(e.target.value);
                    onChange(e.target.value);
                  }}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg cursor-pointer border-0 p-0 bg-transparent"
                  title="Open Color Wheel"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Canva 28-Swatch Palette Grid + Recommended Presets */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
              <div>
                <h3 className="text-sm font-black text-slate-900 tracking-tight flex flex-wrap items-center gap-2">
                  <span>Default Colors (Canva Palette)</span>
                  <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    4 Rows × 7 Columns
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Click any swatch below to instantly set your video canvas tone
                </p>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-3.5 md:gap-4 justify-items-center py-2">
              {CANVA_PALETTE_SWATCHES.map((swatch) => {
                const isSelected = isSwatchSelected(swatch.hex);
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => {
                      setCustomHexInput(swatch.hex);
                      onChange(swatch.hex);
                    }}
                    title={`${swatch.name} (${swatch.hex})`}
                    className={`group relative w-8 h-8 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full cursor-pointer transition-all duration-150 flex items-center justify-center active:scale-95 hover:scale-110 ${
                      isSelected
                        ? "ring-4 ring-orange-500 ring-offset-2 scale-105 shadow-md"
                        : "hover:shadow-md"
                    } ${!swatch.isDark ? "border-2 border-slate-300/80 shadow-2xs" : "shadow-xs"}`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {isSelected && (
                      <Check
                        size={20}
                        strokeWidth={3.5}
                        className={swatch.isDark ? "text-white drop-shadow-sm" : "text-slate-900 drop-shadow-sm"}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {showRecommended && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Layers size={14} className="text-orange-500" />
                  <span>Recommended Background</span>
                </h4>
                <span className="text-[10px] font-mono text-slate-400">5 Presets</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {RECOMMENDED_BACKGROUND_PRESETS.map((preset) => {
                  const isSelected = value === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setCustomHexInput(preset.color);
                        onChange(preset.id);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-3 ${
                        isSelected
                          ? "border-orange-500 bg-orange-50/50 shadow-xs ring-1 ring-orange-500"
                          : "border-slate-200 bg-slate-50/60 hover:bg-slate-100"
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-black/10 shrink-0 shadow-2xs flex items-center justify-center"
                        style={{ backgroundColor: preset.color }}
                      >
                        {isSelected && (
                          <Check
                            size={12}
                            strokeWidth={3}
                            className={
                              preset.color === "#09090b" ||
                              preset.color === "#0F172A" ||
                              preset.color === "#0B0F19"
                                ? "text-white"
                                : "text-slate-900"
                            }
                          />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-black text-slate-900 truncate">{preset.name}</p>
                        <p className="text-[10px] font-mono text-slate-500 truncate">{preset.color}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
