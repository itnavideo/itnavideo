'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, MessageSquareHeart, CheckCircle2, ArrowRight, Quote } from 'lucide-react';
import { GeneralPlatformFeedbackModal, IMPROVEMENT_CATEGORIES, RATING_OPTIONS } from './GeneralPlatformFeedbackModal';

interface RecentFeedbackItem {
  id: string;
  rating: 'excellent' | 'good' | 'average' | 'poor';
  improvementTags: string[];
  comment: string;
  createdAt: string;
  isStarter?: boolean;
}

const INITIAL_FEEDBACK_ITEMS: RecentFeedbackItem[] = [
  {
    id: 'starter-1',
    rating: 'excellent',
    improvementTags: ['overall_quality'],
    comment: 'This is a great platform for YouTube creators.',
    createdAt: '2026-12-01T10:00:00.000Z',
    isStarter: true,
  },
  {
    id: 'starter-2',
    rating: 'good',
    improvementTags: ['motion_graphics'],
    comment: 'I would love to see more video templates.',
    createdAt: '2026-12-01T09:30:00.000Z',
    isStarter: true,
  },
  {
    id: 'starter-3',
    rating: 'average',
    improvementTags: ['pacing_timing'],
    comment: 'The video generation process needs improvement.',
    createdAt: '2026-12-01T09:00:00.000Z',
    isStarter: true,
  },
  {
    id: 'starter-4',
    rating: 'good',
    improvementTags: ['other'],
    comment: 'I want to try this product, but I need more information.',
    createdAt: '2026-12-01T08:30:00.000Z',
    isStarter: true,
  },
];

function getRatingMeta(rating: RecentFeedbackItem['rating']) {
  return RATING_OPTIONS.find((r) => r.id === rating) || RATING_OPTIONS[1];
}

function getTagLabel(tagId?: string) {
  if (!tagId) return 'Platform Feedback';
  return IMPROVEMENT_CATEGORIES.find((c) => c.id === tagId)?.label || 'Platform Feedback';
}

export default function HomepageFeedbackBanner() {
  const [showModal, setShowModal] = useState(false);
  const [recentItems, setRecentItems] = useState<RecentFeedbackItem[]>(INITIAL_FEEDBACK_ITEMS);

  const loadRecentFeedback = useCallback(async () => {
    try {
      const res = await fetch('/api/feedback/recent', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok && Array.isArray(data.items) && data.items.length > 0) {
        setRecentItems(data.items.slice(0, 4));
      }
    } catch {
      // Keep initial fallback items silently
    }
  }, []);

  useEffect(() => {
    void loadRecentFeedback();
  }, [loadRecentFeedback]);

  return (
    <section
      id="feedback"
      aria-label="Community Feedback & Issue Reporting"
      className="relative overflow-hidden bg-slate-50/70 py-14 sm:py-20 px-4 sm:px-6 lg:px-8 border-t border-slate-200/80"
    >
      <div className="mx-auto max-w-5xl rounded-3xl border border-orange-500/25 bg-gradient-to-br from-white via-orange-50/40 to-amber-50/40 p-6 sm:p-10 lg:p-12 shadow-sm text-center space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1.5 text-xs font-bold text-orange-700">
          <Sparkles size={14} className="text-orange-600" />
          <span>OPEN FEEDBACK &amp; ISSUE REPORTING</span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight font-sans">
          First Time Here or Found an Issue?{' '}
          <span className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 bg-clip-text text-transparent">
            Tell Us Everything.
          </span>
        </h2>

        <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed font-sans">
          Whether you want to leave a review, report a bug you ran into, suggest a new feature, or tell us what felt confusing — we read every note and fix issues fast.
        </p>

        {/* Animated Live Visitor Feedback Strip */}
        <div className="pt-2 text-left space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Recent Visitor Comments &amp; Suggestions
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-orange-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live community board
            </span>
          </div>

          <div className="relative overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <div className="flex w-max gap-4 animate-m3-marquee hover:[animation-play-state:paused]">
              {[...recentItems, ...recentItems].map((item, idx) => {
                const ratingMeta = getRatingMeta(item.rating);
                const tagLabel = getTagLabel(item.improvementTags?.[0]);
                return (
                  <div
                    key={`${item.id}-${idx}`}
                    className="w-[290px] sm:w-[340px] shrink-0 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-orange-300 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <Quote size={15} className="text-orange-500 shrink-0 mt-0.5" />
                      <p className="text-sm font-medium text-slate-800 leading-snug">
                        &ldquo;{item.comment}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                        <span>{ratingMeta.emoji}</span>
                        <span>{ratingMeta.label}</span>
                      </span>
                      <span className="text-slate-400 font-semibold truncate">{tagLabel}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 px-7 py-3.5 text-sm font-black text-white shadow-md shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
          >
            <MessageSquareHeart size={17} className="text-white" />
            <span>Write Feedback or Report a Problem</span>
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="pt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
            <CheckCircle2 size={14} className="text-emerald-600" />
            2 Free Downloads Daily
          </span>
          <span className="text-slate-300">•</span>
          <span>Unlimited Cloud Previews</span>
          <span className="text-slate-300">•</span>
          <span>Resets Daily at 12:00 AM IST</span>
        </div>
      </div>

      {showModal && (
        <GeneralPlatformFeedbackModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSubmitted={() => void loadRecentFeedback()}
        />
      )}
    </section>
  );
}
