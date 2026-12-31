"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Check, ChevronDown, ChevronUp, Search, Sparkles, Type, X } from "lucide-react";
import {
  POPULAR_STUDIO_FONTS,
  POPULAR_ACCENT_FONTS,
  checkScriptFontSupport,
  loadGoogleFontStylesheet,
  type StudioFontOption,
} from "@/video-components/fonts/fontCatalog";

export { POPULAR_STUDIO_FONTS, POPULAR_ACCENT_FONTS, type StudioFontOption };

export interface VideoFontPickerProps {
  primaryFont: string;
  onPrimaryFontChange: (fontId: string) => void;
  accentFont: string;
  onAccentFontChange: (fontId: string) => void;
  aspectRatio?: "16:9" | "9:16";
  hidePreview?: boolean;
  transcriptText?: string;
}

const FONT_MOOD_PRESETS = [
  { id: "clean", label: "Clean", desc: "Simple & readable", primary: "Inter", accent: "Caveat" },
  { id: "bold", label: "Bold", desc: "High-impact hooks", primary: "Montserrat", accent: "Caveat" },
  { id: "story", label: "Story", desc: "Documentary & essays", primary: "Lora", accent: "Patrick Hand" },
  { id: "whiteboard", label: "Whiteboard", desc: "Hand-drawn teacher", primary: "Plus Jakarta Sans", accent: "Kalam" },
  { id: "kids", label: "Kids & Fun", desc: "Friendly rounded", primary: "Poppins", accent: "Indie Flower" },
  { id: "corporate", label: "Corporate", desc: "Business & SaaS", primary: "DM Sans", accent: "Architects Daughter" },
  { id: "hinglish", label: "Hindi + English", desc: "Full Devanagari", primary: "Poppins", accent: "Kalam" },
  { id: "tech", label: "Tech / AI", desc: "Modern startups", primary: "Space Grotesk", accent: "Caveat" },
] as const;

/**
 * Shared, studio-agnostic Self-Hosted & Google Fonts Picker.
 */
