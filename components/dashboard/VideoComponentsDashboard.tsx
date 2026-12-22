'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  FolderGit2,
  Search,
  Sparkles,
  UserCheck,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  QuoteCard,
  type QuoteCardPaletteKey,
} from '@/video-components/components/QuoteCard';
import {
  Comparison,
  type ComparisonPaletteKey,
} from '@/video-components/components/Comparison';
import {
  StepList,
  type StepListPaletteKey,
} from '@/video-components/components/StepList';
import {
  StatCounter,
  type StatCounterPaletteKey,
} from '@/video-components/components/StatCounter';
import {
  LowerThird,
  type LowerThirdPaletteKey,
} from '@/video-components/components/LowerThird';
import {
  NumberedTitle,
  type NumberedTitlePaletteKey,
} from '@/video-components/components/NumberedTitle';
import {
  VIDEO_COMPONENTS_REGISTRY,
  type ThumbnailVariantKey,
  type VideoComponentCatalogItem,
} from '@/video-components/registry';
import {
  CREATOR_STYLE_FOLDERS,
  type CreatorComponentStyle,
} from '@/video-components/creators';
import { useAuth } from '@/components/auth/AuthContext';
import {
  PERMANENT_FOUNDER_EMAILS,
  PERMANENT_FOUNDER_USER_IDS,
} from '@/lib/billing/freeTierAccess';

