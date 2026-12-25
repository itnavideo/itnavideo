'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthContext';
import { supabase } from '@/lib/supabase/client';
import { getAuthRedirectUrl } from '@/lib/supabase/redirect';

function GoogleSvgIcon({ className = "w-5 h-5 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 10.03 0 12s.45 3.83 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

const CREATOR_AVATARS = [
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018755/USA_Male_YouTube_Creator_axj5rd.jpg',
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018755/UK_Female_Video_Agency_Owner_adhqor.jpg',
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/Saudi_Arabia_Female_Content_Creator_wycpcd.jpg',
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/USA_Female_Technology_Educator_rxlo0i.jpg',
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/Dubai_Male_Digital_Entrepreneur_zqsgit.jpg',
];

const HERO_SUPPORTING_PHRASES = [
  'Turn voiceovers into 16:9 YouTube videos.',
  'Turn raw facecam into 9:16 Reels & Shorts.',
  'Get studio captions, B-roll & visuals in minutes.',
] as const;

export default function Hero() {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % HERO_SUPPORTING_PHRASES.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, []);

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getAuthRedirectUrl('/dashboard'),
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      console.error('Google sign-in error:', err);
      window.location.href = '/login?mode=signup';
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <section className="relative overflow-hidden bg-white pt-8 pb-8 sm:pt-11 sm:pb-10 px-4 sm:px-6 lg:px-8 text-zinc-950 border-b border-zinc-200/80">

      {/* ───────────────────────────────────────────────────────────── */}
      {/* ATMOSPHERIC STUDIO LIGHTING & WARM AMBER-ORANGE AURAS         */}
      {/* ───────────────────────────────────────────────────────────── */}
      {/* Subtle Dot-Matrix Grid with Center Radial Vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] [background-size:28px_28px] opacity-60"
        style={{
          maskImage: 'radial-gradient(ellipse 90% 70% at 50% 25%, black 40%, transparent 90%)',
          WebkitMaskImage: 'radial-gradient(ellipse 90% 70% at 50% 25%, black 40%, transparent 90%)',
        }}
      />

      {/* Luminous Warm Orange Studio Halo (Hero Glow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -top-28 h-[460px] sm:h-[560px] w-[750px] sm:w-[1000px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{
          background: 'radial-gradient(ellipse 65% 45% at 50% 35%, rgba(249, 115, 22, 0.09) 0%, rgba(234, 88, 12, 0.04) 40%, transparent 75%)',
        }}
      />

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MAIN HERO CONTENT STACK                                       */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="relative z-10 mx-auto max-w-5xl text-center">

        {/* Context Positioning Pill */}
        <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-orange-200/80 bg-orange-50/80 px-3.5 py-1 text-xs font-bold text-orange-700 shadow-2xs">
          <Sparkles size={13} className="text-orange-500" />
          <span>16:9 YouTube · 9:16 Reels · 15+ AI Studios</span>
        </div>

        {/* High-Impact Executive Headline with Radiant Sunset Orange Accent */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-[76px] font-black tracking-[-0.04em] text-zinc-950 leading-[1.06] sm:leading-[1.02] max-w-4xl mx-auto font-sans">
          Don&apos;t edit,{' '}
          <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 bg-clip-text text-transparent">
            just speak.
          </span>
        </h1>

        {/* Sophisticated Editorial Subtitle */}
        <p className="mx-auto mt-3 sm:mt-4 max-w-2xl text-base sm:text-xl font-normal leading-relaxed text-zinc-600 font-sans px-3">
          Upload audio or video. Get a complete, studio-quality video in minutes with AI.
        </p>

        {/* Subtle Fixed-Height Handwritten Rotating Supporting Phrase (CLS = 0) */}
        <div
          aria-live="off"
          className="relative mx-auto mt-2.5 h-11 sm:h-12 max-w-xl overflow-hidden px-3"
        >
          {HERO_SUPPORTING_PHRASES.map((phrase, idx) => {
            const isActive = idx === phraseIndex;
            const isPrev = idx === (phraseIndex - 1 + HERO_SUPPORTING_PHRASES.length) % HERO_SUPPORTING_PHRASES.length;
            return (
              <p
                key={phrase}
                aria-hidden={!isActive}
                style={{ fontFamily: 'var(--font-caveat), "Caveat", cursive' }}
                className={`absolute inset-x-3 top-0 flex h-full items-center justify-center truncate text-2xl sm:text-[28px] font-bold tracking-wide text-orange-600 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
                  isActive
                    ? 'opacity-100 translate-y-0'
                    : isPrev
                    ? 'opacity-0 -translate-y-2 pointer-events-none'
                    : 'opacity-0 translate-y-2 pointer-events-none'
                }`}
              >
                <span className="relative inline-flex items-center px-1.5 truncate">
                  <span className="truncate">{phrase}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 220 10"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute -bottom-0.5 left-0 h-2 w-full text-amber-400/75"
                  >
                    <path
                      d="M2 7 C 60 2, 160 2, 218 6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </p>
            );
          })}
        </div>

        {/* ───────────────────────────────────────────────────────────── */}
        {/* DUAL CTA BUTTONS & HANDWRITTEN ANNOTATION (INSPIRED DESIGN)   */}
        {/* ───────────────────────────────────────────────────────────── */}
        <div className="mt-5 sm:mt-6 flex flex-col items-center">
          {/* Dual Action Buttons Row + Handwritten Annotation */}
          {authLoading ? (
            /* Skeleton placeholder while checking auth session to prevent guest-CTA flicker */
            <div
              aria-busy="true"
              aria-label="Checking session"
              className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto z-10"
            >
              <div className="h-[50px] sm:h-[58px] w-full sm:w-48 rounded-full sm:rounded-2xl bg-zinc-200/70 animate-pulse" />
              <div className="h-[50px] sm:h-[58px] w-full sm:w-56 rounded-full sm:rounded-2xl bg-orange-200/60 animate-pulse" />
            </div>
          ) : user ? (
            /* Logged-in user CTA: Welcome Back + Go to Dashboard */
            <div className="flex flex-col items-center gap-3 w-full sm:w-auto z-10">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>
                  Welcome Back{user.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}!
                </span>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
                <Link
                  href="/dashboard"
                  className="w-full sm:w-auto group inline-flex items-center justify-center gap-2.5 rounded-full sm:rounded-2xl bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:via-amber-500 hover:to-orange-600 px-8 sm:px-9 py-3.5 sm:py-4 text-sm sm:text-base font-extrabold text-white shadow-[0_12px_28px_-6px_rgba(249,115,22,0.45),0_4px_16px_rgba(249,115,22,0.2)] hover:shadow-[0_16px_36px_-6px_rgba(249,115,22,0.6)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  <LayoutDashboard size={18} className="text-white" />
                  <span>Go to Dashboard</span>
                  <ArrowRight size={17} strokeWidth={2.5} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <a
                  href="#video-types"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full sm:rounded-2xl border border-zinc-200/90 bg-white hover:bg-zinc-50 hover:border-zinc-300 px-6 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-zinc-700 shadow-2xs transition-all duration-200 cursor-pointer"
                >
                  <span>Explore Studios ↓</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="relative flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto z-10">
              {/* Handwritten note with curved doodle arrow pointing to CTA buttons (Desktop / Tablet) */}
              <div className="hidden lg:flex items-center gap-1 absolute -left-60 top-1/2 -translate-y-1/2 -rotate-6 pointer-events-none select-none z-20">
                <div className="text-left font-['Caveat',cursive] text-lg xl:text-xl font-bold text-emerald-600 leading-tight whitespace-nowrap">
                  <span>Set up once.</span>
                  <br />
                  <span>Create videos on repeat</span>
                </div>
                <svg
                  className="w-8 h-8 text-emerald-600 shrink-0 -mt-2 ml-0.5"
                  viewBox="0 0 40 40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {/* Hand-drawn curved arrow pointing right-up toward the CTA buttons */}
                  <path d="M6 26 C14 14, 22 10, 34 12" />
                  <path d="M26 6 L34 12 L26 18" />
                </svg>
              </div>

              {/* Button 1: Join with Google */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 rounded-full sm:rounded-2xl border border-zinc-200/90 bg-white hover:bg-zinc-50 hover:border-zinc-300 px-6 sm:px-7 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-zinc-800 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer group active:scale-[0.98]"
              >
                <GoogleSvgIcon className="w-5 h-5 shrink-0" />
                <span>{isGoogleLoading ? 'Connecting...' : 'Join with Google'}</span>
              </button>

              {/* Button 2: Get Started for Free */}
              <Link
                href="/dashboard"
                className="w-full sm:w-auto group inline-flex items-center justify-center gap-2.5 rounded-full sm:rounded-2xl bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:via-amber-500 hover:to-orange-600 px-7 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-extrabold text-white shadow-[0_12px_28px_-6px_rgba(249,115,22,0.45),0_4px_16px_rgba(249,115,22,0.2)] hover:shadow-[0_16px_36px_-6px_rgba(249,115,22,0.6)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <Sparkles size={17} className="text-white group-hover:rotate-12 transition-transform" />
                <span>Get Started for Free</span>
                <ArrowRight size={17} strokeWidth={2.5} className="group-hover:translate-x-1 transition-transform" />
              </Link>

              {/* Button 3: Explore Studios */}
              <a
                href="#video-types"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full sm:rounded-2xl border border-zinc-200/90 bg-white hover:bg-zinc-50 hover:border-zinc-300 px-5 py-3.5 sm:py-4 text-sm font-bold text-zinc-700 shadow-2xs transition-all duration-200 cursor-pointer"
              >
                <span>Explore Studios ↓</span>
              </a>
            </div>
          )}

          {/* Social Proof Strip: Creator Avatars + 5 Gold Stars */}
          <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-center gap-3">
            <div className="flex -space-x-2 overflow-hidden items-center py-0.5">
              {CREATOR_AVATARS.map((avatar, idx) => (
                <img
                  key={idx}
                  src={avatar}
                  alt="Creator avatar"
                  width={32}
                  height={32}
                  loading="eager"
                  decoding="async"
                  className="inline-block h-7 w-7 sm:h-8 sm:w-8 rounded-full ring-2 ring-white object-cover shadow-2xs"
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-zinc-700">
              <div className="flex items-center text-amber-500 text-xs tracking-wider">
                ★★★★★
              </div>
              <span className="font-semibold text-zinc-800">
                Used by 4,200+ creators & founders
              </span>
            </div>
          </div>
        </div>

        {/* ───────────────────────────────────────────────────────────── */}
        {/* STREAMLINED TRUST STRIP & PLAN PERKS                          */}
        {/* ───────────────────────────────────────────────────────────── */}
        <div className="mt-4 flex items-center justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3.5 rounded-full bg-zinc-100 px-4 sm:px-5 py-2 text-xs font-medium text-zinc-600">
            <span className="font-bold shrink-0 text-orange-600">
              New Users: 2 Free Videos One-Time (Any Studio)
            </span>
            <span className="text-zinc-300">•</span>
            <span className="text-zinc-600 shrink-0">
              No Credit Card Required
            </span>
            <span className="text-zinc-300 hidden md:inline">•</span>
            <span className="hidden md:inline-flex items-center gap-1 text-emerald-700 font-semibold shrink-0">
              <CheckCircle2 size={13} className="text-emerald-600" />
              No Watermark on Paid Plans
            </span>
          </div>
        </div>

      </div>
    </section>
  );
}
