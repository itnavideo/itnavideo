"use client";

import React, { useState } from "react";
import { Check, ChevronDown, ChevronUp, Search, Type } from "lucide-react";

export interface StudioFontOption {
  id: string;
  name: string;
  sample: string;
  bodySample: string;
  category: string;
  desc: string;
  recommended?: boolean;
}

export const POPULAR_STUDIO_FONTS: StudioFontOption[] = [
  { id: "Montserrat", name: "Montserrat", sample: "YOUTUBE IMPACT", bodySample: "Bold geometric headings paired with crisp supporting copy.", category: "Geometric Sans", desc: "YouTube, Creators & SaaS", recommended: true },
  { id: "Inter", name: "Inter", sample: "Clarity & Focus", bodySample: "Clean UI legibility across titles, cards, and subtitles.", category: "Clean UI Sans", desc: "Tech, Explainers & Neutral", recommended: true },
  { id: "Plus Jakarta Sans", name: "Plus Jakarta Sans", sample: "Modern Thinking", bodySample: "Every breakthrough starts with a quiet insight.", category: "Modern Sans", desc: "Business & Global Content", recommended: true },
  { id: "Poppins", name: "Poppins", sample: "Smart Strategy", bodySample: "Rounded contemporary rhythm that feels inviting.", category: "Rounded Sans", desc: "Education & Lifestyle", recommended: true },
  { id: "DM Sans", name: "DM Sans", sample: "CRISP & MINIMAL", bodySample: "Friendly geometric letters engineered for widescreen.", category: "Geometric", desc: "Minimal & Crisp", recommended: true },
  { id: "Lora", name: "Lora", sample: "Mastery & Vision", bodySample: "Refined editorial storytelling from hook to takeaway.", category: "Editorial Serif", desc: "Documentary, Essays & Vox", recommended: true },
  { id: "Space Grotesk", name: "Space Grotesk", sample: "Future of AI", bodySample: "Sharp technical personality for AI and coding videos.", category: "Tech Display", desc: "AI, Coding & Startups" },
  { id: "Outfit", name: "Outfit", sample: "Clean Growth", bodySample: "Sleek modern proportions built for SaaS explainers.", category: "Geometric", desc: "Sleek SaaS & Startups" },
  { id: "Playfair Display", name: "Playfair Display", sample: "Timeless Luxury", bodySample: "High-contrast authority for finance and mindset.", category: "Luxury Serif", desc: "Finance, Mindset & Luxury" },
  { id: "Merriweather", name: "Merriweather", sample: "Deep Research", bodySample: "Thoughtful, pleasant reading pace for book summaries.", category: "Classic Serif", desc: "History, Books & Research" },
  { id: "Nunito", name: "Nunito", sample: "Warm & Natural", bodySample: "Balanced human warmth that makes narration effortless.", category: "Warm Sans", desc: "Friendly & Courses" },
  { id: "Raleway", name: "Raleway", sample: "MINIMAL DESIGN", bodySample: "Elegant light-to-black weight range for lifestyle.", category: "Elegant Sans", desc: "Minimalist & Lifestyle" },
  { id: "Work Sans", name: "Work Sans", sample: "Editorial Focus", bodySample: "Optimized for crisp on-screen headings and paragraphs.", category: "Editorial Sans", desc: "Modern Article Look" },
  { id: "Manrope", name: "Manrope", sample: "Fintech Clarity", bodySample: "Precision geometry built for data and dashboards.", category: "Precision", desc: "Fintech & Data Clarity" },
  { id: "Bricolage Grotesque", name: "Bricolage Grotesque", sample: "Creator Studio", bodySample: "Expressive modern storytelling with bold character.", category: "Expressive", desc: "Trendy Storytelling" },
  { id: "Rubik", name: "Rubik", sample: "Learn Faster", bodySample: "Soft, approachable geometry for tech and education.", category: "Soft Bold", desc: "Tech & Education" },
  { id: "Source Sans 3", name: "Source Sans 3", sample: "Long-Form Flow", bodySample: "Effortless long-form readability without fatigue.", category: "Doc Sans", desc: "Long-Form Explanations" },
  { id: "Lato", name: "Lato", sample: "Business Ready", bodySample: "Balanced warmth and professionalism in every line.", category: "Balanced", desc: "Business & Explainers" },
  { id: "Roboto", name: "Roboto", sample: "Universal Clarity", bodySample: "Trusted clarity across mobile and widescreen.", category: "Standard Sans", desc: "Classic YouTube Clarity" },
  { id: "Open Sans", name: "Open Sans", sample: "Clear Lessons", bodySample: "Comfortable reading pace for educational videos.", category: "Humanist", desc: "Educational Copy" },
];

