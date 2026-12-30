"use client";

import React, { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Search, Type, X } from "lucide-react";
import {
  THIRTY_TWO_CAPTION_STYLES,
  GITHUB_REMOTION_CAPTION_STYLES,
  ALL_VIDEO_CAPTION_STYLES,
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from "@/video-components/captions/captionStyles";

export { GITHUB_REMOTION_CAPTION_STYLES, ALL_VIDEO_CAPTION_STYLES };

export type CaptionPosition = "bottom" | "center" | "top";
export type PacingStyle = "clean" | "cinematic" | "documentary" | "dynamic";

export interface VideoCaptionStylePickerProps {
  captionsEnabled: boolean;
  onCaptionsEnabledChange: (enabled: boolean) => void;
  subtitleStyle: string;
  onSubtitleStyleChange: (styleId: string) => void;
  captionPosition: CaptionPosition;
  onCaptionPositionChange: (pos: CaptionPosition) => void;
  pacingStyle?: PacingStyle;
  onPacingStyleChange?: (pacing: PacingStyle) => void;
  aspectRatio?: "16:9" | "9:16";
}

/**
 * Shared, studio-agnostic Video Caption Style, Position & Pacing Picker.
 */
export function VideoCaptionStylePicker({
  captionsEnabled,
  onCaptionsEnabledChange,
  subtitleStyle,
  onSubtitleStyleChange,
  captionPosition,
  onCaptionPositionChange,
  pacingStyle = "cinematic",
  onPacingStyleChange,
  aspectRatio = "16:9",
}: VideoCaptionStylePickerProps) {
  const [captionFilter, setCaptionFilter] = useState("all");
  const [captionSearchQuery, setCaptionSearchQuery] = useState("");
  const [showAllCaptionStyles, setShowAllCaptionStyles] = useState(false);
  const [previewWordStep, setPreviewWordStep] = useState(0);

  useEffect(() => {
    const previewLen = Array.isArray(STYLE_PREVIEW_WORDS) && STYLE_PREVIEW_WORDS.length > 0 ? STYLE_PREVIEW_WORDS.length : 1;
    const id = setInterval(() => {
      setPreviewWordStep((prev) => (prev + 1) % previewLen);
    }, 650);
    return () => clearInterval(id);
  }, []);

  const currentCaptionObj =
    ALL_VIDEO_CAPTION_STYLES.find((t) => t.id === subtitleStyle) || ALL_VIDEO_CAPTION_STYLES[0];

  const filteredCaptionStyles = ALL_VIDEO_CAPTION_STYLES.filter((t) => {
    const matchesCat = captionFilter === "all" || (t.category || "").toLowerCase() === captionFilter;
    const q = captionSearchQuery.trim().toLowerCase();
    const matchesSearch =
      !q || (t.name || "").toLowerCase().includes(q) || (t.desc || "").toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const isDefaultView = captionFilter === "all" && !captionSearchQuery.trim();
  const topCuratedCount = 12;
  const visibleCaptionStyles =
    isDefaultView && !showAllCaptionStyles
      ? filteredCaptionStyles.filter((_, idx) => idx < topCuratedCount || filteredCaptionStyles[idx]?.id === subtitleStyle)
      : filteredCaptionStyles;
  const hasMoreStyles = isDefaultView && filteredCaptionStyles.length > topCuratedCount;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-xs space-y-5">
      {/* Compact Header + ON/OFF Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white shadow-sm shadow-orange-500/20 shrink-0">
            <Type size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Video Captions
            </h2>
            <p className="text-xs text-slate-500 leading-snug">
              Pick how your spoken words animate on screen, or turn captions off.
            </p>
          </div>
        </div>

        <div className="inline-grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onCaptionsEnabledChange(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
              captionsEnabled
                ? "bg-white text-orange-600 shadow-xs ring-1 ring-orange-500/30"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Check size={13} strokeWidth={3} className={captionsEnabled ? "opacity-100" : "opacity-0 w-0"} />
            <span>Captions ON</span>
          </button>
          <button
            type="button"
            onClick={() => onCaptionsEnabledChange(false)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
              !captionsEnabled
                ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-300"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <X size={13} strokeWidth={3} className={!captionsEnabled ? "opacity-100" : "opacity-0 w-0"} />
            <span>Captions OFF</span>
          </button>
        </div>
      </div>

      {!captionsEnabled ? (
        <div className="py-10 px-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center space-y-3 max-w-2xl mx-auto">
          <Type size={26} className="mx-auto text-slate-400" />
          <div className="space-y-1">
            <p className="text-sm font-black text-slate-800">No burned-in captions</p>
            <p className="text-xs text-slate-500">
              Your {aspectRatio} video will be rendered cleanly without on-screen subtitles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCaptionsEnabledChange(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <span>Turn Captions ON</span>
          </button>
        </div>
      ) : (
        <>
          {/* Active Style + Position Bar */}
          <div className="rounded-2xl border border-orange-200/80 bg-orange-50/40 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
              <div
                className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-700/60 flex items-center justify-center sm:min-w-[210px] shrink-0 shadow-sm relative overflow-hidden"
                style={{
                  background: `radial-gradient(circle at 50% 50%, ${currentCaptionObj.color}26 0%, #0F172A 78%)`,
                }}
              >
                {renderPreviewCaptionWords(
                  currentCaptionObj.id,
                  currentCaptionObj.color,
                  currentCaptionObj.fontFamily,
                  previewWordStep
                )}
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-orange-700">
                  Selected Style
                </span>
                <h3 className="text-base font-black text-slate-900 mt-0.5 truncate">
                  {currentCaptionObj.name}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-1">{currentCaptionObj.desc}</p>
              </div>
            </div>

            <div className="space-y-1.5 shrink-0">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                Caption Position
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["bottom", "center", "top"] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => onCaptionPositionChange(pos)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold capitalize transition cursor-pointer ${
                      captionPosition === pos
                        ? "border-orange-500 bg-orange-500 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {["all", "viral", "cinema", "modern", "creative", "minimal"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCaptionFilter(cat)}
                  className={`text-xs font-extrabold uppercase px-3.5 py-1.5 rounded-xl border transition cursor-pointer shrink-0 ${
                    captionFilter === cat
                      ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={captionSearchQuery}
                onChange={(e) => setCaptionSearchQuery(e.target.value)}
                placeholder="Search caption styles..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:outline-none transition"
              />
              {captionSearchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setCaptionSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Caption Styles Grid */}
          {visibleCaptionStyles.length === 0 ? (
            <div className="py-10 px-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center space-y-2.5">
              <p className="text-sm font-bold text-slate-800">No caption styles match your search</p>
              <button
                type="button"
                onClick={() => {
                  setCaptionFilter("all");
                  setCaptionSearchQuery("");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {visibleCaptionStyles.map((theme) => {
              const isSelected = subtitleStyle === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSubtitleStyleChange(theme.id)}
                  className={`group p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? "border-orange-500 bg-orange-50/40 text-slate-900 shadow-md ring-2 ring-orange-500/20"
                      : "border-slate-200/90 bg-white hover:border-orange-300 hover:shadow-sm text-slate-700"
                  }`}
                >
                  <div
                    className="relative w-full rounded-xl px-4 py-5 flex items-center justify-center min-h-[76px] overflow-hidden border border-slate-900/10"
                    style={{
                      background: `radial-gradient(circle at 50% 55%, ${theme.color}30 0%, #1E293B 68%, #0F172A 100%)`,
                    }}
                  >
                    <div
                      className="absolute inset-0 pointer-events-none opacity-15"
                      style={{
                        backgroundImage: "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
                        backgroundSize: "14px 14px",
                      }}
                    />
                    <div className="relative z-10 flex items-center justify-center">
                      {renderPreviewCaptionWords(
                        theme.id,
                        theme.color,
                        theme.fontFamily,
                        isSelected ? previewWordStep : 1
                      )}
                    </div>
                    {isSelected && (
                      <span className="absolute top-2 right-2 h-5 w-5 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-sm ring-2 ring-white/90 z-20">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  <div className="px-0.5 space-y-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: theme.color }}
                      />
                      <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                        {theme.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">{theme.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
          )}

          {hasMoreStyles && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllCaptionStyles(!showAllCaptionStyles)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-black text-slate-700 transition cursor-pointer"
              >
                {showAllCaptionStyles ? (
                  <>
                    <ChevronUp size={14} />
                    <span>Show fewer styles</span>
                  </>
                ) : (
                  <>
                    <ChevronDown size={14} />
                    <span>Show all {filteredCaptionStyles.length} caption styles</span>
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}

      {/* Scene Animation Speed */}
      {onPacingStyleChange && (
        <div className="pt-5 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <label className="text-xs font-black uppercase tracking-wider text-slate-700">
              Scene Animation Speed
            </label>
            <span className="text-[11px] text-slate-400">
              Controls how fast captions and visuals transition
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: "clean" as const, label: "Clean (Calm)", desc: "Gentle, relaxed pacing" },
              { id: "cinematic" as const, label: "Balanced", desc: "Smooth storytelling flow" },
              { id: "documentary" as const, label: "Documentary", desc: "Editorial Vox style" },
              { id: "dynamic" as const, label: "Fast & Dynamic", desc: "Punchy, high-energy cuts" },
            ].map((pace) => (
              <button
                key={pace.id}
                type="button"
                onClick={() => onPacingStyleChange(pace.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  pacingStyle === pace.id
                    ? "border-orange-500 bg-orange-50 text-orange-700 ring-1 ring-orange-500/30"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-black">{pace.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{pace.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
