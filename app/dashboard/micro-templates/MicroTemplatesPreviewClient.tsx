'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import {
  createDefaultMainPipelineCaptionConfig,
  createDefaultMainPipelineVisualStyleConfig,
} from '@/lib/main-pipeline';
import {
  MicroTemplateRenderer,
  listApprovedMicroTemplates,
  resolveVisualTokensFromMainPipeline,
  type MainPipelineVisualContext,
  type MicroTemplateCategory,
  type MicroTemplateDefinition,
} from '@/video-components/visualLibraryIndex';

const FONT_CHOICES = [
  'Montserrat',
  'Plus Jakarta Sans',
  'Inter',
  'Playfair Display',
  'Bebas Neue',
];

interface GlobalPlaySignal {
  playing: boolean;
  version: number;
}

interface ApprovedTemplateCardProps {
  def: MicroTemplateDefinition;
  aspectRatio: '16:9' | '9:16';
  visualContext: MainPipelineVisualContext;
  fontFamily: string;
  scale: number;
  backgroundColor?: string;
  respectUserTheme: boolean;
  globalPlaySignal: GlobalPlaySignal | null;
}

function ApprovedTemplateCard({
  def,
  aspectRatio,
  visualContext,
  fontFamily,
  scale,
  backgroundColor,
  respectUserTheme,
  globalPlaySignal,
}: ApprovedTemplateCardProps) {
  const [timeSeconds, setTimeSeconds] = useState<number>(1.2);
  const [localPlay, setLocalPlay] = useState<{ playing: boolean; version: number }>({
    playing: false,
    version: 0,
  });
  const [headline, setHeadline] = useState<string>(def?.defaults?.headline ?? '');

  const isPlaying =
    globalPlaySignal && globalPlaySignal.version > localPlay.version
      ? globalPlaySignal.playing
      : localPlay.playing;
  const nextVersion = Math.max(localPlay.version, globalPlaySignal?.version ?? 0) + 1;

  useEffect(() => {
    if (!isPlaying) return;
    const duration = def.defaultDurationSec;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTimeSeconds((prev) => {
        const next = prev + dt;
        return next > duration ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [def.defaultDurationSec, isPlaying]);

  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="text-sm font-bold text-white">{def.name}</h2>
            {def.batch === 2 && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-orange-500/15 text-orange-300 border border-orange-500/30">
                Batch 2
              </span>
            )}
            {def.category && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white/5 text-slate-300 border border-white/10">
                {def.category}
              </span>
            )}
          </div>
          <p className="text-[11px] font-mono text-slate-400">{def.id}</p>
          <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{def.description}</p>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
          {def.status}
        </span>
      </div>

      <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3 flex items-center justify-center min-h-[240px]">
        <div
          className="rounded-lg overflow-hidden shadow-xl border border-white/10"
          style={{
            width: aspectRatio === '16:9' ? '100%' : 170,
            maxWidth: aspectRatio === '16:9' ? 480 : 170,
            aspectRatio: aspectRatio === '16:9' ? '16 / 9' : '9 / 16',
            backgroundImage: !backgroundColor
              ? 'linear-gradient(45deg, #18181b 25%, transparent 25%), linear-gradient(-45deg, #18181b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #18181b 75%), linear-gradient(-45deg, transparent 75%, #18181b 75%)'
              : undefined,
            backgroundSize: !backgroundColor ? '16px 16px' : undefined,
            backgroundPosition: !backgroundColor ? '0 0, 0 8px, 8px -8px, -8px 0' : undefined,
            backgroundColor: !backgroundColor ? '#09090b' : undefined,
          }}
        >
          <MicroTemplateRenderer
            templateId={def.id}
            aspectRatio={aspectRatio}
            timeSeconds={timeSeconds}
            durationSeconds={def.defaultDurationSec}
            visualContext={visualContext}
            headline={headline}
            sublabel={def?.defaults?.sublabel}
            badgeText={def?.defaults?.badgeText}
            showBadge={def?.defaultShowBadge ?? false}
            backgroundColor={backgroundColor}
            fontFamily={fontFamily}
            scale={scale}
            respectUserTheme={respectUserTheme}
            stepNumber={def?.defaults?.stepNumber}
            totalSteps={def?.defaults?.totalSteps}
            payload={def?.samplePayload}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setLocalPlay({ playing: !isPlaying, version: nextVersion })}
          className="p-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white transition"
          aria-label={isPlaying ? `Pause ${def.name}` : `Play ${def.name}`}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setTimeSeconds(0);
            setLocalPlay({ playing: true, version: nextVersion });
          }}
          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-slate-200 transition"
          aria-label={`Restart ${def.name}`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <input
          type="range"
          min={0}
          max={def.defaultDurationSec}
          step={0.02}
          value={timeSeconds}
          onChange={(e) => {
            setLocalPlay({ playing: false, version: nextVersion });
            setTimeSeconds(Number(e.target.value));
          }}
          className="flex-1 accent-orange-500"
        />
        <span className="text-[11px] font-mono text-slate-300 w-16 text-right">
          {timeSeconds.toFixed(1)}s
        </span>
      </div>

      <input
        type="text"
        value={headline}
        onChange={(e) => setHeadline(e.target.value)}
        aria-label={`Headline for ${def.name}`}
        className="w-full rounded-lg bg-zinc-950 border border-white/10 px-2.5 py-1.5 text-xs text-white"
      />
    </div>
  );
}