export const POPULAR_ACCENT_FONTS: StudioFontOption[] = [
  { id: "Caveat", name: "Caveat", sample: "Key insight right here!", bodySample: "", category: "Handwritten", desc: "Natural Marker Callouts", recommended: true },
  { id: "Patrick Hand", name: "Patrick Hand", sample: "Remember this step", bodySample: "", category: "Clean Script", desc: "Neat Whiteboard Notes", recommended: true },
  { id: "Kalam", name: "Kalam", sample: "Why this matters ->", bodySample: "", category: "Pen Note", desc: "Bold Expressive Ink", recommended: true },
  { id: "Shadows Into Light", name: "Shadows Into Light", sample: "Quick takeaway!", bodySample: "", category: "Marker", desc: "Friendly Margin Notes" },
  { id: "Architects Daughter", name: "Architects Daughter", sample: "Step 1: Start small", bodySample: "", category: "Sketch", desc: "Crisp Diagram Labels" },
  { id: "Indie Flower", name: "Indie Flower", sample: "Big difference here", bodySample: "", category: "Casual Ink", desc: "Warm Creator Annotations" },
];

export interface VideoFontPickerProps {
  primaryFont: string;
  onPrimaryFontChange: (fontId: string) => void;
  accentFont: string;
  onAccentFontChange: (fontId: string) => void;
  aspectRatio?: "16:9" | "9:16";
}

/**
 * Shared, studio-agnostic Google Fonts & Handwritten Accent Typography Picker.
 */
export function VideoFontPicker({
  primaryFont,
  onPrimaryFontChange,
  accentFont,
  onAccentFontChange,
  aspectRatio = "16:9",
}: VideoFontPickerProps) {
  const [fontSearch, setFontSearch] = useState("");
  const [showAllFonts, setShowAllFonts] = useState(false);

  const filteredFonts = POPULAR_STUDIO_FONTS.filter(
    (f) =>
      !fontSearch.trim() ||
      f.name.toLowerCase().includes(fontSearch.toLowerCase()) ||
      f.category.toLowerCase().includes(fontSearch.toLowerCase()) ||
      f.desc.toLowerCase().includes(fontSearch.toLowerCase())
  );

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 lg:p-10 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
            <Type size={20} />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Choose your video font &amp; accent style.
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

      {/* Live Typography Preview */}
      <div className="rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50/70 via-[#FAF6F2] to-amber-50/60 p-5 sm:p-7 text-zinc-900 relative overflow-hidden shadow-sm">
        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-orange-700 bg-orange-100/90 border border-orange-200 px-2.5 py-0.5 rounded-full">
              {aspectRatio} Live Typography Preview
            </span>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-zinc-700">
              <span className="px-2 py-0.5 rounded bg-white border border-zinc-200 font-semibold">
                Font: {primaryFont} (400–900)
              </span>
              <span className="px-2 py-0.5 rounded bg-orange-100 border border-orange-200 text-orange-800 font-bold">
                Accent: {accentFont}
              </span>
            </div>
          </div>

          <div className="min-h-[180px] sm:aspect-video sm:max-h-56 w-full rounded-xl border border-orange-200/70 bg-white p-4 sm:p-7 flex flex-col justify-center relative shadow-2xs">
            <div className="max-w-xl space-y-2.5">
              <div className="flex items-center gap-2">
                <span
                  style={{ fontFamily: `'${accentFont}', "Caveat", cursive` }}
                  className="text-base sm:text-xl font-bold text-orange-600 -rotate-2 inline-block"
                >
                  Key stat to watch!
                </span>
                <svg className="w-5 h-5 text-orange-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 6 C10 8, 14 12, 16 18" />
                  <path d="M11 16 L16 18 L18 13" />
                </svg>
              </div>
              <h3
                style={{ fontFamily: `'${primaryFont}', sans-serif` }}
                className="text-xl sm:text-3xl font-black text-zinc-900 tracking-tight leading-tight"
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
                className="text-xs sm:text-sm font-medium text-zinc-600 leading-relaxed max-w-lg"
              >
                A single unified font family uses bold weights for headings and clean medium weights for effortless reading pace.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Primary Video Font */}
      <div className="rounded-2xl border border-orange-200/80 bg-orange-50/30 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <span className="h-5 w-5 rounded-full bg-orange-600 text-white flex items-center justify-center text-[10px] font-black">
                1
              </span>
              <span>Primary Video Font (Headings &amp; Body)</span>
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Automatically applies ExtraBold/Black (800–900) for titles and Regular/Medium (400–600) for body &amp; subtitles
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
                className="w-full pl-7 pr-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-800 focus:outline-none focus:border-orange-500"
              />
            </div>
            <span className="text-[11px] font-mono font-bold text-orange-800 bg-white px-2.5 py-1 rounded-lg border border-orange-200 shrink-0">
              {primaryFont}
            </span>
          </div>
        </div>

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
      <div className="rounded-2xl border border-orange-200/80 bg-orange-50/30 p-4 sm:p-5 space-y-3">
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
