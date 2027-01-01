'use client';

import React from 'react';
import { Check } from 'lucide-react';

interface StudioExportProgressViewProps {
  title?: string;
  mode?: string;
  percentage: number;
  isPreparingFile: boolean;
  secondsRemaining: number;
  liveElapsed: number;
  isReady: boolean;
  formatTimer: (sec: number) => string;
  formatTimeRemaining: (sec: number) => string;
  onCancel?: () => void;
}

export function StudioExportProgressView({
  title,
  mode,
  percentage,
  isPreparingFile,
  secondsRemaining,
  liveElapsed,
  isReady,
  formatTimer,
  formatTimeRemaining,
  onCancel,
}: StudioExportProgressViewProps) {
  const stages = [
    {
      label: 'Preparing assets',
      desc: 'Syncing voiceover, visuals, and captions',
      min: 0,
      doneAt: 25,
    },
    {
      label: 'Composing scenes',
      desc: 'Building transitions, typography, and motion',
      min: 25,
      doneAt: 65,
    },
    {
      label: 'Balancing audio and color',
      desc: 'Polishing sound levels and visual clarity',
      min: 65,
      doneAt: 90,
    },
    {
      label: 'Finalizing download',
      desc: 'Wrapping up your video',
      min: 90,
      doneAt: 101,
    },
  ];

  const activeStage =
    stages.find(
      (st, idx) =>
        !(percentage >= st.doneAt && !isPreparingFile && idx < 3) &&
        (percentage >= st.min || (idx === 3 && isPreparingFile))
    ) || stages[0];

  const clampedPct = Math.max(4, Math.min(100, percentage));

  return (
    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.55fr_0.95fr] gap-6 items-start">
      {/* Left Column: 16:9 Stage + Mini Timeline + Footer Controls */}
      <div className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {isPreparingFile ? 'Preparing your download' : 'Creating your video'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
              {title || 'Your Video'} · {mode === 'facelessVideo' ? '16:9 Cinema' : 'Studio Export'}
            </p>
          </div>
          <div className="text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums text-white leading-none">
            {percentage}
            <span className="text-2xl sm:text-3xl text-orange-500">%</span>
          </div>
        </div>

        {/* 16:9 Dark Studio Stage */}
        <div className="aspect-video w-full rounded-2xl border border-zinc-800/80 bg-[#07080C] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
          <div className="flex items-end justify-center gap-1.5 h-12 mb-4">
            {[35, 65, 95, 55, 80, 45, 70, 30, 50, 40, 60, 35].map((h, i) => (
              <span
                key={i}
                className={`w-1.5 rounded-full transition-all duration-500 ${
                  i < Math.max(3, Math.round((clampedPct / 100) * 12))
                    ? i % 2 === 0
                      ? 'bg-orange-500 animate-pulse'
                      : 'bg-amber-400 animate-pulse'
                    : 'bg-zinc-800'
                }`}
                style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }}
              />
            ))}
          </div>
          <p className="text-base sm:text-lg font-bold text-white">{activeStage.label}</p>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-md">{activeStage.desc}</p>
        </div>

        {/* Mini Timeline Strip (Visuals / Voiceover / Captions) */}
        <div className="relative rounded-2xl border border-zinc-800/80 bg-[#0B0D13] p-3.5 space-y-2 overflow-hidden">
          {[
            { name: 'Visuals', color: 'bg-orange-500', segments: 6 },
            { name: 'Voiceover', color: 'bg-amber-400', segments: 1 },
            { name: 'Captions', color: 'bg-amber-200', segments: 7 },
          ].map((track) => (
            <div key={track.name} className="flex items-center gap-3">
              <span className="w-16 shrink-0 text-[11px] font-medium text-zinc-400">{track.name}</span>
              <div className="relative flex-1 h-4 flex gap-1">
                {Array.from({ length: track.segments }).map((_, segIdx) => {
                  const segThreshold = ((segIdx + 1) / track.segments) * 100;
                  const isLit = clampedPct >= segThreshold - 100 / track.segments / 2;
                  return (
                    <div
                      key={segIdx}
                      className={`flex-1 rounded ${
                        isLit ? track.color : 'bg-zinc-800/80'
                      } transition-colors duration-500`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
          {/* Vertical Playhead */}
          <div
            className="pointer-events-none absolute top-2 bottom-2 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] transition-all duration-500"
            style={{ left: `calc(5.25rem + (100% - 6.25rem) * ${clampedPct / 100})` }}
          />
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-zinc-400">
            <span>
              Time left{' '}
              <strong className="text-white font-semibold">
                {formatTimeRemaining(secondsRemaining)}
              </strong>
            </span>
            <span className="text-zinc-700">·</span>
            <span>
              Elapsed <span className="font-mono text-zinc-200">{formatTimer(liveElapsed)}</span>
            </span>
          </div>
          {onCancel && !isReady && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Are you sure you want to cancel this export?')) {
                  onCancel();
                }
              }}
              className="px-3.5 py-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 hover:border-red-500/50 hover:text-red-400 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
            >
              Cancel export
            </button>
          )}
        </div>
      </div>

      {/* Right Sidebar: Production Steps & Safe-to-Close Card */}
      <div className="flex flex-col gap-4">
        <p className="text-sm font-bold text-white">Production steps</p>
        <div className="space-y-2.5">
          {stages.map((stage, idx) => {
            const isDone =
              percentage >= stage.doneAt && !isPreparingFile
                ? true
                : idx < 3 && percentage >= stage.doneAt;
            const isActive = !isDone && (percentage >= stage.min || (idx === 3 && isPreparingFile));
            return (
              <div
                key={stage.label}
                className={`flex items-start gap-3 rounded-xl px-4 py-3 border transition-colors ${
                  isActive
                    ? 'border-orange-500/40 bg-[#151210]'
                    : isDone
                      ? 'border-emerald-500/20 bg-[#0D1512]'
                      : 'border-zinc-800/70 bg-[#0E1016] opacity-60'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {isDone ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                      <Check size={13} />
                    </span>
                  ) : isActive ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 text-[11px] font-bold text-zinc-500">
                      {idx + 1}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-xs sm:text-sm font-semibold ${
                        isDone || isActive ? 'text-white' : 'text-zinc-400'
                      }`}
                    >
                      {stage.label}
                    </p>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        isDone
                          ? 'text-emerald-400'
                          : isActive
                            ? 'text-orange-400'
                            : 'text-zinc-500'
                      }`}
                    >
                      {isDone ? 'Done' : isActive ? 'In progress' : 'Waiting'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">{stage.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-emerald-500/25 bg-[#0C1914] px-4 py-3.5 space-y-1">
          <p className="text-xs font-bold text-emerald-400">You can close this tab</p>
          <p className="text-xs text-zinc-300 leading-relaxed">
            {isPreparingFile
              ? 'Finishing your video. Your download button will appear shortly.'
              : 'Your progress is saved and the video keeps building.'}
          </p>
        </div>
      </div>
    </div>
  );
}
