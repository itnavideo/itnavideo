'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getOptimizedCloudinaryUrl } from '@/lib/utils';

const HERO_SHOWCASE_IMAGE_URL =
  'https://res.cloudinary.com/dhouh9idx/image/upload/v1794739932/Professional_Woman_Working_on_Laptop_xijtb0.png';

export default function BusyBusinessShowcase() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.showcase-reveal',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.1,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: root,
            start: 'top 82%',
            once: true,
          },
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative bg-white px-4 pt-12 pb-16 sm:pt-16 sm:pb-20 border-b border-slate-100 overflow-hidden">
      <div className="mx-auto max-w-5xl">
        {/* Clean Modern Sans-Serif Callout */}
        <div className="showcase-reveal mx-auto max-w-3xl text-center space-y-4">
          <h2 className="font-sans text-2xl sm:text-4xl lg:text-[42px] font-black text-zinc-950 leading-[1.18] tracking-tight">
            Busy managing multiple projects?{' '}
            <span className="text-orange-600">Zero time to edit videos?</span>
          </h2>

          <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 text-base sm:text-lg text-zinc-700 font-sans">
            <span className="font-medium">
              Upload up to{' '}
              <span className="font-bold text-zinc-950 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200/80">
                5 minutes
              </span>{' '}
              of voiceover
            </span>

            <svg
              className="w-8 h-5 text-orange-500 shrink-0 transform rotate-90 sm:rotate-0 my-0.5 sm:my-0"
              viewBox="0 0 42 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10H36M36 10L26 4M36 10L26 16" />
            </svg>

            <span className="font-bold text-zinc-950">
              AI delivers a ready-to-publish video.
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 font-sans max-w-xl mx-auto font-medium">
            Scene direction, B-roll visuals, kinetic typography, and soundtrack — completed automatically.
          </p>
        </div>

        {/* Pure Transparent Showcase Image */}
        <div className="showcase-reveal mt-8 sm:mt-10 pb-4 mx-auto flex items-center justify-center">
          <img
            src={getOptimizedCloudinaryUrl(HERO_SHOWCASE_IMAGE_URL, 900, 'good')}
            alt="Professional business executive creating videos in 10 minutes"
            width={900}
            height={600}
            className="w-full h-auto max-w-2xl sm:max-w-3xl lg:max-w-4xl object-contain select-none"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </section>
  );
}
