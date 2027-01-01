'use client';

import React from 'react';

export interface WorkforceSummaryView {
  runId: string;
  diversityScore: number;
  creativeBrief?: {
    narrativeTone?: string;
    visualDirection?: string;
    recommendedVisualTheme?: string;
  };
  agentReports?: Array<{
    agentRole: string;
    status: string;
    summary: string;
    durationMs: number;
  }>;
}

export interface InspectionResultView {
  overallScore: number;
  passed: boolean;
  summary: string;
  defects: Array<{
    sceneNumber: number;
    severity: string;
    description: string;
    suggestedFix: string;
  }>;
}

export function FacelessWorkforceToggleBar(props: {
  enabled: boolean;
  onToggle: (next: boolean) => void;
  summary: WorkforceSummaryView | null;
}) {
  return (
    <div className="mb-4">
      <div className="rounded-xl border border-violet-200 bg-violet-50/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center rounded-md bg-violet-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            AI Director (Beta)
          </span>
          <span className="text-xs font-semibold text-slate-800">
            Plans scenes, avoids repeated visuals and checks the final video
          </span>
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={props.enabled}
            onChange={(e) => props.onToggle(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-violet-700 focus:ring-violet-700"
          />
          <span className="text-xs font-bold text-slate-900">
            {props.enabled ? 'Enabled' : 'Enable'}
          </span>
        </label>
      </div>
      {props.summary && (
        <div className="mt-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-bold text-slate-900">Creative Direction:</span>{' '}
            {props.summary.creativeBrief?.narrativeTone || 'documentary'} ·{' '}
            {props.summary.creativeBrief?.recommendedVisualTheme || 'editorial-clean'} ·{' '}
            <span className="font-semibold text-emerald-700">
              Visual Variety {props.summary.diversityScore}%
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Scene planning complete
          </span>
        </div>
      )}
    </div>
  );
}

export function FacelessRenderInspectorCard(props: {
  isInspecting: boolean;
  result: InspectionResultView | null;
  onRunInspect: () => void;
}) {
  return (
    <div className="mt-4 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">AI Render Inspector (16:9 QA)</h3>
          <p className="text-xs text-slate-600">
            Inspect the actual rendered MP4 frames &amp; audio loudness for defects.
          </p>
        </div>
        <button
          type="button"
          disabled={props.isInspecting}
          onClick={props.onRunInspect}
          className="rounded-xl bg-violet-700 hover:bg-violet-800 disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
        >
          {props.isInspecting ? 'Inspecting MP4...' : 'Run AI Render Inspector'}
        </button>
      </div>
      {props.result && (
        <div className="mt-3 rounded-xl bg-white border border-violet-200 p-3 text-xs text-slate-700 space-y-1.5">
          <div className="flex items-center justify-between font-bold">
            <span>Quality Score: {props.result.overallScore}/100</span>
            <span className={props.result.passed ? 'text-emerald-600' : 'text-amber-600'}>
              {props.result.passed ? 'Approved' : 'Needs Attention'}
            </span>
          </div>
          <p className="text-slate-600">{props.result.summary}</p>
          {props.result.defects?.length > 0 && (
            <ul className="list-disc pl-4 space-y-1 text-slate-600">
              {props.result.defects.map((d, idx) => (
                <li key={idx}>
                  <strong>
                    Scene {d.sceneNumber} ({d.severity}):
                  </strong>{' '}
                  {d.description}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

