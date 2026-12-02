import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequestAuthorized } from '@/lib/admin/auth';

export const dynamic = 'force-dynamic';

const POSTHOG_BASE = 'https://us.posthog.com';
const PROJECT_ID = 770215;

const VIDEO_TYPE_ROUTES = [
  { key: 'facelessVideo', label: 'Faceless Video (16:9)', publicPaths: ['/faceless-video'], studioPaths: ['/dashboard/faceless-video'] },
  { key: 'autoCaption', label: 'Auto Caption Reel (9:16)', publicPaths: ['/auto-caption-generator'], studioPaths: ['/dashboard/auto-caption'] },
  { key: 'facelessShorts', label: 'Faceless Shorts (9:16)', publicPaths: ['/faceless-ai-shorts-generator'], studioPaths: ['/dashboard/faceless-shorts'] },
  { key: 'aiVideoGenerator', label: 'AI Video Generator (16:9)', publicPaths: ['/ai-video-generator', '/free-ai-video-generator'], studioPaths: ['/dashboard/ai-video-generator'] },
  { key: 'whiteboardVideo', label: 'Whiteboard Animation (9:16)', publicPaths: ['/whiteboard-video'], studioPaths: ['/dashboard/whiteboard-video', '/dashboard/whiteboard'] },
  { key: 'imageToVideoAi', label: 'Image to Video AI (16:9)', publicPaths: ['/image-to-video-ai'], studioPaths: ['/dashboard/image-to-video'] },
  { key: 'bookSummary', label: 'Book Summary Video (16:9)', publicPaths: ['/book-summary'], studioPaths: ['/dashboard/book-summary'] },
  { key: 'youtubeSubtitleGenerator', label: 'YouTube Subtitles (16:9)', publicPaths: ['/youtube-subtitles-generator'], studioPaths: ['/dashboard/youtube-subtitles'] },
  { key: 'compare', label: 'Compare Explainer (9:16)', publicPaths: ['/compare-explainer'], studioPaths: ['/dashboard/compare-explainer', '/dashboard/compare'] },
  { key: 'longVideoClips', label: 'Long Video to Clips (9:16)', publicPaths: ['/long-video-clips'], studioPaths: ['/dashboard/long-video-clips'] },
  { key: 'longVideoPromo', label: 'Long Video Promo (9:16)', publicPaths: ['/long-video-promo'], studioPaths: ['/dashboard/long-video-promo'] },
  { key: 'splitScreenExplainer', label: 'Split Screen Explainer (9:16)', publicPaths: ['/split-screen-explainer'], studioPaths: ['/dashboard/split-screen-explainer'] },
  { key: 'aiVideoPolisher', label: 'Talking Head Video (16:9)', publicPaths: ['/talking-head-video'], studioPaths: ['/dashboard/talking-head-video'] },
  { key: 'aiShortsPolisher', label: 'Talking Head Shorts (9:16)', publicPaths: ['/talking-head-shorts'], studioPaths: ['/dashboard/talking-head-shorts'] },
  { key: 'audioClean', label: 'AI Audio Cleaner', publicPaths: ['/ai-audio-cleaner'], studioPaths: ['/dashboard/audio-cleaner'] },
  { key: 'screenRecording', label: 'Screen Recording Studio', publicPaths: ['/screen-recording'], studioPaths: ['/dashboard/screen-recording'] },
];

async function hogql(apiKey: string, query: string) {
  const res = await fetch(`${POSTHOG_BASE}/api/projects/${PROJECT_ID}/query/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query } }),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`PostHog query failed (${res.status})`);
  }
  const data = await res.json();
  return data.results || [];
}

export async function GET(request: NextRequest) {
  if (!(await isAdminRequestAuthorized(request))) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: 'POSTHOG_PERSONAL_API_KEY is not configured.' },
      { status: 500 }
    );
  }

  try {
    const [pageviewRows, renderRows] = await Promise.all([
      hogql(
        apiKey,
        `SELECT
          properties.$pathname AS pathname,
          countIf(timestamp >= now() - INTERVAL 30 DAY) AS views_cur_30d,
          countDistinctIf(distinct_id, timestamp >= now() - INTERVAL 30 DAY) AS users_cur_30d,
          countIf(timestamp >= now() - INTERVAL 60 DAY AND timestamp < now() - INTERVAL 30 DAY) AS views_prev_30d,
          countDistinctIf(distinct_id, timestamp >= now() - INTERVAL 60 DAY AND timestamp < now() - INTERVAL 30 DAY) AS users_prev_30d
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
    ]);

    const pageMap = new Map<string, { vCur: number; uCur: number; vPrev: number; uPrev: number }>();
    for (const [pathname, vCur, uCur, vPrev, uPrev] of pageviewRows) {
      pageMap.set(String(pathname), {
        vCur: Number(vCur),
        uCur: Number(uCur),
        vPrev: Number(vPrev),
        uPrev: Number(uPrev),
      });
    }

    const renderMap = new Map<string, { started: number; completed: number; failed: number }>();
    for (const [mode, started, completed, failed] of renderRows) {
      if (!mode) continue;
      renderMap.set(String(mode), {
        started: Number(started),
        completed: Number(completed),
        failed: Number(failed),
      });
    }

    const videoTypes = VIDEO_TYPE_ROUTES.map((vt) => {
      let currentViews = 0;
      let currentUsers = 0;
      let prevViews = 0;
      let prevUsers = 0;
      for (const p of [...vt.publicPaths, ...vt.studioPaths]) {
        const m = pageMap.get(p);
        if (m) {
          currentViews += m.vCur;
          currentUsers += m.uCur;
          prevViews += m.vPrev;
          prevUsers += m.uPrev;
        }
      }
      const r = renderMap.get(vt.key) || { started: 0, completed: 0, failed: 0 };
      return {
        key: vt.key,
        label: vt.label,
        prevViews,
        prevUsers,
        currentViews,
        currentUsers,
        rendersStarted: r.started,
        rendersCompleted: r.completed,
        rendersFailed: r.failed,
      };
    });

    return NextResponse.json({ ok: true, videoTypes, syncedAt: new Date().toISOString() });
  } catch (error: any) {
    console.error('[admin/analytics] PostHog error:', error?.message);
    return NextResponse.json(
      { ok: false, error: error?.message || 'Failed to fetch PostHog analytics.' },
      { status: 500 }
    );
  }
}

