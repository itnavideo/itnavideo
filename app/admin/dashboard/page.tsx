'use client';

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Flame,
  Globe,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";

type RankedVideoType = {
  key: string;
  label: string;
  format: string;
  rendersTotal: number;
  rendersToday: number;
  rendersFailed: number;
  views30d: number;
  growthPercent: number;
  rank: number;
  badge: string | null;
};

type PlatformUserRow = {
  id: string;
  email: string;
  name: string;
  signupDate: string;
  lastLoginDate: string;
  returnCount: number;
  videosGenerated: number;
  isPaid: boolean;
};

type FailedRenderRow = {
  renderId: string;
  userId: string;
  mode: string;
  title: string;
  error: string;
  createdAt: string;
};

type PlatformOverviewData = {
  ok: boolean;
  generatedAt: string;
  supabase: {
    configured: boolean;
    totalUsers: number;
    signupsToday: number;
    signupsYesterday: number;
    activeTodayCount: number;
    paidUsersCount: number;
    totalRenders: number;
    failedRendersCount: number;
    failedRenders: FailedRenderRow[];
    users: PlatformUserRow[];
  };
  posthog: {
    configured: boolean;
    dauToday: number;
    liveUsers15m: number;
    sessions24h: number;
    replayUrl: string;
    funnel: {
      siteVisitors: number;
      studioVisitors: number;
      renderUsers: number;
      completedUsers: number;
      checkoutUsers: number;
      rendersStarted: number;
      rendersCompleted: number;
      rendersFailed: number;
    } | null;
    retention: {
      totalUsers30d: number;
      returningUsers30d: number;
      retentionRate30d: number;
    } | null;
    recentErrors: Array<{ event: string; message: string; pathname: string; timestamp: string }>;
    pageviewsToday: number;
    dailySeries: Array<{ day: string; dau: number; pageviews: number }>;
    error?: string;
  };
  searchConsole: {
    configured: boolean;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
    topQueries: Array<{ query: string; clicks: number; impressions: number }>;
    error?: string;
  };
  ga4: {
    configured: boolean;
    activeUsers7d: number;
    sessions7d: number;
    pageviews7d: number;
    error?: string;
  };
  creatorInvites: {
    total: number;
    unused: number;
    active: number;
    expired: number;
    totalVideosUsed: number;
  };
  rankedVideoTypes: RankedVideoType[];
};

