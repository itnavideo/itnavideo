import { NextResponse } from 'next/server';
import { z } from 'zod';
import { planVideo, VIDEO_TYPE_PROFILES, type VideoMode } from '@/services/video-pipeline';
import { checkRateLimit, getClientIp } from '@/services/rateLimit/inMemoryRateLimiter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PlanVideoSchema = z.object({
  userId: z.string().min(1, 'userId is required'),
  mode: z.string().refine((m): m is VideoMode => m in VIDEO_TYPE_PROFILES, {
    message: 'Invalid video mode',
  }),
  title: z.string().optional(),
  transcript: z.string().optional(),
  segments: z
    .array(
      z.object({
        id: z.union([z.string(), z.number()]).optional(),
        start: z.number(),
        end: z.number(),
        text: z.string(),
        words: z
          .array(z.object({ word: z.string(), start: z.number(), end: z.number() }))
          .optional(),
      })
    )
    .optional(),
  words: z
    .array(z.object({ word: z.string(), start: z.number(), end: z.number() }))
    .optional(),
  durationSeconds: z.number().positive().max(600).optional(),
  backgroundTheme: z.string().optional(),
  fontFamily: z.string().optional(),
  accentFont: z.string().optional(),
  creatorStyle: z.string().optional(),
  captionsEnabled: z.boolean().optional(),
  musicMood: z.string().optional(),
  bgmEnabled: z.boolean().optional(),
  sfxEnabled: z.boolean().optional(),
  userMediaUrls: z.array(z.string().url()).optional(),
  purpose: z.enum(['preview', 'render']).optional(),
});

/**
 * POST /api/videos/plan
 * Unified Central Video Planner endpoint (powered by services/video-planner).
 */
export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = PlanVideoSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Validation failed.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { userId, ...planInput } = parsed.data;
  const rateLimit = checkRateLimit({
    key: `videos-plan:${userId || ip}`,
    limit: 30,
    windowMs: 15 * 60_000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many plan requests. Please wait a minute.' },
      { status: 429 }
    );
  }

  try {
    const blueprint = await planVideo(planInput);
    return NextResponse.json({ ok: true, blueprint });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Video planning failed.';
    console.error('[API /api/videos/plan] Error:', err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
