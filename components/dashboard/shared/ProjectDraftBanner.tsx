'use client';

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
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
  const bannerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = bannerRef.current;
    if (!el || !pendingDraft) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: -14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.32, ease: "power2.out", clearProps: "transform,opacity" }
      );
    }, el);
    return () => ctx.revert();
  }, [pendingDraft]);

  const formattedDate = pendingDraft
    ? new Date(pendingDraft.updatedAt).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className="space-y-1.5">
      {pendingDraft && (
        <div
          ref={bannerRef}
          role="status"
          aria-live="polite"
          className="w-full sm:max-w-2xl mx-auto flex items-center justify-between gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/95 px-3 py-2 text-xs text-amber-950 shadow-sm backdrop-blur-sm"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 border border-amber-200/80">
              <RotateCcw className="w-3.5 h-3.5" />
            </span>
            <span className="truncate text-[11px] sm:text-xs text-amber-900">
              Draft from <strong className="font-bold text-amber-950">{formattedDate}</strong>
              {pendingDraft.title ? ` · ${pendingDraft.title}` : ""}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onRestore(pendingDraft)}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white text-[11px] sm:text-xs font-bold shadow-xs transition cursor-pointer touch-manipulation"
            >
              Resume Draft
            </button>
            <button
              type="button"
              onClick={onDiscard}
              aria-label="Dismiss draft notification"
              title="Dismiss draft"
              className="p-1.5 rounded-lg text-amber-700 hover:text-amber-950 hover:bg-amber-100/80 transition cursor-pointer touch-manipulation"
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
