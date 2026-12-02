"use client";

import React from "react";
import { Check, Sparkles } from "lucide-react";
import {
  STUDIO_CARD_CLASS,
  STUDIO_PRIMARY_BUTTON,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface CreatorStyleCardItem {
  id: string;
  name: string;
  tagline?: string;
  avatarUrl?: string;
  accentColors: [string, string, string];
  fontName: string;
  captionLabel?: string;
}

export interface CreatorStyleSelectorProps {
  styles: CreatorStyleCardItem[];
  selectedId?: string;
  onApplyStyle: (styleId: string) => void;
  title?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Clean, scalable Creator Style cards grid (Avatar, Name, Font/Color/Subtitle preview, Use This Template).
 * Scales cleanly to 20+ creator templates without scene preview clutter.
 */
export function CreatorStyleSelector({
  styles,
  selectedId,
  onApplyStyle,
  title = "Choose Creator Style",
  subtitle = "Apply a proven creator look (font, canvas colors & subtitle style) in one click",
  className = "",
}: CreatorStyleSelectorProps) {
  return (
    <div className={`${STUDIO_CARD_CLASS} space-y-4 ${className}`}>
      <div>
        <h3 className={STUDIO_SECTION_TITLE}>
          <Sparkles size={16} className="text-orange-500" />
          <span>{title}</span>
        </h3>
        <p className={STUDIO_SECTION_SUBTITLE}>{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {styles.map((style) => {
          const isSelected = selectedId === style.id;
          return (
            <div
              key={style.id}
              className={`rounded-2xl border p-4 transition-all flex flex-col justify-between gap-4 ${
                isSelected
                  ? "border-orange-500 bg-orange-50/30 ring-2 ring-orange-500/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {style.avatarUrl ? (
                      <img
                        src={style.avatarUrl}
                        alt={style.name}
                        className="h-10 w-10 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-orange-100 text-orange-700 font-black text-sm flex items-center justify-center shrink-0">
                        {style.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-black text-slate-900 truncate">{style.name}</div>
                      {style.tagline && (
                        <div className="text-[11px] text-slate-500 truncate">{style.tagline}</div>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <span className="h-6 w-6 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                      <Check size={13} />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-200/80">
                  <span className="font-semibold truncate">{style.fontName}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {style.accentColors.map((hex, i) => (
                      <span
                        key={i}
                        className="h-3.5 w-3.5 rounded-full border border-slate-300"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {style.captionLabel && (
                  <div className="text-[11px] font-medium text-slate-500">
                    Captions: <span className="font-bold text-slate-700">{style.captionLabel}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onApplyStyle(style.id)}
                className={`${STUDIO_PRIMARY_BUTTON} py-2.5 text-xs`}
              >
                {isSelected ? "Applied • Continue" : "Use This Template"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default CreatorStyleSelector;

