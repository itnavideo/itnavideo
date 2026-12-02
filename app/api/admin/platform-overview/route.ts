import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getSearchConsoleSummary } from "@/lib/google/search-console";
import { isCreatorInviteGrantActive, listCreatorInvites } from "@/services/supabase/creatorInvites";
import { getBillingUsageForUser } from "@/services/billing/renderAccess";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const POSTHOG_BASE = "https://us.posthog.com";
const POSTHOG_PROJECT_ID = 770215;

const VIDEO_TYPE_CATALOG = [
  { key: "autoCaption", label: "Auto Caption Reel", format: "9:16", publicPaths: ["/auto-caption-generator"], studioPaths: ["/dashboard/auto-caption"] },
  { key: "facelessShorts", label: "Faceless Shorts", format: "9:16", publicPaths: ["/faceless-ai-shorts-generator"], studioPaths: ["/dashboard/faceless-shorts"] },
  { key: "facelessVideo", label: "Faceless Video", format: "16:9", publicPaths: ["/faceless-video"], studioPaths: ["/dashboard/faceless-video"] },
  { key: "whiteboardVideo", label: "Whiteboard Animation", format: "9:16", publicPaths: ["/whiteboard-video"], studioPaths: ["/dashboard/whiteboard-video", "/dashboard/whiteboard"] },
  { key: "compare", label: "Compare Explainer", format: "9:16", publicPaths: ["/compare-explainer"], studioPaths: ["/dashboard/compare-explainer", "/dashboard/compare"] },
  { key: "imageToVideoAi", label: "Image to Video AI", format: "16:9", publicPaths: ["/image-to-video-ai"], studioPaths: ["/dashboard/image-to-video"] },
  { key: "aiVideoGenerator", label: "AI Video Generator", format: "16:9", publicPaths: ["/ai-video-generator", "/free-ai-video-generator"], studioPaths: ["/dashboard/ai-video-generator"] },
  { key: "bookSummary", label: "Book Summary Video", format: "16:9", publicPaths: ["/book-summary"], studioPaths: ["/dashboard/book-summary"] },
  { key: "youtubeSubtitleGenerator", label: "YouTube Subtitles", format: "16:9", publicPaths: ["/youtube-subtitles-generator"], studioPaths: ["/dashboard/youtube-subtitles"] },
  { key: "longVideoClips", label: "Long Video to Clips", format: "9:16", publicPaths: ["/long-video-clips"], studioPaths: ["/dashboard/long-video-clips"] },
  { key: "longVideoPromo", label: "Long Video Promo", format: "9:16", publicPaths: ["/long-video-promo"], studioPaths: ["/dashboard/long-video-promo"] },
  { key: "splitScreenExplainer", label: "Split Screen Explainer", format: "9:16", publicPaths: ["/split-screen-explainer"], studioPaths: ["/dashboard/split-screen-explainer"] },
  { key: "aiVideoPolisher", label: "Talking Head Video", format: "16:9", publicPaths: ["/talking-head-video"], studioPaths: ["/dashboard/talking-head-video"] },
  { key: "aiShortsPolisher", label: "Talking Head Shorts", format: "9:16", publicPaths: ["/talking-head-shorts"], studioPaths: ["/dashboard/talking-head-shorts"] },
  { key: "audioClean", label: "AI Audio Cleaner", format: "Audio", publicPaths: ["/ai-audio-cleaner"], studioPaths: ["/dashboard/audio-cleaner"] },
  { key: "screenRecording", label: "Screen Recording Studio", format: "16:9", publicPaths: ["/screen-recording"], studioPaths: ["/dashboard/screen-recording"] },
];

async function isAuthorized(request: NextRequest) {
  const cookieStore = await cookies();
  if (cookieStore.get("admin_session")?.value === "authenticated") return true;
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const adminSecret = process.env.ADMIN_API_KEY;
  return Boolean(token && adminSecret && token === adminSecret);
}

