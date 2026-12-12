import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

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

    const body = (await req.json().catch(() => ({}))) as {
      audioUrl?: string;
      durationSec?: number;
    };
    const audioUrl = String(body.audioUrl || '').trim();
    if (!audioUrl || /^(blob|data):/i.test(audioUrl)) {
      return NextResponse.json(
        { error: 'Please upload the song to cloud storage before beat analysis.' },
        { status: 400 }
      );
    }

    const workerUrl = (process.env.WEDDING_WORKER_URL || '').trim().replace(/\/+$/, '');
    if (!workerUrl) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Librosa beat analysis worker (WEDDING_WORKER_URL) is not configured. Real beat analysis is unavailable.',
          code: 'LIBROSA_WORKER_UNAVAILABLE',
        },
        { status: 503 }
      );
    }

    const res = await fetch(`${workerUrl}/analyze-audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioUrl }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => 'Librosa worker error');
      return NextResponse.json({ error: errText }, { status: 502 });
    }
    const data = await res.json();
    return NextResponse.json({ ok: true, source: 'librosa', ...data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Song analysis failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

