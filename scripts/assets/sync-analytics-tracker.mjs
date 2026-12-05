import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  for (const fname of [".env.local", ".env"]) {
    const p = path.resolve(fname);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[m[1]]) process.env[m[1]] = val;
    }
  }
}

loadEnv();
const key = process.env.POSTHOG_PERSONAL_API_KEY;
if (!key) {
  console.error("Missing POSTHOG_PERSONAL_API_KEY in .env.local or .env.");
  process.exit(1);
}

const POSTHOG_BASE = "https://us.posthog.com";
const PROJECT_ID = 770215;

async function hogql(query) {
  const res = await fetch(`${POSTHOG_BASE}/api/projects/${PROJECT_ID}/query/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
  });
  if (!res.ok) {
    throw new Error(`PostHog query failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
  }
  const data = await res.json();
  return data.results || [];
}

const VIDEO_TYPE_ROUTES = [
  { key: "facelessVideo", label: "Faceless Video (16:9)", publicPaths: ["/faceless-video"], studioPaths: ["/dashboard/faceless-video"] },
  { key: "autoCaption", label: "Auto Caption Reel (9:16)", publicPaths: ["/auto-caption-generator"], studioPaths: ["/dashboard/auto-caption"] },
  { key: "facelessShorts", label: "Faceless Shorts (9:16)", publicPaths: ["/faceless-ai-shorts-generator"], studioPaths: ["/dashboard/faceless-shorts"] },
  { key: "aiVideoGenerator", label: "AI Video Generator (16:9)", publicPaths: ["/ai-video-generator", "/free-ai-video-generator"], studioPaths: ["/dashboard/ai-video-generator"] },
  { key: "whiteboardVideo", label: "Whiteboard Animation (9:16)", publicPaths: ["/whiteboard-video"], studioPaths: ["/dashboard/whiteboard-video", "/dashboard/whiteboard"] },
  { key: "imageToVideoAi", label: "Image to Video AI (16:9)", publicPaths: ["/image-to-video-ai"], studioPaths: ["/dashboard/image-to-video"] },
  { key: "bookSummary", label: "Book Summary Video (16:9)", publicPaths: ["/book-summary"], studioPaths: ["/dashboard/book-summary"] },
  { key: "youtubeSubtitleGenerator", label: "YouTube Subtitles (16:9)", publicPaths: ["/youtube-subtitles-generator"], studioPaths: ["/dashboard/youtube-subtitles"] },
  { key: "compare", label: "Compare Explainer (9:16)", publicPaths: ["/compare-explainer"], studioPaths: ["/dashboard/compare-explainer", "/dashboard/compare"] },
  { key: "longVideoClips", label: "Long Video to Clips (9:16)", publicPaths: ["/long-video-clips"], studioPaths: ["/dashboard/long-video-clips"] },
  { key: "longVideoPromo", label: "Long Video Promo (9:16)", publicPaths: ["/long-video-promo"], studioPaths: ["/dashboard/long-video-promo"] },
  { key: "splitScreenExplainer", label: "Split Screen Explainer (9:16)", publicPaths: ["/split-screen-explainer"], studioPaths: ["/dashboard/split-screen-explainer"] },
  { key: "aiVideoPolisher", label: "Talking Head Video (16:9)", publicPaths: ["/talking-head-video"], studioPaths: ["/dashboard/talking-head-video"] },
  { key: "aiShortsPolisher", label: "Talking Head Shorts (9:16)", publicPaths: ["/talking-head-shorts"], studioPaths: ["/dashboard/talking-head-shorts"] },
  { key: "audioClean", label: "AI Audio Cleaner", publicPaths: ["/ai-audio-cleaner"], studioPaths: ["/dashboard/audio-cleaner"] },
  { key: "screenRecording", label: "Screen Recording Studio", publicPaths: ["/screen-recording"], studioPaths: ["/dashboard/screen-recording"] },
];

// Query current 30d vs previous 30d (days 31-60 ago) pageviews per pathname
const pageviewRows = await hogql(`
  SELECT
    properties.$pathname AS pathname,
    countIf(timestamp >= now() - INTERVAL 30 DAY) AS views_cur_30d,
    countDistinctIf(distinct_id, timestamp >= now() - INTERVAL 30 DAY) AS users_cur_30d,
    countIf(timestamp >= now() - INTERVAL 60 DAY AND timestamp < now() - INTERVAL 30 DAY) AS views_prev_30d,
    countDistinctIf(distinct_id, timestamp >= now() - INTERVAL 60 DAY AND timestamp < now() - INTERVAL 30 DAY) AS users_prev_30d
  FROM events
  WHERE event = '$pageview' AND timestamp >= now() - INTERVAL 60 DAY
  GROUP BY pathname
`);

