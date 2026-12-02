"use client";

import React, { useState } from "react";
import { FileText, Search, RotateCcw } from "lucide-react";
import {
  STUDIO_CARD_CLASS,
  STUDIO_INPUT,
  STUDIO_SECONDARY_BUTTON,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface TranscriptSegmentItem {
  id: string | number;
  startSeconds: number;
  endSeconds: number;
  text: string;
}

export interface TranscriptEditorPanelProps {
  segments: TranscriptSegmentItem[];
  onChange: (segments: TranscriptSegmentItem[]) => void;
  onReset?: () => void;
  title?: string;
  subtitle?: string;
  className?: string;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/**
 * Unified transcript / script editor panel with search-and-replace and per-segment editing.
 */
export function TranscriptEditorPanel({
  segments,
  onChange,
  onReset,
  title = "Edit Transcript & Script",
  subtitle = "Fix any words or Hinglish spelling before rendering",
  className = "",
}: TranscriptEditorPanelProps) {
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");

  const handleSegmentEdit = (id: string | number, nextText: string) => {
    onChange(segments.map((seg) => (seg.id === id ? { ...seg, text: nextText } : seg)));
  };

  const handleReplaceAll = () => {
    const query = findText.trim();
    if (!query) return;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "gi");
    onChange(segments.map((seg) => ({ ...seg, text: seg.text.replace(regex, replaceText) })));
  };

  return (
    <div className={`${STUDIO_CARD_CLASS} space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className={STUDIO_SECTION_TITLE}>
            <FileText size={16} className="text-sky-600" />
            <span>{title}</span>
          </h3>
          <p className={STUDIO_SECTION_SUBTITLE}>
            {subtitle} • {segments.length} segments
          </p>
        </div>

        {onReset && (
          <button type="button" onClick={onReset} className={STUDIO_SECONDARY_BUTTON}>
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder="Find word..."
            className={`${STUDIO_INPUT} pl-8 py-1.5`}
          />
        </div>
        <input
          type="text"
          value={replaceText}
          onChange={(e) => setReplaceText(e.target.value)}
          placeholder="Replace with..."
          className={`${STUDIO_INPUT} flex-1 py-1.5`}
        />
        <button
          type="button"
          onClick={handleReplaceAll}
          disabled={!findText.trim()}
          className={`${STUDIO_SECONDARY_BUTTON} disabled:opacity-40`}
        >
          Replace All
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
        {segments.map((seg) => (
          <div
            key={seg.id}
            className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5"
          >
            <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">
              {formatTime(seg.startSeconds)}
            </span>
            <textarea
              rows={2}
              value={seg.text}
              onChange={(e) => handleSegmentEdit(seg.id, e.target.value)}
              className={`${STUDIO_INPUT} resize-none py-1.5`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default TranscriptEditorPanel;