export function VideoFontPicker({
  primaryFont,
  onPrimaryFontChange,
  accentFont,
  onAccentFontChange,
  aspectRatio = "16:9",
  hidePreview = false,
  transcriptText = "",
}: VideoFontPickerProps) {
  const [fontSearch, setFontSearch] = useState("");
  const [showAllFonts, setShowAllFonts] = useState(false);

  const normalizedQuery = fontSearch.trim().replace(/\s+/g, " ").toLowerCase();
  const hasHindiScript = /[\u0900-\u097F]/.test(transcriptText);
  const scriptCheck = checkScriptFontSupport(transcriptText, primaryFont, accentFont);

  const sortedBaseFonts = hasHindiScript
    ? [...POPULAR_STUDIO_FONTS].sort((a, b) => {
        const aHi = a.scripts?.includes("devanagari") ? 1 : 0;
        const bHi = b.scripts?.includes("devanagari") ? 1 : 0;
        return bHi - aHi;
      })
    : POPULAR_STUDIO_FONTS;

  const filteredFonts = sortedBaseFonts.filter((f) => {
    if (!normalizedQuery) return true;
    return (
      f.name.toLowerCase().includes(normalizedQuery) ||
      f.category.toLowerCase().includes(normalizedQuery) ||
      f.desc.toLowerCase().includes(normalizedQuery)
    );
  });

  const handleAutoPick = () => {
    if (hasHindiScript) {
      onPrimaryFontChange("Poppins");
      onAccentFontChange("Kalam");
    } else {
      onPrimaryFontChange("Plus Jakarta Sans");
      onAccentFontChange("Caveat");
    }
  };

  // Pre-load Google Font stylesheets so every card & live preview renders in its true typeface
  useEffect(() => {
    void loadGoogleFontStylesheet(primaryFont);
    void loadGoogleFontStylesheet(accentFont);
  }, [primaryFont, accentFont]);

  useEffect(() => {
    const fontsToLoad = showAllFonts ? filteredFonts : filteredFonts.slice(0, 6);
    fontsToLoad.forEach((f) => void loadGoogleFontStylesheet(f.id));
    POPULAR_ACCENT_FONTS.forEach((f) => void loadGoogleFontStylesheet(f.id));
  }, [showAllFonts, fontSearch]);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-xs space-y-5">
      {!hidePreview && (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-orange-500/20 shrink-0">
            <Type size={18} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Video Fonts &amp; Accent Style
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              One unified Google Font with automatic weights for headings (800–900) &amp; body (400–600)
            </p>
          </div>
        </div>
        <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 font-mono self-start sm:self-center">
          Google Fonts Library
        </span>
      </div>

      {/* Live Typography Preview (Compact sticky on mobile so font list stays visible) */}
      <div className="sticky top-0 z-10 lg:static rounded-2xl border border-slate-200/90 bg-slate-50/95 backdrop-blur-sm p-3 sm:p-5 text-zinc-900 overflow-hidden shadow-xs">
        <div className="relative z-10 flex flex-col gap-2.5 sm:gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-orange-700 bg-orange-100/90 border border-orange-200 px-2.5 py-0.5 rounded-full">
              {aspectRatio} Live Preview
            </span>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-zinc-700">
              <span className="px-2 py-0.5 rounded bg-white border border-zinc-200 font-semibold">
                {primaryFont}
              </span>
              <span className="px-2 py-0.5 rounded bg-orange-100 border border-orange-200 text-orange-800 font-bold">
                {accentFont}
              </span>
            </div>
          </div>

          <div className="min-h-[115px] sm:min-h-[155px] w-full rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-6 flex flex-col justify-center relative shadow-2xs">
            <div className="max-w-xl space-y-1.5 sm:space-y-2">
              <div className="flex items-center gap-1.5">
                <span
                  style={{ fontFamily: `'${accentFont}', "Caveat", cursive` }}
                  className="text-sm sm:text-lg font-bold text-orange-600 -rotate-2 inline-block"
                >
                  Key stat to watch!
                </span>
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 6 C10 8, 14 12, 16 18" />
                  <path d="M11 16 L16 18 L18 13" />
                </svg>
              </div>
              <h3
                style={{ fontFamily: `'${primaryFont}', sans-serif` }}
                className="text-lg sm:text-2xl font-black text-zinc-900 tracking-tight leading-tight"
              >
                +240% Audience Retention in{" "}
                <span className="relative inline-block text-orange-600">
                  90 Days
                  <svg className="w-full h-2 absolute -bottom-1 left-0 text-orange-500" viewBox="0 0 100 10" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M2 7 Q50 1 98 6" />
                  </svg>
                </span>
              </h3>
              <p
                style={{ fontFamily: `'${primaryFont}', sans-serif` }}
                className="hidden sm:block text-xs sm:text-sm font-medium text-zinc-600 leading-relaxed max-w-lg"
              >
                A single unified font family uses bold weights for headings and clean medium weights for effortless reading pace.
              </p>
            </div>
          </div>
        </div>
      </div>
        </>
      )}

      {/* Presets Row (Auto + 8 Ready-Made Style Pairs) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-slate-800">
            Quick Font Styles
          </span>
          <button
            type="button"
            onClick={handleAutoPick}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1 text-xs font-bold text-orange-700 transition cursor-pointer"
          >
            <Sparkles size={13} />
            <span>Auto Pick for Script</span>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {FONT_MOOD_PRESETS.map((preset) => {
            const isPresetActive = primaryFont === preset.primary && accentFont === preset.accent;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onPrimaryFontChange(preset.primary);
                  onAccentFontChange(preset.accent);
                }}
                className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  isPresetActive
                    ? "border-orange-500 bg-orange-50/70 ring-1 ring-orange-500/30"
                    : "border-slate-200 bg-slate-50/60 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-black text-slate-900">{preset.label}</div>
                <div className="text-[10px] text-slate-500 truncate">
                  {preset.primary} + {preset.accent}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Script Support Warning (Hindi / Arabic compatibility check) */}
      {!scriptCheck.supported && scriptCheck.warning && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-medium min-w-0">
            <AlertTriangle size={15} className="text-amber-600 shrink-0" />
            <span>{scriptCheck.warning}</span>
          </div>
          {scriptCheck.fallbackFont && (
            <button
              type="button"
              onClick={() => {
                if (scriptCheck.fallbackFont === "Kalam") {
                  onAccentFontChange("Kalam");
                } else if (scriptCheck.fallbackFont) {
                  onPrimaryFontChange(scriptCheck.fallbackFont);
                }
              }}
              className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shrink-0 cursor-pointer transition"
            >
              Use {scriptCheck.fallbackFont}
            </button>
          )}
        </div>
      )}

      {/* Section 1: Primary Video Font */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <span className="h-5 w-5 rounded-full bg-orange-600 text-white flex items-center justify-center text-[10px] font-black">
                1
              </span>
              <span>Primary Video Font (Headings &amp; Body)</span>
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              ExtraBold/Black (800–900) for titles and Regular/Medium (400–600) for body &amp; subtitles
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 min-w-[140px] sm:flex-none sm:w-52">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={fontSearch}
                onChange={(e) => setFontSearch(e.target.value)}
                placeholder="Search Google Fonts..."
                className="w-full pl-7 pr-7 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-orange-500"
              />
              {fontSearch && (
                <button
                  type="button"
                  aria-label="Clear font search"
                  onClick={() => setFontSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <span className="text-[11px] font-mono font-bold text-orange-800 bg-white px-2.5 py-1 rounded-lg border border-orange-200 shrink-0">
              {primaryFont}
            </span>
          </div>
        </div>

        {filteredFonts.length === 0 ? (
          <div className="py-8 px-4 rounded-xl border border-dashed border-slate-200 bg-white text-center space-y-2">
            <p className="text-xs font-bold text-slate-700">No fonts match &ldquo;{fontSearch}&rdquo;</p>
            <button
              type="button"
              onClick={() => setFontSearch("")}
              className="px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Reset Search
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(fontSearch.trim() || showAllFonts
            ? filteredFonts
            : filteredFonts.filter((f, idx) => idx < 6 || f.id === primaryFont)
          ).map((f) => {
            const isSelected = primaryFont === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onPrimaryFontChange(f.id)}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between gap-1.5 cursor-pointer ${
                  isSelected
                    ? "border-orange-500 bg-white shadow-sm ring-2 ring-orange-500/20"
                    : "border-slate-200 bg-white/80 hover:border-orange-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700 truncate">{f.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {f.recommended && (
                      <span className="text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Popular
                      </span>
                    )}
                    {isSelected && (
                      <div className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-600 text-white">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </div>
                <span
                  style={{ fontFamily: `'${f.id}', sans-serif` }}
                  className="text-lg font-black text-slate-900 block truncate tracking-tight leading-snug"
                >
                  {f.sample}
                </span>
                <p
                  style={{ fontFamily: `'${f.id}', sans-serif` }}
                  className="text-[11px] text-slate-600 font-medium line-clamp-1 leading-snug"
                >
                  {f.bodySample}
                </p>
                <span className="text-[10px] text-slate-400 font-medium truncate">{f.desc}</span>
              </button>
            );
          })}
        </div>
        )}

        {!fontSearch.trim() && filteredFonts.length > 6 && (
          <button
            type="button"
            onClick={() => setShowAllFonts(!showAllFonts)}
            className="w-full py-2 rounded-xl border border-orange-200/80 bg-white hover:bg-orange-50 text-xs font-bold text-slate-700 transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            {showAllFonts ? (
              <>
                <ChevronUp size={14} />
                <span>Show fewer fonts</span>
              </>
            ) : (
              <>
                <ChevronDown size={14} />
                <span>View all {filteredFonts.length} Google Fonts</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Section 2: Accent / Annotation Font */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <span className="h-5 w-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-black">
                2
              </span>
              <span>Accent / Annotation Font (Handwritten)</span>
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Used for margin callout notes, arrows, and underlined keywords inside video scenes
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold text-orange-800 bg-white px-2.5 py-1 rounded-lg border border-orange-200 self-start sm:self-center">
            {accentFont}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {POPULAR_ACCENT_FONTS.map((f) => {
            const isSelected = accentFont === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onAccentFontChange(f.id)}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between gap-1.5 cursor-pointer ${
                  isSelected
                    ? "border-orange-500 bg-white shadow-sm ring-2 ring-orange-500/20"
                    : "border-slate-200 bg-white/80 hover:border-orange-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700">{f.name}</span>
                  <div className="flex items-center gap-1">
                    {f.recommended && (
                      <span className="text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Popular
                      </span>
                    )}
                    {isSelected && (
                      <div className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-600 text-white">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </div>
                <p
                  style={{ fontFamily: `'${f.id}', "Caveat", cursive` }}
                  className="text-xl text-orange-600 leading-snug"
                >
                  {f.sample}
                </p>
                <span className="text-[10px] text-slate-400 font-medium">{f.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
