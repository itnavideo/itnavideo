"use client";

import React from "react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { STUDIO_HERO_CARD, STUDIO_PRIMARY_BUTTON } from "./StudioTheme";

export interface HeroIntroCardProps {
  badge?: string;
  title: string;
  description: string;
  highlights?: string[];
  ctaLabel?: string;
  onStart: () => void;
  visualSlot?: React.ReactNode;
  secondarySlot?: React.ReactNode;
  className?: string;
}

/**
 * Standardized Step-0 Hero Overview Card modeled on the polished Faceless Video 16:9 intro.
 * Gives every video type a consistent, balanced entry screen while allowing custom visuals and highlights.
 */
export function HeroIntroCard({
  badge,
  title,
  description,
  highlights = [],
  ctaLabel = "Start Creating Video",
  onStart,
  visualSlot,
  secondarySlot,
  className = "",
}: HeroIntroCardProps) {
  return (
    <div className={`${STUDIO_HERO_CARD} ${className}`}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className={`${visualSlot ? "lg:col-span-7" : "lg:col-span-12"} space-y-4 sm:space-y-5`}>
          {badge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-orange-600">
              <Sparkles size={12} />
              <span>{badge}</span>
            </span>
          )}

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight max-w-2xl">
            {title}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 font-normal leading-relaxed max-w-xl">
            {description}
          </p>

          {highlights.length > 0 && (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 max-w-xl">
              {highlights.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onStart}
              className={`${STUDIO_PRIMARY_BUTTON} sm:w-auto px-6 py-3`}
            >
              <span>{ctaLabel}</span>
              <ArrowRight size={16} />
            </button>
            {secondarySlot}
          </div>
        </div>

        {visualSlot && (
          <div className="lg:col-span-5 flex items-center justify-center">
            {visualSlot}
          </div>
        )}
      </div>
    </div>
  );
}

export default HeroIntroCard;

