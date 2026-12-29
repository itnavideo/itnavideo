'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ArrowRight, PlayCircle } from 'lucide-react';
import { getOptimizedAvatarUrl } from '@/lib/utils';
import { useAuth } from '@/components/auth/AuthContext';

const CREATOR_AVATARS = [
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018755/USA_Male_YouTube_Creator_axj5rd.jpg',
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018755/UK_Female_Video_Agency_Owner_adhqor.jpg',
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/Saudi_Arabia_Female_Content_Creator_wycpcd.jpg',
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/USA_Female_Technology_Educator_rxlo0i.jpg',
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/Dubai_Male_Digital_Entrepreneur_zqsgit.jpg',
];

export default function Hero() {
  const { user } = useAuth();
  const heroRef = useRef<HTMLElement | null>(null);
  const generateHref = user ? '/dashboard/faceless-video' : '/login?next=/dashboard/faceless-video';

  useEffect(() => {
    const root = heroRef.current;
    if (!root) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-reveal',
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.36,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={heroRef} className="relative overflow-hidden bg-white pt-7 pb-8 sm:pt-12 sm:pb-12 px-4 sm:px-6 lg:px-8 text-zinc-950 border-b border-zinc-200/80">
      {/* Subtle Dot-Matrix Grid with Center Radial Vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] [background-size:28px_28px] opacity-55"
        style={{
          maskImage: 'radial-gradient(ellipse 90% 70% at 50% 25%, black 40%, transparent 90%)',
          WebkitMaskImage: 'radial-gradient(ellipse 90% 70% at 50% 25%, black 40%, transparent 90%)',
        }}
      />

      {/* Luminous Warm Orange Studio Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -top-28 h-[420px] sm:h-[520px] w-[720px] sm:w-[980px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% 35%, rgba(249, 115, 22, 0.09) 0%, rgba(234, 88, 12, 0.04) 40%, transparent 75%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        {/* Clear, Mobile-Balanced Headline */}
        <h1 className="hero-reveal text-[32px] leading-[1.12] sm:text-5xl md:text-6xl lg:text-[64px] font-black tracking-[-0.03em] text-zinc-950 sm:leading-[1.06] max-w-4xl mx-auto font-sans">
          Turn Your Audio Into Professional Videos{' '}
          <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 bg-clip-text text-transparent">
            With AI.
          </span>
        </h1>

        {/* Clear Value-Prop Subheading */}
        <p className="hero-reveal mx-auto mt-3.5 sm:mt-5 max-w-2xl text-[15px] sm:text-lg font-normal leading-relaxed text-zinc-600 font-sans px-1 sm:px-2">
          Just upload your audio and let AI handle the editing. Itnavideo automatically creates engaging videos with visuals, captions, B-rolls, animations, and more. No editing skills or hours of manual work required.
        </p>

        {/* Conversion-Focused Dual CTAs */}
        <div className="hero-reveal mt-6 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
          <Link
            href={generateHref}
            className="w-full sm:w-auto group inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:via-amber-500 hover:to-orange-600 px-7 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-extrabold text-white shadow-[0_10px_24px_-6px_rgba(249,115,22,0.45)] hover:shadow-[0_14px_30px_-6px_rgba(249,115,22,0.55)] active:scale-[0.98] transition-all duration-200 cursor-pointer"
          >
            <span>Generate Your Video</span>
            <ArrowRight size={17} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>

          <a
            href="#how-it-works"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 px-6 sm:px-7 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-zinc-800 shadow-2xs transition-all duration-200 cursor-pointer"
          >
            <PlayCircle size={18} className="text-orange-600" />
            <span>See How It Works</span>
          </a>
        </div>

        {/* Social Proof Strip */}
        <div className="hero-reveal mt-5 sm:mt-6 flex flex-wrap items-center justify-center gap-3">
          <div className="flex -space-x-2 overflow-hidden items-center py-0.5">
            {CREATOR_AVATARS.map((avatar, idx) => (
              <img
                key={idx}
                src={getOptimizedAvatarUrl(avatar, 64)}
                alt=""
                width={32}
                height={32}
                loading="eager"
                decoding="async"
                className="inline-block h-7 w-7 sm:h-8 sm:w-8 rounded-full ring-2 ring-white object-cover shadow-2xs"
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-zinc-700">
            <div className="flex items-center text-amber-600 text-xs tracking-wider">
              ★★★★★
            </div>
            <span className="font-semibold text-zinc-800">
              Used by 5,000+ creators &amp; founders
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
