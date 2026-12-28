import { NextResponse } from 'next/server';
import { uploadTemporaryMediaObject } from '@/lib/aws/mediaStorage';
import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_PROXY_UPLOAD_BYTES = 250 * 1024 * 1024; // 250 MB

export async function POST(req: Request) {
  try {
    let authenticatedUserId = '';
    if (isSupabaseServerConfigured()) {
      const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
      if (token) {
        const supabase = createSupabaseServerClient();
        const { data } = await supabase.auth.getUser(token);
        if (data?.user?.id) {
          authenticatedUserId = data.user.id;
        }
      }
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'Missing file in FormData.' }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_PROXY_UPLOAD_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'File size must be between 1 byte and 250 MB.' },
        { status: 400 }
      );
    }

    const requestedUserId = String(formData.get('userId') || '').trim();
    const effectiveUserId = authenticatedUserId || requestedUserId || 'guest_user';
    const contentType = String(formData.get('contentType') || file.type || 'application/octet-stream').trim();
    const mode: 'audio' | 'video' | 'image' = contentType.startsWith('video/')
      ? 'video'
      : contentType.startsWith('image/')
        ? 'image'
        : 'audio';

    const bytes = new Uint8Array(await file.arrayBuffer());
    const { key } = await uploadTemporaryMediaObject({
      body: bytes,
      contentType,
      fileName: file.name || 'upload.bin',
      mode,
      userId: effectiveUserId,
      purpose: 'upload',
    });

    return NextResponse.json({ ok: true, key });
  } catch (err: any) {
    console.error('[MEDIA_UPLOAD_PROXY_ERROR]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Fallback upload failed.' },
      { status: 500 }
    );
  }
}

