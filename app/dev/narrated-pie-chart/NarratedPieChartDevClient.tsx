"use client";

import React, { useMemo, useState } from "react";
import {
  NarratedPieChart,
  PIE_CHART_DEFAULT_DATA,
  type PieSliceDatum,
} from "@/video-components/components/NarratedPieChart";

export function NarratedPieChartDevClient() {
  const [title, setTitle] = useState("Where our time goes");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [dataJson, setDataJson] = useState<string>(
    JSON.stringify(PIE_CHART_DEFAULT_DATA, null, 2)
  );

  const parsedData = useMemo<PieSliceDatum[]>(() => {
    try {
      const arr = JSON.parse(dataJson);
      return Array.isArray(arr) && arr.length > 0 ? arr : PIE_CHART_DEFAULT_DATA;
    } catch {
      return PIE_CHART_DEFAULT_DATA;
    }
  }, [dataJson]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Original As-Is Component Demo
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Narrated pie chart preview</h1>
          </div>
          <div className="flex items-center gap-2">
            {(["light", "dark"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize cursor-pointer ${
                  theme === t
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Exact Original Component Demo */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
            <NarratedPieChart title={title} data={parsedData} theme={theme} />
          </div>

          {/* Reusable Props Controls */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Props &amp; Options</h2>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                data ([name, percent, color, startSec, caption])
              </label>
              <textarea
                rows={14}
                value={dataJson}
                onChange={(e) => setDataJson(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-mono"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

