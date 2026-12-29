'use client';

import React from 'react';
import Link from 'next/link';
import { getOptimizedAvatarUrl } from '@/lib/utils';
import {
  Star,
  CheckCircle2,
  ArrowRight,
  Zap,
  Cpu,
  Clock,
  Sparkles,
  Quote,
} from 'lucide-react';

interface CreatorStory {
  id: string;
  name: string;
  handle: string;
  channelType: string;
  subscribers: string;
  avatarUrl: string;
  quote: string;
  keyMetric: string;
  studioName: string;
  studioHref: string;
  aspectRatio: string;
  tagColor: string;
}

const CREATOR_STORIES: CreatorStory[] = [
  {
    id: 'alex',
    name: 'Alex Miller',
    handle: '@alexmiller',
    channelType: 'YouTube Explainer Channel',
    subscribers: '180K Subs · USA',
    avatarUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018755/USA_Male_YouTube_Creator_axj5rd.jpg',
    quote:
      'I record a 3-minute voiceover on my phone, upload it, and get a complete 16:9 YouTube explainer with relevant B-roll and kinetic subtitles. My production time dropped from 6 hours to 4 minutes.',
    keyMetric: '6 Hours → 4 Minutes Production Time',
    studioName: '16:9 Faceless Video Studio',
    studioHref: '/dashboard/faceless-video',
    aspectRatio: '16:9 Widescreen',
    tagColor: 'text-orange-700 bg-orange-50 border-orange-200/80',
  },
  {
    id: 'sarah',
    name: 'Sarah Jenkins',
    handle: '@sarahclips',
    channelType: 'Short-Form Video Agency Lead',
    subscribers: '30+ Client Channels · UK',
    avatarUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018755/UK_Female_Video_Agency_Owner_adhqor.jpg',
    quote:
      'The cloud render speed is unbelievable. Zero laptop freezing, no overheating fans. We process 30+ client reels every single day in the cloud without a single hiccup.',
    keyMetric: '30+ Client Reels / Day in Cloud',
    studioName: 'Talking Head Video Studio',
    studioHref: '/dashboard/talking-head-shorts',
    aspectRatio: '9:16 Vertical',
    tagColor: 'text-purple-700 bg-purple-50 border-purple-200/80',
  },
  {
    id: 'layla',
    name: 'Layla Al-Mansoor',
    handle: '@laylacreates',
    channelType: 'Lifestyle & Tech Creator',
    subscribers: '240K Followers · Global',
    avatarUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/Saudi_Arabia_Female_Content_Creator_wycpcd.jpg',
    quote:
      'The subtitle transcription accuracy is phenomenal. It handles English, Russian, Hindi, and bilingual speech effortlessly without awkward phrasing or manual fixes.',
    keyMetric: '±10ms Accurate Subtitles · 50+ Languages',
    studioName: 'Auto Caption & Subtitle Studio',
    studioHref: '/dashboard/auto-caption',
    aspectRatio: '9:16 & 16:9 Dual',
    tagColor: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  },
  {
    id: 'emily',
    name: 'Dr. Emily Watson',
    handle: '@emilywatson',
    channelType: 'Tech Educator & Researcher',
    subscribers: '95K Subs · USA',
    avatarUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/USA_Female_Technology_Educator_rxlo0i.jpg',
    quote:
      'The Long Video to Shorts tool extracted 5 high-hook vertical clips from our 45-minute workshop. One clip already crossed 350k views on Instagram Reels.',
    keyMetric: '350K+ Views on Viral Shorts Clip',
    studioName: 'Viral Video Clips Studio',
    studioHref: '/dashboard/long-video-clips',
    aspectRatio: '9:16 & 16:9 Dual',
    tagColor: 'text-amber-700 bg-amber-50 border-amber-200/80',
  },
  {
    id: 'tariq',
    name: 'Tariq Al-Hashimi',
    handle: '@tariqdigital',
    channelType: 'Digital Entrepreneur & Podcaster',
    subscribers: 'Top 10 Tech Podcast · Dubai',
    avatarUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1793018756/Dubai_Male_Digital_Entrepreneur_zqsgit.jpg',
    quote:
      'The AI Studio Audio Cleaner is pure magic. It stripped out all the echo from my office and normalized the loudness in seconds. Sounds like a $2,000 studio booth.',
    keyMetric: '$2,000 Studio Sound from Mobile Audio',
    studioName: 'AI Audio Cleaner Studio',
    studioHref: '/dashboard/audio-cleaner',
    aspectRatio: 'Broadcast Audio',
    tagColor: 'text-teal-700 bg-teal-50 border-teal-200/80',
  },
];