async function hogql(apiKey: string, query: string) {
  const res = await fetch(`${POSTHOG_BASE}/api/projects/${POSTHOG_PROJECT_ID}/query/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`PostHog query failed (${res.status})`);
  const data = await res.json();
  return (data.results || []) as any[][];
}

async function getPostHogData() {
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  if (!apiKey) {
    return { configured: false, error: "POSTHOG_PERSONAL_API_KEY not configured" };
  }

  const [dailyRows, pageviewRows, renderRows, userReturnRows, liveRows, errorRows, replayRows, funnelRows, retentionRows] = await Promise.all([
    hogql(
      apiKey,
      `SELECT
        toDate(timestamp) AS day,
        countDistinct(distinct_id) AS dau,
        countIf(event = '$pageview') AS pageviews
      FROM events
      WHERE timestamp >= now() - INTERVAL 7 DAY
      GROUP BY day
      ORDER BY day DESC`
    ),
    hogql(
      apiKey,
      `SELECT
        properties.$pathname AS pathname,
        countIf(timestamp >= now() - INTERVAL 30 DAY) AS views_cur_30d,
        countIf(timestamp >= now() - INTERVAL 60 DAY AND timestamp < now() - INTERVAL 30 DAY) AS views_prev_30d
      FROM events
      WHERE event = '$pageview' AND timestamp >= now() - INTERVAL 60 DAY
      GROUP BY pathname`
    ),
    hogql(
      apiKey,
      `SELECT
        properties.mode AS mode,
        countIf(event = 'video_render_started') AS started,
        countIf(event = 'video_render_completed') AS completed,
        countIf(event = 'video_render_failed') AS failed
      FROM events
      WHERE event IN ('video_render_started', 'video_render_completed', 'video_render_failed')
        AND timestamp >= now() - INTERVAL 30 DAY
      GROUP BY mode`
    ),
    hogql(
      apiKey,
      `SELECT
        distinct_id,
        countDistinct(toDate(timestamp)) AS active_days
      FROM events
      WHERE timestamp >= now() - INTERVAL 90 DAY
      GROUP BY distinct_id
      LIMIT 500`
    ),
    hogql(
      apiKey,
      `SELECT countDistinct(distinct_id) AS live_15m
      FROM events
      WHERE timestamp >= now() - INTERVAL 15 MINUTE`
    ),
    hogql(
      apiKey,
      `SELECT
        event,
        properties.$exception_message AS exc_msg,
        properties.error AS render_err,
        properties.$pathname AS pathname,
        timestamp
      FROM events
      WHERE event IN ('$exception', 'video_render_failed')
        AND timestamp >= now() - INTERVAL 7 DAY
      ORDER BY timestamp DESC
      LIMIT 12`
    ),
    hogql(
      apiKey,
      `SELECT countDistinct($session_id) AS sessions_24h
      FROM events
      WHERE timestamp >= now() - INTERVAL 24 HOUR`
    ),
    hogql(
      apiKey,
      `SELECT
        countDistinctIf(distinct_id, event = '$pageview') AS site_visitors,
        countDistinctIf(distinct_id, event = '$pageview' AND properties.$pathname LIKE '/dashboard%') AS studio_visitors,
        countDistinctIf(distinct_id, event = 'video_render_started') AS render_users,
        countDistinctIf(distinct_id, event = 'video_render_completed') AS completed_users,
        countDistinctIf(distinct_id, event IN ('begin_checkout', 'purchase')) AS checkout_users,
        countIf(event = 'video_render_started') AS renders_started,
        countIf(event = 'video_render_completed') AS renders_completed,
        countIf(event = 'video_render_failed') AS renders_failed
      FROM events
      WHERE timestamp >= now() - INTERVAL 30 DAY`
    ),
    hogql(
      apiKey,
      `SELECT
        count() AS total_users_30d,
        countIf(active_days >= 2) AS returning_users_30d
      FROM (
        SELECT distinct_id, countDistinct(toDate(timestamp)) AS active_days
        FROM events
        WHERE timestamp >= now() - INTERVAL 30 DAY
        GROUP BY distinct_id
      )`
    ),
  ]);

  const dailySeries = dailyRows.map(([day, dau, pageviews]) => ({
    day: String(day),
    dau: Number(dau || 0),
    pageviews: Number(pageviews || 0),
  }));

  const pageMap = new Map<string, { vCur: number; vPrev: number }>();
  for (const [pathname, vCur, vPrev] of pageviewRows) {
    pageMap.set(String(pathname), { vCur: Number(vCur || 0), vPrev: Number(vPrev || 0) });
  }

  const renderMap = new Map<string, { started: number; completed: number; failed: number }>();
  for (const [mode, started, completed, failed] of renderRows) {
    if (!mode) continue;
    renderMap.set(String(mode), {
      started: Number(started || 0),
      completed: Number(completed || 0),
      failed: Number(failed || 0),
    });
  }

  const userActiveDaysMap = new Map<string, number>();
  for (const [distinctId, activeDays] of userReturnRows) {
    if (distinctId) userActiveDaysMap.set(String(distinctId), Number(activeDays || 1));
  }

  const liveUsers15m = Number(liveRows?.[0]?.[0] || 0);
  const sessions24h = Number(replayRows?.[0]?.[0] || 0);
  const fRow = funnelRows?.[0] || [];
  const funnel = {
    siteVisitors: Number(fRow[0] || 0),
    studioVisitors: Number(fRow[1] || 0),
    renderUsers: Number(fRow[2] || 0),
    completedUsers: Number(fRow[3] || 0),
    checkoutUsers: Number(fRow[4] || 0),
    rendersStarted: Number(fRow[5] || 0),
    rendersCompleted: Number(fRow[6] || 0),
    rendersFailed: Number(fRow[7] || 0),
  };
  const rRow = retentionRows?.[0] || [];
  const totalUsers30d = Number(rRow[0] || 0);
  const returningUsers30d = Number(rRow[1] || 0);
  const retentionRate30d = totalUsers30d > 0 ? Math.round((returningUsers30d / totalUsers30d) * 100) : 0;
  const recentErrors = errorRows.map(([event, excMsg, renderErr, pathname, timestamp]) => ({
    event: String(event || "error"),
    message: String(excMsg || renderErr || "Unexpected user error"),
    pathname: String(pathname || "/"),
    timestamp: String(timestamp || ""),
  }));

  return {
    configured: true,
    dauToday: dailySeries[0]?.dau ?? 0,
    liveUsers15m,
    sessions24h,
    replayUrl: `https://us.posthog.com/project/${POSTHOG_PROJECT_ID}/replay/recent`,
    funnel,
    retention: {
      totalUsers30d,
      returningUsers30d,
      retentionRate30d,
    },
    recentErrors,
    pageviewsToday: dailySeries[0]?.pageviews ?? 0,
    dailySeries,
    pageMap,
    renderMap,
    userActiveDaysMap,
  };
}

