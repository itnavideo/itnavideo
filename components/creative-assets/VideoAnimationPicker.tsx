"use client";

import React, { useState } from "react";
import { Check, Film, Sparkles, Wand2 } from "lucide-react";
import { VIDEO_ANIMATION_CATALOG } from "@/remotion/creative-assets/animations/VideoAnimation";
import { VIDEO_TRANSITIONS_CATALOG } from "@/remotion/creative-assets/animations/transitions";
import { VIDEO_EFFECTS_CATALOG } from "@/remotion/creative-assets/animations/videoeffects";

export interface VideoAnimationPickerProps {
  selectedAnimationId?: string;
  onAnimationChange?: (id: string) => void;
  selectedTransitionId?: string;
  onTransitionChange?: (id: string) => void;
  selectedEffectId?: string;
  onEffectChange?: (id: string) => void;
}

type PickerTab = "animations" | "transitions" | "effects";

/**
 * Shared, studio-agnostic Animation, Transition & Video Effect Picker
 * backed by `remotion/creative-assets/animations/*`.
 */
export function VideoAnimationPicker({
  selectedAnimationId = "animation:pop-up",
  onAnimationChange,
  selectedTransitionId = "transition:crossfade",
  onTransitionChange,
  selectedEffectId = "effect:film-grain",
  onEffectChange,
}: VideoAnimationPickerProps) {
  const [activeTab, setActiveTab] = useState<PickerTab>("animations");

  const items =
    activeTab === "animations"
      ? VIDEO_ANIMATION_CATALOG.filter((item) => item.category === "animation")
      : activeTab === "transitions"
        ? VIDEO_TRANSITIONS_CATALOG
        : VIDEO_EFFECTS_CATALOG;

  const activeValue =
    activeTab === "animations"
      ? selectedAnimationId
      : activeTab === "transitions"
        ? selectedTransitionId
        : selectedEffectId;

  const handleSelect = (id: string) => {
    if (activeTab === "animations") onAnimationChange?.(id);
    else if (activeTab === "transitions") onTransitionChange?.(id);
    else onEffectChange?.(id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Sparkles size={15} className="text-orange-600" />
            <span>Motion, Transitions &amp; Effects</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Reusable Creative Assets motion presets for 16:9 and 9:16 videos.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("animations")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "animations"
                ? "bg-white text-orange-600 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles size={12} />
            <span>Animations</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("transitions")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "transitions"
                ? "bg-white text-orange-600 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Film size={12} />
            <span>Transitions</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("effects")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "effects"
                ? "bg-white text-orange-600 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Wand2 size={12} />
            <span>Effects</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {items.map((item) => {
          const isSelected = activeValue === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                isSelected
                  ? "border-orange-500 bg-orange-50/70 shadow-2xs"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 truncate">{item.label}</span>
                {isSelected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white">
                    <Check size={11} />
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 line-clamp-1">{item.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