export default function MicroTemplatesPreviewClient() {
  const approvedTemplates = useMemo(() => listApprovedMicroTemplates(), []);
  const [filterMode, setFilterMode] = useState<'batch2' | 'all' | MicroTemplateCategory>('all');
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('single');
  const [singleIdx, setSingleIdx] = useState<number>(0);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');

  const visibleTemplates = useMemo(() => {
    const safeList = approvedTemplates.filter((t) => Boolean(t && t.defaults));
    if (filterMode === 'all') return safeList;
    if (filterMode === 'batch2') return safeList.filter((t) => t.batch === 2);
    return safeList.filter((t) => t.category === filterMode);
  }, [approvedTemplates, filterMode]);

  useEffect(() => {
    setSingleIdx(0);
  }, [filterMode]);

  useEffect(() => {
    if (viewMode !== 'single' || visibleTemplates.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') {
        setSingleIdx((p) => (p < visibleTemplates.length - 1 ? p + 1 : 0));
      }
      if (e.key === 'ArrowLeft') {
        setSingleIdx((p) => (p > 0 ? p - 1 : visibleTemplates.length - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, visibleTemplates.length]);
  const [fontFamily, setFontFamily] = useState<string>('Montserrat');
  const [bgTheme, setBgTheme] = useState<'transparent' | 'solid-white' | 'warm-cream' | 'dark-studio'>('transparent');
  const [scale, setScale] = useState<number>(1);
  const [globalPlaySignal, setGlobalPlaySignal] = useState<GlobalPlaySignal | null>(null);

  const visualContext = useMemo(() => {
    const visualStyle = createDefaultMainPipelineVisualStyleConfig(aspectRatio, {
      fontFamily,
      backgroundTheme: bgTheme === 'transparent' ? 'dark-studio' : bgTheme,
    });
    const captions = createDefaultMainPipelineCaptionConfig(aspectRatio);
    return resolveVisualTokensFromMainPipeline({
      aspectRatio,
      visualStyle,
      captions,
    });
  }, [aspectRatio, bgTheme, fontFamily]);

  return (
    <div className="min-h-screen bg-zinc-950 text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 bg-zinc-950/90 backdrop-blur border-b border-white/10 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Link>
          <span className="text-slate-600">/</span>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-orange-500" />
            <h1 className="text-sm font-bold">
              Micro-Templates ({visibleTemplates.length} / {approvedTemplates.length})
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as 'batch2' | 'all' | MicroTemplateCategory)}
            aria-label="Filter Templates"
            className="rounded-lg bg-zinc-900 border border-white/10 px-2.5 py-1.5 text-white"
          >
            <option value="batch2">Batch 2 · 15 New</option>
            <option value="all">All Approved ({approvedTemplates.length})</option>
            <option value="typography">Category: Typography</option>
            <option value="data-viz">Category: Data Viz</option>
            <option value="diagrams">Category: Diagrams</option>
            <option value="comparison">Category: Comparison</option>
            <option value="editorial">Category: Editorial</option>
          </select>
          <select
            value={bgTheme}
            onChange={(e) =>
              setBgTheme(e.target.value as 'transparent' | 'solid-white' | 'warm-cream' | 'dark-studio')
            }
            aria-label="Background Theme"
            className="rounded-lg bg-zinc-900 border border-white/10 px-2.5 py-1.5 text-white"
          >
            <option value="transparent">Bg: Transparent Alpha</option>
            <option value="solid-white">Bg: White (#FFFFFF)</option>
            <option value="warm-cream">Bg: Warm Cream</option>
            <option value="dark-studio">Bg: Dark Studio</option>
          </select>

          <select
            value={fontFamily}
            onChange={(e) => setFontFamily(e.target.value)}
            aria-label="Font Family"
            className="rounded-lg bg-zinc-900 border border-white/10 px-2.5 py-1.5 text-white"
          >
            {FONT_CHOICES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-slate-300">
            <span>Scale {scale.toFixed(2)}×</span>
            <input
              type="range"
              min={0.6}
              max={1.4}
              step={0.05}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="w-20 accent-orange-500"
            />
          </label>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setGlobalPlaySignal((prev) => ({ playing: true, version: (prev?.version ?? 0) + 1 }))
              }
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-slate-200 font-semibold transition"
            >
              Play All
            </button>
            <button
              type="button"
              onClick={() =>
                setGlobalPlaySignal((prev) => ({ playing: false, version: (prev?.version ?? 0) + 1 }))
              }
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-slate-200 font-semibold transition"
            >
              Pause All
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'single' ? 'grid' : 'single'))}
              className="px-3 py-1.5 rounded-lg font-semibold bg-zinc-900 border border-white/10 text-slate-200 hover:bg-zinc-800 transition"
            >
              {viewMode === 'single' ? 'Grid View' : '1-by-1 View'}
            </button>
            <button
              type="button"
              onClick={() => setAspectRatio('16:9')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                aspectRatio === '16:9'
                  ? 'bg-orange-600 text-white'
                  : 'bg-zinc-900 text-slate-300 hover:bg-zinc-800'
              }`}
            >
              16:9
            </button>
            <button
              type="button"
              onClick={() => setAspectRatio('9:16')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                aspectRatio === '9:16'
                  ? 'bg-orange-600 text-white'
                  : 'bg-zinc-900 text-slate-300 hover:bg-zinc-800'
              }`}
            >
              9:16
            </button>
          </div>
        </div>
      </header>

      {viewMode === 'single' && visibleTemplates[singleIdx] ? (
        <main className="flex-1 max-w-4xl w-full mx-auto p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-md bg-orange-600/20 border border-orange-500/30 px-2.5 py-1 text-xs font-bold text-orange-400">
              #{singleIdx + 1} / {visibleTemplates.length} · {visibleTemplates[singleIdx].name}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSingleIdx((p) => (p > 0 ? p - 1 : visibleTemplates.length - 1))}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white transition cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => setSingleIdx((p) => (p < visibleTemplates.length - 1 ? p + 1 : 0))}
                className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white transition cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>
          <ApprovedTemplateCard
            key={visibleTemplates[singleIdx].id}
            def={visibleTemplates[singleIdx]}
            aspectRatio={aspectRatio}
            visualContext={visualContext}
            fontFamily={fontFamily}
            scale={scale}
            backgroundColor={
              bgTheme === 'solid-white'
                ? '#FFFFFF'
                : bgTheme === 'warm-cream'
                  ? '#FFFBEB'
                  : bgTheme === 'dark-studio'
                    ? '#09090B'
                    : undefined
            }
            respectUserTheme={bgTheme !== 'transparent'}
            globalPlaySignal={globalPlaySignal}
          />
        </main>
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleTemplates.map((def) => (
            <ApprovedTemplateCard
              key={def.id}
              def={def}
              aspectRatio={aspectRatio}
              visualContext={visualContext}
              fontFamily={fontFamily}
              scale={scale}
              backgroundColor={
                bgTheme === 'solid-white'
                  ? '#FFFFFF'
                  : bgTheme === 'warm-cream'
                    ? '#FFFBEB'
                    : bgTheme === 'dark-studio'
                      ? '#09090B'
                      : undefined
              }
              respectUserTheme={bgTheme !== 'transparent'}
              globalPlaySignal={globalPlaySignal}
            />
          ))}
        </main>
      )}
    </div>
  );
}
