'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { SVG_ASSET_REGISTRY } from '@/svg-hub/elements/registry';
import { CURRENT_DRAFT_SVG, CURRENT_DRAFT_BATCH } from '@/svg-hub/elements/draft';

export const SvgAssetPicker = () => {
  const savedCount = SVG_ASSET_REGISTRY?.length || 0;
  const batch = CURRENT_DRAFT_BATCH && CURRENT_DRAFT_BATCH.length > 0 ? CURRENT_DRAFT_BATCH : null;
  const [reviewIndex, setReviewIndex] = useState(0);

  const isLibraryReview = !batch && !CURRENT_DRAFT_SVG && savedCount > 0;
  const activeSaved = isLibraryReview ? SVG_ASSET_REGISTRY[reviewIndex] : null;

  const goPrev = useCallback(() => {
    setReviewIndex((prev) => (prev > 0 ? prev - 1 : savedCount - 1));
  }, [savedCount]);

  const goNext = useCallback(() => {
    setReviewIndex((prev) => (prev < savedCount - 1 ? prev + 1 : 0));
  }, [savedCount]);

  useEffect(() => {
    if (!isLibraryReview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLibraryReview, goNext, goPrev]);

  return (
    <div className="w-full h-full flex flex-col bg-[#090B10] text-white overflow-hidden">
      {/* Minimal Full-Screen Header */}
      <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center rounded-md bg-orange-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
            SVG Studio
          </span>
          {batch ? (
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-white">
                Batch Review ({batch.length} SVGs)
              </h1>
              <span className="text-xs text-zinc-400">· Whiteboard & Faceless</span>
            </div>
          ) : CURRENT_DRAFT_SVG ? (
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-white">{CURRENT_DRAFT_SVG.name}</h1>
              <span className="text-xs text-zinc-400">· {CURRENT_DRAFT_SVG.category}</span>
            </div>
          ) : activeSaved ? (
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center rounded-md bg-orange-600/20 border border-orange-500/30 px-2 py-0.5 text-xs font-bold text-orange-400">
                #{reviewIndex + 1} / {savedCount}
              </span>
              <h1 className="text-base sm:text-lg font-bold text-white">{activeSaved.name}</h1>
              <span className="text-xs text-zinc-400">· {activeSaved.category}</span>
            </div>
          ) : (
            <h1 className="text-base sm:text-lg font-bold text-white">Ready for Next SVG</h1>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-400">
          {!batch && CURRENT_DRAFT_SVG && (
            <span>For: {CURRENT_DRAFT_SVG.videoTypes.join(' & ')}</span>
          )}
          {isLibraryReview && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-white hover:bg-white/10 transition cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={goNext}
                className="rounded-lg bg-orange-600 px-3 py-1.5 font-semibold text-white hover:bg-orange-500 transition cursor-pointer"
              >
                Next →
              </button>
            </div>
          )}
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-semibold text-zinc-200">
            Approved: {savedCount}
          </span>
        </div>
      </div>

      {/* Batch Grid Preview */}
      {batch ? (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {batch.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center justify-center rounded-md bg-orange-600/20 border border-orange-500/30 px-2 py-0.5 text-[11px] font-bold text-orange-400">
                    #{savedCount + idx + 1}
                  </span>
                  <h2 className="text-sm font-semibold text-white truncate">{item.name}</h2>
                </div>
                <span className="text-[11px] text-zinc-400 shrink-0">{item.category}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 h-[210px]">
                <div className="rounded-xl border border-slate-200 bg-white flex items-center justify-center p-4 relative">
                  {item.render({
                    color: '#0F172A',
                    strokeWidth: 2.3,
                    className: 'w-full h-full max-h-[150px]',
                  })}
                  <span className="absolute bottom-2 text-[10px] font-medium text-slate-500">
                    Whiteboard
                  </span>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-[#0F1219] flex items-center justify-center p-4 relative">
                  {item.render({
                    color: '#F97316',
                    strokeWidth: 2.3,
                    className: 'w-full h-full max-h-[150px]',
                  })}
                  <span className="absolute bottom-2 text-[10px] font-medium text-zinc-400">
                    Faceless
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : CURRENT_DRAFT_SVG ? (
        /* Full-Screen Single-SVG Dual-Canvas Preview */
        <div className="flex-1 min-h-0 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="h-full rounded-2xl border border-slate-200 bg-white flex flex-col items-center justify-center p-8 relative">
            {CURRENT_DRAFT_SVG.render({
              color: '#0F172A',
              strokeWidth: 2.5,
              className: 'w-full max-w-[680px] h-full max-h-[460px]',
            })}
            <span className="absolute bottom-4 text-xs font-semibold text-slate-500">
              Whiteboard Preview (Light)
            </span>
          </div>

          <div className="h-full rounded-2xl border border-zinc-800 bg-[#0F1219] flex flex-col items-center justify-center p-8 relative">
            {CURRENT_DRAFT_SVG.render({
              color: '#F97316',
              strokeWidth: 2.5,
              className: 'w-full max-w-[680px] h-full max-h-[460px]',
            })}
            <span className="absolute bottom-4 text-xs font-semibold text-zinc-400">
              Faceless Preview (Dark)
            </span>
          </div>
        </div>
      ) : activeSaved ? (
        /* Full-Screen 1-by-1 Library Review Mode */
        <div className="flex-1 min-h-0 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="h-full rounded-2xl border border-slate-200 bg-white flex flex-col items-center justify-center p-8 relative">
            {React.createElement(activeSaved.component, {
              size: 420,
              color: '#0F172A',
              strokeWidth: activeSaved.defaultProps?.strokeWidth ?? 2.2,
              className: 'w-full max-w-[540px] h-full max-h-[420px]',
            })}
            <span className="absolute bottom-4 text-xs font-semibold text-slate-500">
              Whiteboard Preview (Light)
            </span>
          </div>

          <div className="h-full rounded-2xl border border-zinc-800 bg-[#0F1219] flex flex-col items-center justify-center p-8 relative">
            {React.createElement(activeSaved.component, {
              size: 420,
              color: '#F97316',
              strokeWidth: activeSaved.defaultProps?.strokeWidth ?? 2.2,
              className: 'w-full max-w-[540px] h-full max-h-[420px]',
            })}
            <span className="absolute bottom-4 text-xs font-semibold text-zinc-400">
              Faceless Preview (Dark)
            </span>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-sm text-zinc-500">
          No draft SVG active. Ask Antigravity to generate the next SVG.
        </div>
      )}
    </div>
  );
};
