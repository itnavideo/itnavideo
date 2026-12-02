"use client";

import React from "react";
import { Link2, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import {
  STUDIO_CARD_CLASS,
  STUDIO_INPUT,
  STUDIO_PRIMARY_BUTTON,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface YouTubeLinkInputProps {
  url: string;
  onUrlChange: (url: string) => void;
  onImport: () => void;
  isImporting?: boolean;
  importedTitle?: string | null;
  error?: string | null;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  buttonLabel?: string;
  className?: string;
}

/**
 * Reusable YouTube / video URL import card for any Itnavideo studio.
 */
export function YouTubeLinkInput({
  url,
  onUrlChange,
  onImport,
  isImporting = false,
  importedTitle,
  error,
  title = "Import from Video Link (YouTube, Instagram, TikTok, Facebook)",
  subtitle = "Paste a YouTube, Instagram, TikTok, or Facebook link to automatically extract audio/video",
  placeholder = "https://youtube.com/... or instagram.com/reel/... or tiktok.com/...",
  buttonLabel = "Import Link",
  className = "",
}: YouTubeLinkInputProps) {
  const canImport = url.trim().length > 8 && !isImporting;

  return (
    <div className={`${STUDIO_CARD_CLASS} ${className}`}>
      <div className="mb-3">
        <h3 className={STUDIO_SECTION_TITLE}>
          <Link2 size={16} className="text-orange-500" />
          <span>{title}</span>
        </h3>
        <p className={STUDIO_SECTION_SUBTITLE}>{subtitle}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="url"
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder={placeholder}
          disabled={isImporting}
          className={`${STUDIO_INPUT} flex-1`}
        />
        <button
          type="button"
          onClick={onImport}
          disabled={!canImport}
          className={`${STUDIO_PRIMARY_BUTTON} min-h-[44px] sm:w-auto sm:px-5 py-2.5`}
        >
          {isImporting ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              <span>Importing…</span>
            </>
          ) : (
            <span>{buttonLabel}</span>
          )}
        </button>
      </div>

      {importedTitle && !error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
          <span className="truncate">Imported: {importedTitle}</span>
        </div>
      )}

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
          <AlertCircle size={15} className="shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <p className="mt-2.5 text-[11px] text-slate-500">
        Users are responsible for ensuring uploaded and linked content complies with applicable copyright laws and platform policies.
      </p>
    </div>
  );
}

export default YouTubeLinkInput;