const renderRows = await hogql(`
  SELECT
    properties.mode AS mode,
    countIf(event = 'video_render_started') AS started,
    countIf(event = 'video_render_completed') AS completed,
    countIf(event = 'video_render_failed') AS failed
  FROM events
  WHERE event IN ('video_render_started', 'video_render_completed', 'video_render_failed')
    AND timestamp >= now() - INTERVAL 30 DAY
  GROUP BY mode
`);

const topPages = await hogql(`
  SELECT
    properties.$pathname AS pathname,
    count() AS views,
    count(DISTINCT distinct_id) AS users
  FROM events
  WHERE event = '$pageview' AND timestamp >= now() - INTERVAL 30 DAY
  GROUP BY pathname
  ORDER BY views DESC
  LIMIT 20
`);

const pageMap = new Map();
for (const [pathname, vCur, uCur, vPrev, uPrev] of pageviewRows) {
  pageMap.set(pathname, { vCur: Number(vCur), uCur: Number(uCur), vPrev: Number(vPrev), uPrev: Number(uPrev) });
}

const renderMap = new Map();
for (const [mode, started, completed, failed] of renderRows) {
  if (!mode) continue;
  renderMap.set(String(mode), { started: Number(started), completed: Number(completed), failed: Number(failed) });
}

const nowIso = new Date().toISOString().slice(0, 10);
const lines = [];
lines.push("# Itnavideo Analytics & Video-Type Performance Tracker (`ANALYTICS_TRACKER.md`)");
lines.push("");
lines.push(`> **Last Synced from PostHog:** ${nowIso} (Project ID \`770215\`, \`https://us.posthog.com\`)`);
lines.push("> **Refresh Command:** `node scripts/sync-analytics-tracker.mjs`");
lines.push("> **Data Integrity:** PostHog metrics below are queried live via `POSTHOG_PERSONAL_API_KEY`. Google Analytics (GA4) metrics are marked `Needs GA4 Export` unless explicitly entered.");
lines.push("");
lines.push("---");
lines.push("");
lines.push("## 1. Video Type Performance — Current 30d vs. Previous 30d (PostHog)");
lines.push("");
lines.push("| Video Type | Prev 30d Views (Users) | Current 30d Views (Users) | Renders Started (30d) | Completed | Failed | GA4 Sessions |");
lines.push("| :--- | ---: | ---: | ---: | ---: | ---: | :--- |");

for (const vt of VIDEO_TYPE_ROUTES) {
  const allPaths = [...vt.publicPaths, ...vt.studioPaths];
  let vCur = 0, uCur = 0, vPrev = 0, uPrev = 0;
  for (const p of allPaths) {
    const m = pageMap.get(p);
    if (m) {
      vCur += m.vCur;
      uCur += m.uCur;
      vPrev += m.vPrev;
      uPrev += m.uPrev;
    }
  }
  const r = renderMap.get(vt.key) || { started: 0, completed: 0, failed: 0 };
  lines.push(
    `| **${vt.label}** | ${vPrev} (${uPrev}) | ${vCur} (${uCur}) | ${r.started} | ${r.completed} | ${r.failed} | Needs GA4 Export |`
  );
}

lines.push("");
lines.push("---");
lines.push("");
lines.push("## 2. Top 20 Pages (Last 30 Days — PostHog)");
lines.push("");
lines.push("| Path | Views | Unique Users |");
lines.push("| :--- | ---: | ---: |");
for (const [pathname, views, users] of topPages) {
  lines.push(`| \`${pathname}\` | ${views} | ${users} |`);
}

lines.push("");
lines.push("---");
lines.push("");
lines.push("## 3. Actionable Product & UX Insights for AI Agents");
lines.push("");
lines.push("Update this section after each weekly/monthly review so AI agents know which video types need attention:");
lines.push("- **High-Traffic Studios:** Prioritize UX polish, conversion clarity, and render reliability on the top studios shown in Section 1.");
lines.push("- **Render Failure Watch:** Investigate any video type with `Failed > 0` in Section 1 via PostHog HogQL (`video_render_failed`) before adding new features.");
lines.push("- **Low-Traffic Video Types:** Improve internal linking from blog posts (`docs/product/BLOG_POSTS.md`) and homepage cards for studios with `0` or low views.");
lines.push("");

fs.writeFileSync(path.resolve("docs/operations/ANALYTICS_TRACKER.md"), lines.join("\n"), "utf8");
console.log("WROTE docs/operations/ANALYTICS_TRACKER.md");

