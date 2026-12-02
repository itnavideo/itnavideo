'use client';

import React from "react";
import { Check, Cloud, RotateCcw, X } from "lucide-react";
import type { DraftPayload, DraftSaveStatus } from "@/lib/hooks/useProjectDraft";

type ProjectDraftBannerProps<T extends Record<string, unknown>> = {
  pendingDraft: DraftPayload<T> | null;
  saveStatus: DraftSaveStatus;
  lastSavedAt: string | null;
  onRestore: (draft: DraftPayload<T>) => void;
  onDiscard: () => void;
};

export function ProjectDraftBanner<T extends Record<string, unknown>>({
  pendingDraft,
  saveStatus,
  lastSavedAt,
  onRestore,
  onDiscard,
}: ProjectDraftBannerProps<T>) {
  return (
    <div className="space-y-2">
      {pendingDraft && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-100">
            <RotateCcw className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Unsaved draft found from{" "}
              <strong>{new Date(pendingDraft.updatedAt).toLocaleString()}</strong>
              {pendingDraft.title ? ` (${pendingDraft.title})` : ""}. Resume where you left off?
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onRestore(pendingDraft)}
              className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-semibold transition"
            >
              Resume Draft
            </button>
            <button
              type="button"
              onClick={onDiscard}
              className="p-1.5 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 transition"
              title="Discard draft"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {saveStatus !== "idle" && (
        <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-400">
          {saveStatus === "saving" ? (
            <>
              <Cloud className="w-3.5 h-3.5 animate-pulse text-sky-400" />
              <span>Saving draft...</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Draft saved{lastSavedAt ? ` · ${new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