export default function TestimonialSection() {
  const featuredStories = CREATOR_STORIES.slice(0, 3);

  return (
    <section className="relative overflow-hidden bg-white py-16 sm:py-24 border-t border-slate-100">

      {/* Soft Ambient Radial Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[1000px] max-w-full opacity-50 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(249, 115, 22, 0.08) 0%, rgba(245, 158, 11, 0.04) 50%, transparent 80%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-5xl font-black text-zinc-950 tracking-tight leading-[1.15] font-sans">
            Created in minutes,{' '}
            <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 bg-clip-text text-transparent">
              loved for years
            </span>
          </h2>

          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-2xl mx-auto font-medium">
            Real video creators, podcasters, and YouTube channels scaling their content effortlessly without timeline fatigue or hardware freezes.
          </p>
        </div>

        {/* Scannable 3-Card Creator Proof Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredStories.map((story) => (
            <article
              key={story.id}
              className="flex flex-col justify-between rounded-3xl border border-zinc-200/90 bg-white p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-orange-300/80 hover:shadow-md motion-reduce:transition-none"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={14} className="fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${story.tagColor}`}>
                    <Zap size={11} className="shrink-0" />
                    <span>{story.keyMetric}</span>
                  </span>
                </div>

                <div className="relative">
                  <Quote size={28} className="text-orange-500/15 absolute -top-2 -left-1.5 pointer-events-none" />
                  <p className="text-sm font-medium leading-relaxed text-zinc-800">
                    &ldquo;{story.quote}&rdquo;
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-100 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="relative h-10 w-10 rounded-full overflow-hidden border border-orange-500/30 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getOptimizedAvatarUrl(story.avatarUrl, 80)}
                      alt={story.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <h3 className="text-sm font-bold text-zinc-950 truncate">{story.name}</h3>
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    </div>
                    <p className="text-[11px] text-zinc-500 truncate">{story.subscribers}</p>
                  </div>
                </div>

                <Link
                  href={story.studioHref}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors"
                >
                  <span>Try {story.studioName}</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* ───────────────────────────────────────────────────────────── */}
        {/* 3 DISTINCT VALUE PROOF PILLARS (ZERO DUPLICATION)             */}
        {/* ───────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          <div className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs space-y-2.5 text-left">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 border border-orange-500/20">
              <Clock size={18} />
            </div>
            <h3 className="text-base font-bold text-zinc-950">Under 2 Minutes</h3>
            <p className="text-xs text-zinc-600 leading-relaxed font-normal">
              Fast 1080p cloud rendering in minutes. No laptop fan noise, zero overheating, and zero timeline lag.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs space-y-2.5 text-left">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <Sparkles size={18} />
            </div>
            <h3 className="text-base font-bold text-zinc-950">±10ms Accurate Subtitles</h3>
            <p className="text-xs text-zinc-600 leading-relaxed font-normal">
              Word-level speech sync with 32 viral subtitle presets across English, Russian, Hindi, and 50+ languages.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs space-y-2.5 text-left">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 border border-blue-500/20">
              <Cpu size={18} />
            </div>
            <h3 className="text-base font-bold text-zinc-950">1 Minute = 1 Credit</h3>
            <p className="text-xs text-zinc-600 leading-relaxed font-normal">
              Transparent economics with zero hidden fees. New users get 2 free videos one-time across any studio with no credit card required.
            </p>
          </div>

        </div>

        {/* Trust Summary & Bottom CTA */}
        <div className="text-center pt-2">
          <div className="inline-flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 rounded-2xl bg-stone-50 border border-stone-200/80 px-6 py-3.5 shadow-2xs">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2 overflow-hidden">
                {CREATOR_STORIES.slice(0, 4).map((story) => (
                  <div
                    key={story.id}
                    className="relative inline-block h-8 w-8 rounded-full ring-2 ring-white overflow-hidden shadow-2xs"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getOptimizedAvatarUrl(story.avatarUrl, 80)}
                      alt={story.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
              <span className="text-xs sm:text-sm font-bold text-slate-800">
                Over 5,000+ creators creating weekly
              </span>
            </div>

            <span className="hidden sm:inline text-stone-300">•</span>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-orange-600 hover:text-orange-500 transition-colors"
            >
              <span>Join them on Itnavideo</span>
              <ArrowRight size={14} strokeWidth={2.5} />
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
}