function AnimatedThumbnail({ kind }: { kind: ThumbnailVariantKey }) {
  switch (kind) {
    case 'numbered':
      return (
        <div className="vc-th vc-t1">
          <div className="vc-tile vc-a" style={{ ['--d' as string]: '0s' }}>
            <span>3</span>
          </div>
          <div
            className="vc-a text-white font-extrabold uppercase tracking-tight leading-tight"
            style={{
              left: '35%',
              top: '34%',
              right: '6%',
              fontSize: '5.4cqw',
              textShadow: '0 0 2cqw rgba(160,190,255,0.65)',
              ['--d' as string]: '0.4s',
            }}
          >
            <div>Niche Mini Guides</div>
            <div style={{ color: '#93c5fd', fontSize: '4.4cqw' }}>and Ebooks</div>
          </div>
        </div>
      );
    case 'lowerThird':
      return (
        <div className="vc-th vc-t2">
          <div
            className="vc-lt vc-sl flex flex-col justify-center px-[4cqw]"
            style={{ width: '64%', height: '30%' }}
          >
            <div
              className="font-extrabold uppercase tracking-widest"
              style={{ fontSize: '2.4cqw', color: '#4aa3ff', position: 'static' }}
            >
              Speaker
            </div>
            <div
              className="font-extrabold text-white truncate"
              style={{ fontSize: '4.8cqw', lineHeight: 1.1, position: 'static' }}
            >
              Rahul Sharma
            </div>
            <div
              className="font-semibold uppercase truncate"
              style={{ fontSize: '2.5cqw', color: '#9cc4ff', position: 'static' }}
            >
              Founder, ItnaVideo
            </div>
          </div>
        </div>
      );
    case 'statCounter':
      return (
        <div className="vc-th vc-t3">
          <div className="vc-num vc-z" style={{ top: '18%' }}>
            $18,500
          </div>
          <div
            className="vc-a text-center font-bold uppercase tracking-widest text-white/90"
            style={{ left: 0, right: 0, top: '57%', fontSize: '3.2cqw', ['--d' as string]: '0.5s' }}
          >
            Monthly Revenue
          </div>
          <div
            className="vc-a flex justify-center"
            style={{ left: 0, right: 0, top: '71%', ['--d' as string]: '0.8s' }}
          >
            <span
              className="rounded-full px-[2.5cqw] py-[0.7cqw] font-extrabold"
              style={{
                position: 'static',
                fontSize: '3.1cqw',
                background: 'rgba(255,255,255,0.14)',
                color: '#46e3a0',
              }}
            >
              ▲ +825%
            </span>
          </div>
        </div>
      );
    case 'stepList':
      return (
        <div className="vc-th vc-t4">
          <div className="vc-r vc-a flex items-center gap-[2.5cqw]" style={{ top: '14%', ['--d' as string]: '0s' }}>
            <i className="vc-c flex items-center justify-center font-extrabold text-white" style={{ position: 'static', flexShrink: 0, fontSize: '5cqw', fontStyle: 'normal' }}>1</i>
            <span className="font-semibold text-white truncate" style={{ position: 'static', fontSize: '4.2cqw' }}>Validate audience pain</span>
          </div>
          <div className="vc-r vc-a flex items-center gap-[2.5cqw]" style={{ top: '41%', ['--d' as string]: '0.5s' }}>
            <i className="vc-c flex items-center justify-center font-extrabold text-white" style={{ position: 'static', flexShrink: 0, fontSize: '5cqw', fontStyle: 'normal' }}>2</i>
            <span className="font-semibold text-white truncate" style={{ position: 'static', fontSize: '4.2cqw' }}>Build your templates</span>
          </div>
          <div className="vc-r vc-a flex items-center gap-[2.5cqw]" style={{ top: '68%', ['--d' as string]: '1s' }}>
            <i className="vc-c flex items-center justify-center font-extrabold text-white" style={{ position: 'static', flexShrink: 0, fontSize: '5cqw', fontStyle: 'normal' }}>3</i>
            <span className="font-semibold text-white truncate" style={{ position: 'static', fontSize: '4.2cqw' }}>Automate distribution</span>
          </div>
        </div>
      );
    case 'comparison':
      return (
        <div className="vc-th vc-t5">
          <div
            className="vc-cd vc-sl flex flex-col justify-center px-[3cqw] text-white"
            style={{ left: '6%', width: '38%' }}
          >
            <div className="font-extrabold uppercase truncate" style={{ position: 'static', fontSize: '3.6cqw', color: '#93c5fd' }}>
              Traditional
            </div>
            <div className="font-medium text-white/80 mt-[1.2cqw] truncate" style={{ position: 'static', fontSize: '3cqw' }}>
              ✕ Manual hours
            </div>
            <div className="font-medium text-white/80 mt-[0.6cqw] truncate" style={{ position: 'static', fontSize: '3cqw' }}>
              ✕ Burnout
            </div>
          </div>
          <div
            className="vc-cd vc-sr flex flex-col justify-center px-[3cqw] text-white"
            style={{ right: '6%', width: '38%', borderTopColor: '#4aa3ff' }}
          >
            <div className="font-extrabold uppercase truncate" style={{ position: 'static', fontSize: '3.6cqw', color: '#46e3a0' }}>
              ItnaVideo
            </div>
            <div className="font-medium text-white/90 mt-[1.2cqw] truncate" style={{ position: 'static', fontSize: '3cqw' }}>
              ✓ 2 Minutes
            </div>
            <div className="font-medium text-white/90 mt-[0.6cqw] truncate" style={{ position: 'static', fontSize: '3cqw' }}>
              ✓ Consistent
            </div>
          </div>
          <div className="vc-vs vc-z" style={{ ['--d' as string]: '0.5s' }}>
            VS
          </div>
        </div>
      );
    case 'quoteCard':
      return (
        <div className="vc-th vc-t6">
          <div className="vc-qm vc-z">&ldquo;</div>
          <div
            className="vc-a font-extrabold leading-snug"
            style={{
              left: '14%',
              right: '12%',
              top: '38%',
              fontSize: '4.6cqw',
              color: '#2c2b29',
              ['--d' as string]: '0.35s',
            }}
          >
            <span style={{ position: 'static', color: '#ea580c' }}>Consistency</span> beats intensity, every single time.
          </div>
          <div
            className="vc-a font-bold uppercase tracking-wider"
            style={{
              left: '14%',
              top: '74%',
              fontSize: '2.8cqw',
              color: '#6b655e',
              ['--d' as string]: '0.75s',
            }}
          >
            — Rahul Sharma · ItnaVideo
          </div>
        </div>
      );
    case 'barChart':
      return (
        <div className="vc-th" style={{ background: 'linear-gradient(135deg,#09122c,#142b6f)' }}>
          <div className="vc-a" style={{ left: '16%', bottom: '18%', width: '12%', height: '32%', background: '#38bdf8', borderRadius: '1.5cqw', ['--d' as string]: '0.1s' }} />
          <div className="vc-a" style={{ left: '34%', bottom: '18%', width: '12%', height: '50%', background: '#60a5fa', borderRadius: '1.5cqw', ['--d' as string]: '0.35s' }} />
          <div className="vc-a" style={{ left: '52%', bottom: '18%', width: '12%', height: '66%', background: '#818cf8', borderRadius: '1.5cqw', ['--d' as string]: '0.6s' }} />
          <div className="vc-a" style={{ left: '70%', bottom: '18%', width: '12%', height: '76%', background: '#f59e0b', borderRadius: '1.5cqw', ['--d' as string]: '0.85s' }} />
        </div>
      );
    case 'globe3d':
      return (
        <div className="vc-th" style={{ background: 'radial-gradient(circle at 50% 45%, #172554, #020617)' }}>
          <div
            className="vc-z"
            style={{
              left: '31%',
              top: '16%',
              width: '38cqw',
              height: '38cqw',
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 30%, #38bdf8, #1d4ed8 65%, #0f172a)',
              boxShadow: '0 0 6cqw rgba(56,189,248,0.45)',
            }}
          />
          <div
            className="vc-a"
            style={{
              left: '47%',
              top: '36%',
              width: '5cqw',
              height: '5cqw',
              borderRadius: '50%',
              background: '#facc15',
              boxShadow: '0 0 3cqw #facc15',
              ['--d' as string]: '0.7s',
            }}
          />
        </div>
      );
    case 'codeDiff':
      return (
        <div className="vc-th" style={{ background: 'linear-gradient(135deg,#0f172a,#1e293b)' }}>
          <i className="vc-w vc-g" style={{ left: '12%', top: '24%', width: '58%', height: '5cqw', background: '#ef4444', opacity: 0.85, ['--d' as string]: '0.2s' }} />
          <i className="vc-w vc-g" style={{ left: '12%', top: '42%', width: '68%', height: '5cqw', background: '#22c55e', ['--d' as string]: '0.6s' }} />
          <i className="vc-w vc-g" style={{ left: '12%', top: '60%', width: '48%', height: '5cqw', background: '#94a3b8', opacity: 0.6, ['--d' as string]: '0.9s' }} />
        </div>
      );
    case 'drawingStory':
      return (
        <div className="vc-th" style={{ background: 'linear-gradient(180deg,#fffbeb,#fef3c7)' }}>
          <div
            className="vc-z"
            style={{
              left: '26%',
              top: '22%',
              width: '22cqw',
              height: '22cqw',
              borderRadius: '50%',
              border: '1.8cqw solid #ea580c',
            }}
          />
          <i className="vc-w vc-g" style={{ left: '54%', top: '34%', width: '28%', height: '4cqw', background: '#1e293b', ['--d' as string]: '0.5s' }} />
          <i className="vc-w vc-g" style={{ left: '54%', top: '48%', width: '20%', height: '4cqw', background: '#ea580c', ['--d' as string]: '0.8s' }} />
        </div>
      );
    default:
      return (
        <div className="vc-th" style={{ background: 'linear-gradient(135deg,#1c2233,#2c3550)' }}>
          <i className="vc-w vc-g" style={{ left: '18%', top: '44%', width: '64%', opacity: 0.35 }} />
        </div>
      );
  }
}

