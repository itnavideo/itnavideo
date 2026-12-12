"use client";

import React from "react";

export type VisualSourceMode = "library" | "upload" | "mix";

export interface VisualSourceSelectorProps {
  value: VisualSourceMode;
  onChange: (mode: VisualSourceMode) => void;
  label?: string;
}

const VISUAL_SOURCE_OPTIONS: ReadonlyArray<{
  id: VisualSourceMode;
  label: string;
  desc: string;
}> = [
  { id: "library", label: "Itnavideo Assets", desc: "Curated library" },
  { id: "upload", label: "My Uploads", desc: "Your media only" },
  { id: "mix", label: "Both (Mix)", desc: "Uploads + library" },
];

/**
 * Shared 3-way visual source selector aligned with the Platform Library vs. User Upload boundary.
 */
export function VisualSourceSelector({
  value,
  onChange,
  label = "Visual Source",
}: VisualSourceSelectorProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
        {label}
      </span>
      <div className="grid grid-cols-3 gap-2">
        {VISUAL_SOURCE_OPTIONS.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`flex flex-col items-start gap-0.5 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                active
                  ? "border-orange-500 bg-orange-50 text-slate-900 shadow-xs"
                  : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600"
              }`}
            >
              <span className="text-[11px] font-black">{opt.label}</span>
              <span className="text-[10px] text-slate-500">{opt.desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default VisualSourceSelector;

