"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp, Type } from "lucide-react";
import {
  GITHUB_REMOTION_CAPTION_STYLES,
  ALL_VIDEO_CAPTION_STYLES,
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from "@/video-components/captions/captionStyles";
import { NativeLivePlayer } from "@/components/preview/NativeLivePlayer";
import { VideoCaptions, type CaptionChunk } from "@/VideoTypes/FACELESS_LONG_VIDEO/captions/videocaptions";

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
  sampleWords?: string[];
}

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "viral", label: "Viral" },
  { id: "cinema", label: "Cinema" },
  { id: "minimal", label: "Minimal" },
] as const;

/**
 * Shared, studio-agnostic Video Caption Style & Position Picker.
 */
export function VideoCaptionStylePicker({
  captionsEnabled,
  onCaptionsEnabledChange,
  subtitleStyle,
  onSubtitleStyleChange,
  captionPosition,
  onCaptionPositionChange,
  aspectRatio = "16:9",
  sampleWords,
}: VideoCaptionStylePickerProps) {
  const [captionFilter, setCaptionFilter] = useState<string>("all");
  const [showAllCaptionStyles, setShowAllCaptionStyles] = useState(false);
  const [previewWordStep, setPreviewWordStep] = useState(0);

  const currentCaptionObj =
    ALL_VIDEO_CAPTION_STYLES.find((t) => t.id === subtitleStyle) || ALL_VIDEO_CAPTION_STYLES[0];

  const activeWords: string[] = useMemo(
    () =>
      sampleWords && sampleWords.length >= 2
        ? sampleWords.slice(0, 4)
        : [...(STYLE_PREVIEW_WORDS[currentCaptionObj.id] ?? ["Your", "Voice", "Matters"])],
    [sampleWords, currentCaptionObj.id]
  );

  const liveCaptionChunks: CaptionChunk[] = useMemo(() => {
    const totalSec = 3.0;
    const step = totalSec / Math.max(1, activeWords.length);
    return [
      {
        text: activeWords.join(" "),
        start: 0,
        end: totalSec,
        words: activeWords.map((word, idx) => ({
          word,
          start: Number((idx * step).toFixed(3)),
          end: Number(((idx + 1) * step).toFixed(3)),
        })),
      },
    ];
  }, [activeWords]);

  useEffect(() => {
    const previewLen = Math.max(1, activeWords.length);
    const id = setInterval(() => {
      setPreviewWordStep((prev) => (prev + 1) % previewLen);
    }, 650);
    return () => clearInterval(id);
  }, [activeWords.length]);

  const filteredCaptionStyles = ALL_VIDEO_CAPTION_STYLES.filter((t) => {
    if (captionFilter === "all") return true;
    const cat = (t.category || "").toLowerCase();
    if (captionFilter === "minimal") return cat === "minimal" || cat === "modern";
    return cat === captionFilter;
  });

  const topCuratedCount = 12;
  const visibleCaptionStyles =
    captionFilter === "all" && !showAllCaptionStyles
      ? filteredCaptionStyles.filter((_, idx) => idx < topCuratedCount || filteredCaptionStyles[idx]?.id === subtitleStyle)
      : filteredCaptionStyles;
  const hasMoreStyles = captionFilter === "all" && filteredCaptionStyles.length > topCuratedCount;

  const positionAlignClass =
    captionPosition === "top"
      ? "items-start pt-5"
      : captionPosition === "center"
        ? "items-center"
        : "items-end pb-5";

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-xs space-y-5">
      {/* Header + Single ON/OFF Switch */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-orange-600 text-white shadow-xs shrink-0">
            <Type size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Video captions
            </h2>
            <p className="text-xs text-slate-500 leading-snug">
              Pick how your spoken words animate on screen, or turn captions off.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={captionsEnabled}
          aria-label="Toggle video captions"
          onClick={() => onCaptionsEnabledChange(!captionsEnabled)}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
            captionsEnabled ? "bg-orange-600" : "bg-slate-300"
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
              captionsEnabled ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {!captionsEnabled ? (
        <div className="py-10 px-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center space-y-3 max-w-2xl mx-auto">
          <Type size={24} className="mx-auto text-slate-400" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-800">Captions are turned off</p>
            <p className="text-xs text-slate-500">
              Your {aspectRatio} video will render cleanly without on-screen subtitles.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Filter Pills Row aligned above both columns */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCaptionFilter(tab.id)}
                className={`text-xs font-bold px-3.5 py-1.5 rounded-xl border transition cursor-pointer shrink-0 ${
                  captionFilter === tab.id
                    ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Right on Desktop, Sticky Top on Mobile: 16:9 Live Preview (Exact VideoCaptions Renderer) */}
          <div className="lg:col-span-5 lg:order-2 sticky top-0 z-20 bg-white pb-2 lg:pb-0 lg:top-4 space-y-3">
            <div className="aspect-video w-full rounded-2xl border border-slate-800 bg-[#0B0F19] overflow-hidden relative shadow-md">
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(135deg, #1E293B 0%, #090D16 55%, #172033 100%)",
                }}
              />
              <NativeLivePlayer
                key={`${currentCaptionObj.id}-${captionPosition}`}
                component={VideoCaptions}
                inputProps={{
                  captions: liveCaptionChunks,
                  styleId: currentCaptionObj.id,
                  position: captionPosition,
                  enabled: true,
                }}
                durationInFrames={90}
                fps={30}
                compositionWidth={1920}
                compositionHeight={1080}
                controls={false}
                autoPlay={true}
                loop={true}
                className="w-full h-full relative z-10"
              />
            </div>

            {/* Position Selector right below preview */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Caption position
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["bottom", "center", "top"] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => onCaptionPositionChange(pos)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold capitalize transition cursor-pointer ${
                      captionPosition === pos
                        ? "border-orange-600 bg-orange-600 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Style Summary (Normal Case) */}
            <div className="hidden lg:block rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2.5">
              <span className="text-[11px] font-semibold text-orange-600">Selected style</span>
              <h3 className="text-sm font-black text-slate-900 truncate">{currentCaptionObj.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{currentCaptionObj.desc}</p>
            </div>
          </div>

          {/* Left on Desktop: Uniform 3-Column Style Grid */}
          <div className="lg:col-span-7 lg:order-1 space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {visibleCaptionStyles.map((theme) => {
                const isSelected = currentCaptionObj.id === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onSubtitleStyleChange(theme.id)}
                    className={`group p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 h-[112px] ${
                      isSelected
                        ? "border-2 border-orange-500 bg-orange-50/50 shadow-sm ring-2 ring-orange-500/20"
                        : "border-slate-200/90 bg-white hover:border-orange-300"
                    }`}
                  >
                    <div className="relative w-full h-[68px] shrink-0 rounded-lg px-2 flex items-center justify-center overflow-hidden bg-[#0F172A]">
                      <div className="relative z-10 flex items-center justify-center scale-[0.76] [&>div]:flex-nowrap [&>div]:whitespace-nowrap">
                        {renderPreviewCaptionWords(
                          theme.id,
                          theme.color,
                          theme.fontFamily,
                          isSelected ? previewWordStep : 1
                        )}
                      </div>
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-sm ring-2 ring-white z-20">
                          <Check size={11} strokeWidth={3} />
                        </span>
                      )}
                    </div>

                    <span className="text-xs font-bold text-slate-900 truncate px-0.5 leading-tight">
                      {theme.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {hasMoreStyles && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllCaptionStyles((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  {showAllCaptionStyles ? (
                    <>
                      <span>Show fewer styles</span>
                      <ChevronUp size={14} />
                    </>
                  ) : (
                    <>
                      <span>Show all {filteredCaptionStyles.length} styles</span>
                      <ChevronDown size={14} />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
