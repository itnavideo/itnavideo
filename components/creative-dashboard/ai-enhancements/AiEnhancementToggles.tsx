"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import {
  STUDIO_CARD_CLASS,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface AiToggleOption {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

export interface AiEnhancementTogglesProps {
  items: AiToggleOption[];
  title?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Centralized Violet (#7C3AED) AI-powered toggle controls (AGENTS.md §7.4)
 * for Smart Zoom/Punch-In, Auto Silence Removal, AI Watermark Remover, etc.
 */
export function AiEnhancementToggles({
  items,
  title = "AI Smart Enhancements",
  subtitle = "Automated AI polishing applied during cloud rendering",
  className = "",
}: AiEnhancementTogglesProps) {
  return (
    <div className={`${STUDIO_CARD_CLASS} space-y-3 ${className}`}>
      <div>
        <h3 className={STUDIO_SECTION_TITLE}>
          <Sparkles size={16} className="text-violet-700" />
          <span>{title}</span>
        </h3>
        <p className={STUDIO_SECTION_SUBTITLE}>{subtitle}</p>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <label
            key={item.id}
            className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 cursor-pointer hover:border-violet-300 transition-all"
          >
            <div>
              <div className="text-xs font-bold text-slate-900">{item.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{item.description}</div>
            </div>
            <input
              type="checkbox"
              checked={item.enabled}
              onChange={(e) => item.onChange(e.target.checked)}
              className="h-4 w-4 accent-violet-700 cursor-pointer shrink-0"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export default AiEnhancementToggles;

