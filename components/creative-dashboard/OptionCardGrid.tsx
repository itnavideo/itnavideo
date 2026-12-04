"use client";

import React from "react";
import { Check } from "lucide-react";
import { STUDIO_GRID_2, STUDIO_GRID_3, STUDIO_GRID_4 } from "./StudioTheme";

export interface OptionCardItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  previewSlot?: React.ReactNode;
}

export interface OptionCardGridProps {
  items: OptionCardItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
  columns?: 2 | 3 | 4;
  className?: string;
}

/**
 * Standardized responsive selection card grid with uniform padding, active orange ring,
 * checkmark badge, and clean hover elevation.
 */
export function OptionCardGrid({
  items,
  selectedId,
  onSelect,
  columns = 3,
  className = "",
}: OptionCardGridProps) {
  const gridClass =
    columns === 2 ? STUDIO_GRID_2 : columns === 4 ? STUDIO_GRID_4 : STUDIO_GRID_3;

  return (
    <div className={`${gridClass} ${className}`}>
      {items.map((item) => {
        const isSelected = selectedId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`group relative text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
              isSelected
                ? "border-orange-500 bg-orange-50/35 ring-2 ring-orange-500/20 shadow-xs"
                : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
            }`}
          >
            {item.previewSlot && (
              <div className="w-full overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50">
                {item.previewSlot}
              </div>
            )}

            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                {item.icon && (
                  <div className="shrink-0 mt-0.5 text-orange-600">{item.icon}</div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-black text-slate-900 truncate">{item.title}</div>
                  {item.subtitle && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </div>

              {isSelected ? (
                <span className="h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                  <Check size={12} />
                </span>
              ) : (
                item.badge && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 shrink-0">
                    {item.badge}
                  </span>
                )
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default OptionCardGrid;

