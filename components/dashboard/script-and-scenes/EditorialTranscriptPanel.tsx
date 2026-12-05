"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCheck,
  Edit3,
  Eye,
  FileText,
  RotateCcw,
  Search,
  Sparkles,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  STUDIO_INPUT,
  STUDIO_SECONDARY_BUTTON,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface EditorialTranscriptSegment {
  id?: string | number;
  startSeconds?: number;
  endSeconds?: number;
  start?: number;
  end?: number;
  text: string;
}

export interface EditorialParagraph {
  id: string;
  text: string;
  startSeconds?: number;
  endSeconds?: number;
}

export interface EditorialTranscriptPanelProps {
  /** Full transcript text (paragraphs separated by \n\n) */
  transcript: string;
  /** Called whenever the user edits any paragraph (paragraphs joined with \n\n) */
  onTranscriptChange: (nextTranscript: string) => void;
  /** Optional raw segments from Whisper/ASR for timestamped paragraph grouping */
  segments?: EditorialTranscriptSegment[];
  /** Optional callback when paragraphs/segments change */
  onSegmentsChange?: (nextSegments: EditorialTranscriptSegment[]) => void;
  /** Loading state while speech is being transcribed */
  isLoading?: boolean;
  loadingMessage?: string;
  /** Error state if transcription failed */
  error?: string | null;
  onRetry?: () => void;
  /** Optional reset to original ASR transcript */
  onReset?: () => void;
  /** Optional primary action to trigger AI JSON / scene generation from the edited transcript */
  onGenerateAiJson?: (editedTranscript: string) => void | Promise<void>;
  isGeneratingAiJson?: boolean;
  aiJsonButtonLabel?: string;
  aiJsonReadyLabel?: string;
  isAiJsonReady?: boolean;
  /** Display customization */
  title?: string;
  subtitle?: string;
  showWhenEmpty?: boolean;
  emptyPlaceholder?: string;
  className?: string;
}

function formatTime(sec?: number): string {
  if (typeof sec !== "number" || !Number.isFinite(sec) || sec < 0) return "";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function getSegStart(seg: EditorialTranscriptSegment): number | undefined {
  return typeof seg.startSeconds === "number"
    ? seg.startSeconds
    : typeof seg.start === "number"
      ? seg.start
      : undefined;
}

function getSegEnd(seg: EditorialTranscriptSegment): number | undefined {
  return typeof seg.endSeconds === "number"
    ? seg.endSeconds
    : typeof seg.end === "number"
      ? seg.end
      : undefined;
}

/**
 * Splits a single-blob transcript or segment list into clean, readable paragraphs.
 * Never merges all text into one wall of text.
 */
export function buildEditorialParagraphs(
  transcript: string,
  segments?: EditorialTranscriptSegment[]
): EditorialParagraph[] {
  const trimmed = (transcript || "").trim();

  // 1. If the transcript already has explicit paragraph breaks (\n\n), respect them
  if (trimmed.includes("\n\n")) {
    return trimmed
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((text, idx) => ({
        id: `para-${idx + 1}`,
        text,
      }));
  }

  // 2. If segments with timestamps are available, group by pause gaps & sentence boundaries
  if (segments && segments.length > 0 && !trimmed) {
    const paragraphs: EditorialParagraph[] = [];
    let currentTexts: string[] = [];
    let currentStart = getSegStart(segments[0]);
    let currentEnd = getSegEnd(segments[0]);
    let wordCount = 0;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const segText = (seg.text || "").trim();
      if (!segText) continue;

      const segStart = getSegStart(seg);
      const segEnd = getSegEnd(seg);
      const prevEnd = i > 0 ? getSegEnd(segments[i - 1]) : undefined;
      const pauseGap =
        typeof segStart === "number" && typeof prevEnd === "number"
          ? segStart - prevEnd
          : 0;

      const prevText = currentTexts[currentTexts.length - 1] || "";
      const endsSentence = /[.!?।]["']?$/.test(prevText);

      const shouldBreak =
        currentTexts.length > 0 &&
        (pauseGap >= 1.15 || (wordCount >= 42 && endsSentence) || wordCount >= 75);

      if (shouldBreak) {
        paragraphs.push({
          id: `para-${paragraphs.length + 1}`,
          text: currentTexts.join(" ").replace(/\s+/g, " ").trim(),
          startSeconds: currentStart,
          endSeconds: currentEnd,
        });
        currentTexts = [];
        currentStart = segStart;
        wordCount = 0;
      }

      if (currentStart === undefined) currentStart = segStart;
      currentEnd = segEnd ?? currentEnd;
      currentTexts.push(segText);
      wordCount += segText.split(/\s+/).filter(Boolean).length;
    }

    if (currentTexts.length > 0) {
      paragraphs.push({
        id: `para-${paragraphs.length + 1}`,
        text: currentTexts.join(" ").replace(/\s+/g, " ").trim(),
        startSeconds: currentStart,
        endSeconds: currentEnd,
      });
    }

    if (paragraphs.length > 0) return paragraphs;
  }

  if (!trimmed) return [];

  // 3. Plain text without \n\n: split into sentences and group 2-3 sentences per paragraph
  const sentences = trimmed
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 2) {
    return [{ id: "para-1", text: trimmed }];
  }

  const paragraphs: EditorialParagraph[] = [];
  let buffer: string[] = [];
  let words = 0;

  for (const sentence of sentences) {
    buffer.push(sentence);
    words += sentence.split(/\s+/).filter(Boolean).length;

    if (buffer.length >= 3 || words >= 50) {
      paragraphs.push({
        id: `para-${paragraphs.length + 1}`,
        text: buffer.join(" "),
      });
      buffer = [];
      words = 0;
    }
  }

  if (buffer.length > 0) {
    paragraphs.push({
      id: `para-${paragraphs.length + 1}`,
      text: buffer.join(" "),
    });
  }

  return paragraphs;
}

