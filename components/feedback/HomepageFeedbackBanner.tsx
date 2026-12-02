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
    <section className="relative overflow-hidden bg-white py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-200/80">
      <div className="mx-auto max-w-5xl rounded-3xl border border-orange-500/25 bg-gradient-to-br from-orange-50/70 via-amber-50/40 to-white p-8 sm:p-12 shadow-sm text-center space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1.5 text-xs font-bold text-orange-700">
          <Sparkles size={14} className="text-orange-600" />
          <span>HELP US BUILD BETTER AI VIDEOS</span>
        </div>

        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight font-sans">
          Create Videos for Free.{' '}
          <span className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 bg-clip-text text-transparent">
            Share Your Honest Feedback.
          </span>
        </h2>

        <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed font-sans">
          We believe in complete transparency. Tell us your first impression, suggest a feature, or report a problem —
          recent visitor feedback is featured below so you can see what others are sharing.
        </p>

        {/* Latest 4 Visitor Feedback Cards */}
        <div className="pt-2 text-left space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Latest Visitor Feedback
            </span>
            <span className="text-[11px] font-semibold text-orange-600">
              Updated live as visitors post
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {recentItems.map((item) => {
              const ratingMeta = getRatingMeta(item.rating);
              const tagLabel = getTagLabel(item.improvementTags?.[0]);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-2xs flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <Quote size={15} className="text-orange-500 shrink-0 mt-0.5" />
                    <p className="text-sm font-medium text-slate-800 leading-snug">
                      &ldquo;{item.comment}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600">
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

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 px-7 py-3.5 text-sm font-black text-white shadow-md shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
          >
            <span>Start Creating in Studio</span>
            <ArrowRight size={16} />
          </Link>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 px-6 py-3.5 text-sm font-bold text-slate-700 hover:text-slate-900 shadow-xs hover:border-slate-400 active:scale-95 transition-all cursor-pointer"
          >
            <MessageSquareHeart size={16} className="text-orange-600" />
            <span>Share Platform Feedback</span>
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
