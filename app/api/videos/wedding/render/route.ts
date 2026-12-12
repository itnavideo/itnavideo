import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isFeatureLockedForUser } from '@/lib/billing/freeTierAccess';
import {
  buildFallbackBeatAnalysis,
  planWeddingBeatTimeline,
  type RawWeddingClipInput,
  type SongBeatAnalysis,
  type WeddingPacePreset,
} from '@/services/wedding/beatSyncPlanner';
import { DEFAULT_SFX_URLS } from '@/services/ai/cloudinarySfxCatalog';
import { resolveRenderTarget } from '@/services/render-routing/renderRouter';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const supabase = createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Paid-plan gate (per AGENTS.md Section 7.2)
    const { data: entitlement } = await supabase
      .from('user_entitlements')
      .select('active, plan_id, status')
      .eq('user_id', user.id)
      .maybeSingle();

    if (
      isFeatureLockedForUser(
        'weddingVideo',
        {
          active: Boolean(entitlement?.active),
          planId: entitlement?.plan_id,
          status: entitlement?.status,
          email: user.email,
          userId: user.id,
        },
        user.email,
        user.id
      )
    ) {
      return NextResponse.json(
        { error: 'Wedding Video requires an active paid plan.' },
        { status: 402 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      aspectRatio?: '16:9' | '9:16';
      pace?: WeddingPacePreset;
      colorGrade?: 'warm-wedding' | 'clean-cinematic' | 'moody-film' | 'none';
      enableCameraMotion?: boolean;
      enableSfx?: boolean;
      coupleTitle?: string;
      weddingDate?: string;
      songUrl?: string;
      songVolume?: number;
      songAnalysis?: SongBeatAnalysis;
      clips?: RawWeddingClipInput[];
    };

    const songUrl = String(body.songUrl || '').trim();
    const clips = Array.isArray(body.clips) ? body.clips : [];

    if (!songUrl || /^(blob|data):/i.test(songUrl)) {
      return NextResponse.json({ error: 'Invalid or missing cloud song URL.' }, { status: 400 });
    }
    if (clips.length === 0 || clips.some((c) => !c.clipUrl || /^(blob|data):/i.test(c.clipUrl))) {
      return NextResponse.json(
        { error: 'All wedding video clips must be uploaded to cloud storage before rendering.' },
        { status: 400 }
      );
    }

    // Wedding Video is strictly 16:9 widescreen routed to Google Cloud Run.
    const aspectRatio = '16:9' as const;
    const pace: WeddingPacePreset =
      body.pace === 'romantic' || body.pace === 'energetic' ? body.pace : 'balanced';
    const analysis = body.songAnalysis?.beatTimesSec?.length
      ? body.songAnalysis
      : buildFallbackBeatAnalysis(60, 112);

    const plannedClips = planWeddingBeatTimeline(clips, analysis, pace);
    const jobId = `wed-${crypto.randomUUID().slice(0, 8)}`;

    const sfxCues =
      body.enableSfx !== false
        ? plannedClips
            .filter((_, idx) => idx === 0 || idx % 3 === 0)
            .map((c, idx) => ({
              sfxUrl: idx === 0 ? DEFAULT_SFX_URLS.DRAMATIC_HOOK : DEFAULT_SFX_URLS.TRANSITION_WHOOSH,
              startSec: c.startSec,
              volume: idx === 0 ? 0.28 : 0.22,
            }))
        : [];

    const totalPlannedDurationSec = plannedClips.reduce(
      (sum, c) => sum + (Number.isFinite(c.durationSec) ? c.durationSec : 0),
      0
    );
    const routingDecision = resolveRenderTarget({
      videoType: 'weddingVideo',
      aspectRatio,
      durationSec: totalPlannedDurationSec,
    });

    const targetWorkerUrl = (process.env.WEDDING_WORKER_URL || '').trim().replace(/\/+$/, '');
    if (!targetWorkerUrl) {
      return NextResponse.json(
        {
          error:
            'Wedding Video (16:9) routes exclusively to Google Cloud (WEDDING_WORKER_URL), which is not configured yet.',
          code: 'WEDDING_WORKER_URL_MISSING',
          jobId,
          aspectRatio,
          renderTarget: routingDecision.target,
          routingReason: routingDecision.reason,
          plannedClips,
        },
        { status: 503 }
      );
    }

    const renderRes = await fetch(`${targetWorkerUrl}/render-wedding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId,
        aspectRatio,
        renderTarget: routingDecision.target,
        fps: 30,
        clips: plannedClips.map((c) => ({
          clipUrl: c.clipUrl,
          trimStartSec: c.trimStartSec,
          durationSec: c.durationSec,
          speedMultiplier: c.speedMultiplier,
          transition: c.transition,
          transitionDurationSec: c.transitionDurationSec,
        })),
        songUrl,
        songVolume: Number.isFinite(Number(body.songVolume)) ? Number(body.songVolume) : 0.92,
        colorGrade: body.colorGrade || 'warm-wedding',
        enableCameraMotion: body.enableCameraMotion !== false,
        coupleTitle: body.coupleTitle ? String(body.coupleTitle).slice(0, 60) : undefined,
        weddingDate: body.weddingDate ? String(body.weddingDate).slice(0, 40) : undefined,
        sfxCues,
      }),
    });

    if (!renderRes.ok) {
      const detail = await renderRes.text().catch(() => 'Wedding FFmpeg render failed');
      return NextResponse.json(
        {
          error: detail,
          jobId,
          renderTarget: routingDecision.target,
          routingReason: routingDecision.reason,
        },
        { status: 502 }
      );
    }

    const result = await renderRes.json();
    return NextResponse.json({
      ok: true,
      jobId,
      aspectRatio,
      pace,
      renderTarget: routingDecision.target,
      routingReason: routingDecision.reason,
      plannedClips,
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Wedding render failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

