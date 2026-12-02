'use client';

import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";

type MobileBottomSheetProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

/**
 * Mobile-first bottom sheet drawer (falls back to centered dialog on md+).
 */
export function MobileBottomSheet({ open, title, onClose, children }: MobileBottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg max-h-[86dvh] rounded-t-3xl md:rounded-3xl bg-white text-slate-900 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden flex justify-center pt-2.5 pb-1">
          <span className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 active:scale-95 transition"
            aria-label="Close sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 pb-8">{children}</div>
      </div>
    </div>
  );
}

type MobileStickyMiniPreviewProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

/**
 * Sticky mini-preview bar for mobile viewports (`lg:hidden`) so creators keep
 * their video preview visible while scrolling studio controls.
 */
export function MobileStickyMiniPreview({
  title,
  subtitle,
  children,
}: MobileStickyMiniPreviewProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full min-h-[44px] px-4 py-2 flex items-center justify-between gap-3 text-left"
      >
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 truncate">{title}</div>
          {subtitle && <div className="text-[11px] text-slate-500 truncate">{subtitle}</div>}
        </div>
        <span className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-slate-100 text-slate-700 shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && <div className="px-4 pb-3 pt-1 border-t border-slate-100">{children}</div>}
    </div>
  );
}