/**
 * Centralized Editorial Transcript Reader & Editor for Creative Dashboard.
 * Renders transcript paragraph-by-paragraph using the blog post editorial serif font
 * (--font-editorial / Newsreader & Lora) so creators can read comfortably, edit cleanly,
 * and then trigger AI JSON / scene planning from the verified transcript.
 */
export function EditorialTranscriptPanel({
  transcript,
  onTranscriptChange,
  segments,
  onSegmentsChange,
  isLoading = false,
  loadingMessage = "Transcribing your audio into clean paragraphs...",
  error = null,
  onRetry,
  onReset,
  onGenerateAiJson,
  isGeneratingAiJson = false,
  aiJsonButtonLabel = "Continue & Build AI Scene Plan",
  aiJsonReadyLabel = "AI Scene Plan Ready",
  isAiJsonReady = false,
  title = "Spoken Transcript",
  subtitle = "Read paragraph by paragraph and fix any words or names before AI builds your video",
  showWhenEmpty = false,
  emptyPlaceholder = "Upload audio or video above — your clean paragraph-wise transcript will appear here.",
  className = "",
}: EditorialTranscriptPanelProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const paragraphs = useMemo(
    () => buildEditorialParagraphs(transcript, segments),
    [transcript, segments]
  );

  // Keep parent transcript normalized with paragraph breaks if it only had segments
  useEffect(() => {
    if (!transcript.trim() && paragraphs.length > 0) {
      onTranscriptChange(paragraphs.map((p) => p.text).join("\n\n"));
    }
  }, [transcript, paragraphs, onTranscriptChange]);

  const wordCount = useMemo(
    () =>
      paragraphs
        .map((p) => p.text)
        .join(" ")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length,
    [paragraphs]
  );

  const commitParagraphs = (nextParagraphs: EditorialParagraph[]) => {
    const joined = nextParagraphs
      .map((p) => p.text.trim())
      .filter(Boolean)
      .join("\n\n");
    onTranscriptChange(joined);

    if (onSegmentsChange) {
      onSegmentsChange(
        nextParagraphs.map((p, idx) => ({
          id: idx + 1,
          startSeconds: p.startSeconds ?? 0,
          endSeconds: p.endSeconds ?? 0,
          text: p.text,
        }))
      );
    }

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleParagraphEdit = (idx: number, nextValue: string) => {
    const updated = paragraphs.map((p, i) => (i === idx ? { ...p, text: nextValue } : p));
    const joined = updated.map((p) => p.text).join("\n\n");
    onTranscriptChange(joined);
    if (onSegmentsChange) {
      onSegmentsChange(
        updated.map((p, i) => ({
          id: i + 1,
          startSeconds: p.startSeconds ?? 0,
          endSeconds: p.endSeconds ?? 0,
          text: p.text,
        }))
      );
    }
  };

  const handleReplaceAll = () => {
    const query = findText.trim();
    if (!query) return;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "gi");
    const updated = paragraphs.map((p) => ({
      ...p,
      text: p.text.replace(regex, replaceText),
    }));
    commitParagraphs(updated);
  };

  if (isLoading) {
    return (
      <div
        className={`rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <Loader2 size={18} className="animate-spin" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            <p className="text-xs font-medium text-slate-500">{loadingMessage}</p>
          </div>
        </div>
        <div className="space-y-3 pt-2 animate-pulse">
          <div className="h-4 w-11/12 rounded-full bg-slate-100" />
          <div className="h-4 w-4/5 rounded-full bg-slate-100" />
          <div className="h-4 w-10/12 rounded-full bg-slate-100 mt-4" />
          <div className="h-4 w-3/4 rounded-full bg-slate-100" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`rounded-3xl border border-red-200 bg-red-50/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
      >
        <div className="flex items-start gap-3">
          <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900">Transcription Error</p>
            <p className="text-xs text-red-700 mt-0.5">{error}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 rounded-xl bg-white border border-red-200 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 transition cursor-pointer"
          >
            Try Again
          </button>
        )}
      </div>
    );
  }

  if (paragraphs.length === 0) {
    if (!showWhenEmpty) return null;
    return (
      <div
        className={`rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center ${className}`}
      >
        <FileText size={20} className="mx-auto text-slate-400 mb-2" />
        <p className="text-xs font-medium text-slate-500">{emptyPlaceholder}</p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden ${className}`}
    >
      {/* Header Bar */}
      <div className="border-b border-slate-100 bg-slate-50/60 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 border border-orange-100">
            <FileText size={17} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                {paragraphs.length} {paragraphs.length === 1 ? "paragraph" : "paragraphs"} • {wordCount} words
              </span>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                  <CheckCheck size={12} />
                  Saved
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowFindReplace((v) => !v)}
            className={STUDIO_SECONDARY_BUTTON}
          >
            <Search size={13} />
            <span>Find &amp; Replace</span>
          </button>

          {onReset && (
            <button type="button" onClick={onReset} className={STUDIO_SECONDARY_BUTTON}>
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsEditMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              isEditMode
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                : "bg-orange-600 hover:bg-orange-700 text-white shadow-xs"
            }`}
          >
            {isEditMode ? (
              <>
                <Eye size={13} />
                <span>Done Editing</span>
              </>
            ) : (
              <>
                <Edit3 size={13} />
                <span>Edit Transcript</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Find & Replace Bar */}
      {showFindReplace && (
        <div className="border-b border-slate-100 bg-slate-50 px-5 sm:px-7 py-3 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder="Find word or name..."
              className={`${STUDIO_INPUT} pl-8 py-1.5 text-xs`}
            />
          </div>
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="Replace with..."
            className={`${STUDIO_INPUT} flex-1 py-1.5 text-xs`}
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
      )}

      {/* Editorial Paragraph Body — Uses the exact blog post font (.prose-editorial / --font-editorial) */}
      <div className="px-5 sm:px-8 py-6 max-h-[420px] overflow-y-auto space-y-5 bg-white">
        {paragraphs.map((para, idx) => {
          const startLabel = formatTime(para.startSeconds);
          const endLabel = formatTime(para.endSeconds);
          const timeLabel =
            startLabel && endLabel
              ? `${startLabel} – ${endLabel}`
              : startLabel
                ? startLabel
                : `¶ ${idx + 1}`;

          return (
            <div
              key={para.id}
              className="group relative rounded-2xl border border-transparent hover:border-slate-200/80 hover:bg-slate-50/40 px-3 py-2 -mx-3 transition"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[11px] font-semibold text-slate-400">
                  {timeLabel}
                </span>
                {!isEditMode && (
                  <button
                    type="button"
                    onClick={() => setIsEditMode(true)}
                    className="opacity-0 group-hover:opacity-100 text-[11px] font-bold text-orange-600 hover:text-orange-700 transition cursor-pointer"
                  >
                    Edit paragraph
                  </button>
                )}
              </div>

              {isEditMode ? (
                <textarea
                  value={para.text}
                  onChange={(e) => handleParagraphEdit(idx, e.target.value)}
                  rows={Math.max(2, Math.min(8, Math.ceil(para.text.length / 72)))}
                  style={{
                    fontFamily: "var(--font-editorial), Lora, Georgia, Cambria, serif",
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-[17px] sm:text-[18px] leading-[1.75] tracking-[-0.003em] text-slate-800 focus:bg-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 transition resize-y"
                />
              ) : (
                <p
                  onClick={() => setIsEditMode(true)}
                  title="Click to edit this paragraph"
                  style={{
                    fontFamily: "var(--font-editorial), Lora, Georgia, Cambria, serif",
                  }}
                  className="prose-editorial !mb-0 text-[17px] sm:text-[18px] leading-[1.8] tracking-[-0.003em] text-slate-800 cursor-text"
                >
                  {para.text}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Optional AI JSON Trigger Footer */}
      {onGenerateAiJson && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 font-medium">
            {isAiJsonReady ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
                <CheckCheck size={14} />
                {aiJsonReadyLabel}
              </span>
            ) : (
              <span>Looks good? AI will build your structured scene JSON from this edited text.</span>
            )}
          </div>
          <button
            type="button"
            disabled={isGeneratingAiJson}
            onClick={() =>
              onGenerateAiJson(paragraphs.map((p) => p.text.trim()).filter(Boolean).join("\n\n"))
            }
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
          >
            {isGeneratingAiJson ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Building AI JSON...</span>
              </>
            ) : (
              <>
                <Sparkles size={14} />
                <span>{aiJsonButtonLabel}</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default EditorialTranscriptPanel;