function formatDate(iso?: string) {
  if (!iso) return "Never";
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "—";
  return new Date(ts).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PlatformOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/admin/platform-overview", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to load platform overview");
      }
      setData(json);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load platform overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const filteredUsers = useMemo(() => {
    const users = data?.supabase?.users || [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return users.slice(0, 15);
    return users
      .filter((u) => u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q))
      .slice(0, 20);
  }, [data, userSearch]);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning, Rohi" : hour < 17 ? "Good afternoon, Rohi" : "Good evening, Rohi";

  if (loading) {
    return (
      <div className="space-y-6 py-4 animate-pulse">
        <div className="h-9 w-64 bg-white/[0.06] rounded-xl" />
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 bg-[#111622] border border-white/[0.06] rounded-2xl" />
          ))}
        </div>
        <div className="h-72 bg-[#111622] border border-white/[0.06] rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-500/25 bg-red-950/20 p-8 text-center space-y-4 my-8">
        <AlertTriangle className="text-red-400 mx-auto" size={32} />
        <h2 className="text-base font-bold text-white">Platform Overview Unavailable</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">{error}</p>
        <button
          onClick={loadOverview}
          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition"
        >
          Retry
        </button>
      </div>
    );
  }

  const { supabase: sb, posthog, searchConsole, ga4, creatorInvites, rankedVideoTypes } = data;

  return (
    <div className="space-y-7 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{greeting}</h1>
          <p className="mt-1 text-sm text-slate-400">
            Live pulse across Supabase, PostHog, Search Console, GA4, and Creator DM Invites.
          </p>
        </div>

        <button
          onClick={loadOverview}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-slate-200 transition"
        >
          <RefreshCw size={13} />
          <span>Refresh Live</span>
        </button>
      </div>

      {/* Top Live Pulse Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl bg-[#111622] border border-white/[0.07] px-4 py-3.5">
          <div className="text-xs text-slate-400">Total Users</div>
          <div className="mt-1 text-2xl font-bold text-white tabular-nums">
            {sb.totalUsers.toLocaleString("en-US")}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
            {sb.paidUsersCount} paid
          </div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-white/[0.07] px-4 py-3.5">
          <div className="text-xs text-slate-400">Visited / Active Today</div>
          <div className="mt-1 text-2xl font-bold text-sky-400 tabular-nums">
            {posthog.configured ? posthog.dauToday.toLocaleString("en-US") : sb.activeTodayCount}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
            {sb.activeTodayCount} auth logins today
          </div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-white/[0.07] px-4 py-3.5">
          <div className="text-xs text-slate-400">Signups Today</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400 tabular-nums">
            {sb.signupsToday}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
            vs {sb.signupsYesterday} yesterday
          </div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-white/[0.07] px-4 py-3.5">
          <div className="text-xs text-slate-400">Creator DM Invites</div>
          <div className="mt-1 text-2xl font-bold text-orange-400 tabular-nums">
            {creatorInvites.active} active
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
            {creatorInvites.totalVideosUsed} videos · {creatorInvites.unused} unused
          </div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-white/[0.07] px-4 py-3.5">
          <div className="text-xs text-slate-400">Issues / Failed Renders</div>
          <div
            className={`mt-1 text-2xl font-bold tabular-nums ${
              sb.failedRendersCount > 0 ? "text-red-400" : "text-emerald-400"
            }`}
          >
            {sb.failedRendersCount}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
            out of {sb.totalRenders} renders
          </div>
        </div>
      </div>

      {/* 5 Data Sources Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* PostHog */}
        <div className="rounded-2xl bg-[#111622] border border-white/[0.07] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Activity size={14} className="text-sky-400" />
              PostHog (Live &amp; Replay)
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full ${
                posthog.configured ? "bg-emerald-500/15 text-emerald-300" : "bg-white/10 text-slate-400"
              }`}
            >
              {posthog.configured ? `${posthog.liveUsers15m} live (15m)` : "Offline"}
            </span>
          </div>
          <div className="flex items-baseline justify-between text-xs text-slate-400">
            <span>24h Sessions / Views</span>
            <span className="text-sm font-bold text-white tabular-nums">
              {posthog.sessions24h} / {posthog.pageviewsToday.toLocaleString("en-US")}
            </span>
          </div>
          {posthog.configured && (
            <a
              href={posthog.replayUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-[11px] font-semibold text-sky-300 transition"
            >
              <span>Watch Screen Recordings</span>
              <ArrowUpRight size={12} />
            </a>
          )}
        </div>

        {/* Google Search Console */}
        <div className="rounded-2xl bg-[#111622] border border-white/[0.07] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Globe size={14} className="text-emerald-400" />
              Search Console (28d)
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full ${
                searchConsole.configured && !searchConsole.error
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {searchConsole.configured && !searchConsole.error ? "Connected" : "Check Env"}
            </span>
          </div>
          {searchConsole.configured && !searchConsole.error ? (
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div>
                <div className="text-sm font-bold text-white tabular-nums">
                  {searchConsole.clicks.toLocaleString("en-US")}
                </div>
                <div className="text-[10px] text-slate-400">Clicks</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white tabular-nums">
                  {searchConsole.impressions.toLocaleString("en-US")}
                </div>
                <div className="text-[10px] text-slate-400">Impr.</div>
              </div>
              <div>
                <div className="text-sm font-bold text-emerald-400 tabular-nums">
                  {searchConsole.ctr}%
                </div>
                <div className="text-[10px] text-slate-400">CTR</div>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {searchConsole.error || "Configure Search Console credentials."}
            </p>
          )}
        </div>

        {/* Google Analytics (GA4) */}
        <div className="rounded-2xl bg-[#111622] border border-white/[0.07] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <TrendingUp size={14} className="text-violet-400" />
              Google Analytics (7d)
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full ${
                ga4.configured && !ga4.error
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-white/10 text-slate-400"
              }`}
            >
              {ga4.configured && !ga4.error ? "Connected" : "API Pending"}
            </span>
          </div>
          {ga4.configured && !ga4.error ? (
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div>
                <div className="text-sm font-bold text-white tabular-nums">{ga4.activeUsers7d}</div>
                <div className="text-[10px] text-slate-400">Users</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white tabular-nums">{ga4.sessions7d}</div>
                <div className="text-[10px] text-slate-400">Sessions</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white tabular-nums">{ga4.pageviews7d}</div>
                <div className="text-[10px] text-slate-400">Views</div>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {ga4.error || "Set GA4_PROPERTY_ID in Cloud Run env for live GA4 API."}
            </p>
          )}
        </div>

        {/* Creator DM Invites Quick Card */}
        <Link
          href="/admin/invites"
          className="group rounded-2xl bg-[#FF6D00]/10 hover:bg-[#FF6D00]/15 border border-[#FF6D00]/30 p-4 flex flex-col justify-between transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#FF6D00]" />
              Creator DM Outreach
            </span>
            <ArrowUpRight size={15} className="text-[#FF6D00]" />
          </div>
          <div className="pt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-white tabular-nums">
              {creatorInvites.total} invites
            </span>
            <span className="text-xs text-orange-200/80 tabular-nums">
              {creatorInvites.expired} expired
            </span>
          </div>
        </Link>
      </div>

      {/* PostHog Drop-off Funnel, Retention & Video Generation Health (30d) */}
      {posthog.configured && posthog.funnel && (
        <section className="rounded-2xl bg-[#111622] border border-white/[0.07] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity size={15} className="text-sky-400" />
              <span>PostHog Funnel, Retention &amp; Drop-off (30d)</span>
            </h2>
            {posthog.retention && (
              <span className="text-xs text-slate-300 tabular-nums">
                30d Retention:{" "}
                <strong className="text-emerald-400">{posthog.retention.retentionRate30d}%</strong>{" "}
                ({posthog.retention.returningUsers30d}/{posthog.retention.totalUsers30d} returned)
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Site Visitors", value: posthog.funnel.siteVisitors, prev: posthog.funnel.siteVisitors },
              { label: "Opened Studio", value: posthog.funnel.studioVisitors, prev: posthog.funnel.siteVisitors },
              { label: "Started Render", value: posthog.funnel.renderUsers, prev: posthog.funnel.studioVisitors },
              { label: "Completed Video", value: posthog.funnel.completedUsers, prev: posthog.funnel.renderUsers },
              { label: "Checkout / Paid", value: posthog.funnel.checkoutUsers, prev: posthog.funnel.completedUsers },
            ].map((step, idx) => {
              const rate = idx > 0 && step.prev > 0 ? Math.round((step.value / step.prev) * 100) : null;
              return (
                <div key={step.label} className="rounded-xl bg-[#0B0F19] border border-white/[0.06] p-3">
                  <div className="text-[11px] text-slate-400">{step.label}</div>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <span className="text-lg font-bold text-white tabular-nums">
                      {step.value.toLocaleString("en-US")}
                    </span>
                    {rate !== null && (
                      <span className="text-[11px] font-semibold text-sky-400 tabular-nums">
                        {rate}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* All Video Types Ranked Cards (#1, #2, #3, Trending) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Video size={16} className="text-[#FF6D00]" />
            <span>All Video Types — Ranked by Usage</span>
          </h2>
          <span className="text-xs text-slate-400">
            Ranked by Supabase renders + PostHog 30d demand
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {rankedVideoTypes.map((vt) => {
            const isTop1 = vt.rank === 1;
            const isTop3 = vt.rank <= 3;

            return (
              <div
                key={vt.key}
                className={`rounded-2xl p-4 border transition ${
                  isTop1
                    ? "bg-[#FF6D00]/12 border-[#FF6D00]/40"
                    : isTop3
                    ? "bg-[#111622] border-orange-500/20"
                    : "bg-[#111622] border-white/[0.07]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums ${
                      isTop1
                        ? "bg-[#FF6D00] text-white"
                        : isTop3
                        ? "bg-orange-500/20 text-orange-300"
                        : "bg-white/[0.06] text-slate-300"
                    }`}
                  >
                    #{vt.rank}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {vt.badge && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                        <Flame size={10} />
                        {vt.badge}
                      </span>
                    )}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.05] text-slate-400">
                      {vt.format}
                    </span>
                  </div>
                </div>

                <div className="mt-3 font-semibold text-sm text-white truncate">{vt.label}</div>

                <div className="mt-3 grid grid-cols-3 gap-2 pt-2.5 border-t border-white/[0.06] text-xs">
                  <div>
                    <div className="font-bold text-white tabular-nums">{vt.rendersTotal}</div>
                    <div className="text-[10px] text-slate-400">Renders</div>
                  </div>
                  <div>
                    <div className="font-bold text-sky-400 tabular-nums">{vt.views30d}</div>
                    <div className="text-[10px] text-slate-400">30d Views</div>
                  </div>
                  <div>
                    <div
                      className={`font-bold tabular-nums ${
                        vt.growthPercent > 0
                          ? "text-emerald-400"
                          : vt.growthPercent < 0
                          ? "text-red-400"
                          : "text-slate-400"
                      }`}
                    >
                      {vt.growthPercent > 0 ? `+${vt.growthPercent}%` : `${vt.growthPercent}%`}
                    </div>
                    <div className="text-[10px] text-slate-400">Trend</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: Users Registration / Return Visits + Issues & Errors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Users Registration, Last Login, Return Visits */}
        <section className="lg:col-span-7 rounded-2xl bg-[#111622] border border-white/[0.07] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Users size={15} className="text-emerald-400" />
              <span>Users: Signup, Last Login &amp; Return Visits</span>
            </h2>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Filter by email..."
                className="w-full sm:w-48 rounded-xl bg-[#0B0F19] border border-white/10 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF6D00]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-white/[0.07]">
                <tr>
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 px-2">Signed Up</th>
                  <th className="py-2 px-2">Last Login</th>
                  <th className="py-2 px-2 text-right">Returns</th>
                  <th className="py-2 pl-2 text-right">Videos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-white truncate max-w-[180px]">{u.email}</div>
                      {u.isPaid && (
                        <span className="text-[10px] text-emerald-400 font-semibold">Paid</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-slate-400 tabular-nums">
                      {formatDate(u.signupDate)}
                    </td>
                    <td className="py-2.5 px-2 text-slate-300 tabular-nums">
                      {formatDate(u.lastLoginDate)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-sky-400 tabular-nums">
                      {u.returnCount}d
                    </td>
                    <td className="py-2.5 pl-2 text-right font-semibold text-white tabular-nums">
                      {u.videosGenerated}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Issues & Failed Renders (Supabase + PostHog) */}
        <section className="lg:col-span-5 rounded-2xl bg-[#111622] border border-white/[0.07] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle size={15} className="text-red-400" />
              <span>Real User Errors &amp; Render Issues</span>
            </h2>
            <Link href="/admin/feedback" className="text-xs text-slate-400 hover:text-white">
              Feedback →
            </Link>
          </div>

          {sb.failedRenders.length === 0 && posthog.recentErrors.length === 0 ? (
            <div className="py-8 text-center text-xs text-emerald-400">
              No recent errors or failed renders.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {posthog.recentErrors.map((err, i) => (
                <div
                  key={`ph-${i}`}
                  className="rounded-xl bg-[#0B0F19] border border-amber-500/20 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-300 truncate">
                      PostHog · {err.pathname}
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                      {formatDate(err.timestamp)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 line-clamp-2">{err.message}</p>
                </div>
              ))}
              {sb.failedRenders.map((err) => (
                <div
                  key={err.renderId}
                  className="rounded-xl bg-[#0B0F19] border border-red-500/20 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white truncate">{err.mode}</span>
                    <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                      {formatDate(err.createdAt)}
                    </span>
                  </div>
                  <p className="text-[11px] text-red-300 line-clamp-2">{err.error}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
