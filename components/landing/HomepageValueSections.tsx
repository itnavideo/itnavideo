'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Captions,
  CheckCircle2,
  Cloud,
  Download,
  Film,
  Languages,
  ListChecks,
  LockKeyhole,
  MousePointerClick,
  Settings2,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import { HOMEPAGE_WORKFLOW_COUNT } from '@/constants/homepageWorkflows';

export function HomepageStorySection() {
  const storyRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = storyRef.current;
    if (!root) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.story-card-reveal',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.42,
          stagger: 0.1,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: root,
            start: 'top 84%',
            once: true,
          },
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={storyRef}
      aria-labelledby="story-heading"
      className="border-b border-stone-200/80 bg-slate-50/70 px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-8 lg:p-10 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Column: Context & Challenge */}
          <div className="story-card-reveal lg:col-span-7 flex flex-col justify-between space-y-5">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-orange-600 mb-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-600" />
                <span>Why Itnavideo</span>
              </div>

              <h2
                id="story-heading"
                className="text-2xl sm:text-3xl lg:text-[34px] font-black tracking-tight text-zinc-950 leading-[1.16]"
              >
                Creating Videos Shouldn&apos;t Take Away Time From What Matters.
              </h2>

              <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
                In 2027, videos have become one of the most powerful ways to grow online:
              </p>

              {/* 3 Scannable Use-Case Pills / Cards */}
              <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <p className="text-xs font-extrabold text-zinc-950">YouTube Creators</p>
                  <p className="mt-1 text-xs leading-snug text-slate-600">
                    Grow channels &amp; earn through AdSense.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <p className="text-xs font-extrabold text-zinc-950">Influencers</p>
                  <p className="mt-1 text-xs leading-snug text-slate-600">
                    Build Instagram presence &amp; sponsorships.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <p className="text-xs font-extrabold text-zinc-950">Businesses</p>
                  <p className="mt-1 text-xs leading-snug text-slate-600">
                    Reach customers &amp; promote products.
                  </p>
                </div>
              </div>
            </div>

            {/* Highlighted Challenge Block */}
            <div className="rounded-2xl border-l-4 border-orange-500 bg-orange-50/45 px-4 py-3.5 space-y-1.5">
              <p className="text-sm font-extrabold text-zinc-950">
                But here&apos;s the challenge: Not everyone has time to create and edit videos.
              </p>
              <p className="text-[13px] sm:text-sm leading-relaxed text-slate-600">
                Business owners need to focus on running their businesses. Professionals have full-time jobs. Even people with great content ideas often struggle to find the time, skills, or resources to turn them into professional videos.
              </p>
            </div>
          </div>

          {/* Right Column: High-Contrast Solution Card */}
          <div className="story-card-reveal lg:col-span-5 rounded-2xl bg-zinc-950 text-white p-6 sm:p-7 flex flex-col justify-between shadow-sm">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-orange-400">
                <Sparkles size={12} />
                <span>The Itnavideo Solution</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-snug">
                That&apos;s exactly why we built Itnavideo.
              </h3>

              {/* Quick 4-Step Visual Flow */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-zinc-200 pt-1">
                <span className="rounded-lg bg-white/10 px-2.5 py-1">1. Record</span>
                <span className="text-orange-400">→</span>
                <span className="rounded-lg bg-white/10 px-2.5 py-1">2. Upload</span>
                <span className="text-orange-400">→</span>
                <span className="rounded-lg bg-white/10 px-2.5 py-1">3. Pick Studio</span>
                <span className="text-orange-400">→</span>
                <span className="rounded-lg bg-orange-600 text-white px-2.5 py-1">4. Generate</span>
              </div>

              <p className="text-[13px] sm:text-sm leading-relaxed text-zinc-300">
                You don&apos;t need to spend hours learning video editing or manually putting everything together. Our AI takes care of the editing, visuals, captions, B-rolls, animations, and everything needed to create your final video — all within minutes.
              </p>

              <p className="text-[13px] sm:text-sm leading-relaxed text-zinc-400">
                Whether you want to create Instagram Reels, YouTube videos, or other types of content, Itnavideo gives you multiple AI video creation studios to choose from based on your needs.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10">
              <p className="text-sm font-extrabold text-white leading-snug">
                You focus on your work and ideas.{' '}
                <span className="text-orange-400">Let Itnavideo handle the video creation.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomepageTrustStrip() {
  const stripRef = useRef<HTMLElement | null>(null);
  const facts = [
    { label: '15+ AI Video Studios', Icon: ListChecks },
    { label: 'Ultra-Fast Cloud Rendering', Icon: Cloud },
    { label: 'English, Russian & 50+ Languages', Icon: Languages },
    { label: '1080p Full HD Export', Icon: CheckCircle2 },
  ];

  useEffect(() => {
    const root = stripRef.current;
    if (!root) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.trust-fact-card',
        { y: 10, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.32,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: root,
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={stripRef} aria-label="Platform facts" className="border-b border-stone-200/80 bg-white px-4 py-5 sm:px-6">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 lg:grid-cols-4">
        {facts.map(({ label, Icon }) => (
          <div key={label} className="trust-fact-card flex items-center justify-center gap-2.5 rounded-xl border border-stone-200/80 bg-white px-3.5 py-3 text-center text-xs font-bold text-slate-700 shadow-xs transition hover:border-orange-500/30 hover:text-zinc-950 hover:bg-orange-50/30">
            <Icon size={15} className="shrink-0 text-orange-600" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function StepIcon1() {
  return (
    <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-600 shrink-0">
      <Upload size={20} strokeWidth={2.2} />
    </div>
  );
}

function StepIcon2() {
  return (
    <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-600 shrink-0">
      <Sparkles size={20} strokeWidth={2.2} />
    </div>
  );
}

function StepIcon3() {
  return (
    <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-600 shrink-0">
      <Settings2 size={20} strokeWidth={2.2} />
    </div>
  );
}

function StepIcon4() {
  return (
    <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-600 shrink-0">
      <CheckCircle2 size={20} strokeWidth={2.2} />
    </div>
  );
}

export function PlatformJourney() {
  const [activeStep, setActiveStep] = useState<number>(0);

  const steps = [
    {
      number: 'STEP 01',
      title: '1. Smart Input & Ingest',
      sub: 'Drop your voiceover audio, podcast recording, or video files.',
      tag: 'Smart Input & B-Roll',
      imageUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797791740/Glossy_3D_Media_Upload_Hub_m3pdpw.png',
      imageAlt: 'Step 1: Smart Media Upload Hub',
    },
    {
      number: 'STEP 02',
      title: '2. AI Storyboard & Visual Matcher',
      sub: 'Cloud speech-to-text with semantic visual matching: spoken ideas are paired with rich cinematic B-roll and visual assets.',
      tag: 'Auto B-Roll & SFX',
      imageUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797791741/AI_Speech-to-Video_Workflow_eulmxa.png',
      imageAlt: 'Step 2: AI Speech-to-Video Workflow',
    },
    {
      number: 'STEP 03',
      title: '3. Storyboard Review',
      sub: 'Inspect scene visuals, subtitle styles, and timings before cloud render.',
      tag: 'Interactive Review',
      imageUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797791741/Futuristic_Video_Editor_Preview_Interface_xxddoy.png',
      imageAlt: 'Step 3: Video Editor Preview Interface',
    },
    {
      number: 'STEP 04',
      title: '4. 1080p Cloud Export',
      sub: 'Download crisp 1080p Full HD MP4 video ready to publish.',
      tag: '30 FPS Full HD',
      imageUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797791741/Glossy_1080p_Video_Download_Workflow_djtfwi.png',
      imageAlt: 'Step 4: 1080p Video Download Workflow',
    },
  ];

  const current = steps[activeStep] || steps[0];

  return (
    <section id="how-it-works" className="relative scroll-mt-20 border-b border-stone-200/80 bg-white px-4 py-16 sm:px-6 sm:py-24 overflow-hidden text-slate-900">
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-5xl font-sans">
            Simple 4-Step Creation.{' '}
            <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 bg-clip-text text-transparent">
              Zero Timeline Lag.
            </span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base max-w-2xl mx-auto">
            Upload &rarr; AI creates &rarr; Review &rarr; Download. From raw media to a polished 1080p Full HD video in seconds.
          </p>
        </div>

        {/* 2-Column Interactive Layout: Left 4 Steps with Small Transparent Thumbnails, Right Clean Showcase */}
        <div className="mt-12 sm:mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: 4 Interactive Creation Steps */}
          <div className="lg:col-span-6 space-y-3">
            {steps.map(({ number, title, sub, tag, imageUrl, imageAlt }, idx) => {
              const isActive = idx === activeStep;
              return (
                <button
                  key={number}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  onMouseEnter={() => setActiveStep(idx)}
                  className={`w-full text-left group relative flex items-center gap-4 rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'border-orange-500/40 bg-orange-50/25 shadow-xs ring-1 ring-orange-500/15'
                      : 'border-stone-200/80 bg-white hover:border-orange-500/30 hover:shadow-xs'
                  }`}
                >
                  {/* Small Transparent Step Visual (no extra border or background box) */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={imageAlt}
                    className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 object-contain select-none transition-transform duration-200 group-hover:scale-105"
                  />

                  {/* Step Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-full border border-orange-500/20 bg-orange-500/10 font-mono text-[10px] font-bold text-orange-700">
                        {number}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border border-stone-200/80 bg-stone-50 text-slate-600">
                        {tag}
                      </span>
                    </div>
                    <h3 className={`text-sm sm:text-base font-extrabold transition-colors ${
                      isActive ? 'text-[#FF5722]' : 'text-slate-900 group-hover:text-orange-600'
                    }`}>
                      {title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 leading-relaxed font-normal">
                      {sub}
                    </p>
                  </div>

                  {/* Stage Indicator */}
                  <div className="shrink-0 hidden sm:flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                    <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-[#FF5722]' : 'bg-stone-300'}`} />
                    <span>{idx + 1}/4</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Clean Transparent Visual Showcase (no extra box border or background fill) */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.imageUrl}
              alt={current.imageAlt}
              className="w-full max-w-md max-h-[380px] h-auto object-contain select-none transition-all duration-300"
            />
            <div className="mt-4 flex flex-col items-center gap-1.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-orange-600">
                {current.number} · {current.tag}
              </span>
              <p className="text-sm font-bold text-slate-800">{current.title}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function WhyItnavideo() {
  const stats = [
    {
      stat: '0',
      title: '0 Learning Curve',
      subtext: 'No timelines, no keyframes, no complex software.',
      Icon: MousePointerClick,
    },
    {
      stat: '60s',
      title: '60s Cloud Speed',
      subtext: 'Zero laptop heating, no heavy GPU/RAM needed.',
      Icon: Zap,
    },
    {
      stat: 'AI',
      title: 'Accents & Dialects',
      subtext: 'Accurately understands spoken accents and matches rich B-roll with kinetic subtitles.',
      Icon: Languages,
    },
    {
      stat: '1080p',
      title: 'Ready for Reels & YT',
      subtext: 'Pre-formatted 1080p Full HD video exports.',
      Icon: CheckCircle2,
    },
  ];

  return (
    <section className="relative border-b border-slate-100 bg-white px-4 py-12 sm:px-6 sm:py-16 text-slate-900">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">
            Built for creators,<br className="hidden sm:block" /> not editors.
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Pick the outcome you want. The studio handles scene timing, subtitles, pacing, and 1080p rendering — you just press render.
          </p>
          <Link
            href="/video-types"
            className="mt-7 inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3.5 text-xs sm:text-sm font-bold text-slate-800 shadow-xs transition hover:bg-stone-50 active:scale-95"
          >
            <span>Compare all {HOMEPAGE_WORKFLOW_COUNT} video studios</span>
            <ArrowRight size={15} className="text-orange-600" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {stats.map(({ stat, title, subtext, Icon }) => (
            <article key={title} className="group rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-xs transition-all duration-200 hover:border-orange-500/30 hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/10 text-orange-600 transition shrink-0">
                  <Icon size={18} />
                </span>
                <span className="rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-700 transition">
                  {stat}
                </span>
              </div>
              <h3 className="mt-4 text-sm sm:text-base font-extrabold text-slate-900">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 font-medium">{subtext}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomepageFinalCta() {
  return (
    <section className="relative border-t border-slate-100 bg-white px-4 py-14 sm:px-6 sm:py-20 overflow-hidden text-slate-900">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-stone-200/90 bg-white p-8 text-center shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-14">
        {/* Ambient Halo behind CTA */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[350px] w-[600px] max-w-full opacity-50 blur-3xl"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(249, 115, 22, 0.12) 0%, rgba(234, 88, 12, 0.05) 50%, transparent 75%)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-3xl">
          <h2 className="text-3xl font-black tracking-tight text-zinc-950 sm:text-5xl font-sans">
            Ready to create your first{' '}
            <span className="bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 bg-clip-text text-transparent">
              AI video?
            </span>
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-xs sm:text-sm font-semibold text-zinc-600">
            Instant Cloud Access • 1080p Full HD Export • 1 Min = 1 Credit
          </p>

          {/* Clean Direct CTA */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 px-8 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-orange-500/30 hover:shadow-orange-500/45 active:scale-95 transition-all duration-200 shrink-0 cursor-pointer"
            >
              <Sparkles size={16} className="text-white" />
              <span>Start Creating Free</span>
              <ArrowRight size={16} strokeWidth={2.5} />
            </Link>
          </div>

          <p className="mt-4 text-[11px] sm:text-xs text-slate-600 font-medium">
            New Users: 2 Free Videos (One-Time) • No Credit Card Required • No Watermark on Paid Plans
          </p>
        </div>
      </div>
    </section>
  );
}
