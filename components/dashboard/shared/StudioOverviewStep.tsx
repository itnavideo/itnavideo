"use client";

import React from "react";
import { ArrowRight, Clock, Headphones, Smartphone, type LucideIcon } from "lucide-react";

export type OverviewCardTone = "orange" | "sky" | "emerald" | "amber" | "violet" | "rose";

export interface OverviewPipelineCard {
  stepNumber: number;
  phase: string;
  title: string;
  time: string;
  icon: LucideIcon;
  tone?: OverviewCardTone;
  sticker: string;
  bullets: string[];
}

export interface StudioOverviewStepProps {
  badgeTop?: string;
  planBadge?: string;
  pipelineBadge?: string;
  titlePrefix: string;
  titleHighlight: string;
  description: string;
  ctaLabel?: string;
  onStartCreating: () => void;
  demoUrl?: string;
  aspectRatio: "16:9" | "9:16" | "audio";
  timelineMarkers: string[];
  timelineHandNote: string;
  totalTimeLabel?: string;
  pipelineCards: OverviewPipelineCard[];
  onSelectStep: (stepNumber: number) => void;
}

const TONE_STYLES: Record<
  OverviewCardTone,
  {
    cardBg: string;
    iconWrap: string;
    numColor: string;
    stickerBg: string;
  }
> = {
  orange: {
    cardBg:
      "bg-gradient-to-br from-orange-50/85 via-white to-amber-50/30 border-orange-200/90 hover:border-orange-400 hover:shadow-orange-500/15",
    iconWrap: "bg-orange-500 text-white shadow-orange-500/30",
    numColor: "text-orange-600",
    stickerBg: "bg-orange-100/90 text-orange-800 border-orange-200",
  },
  sky: {
    cardBg:
      "bg-gradient-to-br from-sky-50/85 via-white to-cyan-50/30 border-sky-200/90 hover:border-sky-400 hover:shadow-sky-500/15",
    iconWrap: "bg-sky-600 text-white shadow-sky-600/30",
    numColor: "text-sky-600",
    stickerBg: "bg-sky-100/90 text-sky-800 border-sky-200",
  },
  emerald: {
    cardBg:
      "bg-gradient-to-br from-emerald-50/85 via-white to-teal-50/30 border-emerald-200/90 hover:border-emerald-400 hover:shadow-emerald-500/15",
    iconWrap: "bg-emerald-600 text-white shadow-emerald-600/30",
    numColor: "text-emerald-600",
    stickerBg: "bg-emerald-100/90 text-emerald-800 border-emerald-200",
  },
  amber: {
    cardBg:
      "bg-gradient-to-br from-amber-50/90 via-white to-yellow-50/40 border-amber-200/90 hover:border-amber-400 hover:shadow-amber-500/15",
    iconWrap: "bg-amber-600 text-white shadow-amber-600/30",
    numColor: "text-amber-600",
    stickerBg: "bg-amber-100/90 text-amber-800 border-amber-200",
  },
  violet: {
    cardBg:
      "bg-gradient-to-br from-violet-50/85 via-white to-fuchsia-50/30 border-violet-200/90 hover:border-violet-400 hover:shadow-violet-500/15",
    iconWrap: "bg-violet-600 text-white shadow-violet-600/30",
    numColor: "text-violet-600",
    stickerBg: "bg-violet-100/90 text-violet-800 border-violet-200",
  },
  rose: {
    cardBg:
      "bg-gradient-to-br from-rose-50/85 via-white to-orange-50/30 border-rose-200/90 hover:border-rose-400 hover:shadow-rose-500/15",
    iconWrap: "bg-rose-600 text-white shadow-rose-600/30",
    numColor: "text-rose-600",
    stickerBg: "bg-rose-100/90 text-rose-800 border-rose-200",
  },
};

const TONE_ORDER: OverviewCardTone[] = ["orange", "sky", "emerald", "amber", "violet", "rose"];
const HAND_TILTS = ["-rotate-6", "rotate-3", "-rotate-3", "rotate-6"];

