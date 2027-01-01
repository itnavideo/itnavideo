import { NextResponse } from 'next/server';
import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp } from '@/services/rateLimit/inMemoryRateLimiter';
import { inspectAndImproveFaceless16x9Render } from '@/services/workforce/teams/faceless16x9/faceless16x9Team';
import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isSafeMediaUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    if (u.protocol === 'http:' && process.env.NODE_ENV === 'production') return false;
    const h = u.hostname.toLowerCase();
    if (!h || h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return false;
    if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.)/.test(h)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    let authenticatedUserId = '';
    if (isSupabaseServerConfigured()) {
      const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
      if (!token) {
        return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
      }
      const supabase = createSupabaseServerClient();
      const { data, error: authError } = await supabase.auth.getUser(token);
      if (authError || !data?.user?.id) {
        return NextResponse.json({ ok: false, error: 'Invalid or expired session.' }, { status: 401 });
      }
      authenticatedUserId = data.user.id;
    }

    const rate = checkRateLimit({
      key: `workforce-inspect:${authenticatedUserId || getClientIp(req.headers)}`,
      limit: 30,
      windowMs: 10 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json({ ok: false, error: 'Too many inspection requests.' }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const runId = String(body.runId || '').trim();
    const renderId = body.renderId ? String(body.renderId).trim() : undefined;
    const mp4Url = String(body.mp4Url || '').trim();
    const durationSeconds = Number(body.durationSeconds) || 0;
    const cycleNumber = Math.max(0, Math.min(2, Number(body.cycleNumber) || 0));
    const scenes = Array.isArray(body.scenes) ? (body.scenes as SceneBlueprintItem[]) : [];
    const brollUrls = (body.brollUrls && typeof body.brollUrls === 'object' ? body.brollUrls : {}) as Record<
      number,
      string
    >;

    if (!runId || !mp4Url || !isSafeMediaUrl(mp4Url)) {
      return NextResponse.json({ ok: false, error: 'Valid runId and mp4Url are required.' }, { status: 400 });
    }

    const result = await inspectAndImproveFaceless16x9Render({
      runId,
      renderId,
      mp4Url,
      scenes,
      brollUrls,
      durationSeconds,
      cycleNumber,
      maxRetries: 2,
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to inspect rendered video.';
    console.error('[WORKFORCE_INSPECT_ERROR]', error);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

