'use client';

import React from 'react';
import { Sparkles, ShieldCheck, Check } from 'lucide-react';

export interface WatermarkRemoverToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  mediaType?: 'video' | 'image' | 'both';
  className?: string;
  label?: string;
  description?: string;
}

export function WatermarkRemoverToggle({
  enabled,
  onChange,
  mediaType = 'both',
  className = '',
  label = 'Auto-Remove AI Watermark & Logos',
  description,
}: WatermarkRemoverToggleProps) {
  const defaultDesc =
    mediaType === 'video'
      ? 'Automatically crops corner watermarks from Google Veo 3, Sora, Runway & Luma video generators.'
      : mediaType === 'image'
      ? 'Automatically crops corner logos from Google Gemini, Midjourney, DALL-E & Flux images.'
      : 'Auto-crops corner watermarks from Google Veo 3, Sora, Runway, Midjourney & Gemini.';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={`group relative w-full text-left flex items-center justify-between gap-4 rounded-2xl border p-4 transition-all duration-200 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-1 ${
        enabled
          ? 'border-violet-300 bg-gradient-to-r from-violet-50/90 via-white to-orange-50/40 shadow-sm shadow-violet-500/10'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
      } ${className}`}
    >
      <div className="flex items-start gap-3.5">
        {/* Glow Icon Container */}
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
            enabled
              ? 'bg-violet-700 text-white shadow-md shadow-violet-700/25'
              : 'border border-slate-200 bg-slate-100 text-slate-500 group-hover:text-slate-800'
          }`}
        >
          <Sparkles size={18} className={enabled ? 'animate-pulse' : ''} />
        </div>

        {/* Text Info */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-slate-900 font-sans tracking-tight">
              {label}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                enabled
                  ? 'border border-violet-200 bg-violet-100 text-violet-800'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {mediaType === 'video' ? 'Veo 3 · Sora' : mediaType === 'image' ? 'Gemini · Midjourney' : 'Veo 3 · Gemini · Sora'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed max-w-xl">
            {description || defaultDesc}
          </p>
        </div>
      </div>

      {/* Modern Tactile Switch */}
      <div className="shrink-0 flex items-center" aria-hidden="true">
        <div
          className={`relative inline-flex items-center h-7 w-[48px] rounded-full transition-all duration-200 ease-out select-none ${
            enabled
              ? 'bg-violet-700 shadow-sm shadow-violet-700/25 ring-2 ring-violet-500/20'
              : 'bg-slate-200 border border-slate-300 shadow-inner'
          }`}
        >
          <span
            className={`inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-200 ease-out ${
              enabled ? 'translate-x-[23px] text-violet-700' : 'translate-x-1 text-slate-400'
            }`}
          >
            {enabled ? <Check size={11} strokeWidth={3} /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />}
          </span>
        </div>
      </div>
    </button>
  );
}
export default WatermarkRemoverToggle;

