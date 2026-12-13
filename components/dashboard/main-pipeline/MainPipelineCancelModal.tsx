"use client";

import React from "react";

export interface MainPipelineCancelModalProps {
  open: boolean;
  isCancelling?: boolean;
  title?: string;
  description?: string;
  continueLabel?: string;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Shared render cancellation confirmation modal for all studios connected to Main Pipeline.
 */
export function MainPipelineCancelModal({
  open,
  isCancelling = false,
  title = "Cancel Active Render?",
  description = "Are you sure you want to stop this render? Progress will be lost and any reserved credits will be released.",
  continueLabel = "Continue Rendering",
  confirmLabel = "Stop Render",
  onClose,
  onConfirm,
}: MainPipelineCancelModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 max-w-sm w-full space-y-4 shadow-2xl">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-600 leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isCancelling}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
          >
            {continueLabel}
          </button>
          <button
            type="button"
            disabled={isCancelling}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition disabled:opacity-50"
          >
            {isCancelling ? "Stopping..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