async function getGa4Data() {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const clientEmail = process.env.GA4_CLIENT_EMAIL || process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL;
  const privateKey = process.env.GA4_PRIVATE_KEY || process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY;

  if (!propertyId || !clientEmail || !privateKey) {
    return {
      configured: false,
      measurementId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-configured-in-layout",
      activeUsers7d: 0,
      sessions7d: 0,
      pageviews7d: 0,
      error: "Set GA4_PROPERTY_ID (+ service account) to pull live GA4 Data API metrics.",
    };
  }

  try {
    const auth = new google.auth.JWT({
      email: clientEmail,
      key: privateKey.replace(/\\n/g, "\n").replace(/^"|"$/g, ""),
      scopes: ["https://www.googleapis.com/auth/analytics.readonly"],
    });
    const analyticsdata = google.analyticsdata({ version: "v1beta", auth });
    const res = await analyticsdata.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [{ startDate: "7daysAgo", endDate: "today" }],
        metrics: [
          { name: "activeUsers" },
          { name: "sessions" },
          { name: "screenPageViews" },
        ],
      },
    });
    const values = res.data.rows?.[0]?.metricValues || [];
    return {
      configured: true,
      activeUsers7d: Number(values[0]?.value || 0),
      sessions7d: Number(values[1]?.value || 0),
      pageviews7d: Number(values[2]?.value || 0),
    };
  } catch (err: unknown) {
    return {
      configured: true,
      activeUsers7d: 0,
      sessions7d: 0,
      pageviews7d: 0,
      error: err instanceof Error ? err.message : "GA4 query failed",
    };
  }
}