export function VideoComponentsDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedCreatorId, setSelectedCreatorId] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<VideoComponentCatalogItem | null>(null);
  const [activeCreator, setActiveCreator] = useState<CreatorComponentStyle | null>(null);
  const [sheetTab, setSheetTab] = useState<'guide' | 'code'>('guide');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qcPalette, setQcPalette] = useState<QuoteCardPaletteKey>('blue');
  const [qcVariant, setQcVariant] = useState<0 | 1 | 2>(0);
  const [qcTimeSec, setQcTimeSec] = useState<number>(0);
  const [qcPlaying, setQcPlaying] = useState<boolean>(true);
  const [cpPalette, setCpPalette] = useState<ComparisonPaletteKey>('blue');
  const [cpVariant, setCpVariant] = useState<0 | 1 | 2>(0);
  const [slPalette, setSlPalette] = useState<StepListPaletteKey>('blue');
  const [slVariant, setSlVariant] = useState<0 | 1 | 2>(0);
  const [scPalette, setScPalette] = useState<StatCounterPaletteKey>('blue');
  const [scVariant, setScVariant] = useState<0 | 1 | 2>(0);
  const [ltPalette, setLtPalette] = useState<LowerThirdPaletteKey>('blue');
  const [ltVariant, setLtVariant] = useState<0 | 1 | 2>(0);
  const [ntPalette, setNtPalette] = useState<NumberedTitlePaletteKey>('blue');
  const [ntVariant, setNtVariant] = useState<0 | 1 | 2>(0);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(VIDEO_COMPONENTS_REGISTRY.map((d) => d.cat)));
    return ['All', ...unique];
  }, []);

  const selectedCreator = useMemo(
    () => CREATOR_STYLE_FOLDERS.find((c) => c.id === selectedCreatorId) || null,
    [selectedCreatorId]
  );

  const filteredItems = useMemo(() => {
    const t = query.trim().toLowerCase();
    return VIDEO_COMPONENTS_REGISTRY.filter((d) => {
      const catOk = selectedCategory === 'All' || d.cat === selectedCategory;
      const creatorOk = !selectedCreator || selectedCreator.recommendedComponents.includes(d.id);
      const searchOk =
        !t ||
        `${d.name} ${d.desc} ${d.cat} ${d.sourcePath}`.toLowerCase().includes(t);
      return catOk && creatorOk && searchOk;
    });
  }, [query, selectedCategory, selectedCreator]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveItem(null);
        setActiveCreator(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const isLivePreview =
      activeItem?.id === 'quote-card' ||
      activeItem?.id === 'comparison' ||
      activeItem?.id === 'step-list' ||
      activeItem?.id === 'stat-counter' ||
      activeItem?.id === 'lower-third' ||
      activeItem?.id === 'numbered-title';
    if (!isLivePreview || !qcPlaying) return;
    const loopDur =
      activeItem?.id === 'comparison'
        ? 7
        : activeItem?.id === 'stat-counter'
        ? 4.5
        : activeItem?.id === 'lower-third'
        ? 4
        : activeItem?.id === 'numbered-title'
        ? 4.2
        : 6;
    let raf = 0;
    let last = performance.now();
    let t = qcTimeSec >= loopDur ? 0 : qcTimeSec;
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      t = (t + dt) % loopDur;
      setQcTimeSec(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeItem?.id, qcPlaying]);

  const handleCopyCode = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const normalizedEmail = (user?.email || '').toLowerCase().trim();
  const isInternalUser =
    process.env.NODE_ENV === 'development' ||
    (Boolean(user) &&
      (PERMANENT_FOUNDER_EMAILS.has(normalizedEmail) ||
        normalizedEmail.includes('itnavideo') ||
        PERMANENT_FOUNDER_USER_IDS.has(user?.id || '')));

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f5f8] dark:bg-[#0f1117] text-sm text-[#5d6472]">
        Checking internal access...
      </div>
    );
  }

  if (!isInternalUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f4f5f8] dark:bg-[#0f1117] px-4 text-center">
        <h1 className="text-xl font-bold text-[#14161c] dark:text-[#eef0f5]">404 — Not Found</h1>
        <p className="mt-1 text-sm text-[#5d6472] dark:text-[#9aa1b0]">
          This internal engineering library is restricted to the Itnavideo team.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 rounded-xl bg-[#1f4fff] px-4 py-2 text-xs font-bold text-white"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f5f8] dark:bg-[#0f1117] text-[#14161c] dark:text-[#eef0f5] px-4 py-6 sm:px-6">
      <style>{`
        .vc-th{container-type:inline-size;position:relative;aspect-ratio:16/9;overflow:hidden;background:linear-gradient(180deg,#020a52,#0a2bc2)}
        .vc-th *{position:absolute}
        @keyframes vc-pop{0%{opacity:0;transform:translateY(25%)}18%,82%{opacity:1;transform:none}100%{opacity:0}}
        @keyframes vc-grow{0%{transform:scaleX(0);opacity:1}30%,82%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
        @keyframes vc-slide{0%{transform:translateX(-130%);opacity:0}20%,82%{transform:none;opacity:1}100%{opacity:0}}
        @keyframes vc-slider{0%{transform:translateX(130%);opacity:0}20%,82%{transform:none;opacity:1}100%{opacity:0}}
        @keyframes vc-zoom{0%{transform:scale(0);opacity:0}20%,82%{transform:scale(1);opacity:1}100%{opacity:0}}
        .vc-a{animation:vc-pop 4s infinite both;animation-delay:var(--d,0s)}
        .vc-g{animation:vc-grow 4s infinite both;animation-delay:var(--d,0s);transform-origin:left}
        .vc-sl{animation:vc-slide 4s infinite both;animation-delay:var(--d,0s)}
        .vc-sr{animation:vc-slider 4s infinite both;animation-delay:var(--d,0s)}
        .vc-z{animation:vc-zoom 4s infinite both;animation-delay:var(--d,0s)}
        .vc-w{background:#fff;border-radius:3cqw;height:4cqw}
        .vc-t1 .vc-tile{left:10%;top:27%;width:20%;height:46%;border-radius:2.5cqw;background:linear-gradient(145deg,#2f8bff,#1233e6);display:flex;align-items:center;justify-content:center;font:700 13cqw/1 Impact,Oswald,sans-serif;color:#f4f4f4}
        .vc-t1 .vc-tile span{position:static}
        .vc-t2{background:linear-gradient(135deg,#0f172a,#26344d)}
        .vc-t2 .vc-lt{left:6%;bottom:12%;width:52%;height:26%;background:rgba(6,14,50,.9);border-left:1.2cqw solid #2f8bff;border-radius:1.5cqw}
        .vc-t3 .vc-num{left:0;right:0;top:20%;text-align:center;font:800 17cqw/1 system-ui;color:#fff;text-shadow:0 0 4cqw rgba(160,190,255,.6)}
        .vc-t4 .vc-r{left:14%;width:72%;height:16%}
        .vc-t4 .vc-c{left:0;top:0;width:14cqw;height:14cqw;border-radius:50%;background:linear-gradient(145deg,#4aa3ff,#1f5bff)}
        .vc-t4 .vc-b{left:18cqw;top:4.5cqw;height:5cqw;width:52cqw;background:rgba(255,255,255,.85);border-radius:3cqw}
        .vc-t5 .vc-cd{top:20%;height:60%;width:36%;background:rgba(255,255,255,.12);border-radius:2cqw;border-top:1cqw solid #7b8cff}
        .vc-t5 .vc-vs{left:calc(50% - 7cqw);top:calc(50% - 7cqw);width:14cqw;height:14cqw;border-radius:50%;background:linear-gradient(145deg,#4aa3ff,#1f5bff);color:#fff;font:800 5cqw/14cqw system-ui;text-align:center}
        .vc-t6{background:linear-gradient(180deg,#faf6f2,#f1e9df)}
        .vc-t6 .vc-qm{left:12%;top:2%;font:700 30cqw/1 Georgia,serif;color:#ea580c}
        .vc-t6 .vc-ln{left:14%;height:4cqw;border-radius:2cqw;background:#2c293a;opacity:.85}
      `}</style>

      <div className="mx-auto max-w-[1040px] pb-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1">
              <FolderGit2 className="h-3.5 w-3.5" />
              <span>video-components/ · {VIDEO_COMPONENTS_REGISTRY.length} Components</span>
            </div>
            <h1 className="text-[22px] sm:text-2xl font-extrabold tracking-tight">
              Video Components
            </h1>
            <p className="text-[13px] text-[#5d6472] dark:text-[#9aa1b0]">
              Reusable animated building blocks · live preview · creator style folders · copy code
            </p>
          </div>
          <Link
            href="/dashboard/faceless-video"
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-[#1f4fff] hover:bg-blue-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Open Faceless 16:9 Studio
          </Link>
        </div>

        {/* Creator Style Folders Strip */}
        <div className="mb-5 rounded-2xl border border-[#dfe2ea] dark:border-[#2c313e] bg-white dark:bg-[#1a1d26] p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold">
              <UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>Top Creator Style Folders</span>
              <span className="text-[11px] font-mono text-[#5d6472] dark:text-[#9aa1b0]">
                (video-components/creators/*)
              </span>
            </div>
            {selectedCreatorId ? (
              <button
                type="button"
                onClick={() => setSelectedCreatorId(null)}
                className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Show all components
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {CREATOR_STYLE_FOLDERS.map((cr) => {
              const isSelected = selectedCreatorId === cr.id;
              return (
                <div
                  key={cr.id}
                  onClick={() =>
                    setSelectedCreatorId((prev) => (prev === cr.id ? null : cr.id))
                  }
                  className={`group rounded-xl border p-2.5 cursor-pointer transition flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-[#1f4fff] bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-[#1f4fff]'
                      : 'border-[#dfe2ea] dark:border-[#2c313e] hover:border-blue-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="h-8 w-8 rounded-lg shrink-0 flex items-center justify-center text-xs font-black border border-black/10"
                      style={{
                        background: cr.palette.background,
                        color: cr.palette.accent,
                      }}
                    >
                      {cr.name
                        .split(' ')
                        .map((w) => w[0])
                        .join('')}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{cr.name}</div>
                      <div className="text-[10.5px] font-mono text-[#5d6472] dark:text-[#9aa1b0] truncate">
                        creators/{cr.id}/
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveCreator(cr);
                    }}
                    className="px-2 py-1 rounded-lg bg-[#f4f5f8] dark:bg-[#0f1117] border border-[#dfe2ea] dark:border-[#2c313e] text-[10px] font-bold hover:border-blue-500 cursor-pointer shrink-0"
                  >
                    Tokens
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="h-4 w-4 text-[#5d6472] dark:text-[#9aa1b0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components (title, stats, steps, globe, charts...)"
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#dfe2ea] dark:border-[#2c313e] bg-white dark:bg-[#1a1d26] text-sm outline-none focus:border-[#1f4fff]"
          />
        </div>

        {/* Category Filter Chips */}
        <div className="flex gap-2 overflow-x-auto py-3 scrollbar-none">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`flex-none px-3.5 py-1.5 rounded-full border text-[13px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#1f4fff] border-[#1f4fff] text-white'
                    : 'bg-white dark:bg-[#1a1d26] border-[#dfe2ea] dark:border-[#2c313e] text-[#14161c] dark:text-[#eef0f5] hover:border-blue-400'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center text-[#5d6472] dark:text-[#9aa1b0] py-12 text-sm">
            Koi component nahi mila.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-1">
            {filteredItems.map((item) => {
              const isSoon = item.status === 'Soon';
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isSoon}
                  onClick={() => {
                    setSheetTab('guide');
                    setActiveItem(item);
                  }}
                  className={`block w-full text-left rounded-[14px] border border-[#dfe2ea] dark:border-[#2c313e] bg-white dark:bg-[#1a1d26] overflow-hidden transition ${
                    isSoon
                      ? 'opacity-60 cursor-default'
                      : 'cursor-pointer hover:border-[#1f4fff]/60 hover:shadow-md'
                  }`}
                >
                  <AnimatedThumbnail kind={item.th} />
                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2 font-bold text-[15px]">
                      <span>{item.name}</span>
                      <span
                        className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full text-white ${
                          isSoon ? 'bg-[#8a93a6]' : 'bg-[#1f9d62]'
                        }`}
                      >
                        {isSoon ? 'Coming next' : 'Ready'}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#5d6472] dark:text-[#9aa1b0] mt-1 leading-snug">
                      {item.desc}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#f4f5f8] dark:bg-[#0f1117] border border-[#dfe2ea] dark:border-[#2c313e] text-[#5d6472] dark:text-[#9aa1b0]">
                        {item.cat}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#f4f5f8] dark:bg-[#0f1117] border border-[#dfe2ea] dark:border-[#2c313e] text-[#5d6472] dark:text-[#9aa1b0]">
                        {item.meta}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Component Detail Sheet */}
      {activeItem ? (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="w-full max-w-[760px] max-h-[88vh] overflow-y-auto bg-white dark:bg-[#1a1d26] rounded-t-[18px] sm:rounded-[18px] p-5 border border-[#dfe2ea] dark:border-[#2c313e] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{activeItem.name}</h2>
                <p className="text-xs font-mono text-[#5d6472] dark:text-[#9aa1b0] mt-0.5">
                  {activeItem.sourcePath}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-xl overflow-hidden border border-[#dfe2ea] dark:border-[#2c313e]">
              {activeItem.id === 'quote-card' ? (
                <div>
                  <div className="relative aspect-video w-full overflow-hidden">
                    <QuoteCard
                      quote="Consistency beats intensity, every single time."
                      author="Rahul Sharma"
                      role="Founder, ItnaVideo"
                      highlight={['consistency']}
                      palette={qcPalette}
                      variant={qcVariant}
                      durationSec={6}
                      timeSec={qcTimeSec}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f4f5f8] dark:bg-[#0f1117] px-3 py-2 border-t border-[#dfe2ea] dark:border-[#2c313e] text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Palette:</span>
                      {(['blue', 'emerald', 'sunset', 'paper'] as QuoteCardPaletteKey[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setQcPalette(p)}
                          className={`px-2 py-0.5 rounded-md font-semibold capitalize cursor-pointer ${
                            qcPalette === p
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Variant:</span>
                      {([0, 1, 2] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            setQcVariant(v);
                            setQcTimeSec(0);
                            setQcPlaying(true);
                          }}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            qcVariant === v
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          v{v}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setQcTimeSec(0);
                          setQcPlaying(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Replay
                      </button>
                    </div>
                  </div>
                </div>
              ) : activeItem.id === 'comparison' ? (
                <div>
                  <div className="relative aspect-video w-full overflow-hidden">
                    <Comparison
                      left="Traditional Grind"
                      right="Modern System"
                      leftPoints={[
                        'Manual editing for hours',
                        'Inconsistent quality',
                        'Burnout in 90 days',
                      ]}
                      rightPoints={[
                        'Automated in minutes',
                        'Consistent every time',
                        'Sustainable growth',
                      ]}
                      winner="right"
                      palette={cpPalette}
                      variant={cpVariant}
                      durationSec={7}
                      timeSec={qcTimeSec}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f4f5f8] dark:bg-[#0f1117] px-3 py-2 border-t border-[#dfe2ea] dark:border-[#2c313e] text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Palette:</span>
                      {(['blue', 'emerald', 'sunset', 'mono'] as ComparisonPaletteKey[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setCpPalette(p)}
                          className={`px-2 py-0.5 rounded-md font-semibold capitalize cursor-pointer ${
                            cpPalette === p
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Variant:</span>
                      {([0, 1, 2] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            setCpVariant(v);
                            setQcTimeSec(0);
                            setQcPlaying(true);
                          }}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            cpVariant === v
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          v{v}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setQcTimeSec(0);
                          setQcPlaying(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Replay
                      </button>
                    </div>
                  </div>
                </div>
              ) : activeItem.id === 'step-list' ? (
                <div>
                  <div className="relative aspect-video w-full overflow-hidden">
                    <StepList
                      title="Launch in 4 steps"
                      steps={[
                        'Validate audience pain',
                        'Build your templates',
                        'Automate distribution',
                        'Track and improve',
                      ]}
                      palette={slPalette}
                      variant={slVariant}
                      durationSec={6}
                      timeSec={qcTimeSec}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f4f5f8] dark:bg-[#0f1117] px-3 py-2 border-t border-[#dfe2ea] dark:border-[#2c313e] text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Palette:</span>
                      {(['blue', 'emerald', 'sunset', 'mono'] as StepListPaletteKey[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setSlPalette(p)}
                          className={`px-2 py-0.5 rounded-md font-semibold capitalize cursor-pointer ${
                            slPalette === p
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Variant:</span>
                      {([0, 1, 2] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            setSlVariant(v);
                            setQcTimeSec(0);
                            setQcPlaying(true);
                          }}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            slVariant === v
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          v{v}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setQcTimeSec(0);
                          setQcPlaying(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Replay
                      </button>
                    </div>
                  </div>
                </div>
              ) : activeItem.id === 'stat-counter' ? (
                <div>
                  <div className="relative aspect-video w-full overflow-hidden">
                    <StatCounter
                      value="$18,500"
                      label="Monthly revenue"
                      delta="+825%"
                      trend="up"
                      palette={scPalette}
                      variant={scVariant}
                      durationSec={4.5}
                      timeSec={qcTimeSec}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f4f5f8] dark:bg-[#0f1117] px-3 py-2 border-t border-[#dfe2ea] dark:border-[#2c313e] text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Palette:</span>
                      {(['blue', 'emerald', 'sunset', 'mono'] as StatCounterPaletteKey[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setScPalette(p)}
                          className={`px-2 py-0.5 rounded-md font-semibold capitalize cursor-pointer ${
                            scPalette === p
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Variant:</span>
                      {([0, 1, 2] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            setScVariant(v);
                            setQcTimeSec(0);
                            setQcPlaying(true);
                          }}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            scVariant === v
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          v{v}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setQcTimeSec(0);
                          setQcPlaying(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Replay
                      </button>
                    </div>
                  </div>
                </div>
              ) : activeItem.id === 'lower-third' ? (
                <div>
                  <div
                    className="relative aspect-video w-full overflow-hidden"
                    style={{
                      background:
                        'radial-gradient(circle at 70% 35%, #334155 0%, #0f172a 60%, #020617 100%)',
                    }}
                  >
                    <LowerThird
                      name="Rahul Sharma"
                      title="Founder, ItnaVideo"
                      tag="Speaker"
                      align="left"
                      palette={ltPalette}
                      variant={ltVariant}
                      durationSec={4}
                      timeSec={qcTimeSec}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f4f5f8] dark:bg-[#0f1117] px-3 py-2 border-t border-[#dfe2ea] dark:border-[#2c313e] text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Palette:</span>
                      {(['blue', 'emerald', 'sunset', 'light'] as LowerThirdPaletteKey[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setLtPalette(p)}
                          className={`px-2 py-0.5 rounded-md font-semibold capitalize cursor-pointer ${
                            ltPalette === p
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Variant:</span>
                      {([0, 1, 2] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            setLtVariant(v);
                            setQcTimeSec(0);
                            setQcPlaying(true);
                          }}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            ltVariant === v
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          v{v}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setQcTimeSec(0);
                          setQcPlaying(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Replay
                      </button>
                    </div>
                  </div>
                </div>
              ) : activeItem.id === 'numbered-title' ? (
                <div>
                  <div className="relative aspect-video w-full overflow-hidden">
                    <NumberedTitle
                      number={3}
                      lines={['Niche Mini Guides', 'and Ebooks']}
                      palette={ntPalette}
                      variant={ntVariant}
                      durationSec={4.2}
                      timeSec={qcTimeSec}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f4f5f8] dark:bg-[#0f1117] px-3 py-2 border-t border-[#dfe2ea] dark:border-[#2c313e] text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Palette:</span>
                      {(['blue', 'emerald', 'sunset', 'mono'] as NumberedTitlePaletteKey[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setNtPalette(p)}
                          className={`px-2 py-0.5 rounded-md font-semibold capitalize cursor-pointer ${
                            ntPalette === p
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#5d6472]">Variant:</span>
                      {([0, 1, 2] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            setNtVariant(v);
                            setQcTimeSec(0);
                            setQcPlaying(true);
                          }}
                          className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                            ntVariant === v
                              ? 'bg-[#1f4fff] text-white'
                              : 'bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e]'
                          }`}
                        >
                          v{v}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setQcTimeSec(0);
                          setQcPlaying(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1d26] border border-[#dfe2ea] dark:border-[#2c313e] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Replay
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <AnimatedThumbnail kind={activeItem.th} />
              )}
            </div>

            <div className="flex items-center gap-2 mt-4 border-b border-[#dfe2ea] dark:border-[#2c313e] pb-2">
              <button
                type="button"
                onClick={() => setSheetTab('guide')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  sheetTab === 'guide'
                    ? 'bg-[#1f4fff] text-white'
                    : 'text-[#5d6472] dark:text-[#9aa1b0] hover:bg-black/5'
                }`}
              >
                Guide &amp; Props
              </button>
              <button
                type="button"
                onClick={() => setSheetTab('code')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  sheetTab === 'code'
                    ? 'bg-[#1f4fff] text-white'
                    : 'text-[#5d6472] dark:text-[#9aa1b0] hover:bg-black/5'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Sample Code
              </button>
            </div>

            {sheetTab === 'guide' ? (
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-[#5d6472] dark:text-[#9aa1b0]">{activeItem.desc}</p>

                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#5d6472] dark:text-[#9aa1b0] mb-1">
                    Use it for
                  </h3>
                  <ul className="list-disc pl-5 space-y-0.5 text-[13.5px]">
                    {activeItem.when.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#5d6472] dark:text-[#9aa1b0] mb-1">
                    Avoid
                  </h3>
                  <ul className="list-disc pl-5 space-y-0.5 text-[13.5px]">
                    {activeItem.avoid.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#5d6472] dark:text-[#9aa1b0] mb-1">
                    Benefits
                  </h3>
                  <ul className="list-disc pl-5 space-y-0.5 text-[13.5px]">
                    {activeItem.benefits.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#5d6472] dark:text-[#9aa1b0] mb-1.5">
                    Props
                  </h3>
                  <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
                    {activeItem.props.map(([k, v]) => (
                      <React.Fragment key={k}>
                        <b className="font-mono font-semibold">{k}</b>
                        <span className="text-[#5d6472] dark:text-[#9aa1b0]">{v}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3">
                <div className="relative rounded-xl bg-[#090d16] text-slate-100 p-4 font-mono text-xs overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(activeItem.id, activeItem.sampleCode)}
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-sans font-semibold cursor-pointer"
                  >
                    {copiedId === activeItem.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                  <pre className="pr-16">{activeItem.sampleCode}</pre>
                </div>
              </div>
            )}

            <div className="flex gap-2.5 mt-5">
              <Link
                href="/dashboard/faceless-video"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1f4fff] hover:bg-blue-700 py-3 px-4 text-sm font-bold text-white"
              >
                <span>Use in Faceless 16:9 Studio</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="rounded-xl border border-[#dfe2ea] dark:border-[#2c313e] px-5 py-3 text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Creator Style Detail Modal */}
      {activeCreator ? (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveCreator(null)}
        >
          <div
            className="w-full max-w-[540px] bg-white dark:bg-[#1a1d26] rounded-t-[18px] sm:rounded-[18px] p-5 border border-[#dfe2ea] dark:border-[#2c313e] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{activeCreator.name}</h2>
                <p className="text-xs font-mono text-[#5d6472] dark:text-[#9aa1b0]">
                  video-components/creators/{activeCreator.id}/style.ts · {activeCreator.handle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCreator(null)}
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-[#5d6472] dark:text-[#9aa1b0] mt-2">
              {activeCreator.tagline}
            </p>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {Object.entries(activeCreator.palette).map(([k, hex]) => (
                <div key={k} className="text-center">
                  <div
                    className="h-10 rounded-lg border border-black/15"
                    style={{ background: hex }}
                  />
                  <div className="text-[10px] font-mono mt-1 truncate">{hex}</div>
                  <div className="text-[9.5px] text-[#5d6472] dark:text-[#9aa1b0] truncate">
                    {k}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl bg-[#f4f5f8] dark:bg-[#0f1117] border border-[#dfe2ea] dark:border-[#2c313e] p-3 text-xs space-y-1">
              <div>
                <b>Heading Font:</b> {activeCreator.typography.headingFont} ·{' '}
                <b>Body:</b> {activeCreator.typography.bodyFont}
              </div>
              <div>
                <b>Pacing:</b> {activeCreator.motion.pacing} · <b>Transition:</b>{' '}
                {activeCreator.motion.transition} · <b>Captions:</b>{' '}
                {activeCreator.motion.captionStyle}
              </div>
            </div>

            <div className="flex gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCreatorId(activeCreator.id);
                  setActiveCreator(null);
                }}
                className="flex-1 rounded-xl bg-[#1f4fff] hover:bg-blue-700 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                Filter Components for {activeCreator.name}
              </button>
              <button
                type="button"
                onClick={() => setActiveCreator(null)}
                className="rounded-xl border border-[#dfe2ea] dark:border-[#2c313e] px-4 py-2.5 text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

