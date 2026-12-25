'use client';

import React from 'react';
import Link from 'next/link';
import { FolderGit2, Sparkles } from 'lucide-react';
import { CREATOR_STYLE_FOLDERS } from '@/video-components/creators';

export function VideoComponentsDashboard() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-600 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Internal Library
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Video Components</h1>
            <p className="text-sm text-slate-600 mt-1">
              Old 12 prototype components removed. Ready to build clean, production-grade components from scratch.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold hover:bg-slate-100"
          >
            Back to Dashboard
          </Link>
        </div>

        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FolderGit2 className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">No Video Components Yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Add new components inside <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">video-components/</code> when ready.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Creator Style Folders ({CREATOR_STYLE_FOLDERS.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CREATOR_STYLE_FOLDERS.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="font-semibold text-sm text-slate-900">{c.name}</div>
                <div className="text-xs text-slate-500 mt-1">{c.tagline}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
