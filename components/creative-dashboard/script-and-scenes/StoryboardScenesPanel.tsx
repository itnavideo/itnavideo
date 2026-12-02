"use client";

import React, { useState } from "react";
import { Layers, Sparkles, Loader2 } from "lucide-react";
import {
  STUDIO_CARD_CLASS,
  STUDIO_INPUT,
  STUDIO_SECONDARY_BUTTON,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface StoryboardSceneCard {
  sceneNumber: number;
  heading?: string;
  supportingText?: string;
  layoutType?: string;
  duration?: number;
  assetUrl?: string;
}

export interface StoryboardScenesPanelProps {
  scenes: StoryboardSceneCard[];
  onUpdateScene?: (sceneNumber: number, updates: Partial<StoryboardSceneCard>) => void;
  onPromptEditScene?: (sceneNumber: number, prompt: string) => Promise<void> | void;
  title?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Lightweight Storyboard & Scene Cards previewer (aligned with AGENTS.md §7.6 pre-funding preview scope).
 * Supports inline heading/text tweaks and optional per-scene AI prompt edits.
 */
export function StoryboardScenesPanel({
  scenes,
  onUpdateScene,
  onPromptEditScene,
  title = "Scenes Storyboard",
  subtitle = "Review scene headings, visuals, and timing",
  className = "",
}: StoryboardScenesPanelProps) {
  const [prompts, setPrompts] = useState<Record<number, string>>({});
  const [busyScene, setBusyScene] = useState<number | null>(null);

  const handlePromptSubmit = async (sceneNumber: number) => {
    const prompt = (prompts[sceneNumber] || "").trim();
    if (!prompt || !onPromptEditScene) return;
    setBusyScene(sceneNumber);
    try {
      await onPromptEditScene(sceneNumber, prompt);
      setPrompts((prev) => ({ ...prev, [sceneNumber]: "" }));
    } finally {
      setBusyScene(null);
    }
  };

  return (
    <div className={`${STUDIO_CARD_CLASS} space-y-4 ${className}`}>
      <div>
        <h3 className={STUDIO_SECTION_TITLE}>
          <Layers size={16} className="text-orange-500" />
          <span>{title}</span>
        </h3>
        <p className={STUDIO_SECTION_SUBTITLE}>
          {subtitle} • {scenes.length} scenes
        </p>
      </div>

      <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
        {scenes.map((scene) => (
          <div
            key={scene.sceneNumber}
            className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-orange-100 text-orange-700 px-2 py-0.5 text-[11px] font-black">
                  Scene {scene.sceneNumber}
                </span>
                {scene.layoutType && (
                  <span className="rounded-lg bg-slate-200/70 text-slate-700 px-2 py-0.5 text-[10px] font-bold">
                    {scene.layoutType}
                  </span>
                )}
              </div>
              {scene.duration !== undefined && (
                <span className="text-[11px] font-semibold text-slate-500">
                  {scene.duration.toFixed(1)}s
                </span>
              )}
            </div>

            {onUpdateScene ? (
              <input
                type="text"
                value={scene.heading || ""}
                onChange={(e) => onUpdateScene(scene.sceneNumber, { heading: e.target.value })}
                placeholder="Scene heading"
                className={`${STUDIO_INPUT} font-bold`}
              />
            ) : (
              scene.heading && <p className="text-xs font-bold text-slate-900">{scene.heading}</p>
            )}

            {scene.supportingText && (
              <p className="text-xs text-slate-600 leading-relaxed">{scene.supportingText}</p>
            )}

            {onPromptEditScene && (
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={prompts[scene.sceneNumber] || ""}
                  onChange={(e) =>
                    setPrompts((prev) => ({ ...prev, [scene.sceneNumber]: e.target.value }))
                  }
                  placeholder="Edit this scene with AI (e.g. 'Show person working on laptop')..."
                  className={`${STUDIO_INPUT} flex-1 py-1.5`}
                />
                <button
                  type="button"
                  disabled={busyScene === scene.sceneNumber || !(prompts[scene.sceneNumber] || "").trim()}
                  onClick={() => handlePromptSubmit(scene.sceneNumber)}
                  className={`${STUDIO_SECONDARY_BUTTON} border-violet-200 text-violet-700 hover:bg-violet-50 disabled:opacity-40`}
                >
                  {busyScene === scene.sceneNumber ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Sparkles size={13} />
                  )}
                  <span>Apply</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default StoryboardScenesPanel;

