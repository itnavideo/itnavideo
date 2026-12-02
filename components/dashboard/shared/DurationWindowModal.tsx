'use client';

import React, { useState } from "react";
import { Clock, Scissors, Upload, X } from "lucide-react";

export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Probes a local video/audio File duration in the browser using HTMLMediaElement metadata.
 */
export function probeLocalMediaDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(0);
    const url = URL.createObjectURL(file);
    const el = document.createElement(file.type.startsWith("audio/") ? "audio" : "video");
    el.preload = "metadata";

    const cleanup = () => {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    };

    el.onloadedmetadata = () => {
      const dur = Number.isFinite(el.duration) ? el.duration : 0;
      cleanup();
      resolve(dur);
    };
    el.onerror = () => {
      cleanup();
      resolve(0);
    };
    el.src = url;
  });
}

type DurationWindowModalProps = {
  open: boolean;
  fileName: string;
  totalDurationSeconds: number;
  maxWindowSeconds: number;
  studioLabel: string;
  onConfirmWindow: (startSeconds: number, endSeconds: number) => void;
  onUploadShorter: () => void;
  onClose: () => void;
};

export function DurationWindowModal({
  open,
  fileName,
  totalDurationSeconds,
  maxWindowSeconds,
  studioLabel,
  onConfirmWindow,
  onUploadShorter,
  onClose,
}: DurationWindowModalProps) {
  const maxStart = Math.max(0, Math.floor(totalDurationSeconds - maxWindowSeconds));
  const [startSeconds, setStartSeconds] = useState(0);

  if (!open) return null;

  const endSeconds = Math.min(totalDurationSeconds, startSeconds + maxWindowSeconds);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-slate-200 bg-white text-slate-900 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-orange-600/10 border border-orange-600/20 flex items-center justify-center text-orange-600 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Choose {formatMmSs(maxWindowSeconds)} Window
              </h2>
              <p className="text-xs text-slate-500 truncate max-w-[260px]">{fileName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
          Your file is <strong>{formatMmSs(totalDurationSeconds)}</strong> long.{" "}
          <strong>{studioLabel}</strong> renders up to{" "}
          <strong>{formatMmSs(maxWindowSeconds)}</strong> per video. Choose which segment to use
          — we never trim silently.
        </p>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onConfirmWindow(0, Math.min(totalDurationSeconds, maxWindowSeconds))}
            className="w-full flex items-center justify-between rounded-2xl border border-orange-600 bg-orange-600 hover:bg-orange-500 text-white px-4 py-3 text-xs font-bold transition"
          >
            <span>Use First {formatMmSs(maxWindowSeconds)} (0:00 – {formatMmSs(maxWindowSeconds)})</span>
            <Scissors className="w-4 h-4" />
          </button>

          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
              <span>Or choose custom window</span>
              <span className="text-orange-600 tabular-nums">
                {formatMmSs(startSeconds)} – {formatMmSs(endSeconds)}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={maxStart}
              step={1}
              value={startSeconds}
              onChange={(e) => setStartSeconds(Number(e.target.value) || 0)}
              className="w-full accent-orange-600"
            />

            <button
              type="button"
              onClick={() => onConfirmWindow(startSeconds, endSeconds)}
              className="w-full rounded-xl border border-slate-300 bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-xs font-semibold transition"
            >
              Use Selected Window ({formatMmSs(startSeconds)} – {formatMmSs(endSeconds)})
            </button>
          </div>

          <button
            type="button"
            onClick={onUploadShorter}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 hover:bg-slate-50 py-2.5 text-xs font-semibold text-slate-600 transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload a shorter file instead</span>
          </button>
        </div>
      </div>
    </div>
  );
}
