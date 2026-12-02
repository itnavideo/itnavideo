"use client";

import React from "react";
import { Download, Loader2, CheckCircle2, AlertCircle, RotateCcw } from "lucide-react";
import {
  STUDIO_CARD_CLASS,
  STUDIO_PRIMARY_BUTTON,
  STUDIO_SECONDARY_BUTTON,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface VideoExportPanelProps {
  status: "idle" | "uploading" | "queued" | "rendering" | "completed" | "failed";
  progressPercent?: number;
  statusMessage?: string;
  downloadUrl?: string | null;
  error?: string | null;
  onStartRender?: () => void;
  onRetry?: () => void;
  renderButtonLabel?: string;
  previewSlot?: React.ReactNode;
  className?: string;
}

/**
 * Unified final export & download card for any Itnavideo studio.
 * Displays render progress, error/retry state, optional preview, and MP4 download button.
 */
export function VideoExportPanel({
  status,
  progressPercent = 0,
  statusMessage,
  downloadUrl,
  error,
  onStartRender,
  onRetry,
  renderButtonLabel = "Create Video",
  previewSlot,
  className = "",
}: VideoExportPanelProps) {
  const isBusy = status === "uploading" || status === "queued" || status === "rendering";
  const clampedProgress = Math.min(100, Math.max(0, Math.round(progressPercent)));

  return (
    <div className={`${STUDIO_CARD_CLASS} space-y-4 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className={STUDIO_SECTION_TITLE}>Export & Download Video</h3>
          <p className={STUDIO_SECTION_SUBTITLE}>
            {statusMessage ||
              (status === "completed"
                ? "Your 1080p MP4 video is ready to download."
                : status === "failed"
                  ? "Render failed. No credits are lost on failed renders."
                  : "Render your final video in the cloud (1080p MP4).")}
          </p>
        </div>

        {status === "completed" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700 shrink-0">
            <CheckCircle2 size={13} />
            Ready
          </span>
        )}
      </div>

      {previewSlot && <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950">{previewSlot}</div>}

      {isBusy && (
        <div className="space-y-2 rounded-xl border border-orange-200 bg-orange-50/40 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span className="inline-flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-orange-600" />
              {status === "uploading" ? "Uploading media…" : status === "queued" ? "Queued for cloud render…" : "Rendering video…"}
            </span>
            <span className="text-orange-600">{clampedProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-300"
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        </div>
      )}

      {status === "failed" && error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600" />
          <div className="flex-1">{error}</div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {status === "completed" && downloadUrl ? (
          <a
            href={downloadUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className={STUDIO_PRIMARY_BUTTON}
          >
            <Download size={16} />
            <span>Download MP4 Video</span>
          </a>
        ) : (
          onStartRender && (
            <button
              type="button"
              onClick={status === "failed" && onRetry ? onRetry : onStartRender}
              disabled={isBusy}
              className={STUDIO_PRIMARY_BUTTON}
            >
              {isBusy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Rendering…</span>
                </>
              ) : status === "failed" ? (
                <>
                  <RotateCcw size={16} />
                  <span>Retry Render</span>
                </>
              ) : (
                <span>{renderButtonLabel}</span>
              )}
            </button>
          )
        )}

        {status === "completed" && onRetry && (
          <button type="button" onClick={onRetry} className={STUDIO_SECONDARY_BUTTON}>
            <RotateCcw size={13} />
            <span>Render Again</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default VideoExportPanel;