async function getSupabasePlatformData(posthogActiveDaysMap?: Map<string, number>) {
  if (!isSupabaseServerConfigured()) {
    return { configured: false, error: "Supabase not configured" };
  }

  const supabase = createSupabaseServerClient();
  const [usersRes, rendersRes, settingsRes] = await Promise.all([
    supabase.auth.admin.listUsers({ perPage: 1000 }),
    supabase
      .from("render_history")
      .select("render_id, user_id, mode, title, status, error, created_at")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("app_settings").select("key, value, updated_at"),
  ]);

  const authUsers = usersRes.data?.users || [];
  const renders = rendersRes.data || [];
  const settings = settingsRes.data || [];

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);

  let signupsToday = 0;
  let signupsYesterday = 0;
  let activeTodayCount = 0;

  const userRenderDays = new Map<string, Set<string>>();
  const userRenderCount = new Map<string, number>();
  const modeRenderStats = new Map<string, { total: number; today: number; failed: number }>();
  const failedRenders: Array<{
    renderId: string;
    userId: string;
    mode: string;
    title: string;
    error: string;
    createdAt: string;
  }> = [];

  for (const r of renders as any[]) {
    const uid = String(r.user_id || "");
    const createdAt = String(r.created_at || "");
    const dayStr = createdAt.slice(0, 10);
    const mode = String(r.mode || "unknown");
    const status = String(r.status || "");

    if (uid) {
      userRenderCount.set(uid, (userRenderCount.get(uid) || 0) + 1);
      if (dayStr) {
        if (!userRenderDays.has(uid)) userRenderDays.set(uid, new Set());
        userRenderDays.get(uid)!.add(dayStr);
      }
    }

    const currentMode = modeRenderStats.get(mode) || { total: 0, today: 0, failed: 0 };
    currentMode.total += 1;
    if (dayStr === todayStr) currentMode.today += 1;
    if (status === "failed" || r.error) currentMode.failed += 1;
    modeRenderStats.set(mode, currentMode);

    if ((status === "failed" || r.error) && failedRenders.length < 15) {
      failedRenders.push({
        renderId: String(r.render_id || ""),
        userId: uid,
        mode,
        title: String(r.title || "Untitled"),
        error: String(r.error || "Render failed"),
        createdAt,
      });
    }
  }

  const paidUserIds = new Set<string>();
  const feedbackItems: Array<{ id: string; message: string; userEmail?: string; createdAt: string }> = [];

  for (const s of settings as any[]) {
    if (String(s.key).startsWith("billing_entitlement:") && s.value?.status === "active") {
      paidUserIds.add(String(s.key).replace("billing_entitlement:", ""));
    }
    if (String(s.key).startsWith("feedback:") && s.value) {
      feedbackItems.push({
        id: String(s.key),
        message: String(s.value?.message || s.value?.text || JSON.stringify(s.value)),
        userEmail: s.value?.email ? String(s.value.email) : undefined,
        createdAt: String(s.value?.createdAt || s.updated_at || ""),
      });
    }
  }

  const users = authUsers
    .map((u) => {
      const createdAt = u.created_at || "";
      const lastSignIn = u.last_sign_in_at || "";
      if (createdAt.slice(0, 10) === todayStr) signupsToday += 1;
      if (createdAt.slice(0, 10) === yesterdayStr) signupsYesterday += 1;
      if (lastSignIn.slice(0, 10) === todayStr) activeTodayCount += 1;

      const renderDays = userRenderDays.get(u.id)?.size || 0;
      const posthogDays = posthogActiveDaysMap?.get(u.id) || 0;
      const loginReturned =
        lastSignIn && createdAt && lastSignIn.slice(0, 10) !== createdAt.slice(0, 10) ? 2 : lastSignIn ? 1 : 0;
      const returnCount = Math.max(renderDays, posthogDays, loginReturned);

      return {
        id: u.id,
        email: u.email || "no-email",
        name: (u.user_metadata?.full_name || u.user_metadata?.name || "") as string,
        signupDate: createdAt,
        lastLoginDate: lastSignIn,
        returnCount,
        videosGenerated: userRenderCount.get(u.id) || 0,
        isPaid: paidUserIds.has(u.id),
      };
    })
    .sort((a, b) => Date.parse(b.lastLoginDate || b.signupDate) - Date.parse(a.lastLoginDate || a.signupDate));

  return {
    configured: true,
    totalUsers: authUsers.length,
    signupsToday,
    signupsYesterday,
    activeTodayCount,
    paidUsersCount: paidUserIds.size,
    totalRenders: renders.length,
    failedRendersCount: failedRenders.length,
    failedRenders,
    feedbackItems: feedbackItems.slice(0, 10),
    modeRenderStats,
    users: users.slice(0, 50),
  };
}