export function StudioOverviewStep({
  badgeTop = "⚡ 4h Edit → 60s with AI",
  planBadge = "1 Credit / Render",
  pipelineBadge = "Automated AI Pipeline",
  titlePrefix,
  titleHighlight,
  description,
  ctaLabel = "Start Creating Video",
  onStartCreating,
  demoUrl = "https://www.youtube.com/@Itnavideo",
  aspectRatio,
  timelineMarkers,
  timelineHandNote,
  totalTimeLabel = "~45s",
  pipelineCards,
  onSelectStep,
}: StudioOverviewStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-gradient-to-br from-white via-orange-50/15 to-white p-5 sm:p-10 lg:p-12 shadow-xs relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-gradient-to-br from-orange-500/15 via-amber-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* ROW 1: Hero Header & Visual Emblem */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:gap-14 pb-8 sm:pb-12 border-b border-slate-100/90">
          <div className="max-w-xl space-y-4 sm:space-y-5">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-orange-50 text-[11px] sm:text-xs font-bold text-orange-700 border border-orange-200/80 font-mono tracking-tight shadow-2xs">
                {badgeTop}
              </span>
              <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-emerald-50 text-[11px] sm:text-xs font-bold text-emerald-800 border border-emerald-200/80 font-mono tracking-tight shadow-2xs">
                {planBadge}
              </span>
              <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-slate-100 text-[11px] sm:text-xs font-bold text-slate-800 border border-slate-200/80 font-mono tracking-tight shadow-2xs">
                {pipelineBadge}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-slate-900 tracking-tight leading-[1.18] sm:leading-[1.14]">
              {titlePrefix}
              <span className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 bg-clip-text text-transparent">
                {titleHighlight}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 font-normal leading-relaxed max-w-xl">
              {description}
            </p>

            <div className="pt-3 sm:pt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-3.5">
              <button
                type="button"
                onClick={onStartCreating}
                className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3.5 sm:py-4 rounded-[12px] bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:via-amber-500 hover:to-orange-600 text-white text-sm font-extrabold shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.01] active:scale-95 transition-all cursor-pointer group"
              >
                <span>{ctaLabel}</span>
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </button>

              <a
                href={demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 px-5 sm:px-6 py-3.5 sm:py-4 rounded-[12px] border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-800 text-sm font-bold shadow-2xs active:scale-95 transition cursor-pointer group"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 text-[#FF0000] fill-current group-hover:scale-110 transition-transform"
                >
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
                <span>Watch Demo Videos</span>
              </a>
            </div>

            <div className="flex items-center gap-1.5 pl-1 pt-0.5 select-none">
              <svg
                className="w-5 h-5 text-orange-500 shrink-0 -mt-1"
                viewBox="0 0 28 28"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 20 C14 20, 9 15, 8 6" />
                <path d="M4 11 L8 6 L13 10" />
              </svg>
              <span
                style={{ fontFamily: 'var(--font-caveat), "Caveat", cursive' }}
                className="text-xl sm:text-2xl font-bold text-orange-600 tracking-wide -rotate-1"
              >
                No editing skills needed
              </span>
            </div>
          </div>

          {/* Right Side Visual Emblem */}
          <div
            className="relative shrink-0 flex items-center justify-center p-2 sm:p-6 lg:p-8 animate-fade-in-up"
            style={{ animationDelay: "100ms" }}
          >
            {aspectRatio === "16:9" ? (
              <div className="relative flex items-center justify-center group cursor-pointer max-w-full" onClick={onStartCreating}>
                <div className="absolute -inset-8 sm:-inset-10 rounded-full bg-red-600/25 blur-2xl sm:blur-3xl animate-pulse-glow pointer-events-none" />
                <svg
                  viewBox="0 0 120 72"
                  className="w-48 sm:w-60 lg:w-68 max-w-full h-auto animate-yt-float transition-transform duration-300 group-hover:scale-105"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="ytStudioGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FF1E1E" />
                      <stop offset="50%" stopColor="#FF0000" />
                      <stop offset="100%" stopColor="#D90000" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M117.2 12.8c-1.4-5.2-5.5-9.3-10.7-10.7C97 0 60 0 60 0S23 0 13.5 2.1C8.3 3.5 4.2 7.6 2.8 12.8.2 22.3 0 36 0 36s.2 13.7 2.8 23.2c1.4 5.2 5.5 9.3 10.7 10.7C23 72 60 72 60 72s37 0 46.5-2.1c5.2-1.4 9.3-5.5 10.7-10.7 2.6-9.5 2.8-23.2 2.8-23.2s-.2-13.7-2.8-23.2z"
                    fill="url(#ytStudioGrad)"
                  />
                  <path
                    d="M117.2 12.8c-1.4-5.2-5.5-9.3-10.7-10.7C97 0 60 0 60 0S23 0 13.5 2.1C8.3 3.5 4.2 7.6 2.8 12.8 1.5 17.5 1.1 26 1 34c18-4 58-6 118-2-.1-7-.5-14.5-1.8-19.2z"
                    fill="white"
                    fillOpacity="0.14"
                  />
                  <polygon
                    points="48,22 48,50 76,36"
                    fill="white"
                    className="transform group-hover:translate-x-1 transition-transform duration-200"
                  />
                </svg>
              </div>
            ) : aspectRatio === "9:16" ? (
              <div className="relative flex items-center justify-center group cursor-pointer" onClick={onStartCreating}>
                <div className="absolute -inset-8 rounded-full bg-orange-500/20 blur-2xl animate-pulse-glow pointer-events-none" />
                <div className="relative w-32 sm:w-40 aspect-[9/16] rounded-[26px] bg-gradient-to-br from-orange-600 via-amber-500 to-rose-600 p-1 shadow-2xl shadow-orange-500/30 animate-yt-float group-hover:scale-105 transition-transform duration-300">
                  <div className="w-full h-full rounded-[22px] bg-slate-950/90 flex flex-col items-center justify-between p-3.5 text-white relative overflow-hidden">
                    <div className="w-10 h-1 rounded-full bg-white/25" />
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-lg">
                        <Smartphone size={24} className="text-white" />
                      </div>
                      <span className="text-[11px] font-black tracking-wider uppercase text-amber-300">
                        9:16 Shorts
                      </span>
                    </div>
                    <div className="w-full space-y-1">
                      <div className="h-1.5 w-3/4 mx-auto rounded-full bg-orange-500/80" />
                      <div className="h-1.5 w-1/2 mx-auto rounded-full bg-white/30" />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative flex items-center justify-center group cursor-pointer" onClick={onStartCreating}>
                <div className="absolute -inset-8 rounded-full bg-emerald-500/20 blur-2xl animate-pulse-glow pointer-events-none" />
                <div className="relative h-40 w-40 sm:h-48 sm:w-48 rounded-3xl bg-gradient-to-br from-orange-500 via-amber-500 to-emerald-600 p-1 shadow-2xl shadow-orange-500/25 animate-yt-float group-hover:scale-105 transition-transform duration-300">
                  <div className="w-full h-full rounded-[20px] bg-slate-950/90 flex flex-col items-center justify-center gap-3 text-white">
                    <Headphones size={48} className="text-orange-400" />
                    <span className="text-xs font-black uppercase tracking-widest text-emerald-300">
                      AI Audio Studio
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ANIMATED MOVING TIMELINE */}
        <div className="my-6 sm:my-8 p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-orange-50/20 via-white to-amber-50/20 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600 shadow-2xs">
                <Clock size={13} />
              </div>
              <span className="text-xs font-mono font-bold text-slate-800 uppercase tracking-wider">
                {aspectRatio === "audio" ? "Audio Timeline" : "Video Timeline"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 leading-none">
              <span
                style={{ fontFamily: 'var(--font-caveat), "Caveat", cursive' }}
                className="text-xl sm:text-3xl font-bold text-orange-600 tracking-wide select-none"
              >
                {timelineHandNote}
              </span>
              <svg
                className="w-6 h-6 sm:w-7 sm:h-7 text-orange-500 shrink-0 transform rotate-12 -mt-0.5 ml-0.5"
                viewBox="0 0 36 36"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 10 C14 12, 22 18, 26 26" />
                <path d="M16 26 L26 26 L26 16" />
              </svg>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400 px-0.5">
              {timelineMarkers.map((m, i) =>
                i === timelineMarkers.length - 1 ? (
                  <span
                    key={m}
                    className="text-orange-600 font-black bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200 shadow-2xs"
                  >
                    {m}
                  </span>
                ) : (
                  <span key={m} className={i === 0 ? "text-slate-600" : undefined}>
                    {m}
                  </span>
                )
              )}
            </div>

            <div className="relative w-full h-2.5 sm:h-3 rounded-full bg-slate-100 border border-slate-200/90 overflow-visible">
              <div className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 animate-timeline-live-scrub relative">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 rounded-full bg-white border-[2.5px] border-orange-600 shadow-md shadow-orange-500/30 flex items-center justify-center z-10">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-600 animate-ping" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ROW 2: Interactive Creation Pipeline Cards */}
        <div className="pt-10 sm:pt-12 relative">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400 font-mono">
              Creation Pipeline ({pipelineCards.length} Focused Steps)
            </span>
            <span className="text-xs font-mono font-bold text-slate-500">
              Total Time: {totalTimeLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 relative z-10">
            {pipelineCards.map((item, idx) => {
              const Icon = item.icon;
              const tone = TONE_STYLES[item.tone || TONE_ORDER[idx % TONE_ORDER.length]];
              const numLabel = String(item.stepNumber).padStart(2, "0");
              const numTilt = HAND_TILTS[idx % HAND_TILTS.length];
              return (
                <button
                  key={item.stepNumber}
                  type="button"
                  onClick={() => onSelectStep(item.stepNumber)}
                  className={`group text-left rounded-2xl border p-4 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 shadow-xs hover:shadow-md hover:-translate-y-0.5 ${tone.cardBg}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`h-9 w-9 rounded-xl flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition-transform ${tone.iconWrap}`}
                        >
                          <Icon size={17} />
                        </div>
                        <span
                          style={{ fontFamily: 'var(--font-caveat), "Caveat", cursive' }}
                          className={`text-2xl font-black leading-none select-none ${tone.numColor} ${numTilt}`}
                        >
                          {numLabel}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-500 bg-white/80 px-2 py-0.5 rounded-md border border-slate-200/80">
                        {item.time}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                        {item.phase}
                      </span>
                      <h3 className="text-sm font-black text-slate-900 leading-snug mt-0.5 group-hover:text-orange-700 transition-colors">
                        {item.title}
                      </h3>
                    </div>

                    <ul className="space-y-1 text-[11px] text-slate-600 font-medium">
                      {item.bullets.map((b) => (
                        <li key={b} className="flex items-center gap-1.5">
                          <span className="h-1 w-1 rounded-full bg-slate-400 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${tone.stickerBg}`}
                    >
                      {item.sticker}
                    </span>
                    <ArrowRight
                      size={13}
                      className="text-slate-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition-all"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudioOverviewStep;