async function getCreatorInvitesSummary() {
  const invites = await listCreatorInvites();
  let unused = 0;
  let active = 0;
  let expired = 0;
  let totalVideosUsed = 0;

  await Promise.all(
    invites.map(async (inv) => {
      if (inv.status === "unused") {
        unused += 1;
      } else if (inv.status === "claimed" && inv.claimedByUserId && inv.claimedAt && inv.expiresAt) {
        const usage = await getBillingUsageForUser(inv.claimedByUserId, inv.claimedAt, inv.expiresAt, inv.maxVideos);
        totalVideosUsed += usage.used;
        if (isCreatorInviteGrantActive({ ...inv, userId: inv.claimedByUserId, email: inv.claimedByEmail || null, claimedAt: inv.claimedAt, expiresAt: inv.expiresAt })) {
          active += 1;
        } else {
          expired += 1;
        }
      }
    })
  );

  return {
    total: invites.length,
    unused,
    active,
    expired,
    totalVideosUsed,
  };
}

export async function GET(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const [posthogRes, gscRes, ga4Res, invitesRes] = await Promise.allSettled([
    getPostHogData(),
    getSearchConsoleSummary(28),
    getGa4Data(),
    getCreatorInvitesSummary(),
  ]);

  const posthog =
    posthogRes.status === "fulfilled"
      ? posthogRes.value
      : { configured: false, error: "PostHog unreachable" };

  const supabaseData = await getSupabasePlatformData(
    "userActiveDaysMap" in posthog ? posthog.userActiveDaysMap : undefined
  );

  const rankedVideoTypes = VIDEO_TYPE_CATALOG.map((vt) => {
    const sb = supabaseData.configured && "modeRenderStats" in supabaseData && supabaseData.modeRenderStats
      ? supabaseData.modeRenderStats.get(vt.key) || { total: 0, today: 0, failed: 0 }
      : { total: 0, today: 0, failed: 0 };

    let views30d = 0;
    let prevViews30d = 0;
    if ("pageMap" in posthog && posthog.pageMap) {
      for (const p of [...vt.publicPaths, ...vt.studioPaths]) {
        const m = posthog.pageMap.get(p);
        if (m) {
          views30d += m.vCur;
          prevViews30d += m.vPrev;
        }
      }
    }

    const phRender =
      "renderMap" in posthog && posthog.renderMap
        ? posthog.renderMap.get(vt.key) || { started: 0, completed: 0, failed: 0 }
        : { started: 0, completed: 0, failed: 0 };

    const totalUsageScore = sb.total * 10 + phRender.started * 5 + views30d;
    const growthPercent =
      prevViews30d > 0 ? Math.round(((views30d - prevViews30d) / prevViews30d) * 100) : views30d > 0 ? 100 : 0;

    return {
      key: vt.key,
      label: vt.label,
      format: vt.format,
      rendersTotal: sb.total,
      rendersToday: sb.today,
      rendersFailed: sb.failed + phRender.failed,
      views30d,
      growthPercent,
      score: totalUsageScore,
    };
  })
    .sort((a, b) => b.score - a.score)
    .map((item, idx) => ({
      ...item,
      rank: idx + 1,
      badge:
        idx === 0
          ? "#1 Top"
          : idx < 3
          ? "Trending"
          : item.growthPercent >= 25
          ? "Rising"
          : null,
    }));

  return NextResponse.json({
    ok: true,
    generatedAt: new Date().toISOString(),
    supabase: {
      configured: supabaseData.configured,
      totalUsers: "totalUsers" in supabaseData ? supabaseData.totalUsers : 0,
      signupsToday: "signupsToday" in supabaseData ? supabaseData.signupsToday : 0,
      signupsYesterday: "signupsYesterday" in supabaseData ? supabaseData.signupsYesterday : 0,
      activeTodayCount: "activeTodayCount" in supabaseData ? supabaseData.activeTodayCount : 0,
      paidUsersCount: "paidUsersCount" in supabaseData ? supabaseData.paidUsersCount : 0,
      totalRenders: "totalRenders" in supabaseData ? supabaseData.totalRenders : 0,
      failedRendersCount: "failedRendersCount" in supabaseData ? supabaseData.failedRendersCount : 0,
      failedRenders: "failedRenders" in supabaseData ? supabaseData.failedRenders : [],
      users: "users" in supabaseData ? supabaseData.users : [],
    },
    posthog: {
      configured: posthog.configured,
      dauToday: "dauToday" in posthog ? posthog.dauToday : 0,
      liveUsers15m: "liveUsers15m" in posthog ? posthog.liveUsers15m : 0,
      sessions24h: "sessions24h" in posthog ? posthog.sessions24h : 0,
      replayUrl: "replayUrl" in posthog ? posthog.replayUrl : `https://us.posthog.com/project/${POSTHOG_PROJECT_ID}/replay/recent`,
      funnel: "funnel" in posthog ? posthog.funnel : null,
      retention: "retention" in posthog ? posthog.retention : null,
      recentErrors: "recentErrors" in posthog ? posthog.recentErrors : [],
      pageviewsToday: "pageviewsToday" in posthog ? posthog.pageviewsToday : 0,
      dailySeries: "dailySeries" in posthog ? posthog.dailySeries : [],
      error: "error" in posthog ? posthog.error : undefined,
    },
    searchConsole:
      gscRes.status === "fulfilled"
        ? gscRes.value
        : { configured: false, clicks: 0, impressions: 0, ctr: 0, position: 0, topQueries: [] },
    ga4:
      ga4Res.status === "fulfilled"
        ? ga4Res.value
        : { configured: false, activeUsers7d: 0, sessions7d: 0, pageviews7d: 0 },
    creatorInvites:
      invitesRes.status === "fulfilled"
        ? invitesRes.value
        : { total: 0, unused: 0, active: 0, expired: 0, totalVideosUsed: 0 },
    rankedVideoTypes,
  });
}
