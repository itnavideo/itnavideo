import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/serverAuth';
import { PLATFORM_MODE_CONFIG } from '@/lib/config/platformMode';
import { resolveServerOwnedVideo, signDownloadToken } from '@/lib/security/downloadToken';
import { getUserDailyDownloads } from '@/services/supabase/downloadStore';

function sanitizeFileName(raw?: string | null): string {
  const cleaned = String(raw || 'Itnavideo-Export.mp4')
    .replace(/[^\w.\-\s()]/g, '_')
    .trim();
  return cleaned || 'Itnavideo-Export.mp4';
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser?.id) {
      return NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'Please log in to download videos.' },
        { status: 401 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const videoId = String(body?.videoId || '').trim();
    const requestedFileName = sanitizeFileName(body?.fileName);

    if (!videoId) {
      return NextResponse.json(
        { error: 'MISSING_VIDEO_ID', message: 'Video ID is required.' },
        { status: 400 },
      );
    }

    const owned = await resolveServerOwnedVideo(authUser.id, videoId);
    if (owned.status === 'forbidden') {
      return NextResponse.json(
        { error: 'FORBIDDEN', message: 'You do not have access to this video.' },
        { status: 403 },
      );
    }
    if (owned.status === 'not_found') {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Video not found.' },
        { status: 404 },
      );
    }
    if (owned.status === 'not_ready') {
      return NextResponse.json(
        { error: 'NOT_READY', message: 'This video file is not ready yet.' },
        { status: 409 },
      );
    }

    let quotaInfo: {
      used: number;
      limit: number;
      remaining: number;
      resetsAt: string;
      resetsInFormatted: string;
      alreadyClaimed: boolean;
    } | null = null;

    if (PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS) {
      const quota = await getUserDailyDownloads(authUser.id);
      const alreadyClaimed = quota.downloadedVideoIds.includes(videoId);

      if (!alreadyClaimed && quota.remaining <= 0) {
        return NextResponse.json(
          {
            error: 'DAILY_LIMIT_EXCEEDED',
            message: `Daily free download limit reached (${quota.limit} videos/day).`,
            used: quota.used,
            limit: quota.limit,
            remaining: quota.remaining,
            resetsAt: quota.resetsAt,
            resetsInFormatted: quota.resetsInFormatted,
          },
          { status: 429 },
        );
      }

      quotaInfo = {
        used: quota.used,
        limit: quota.limit,
        remaining: quota.remaining,
        resetsAt: quota.resetsAt,
        resetsInFormatted: quota.resetsInFormatted,
        alreadyClaimed,
      };
    }

    const { token, expiresAt } = signDownloadToken({
      userId: authUser.id,
      videoId,
      videoType: owned.videoType || String(body?.videoType || 'video'),
      fileName: requestedFileName,
    });

    const downloadPath = `/api/download?videoId=${encodeURIComponent(videoId)}&filename=${encodeURIComponent(requestedFileName)}&token=${encodeURIComponent(token)}`;
    const origin = req.nextUrl.origin;
    const downloadUrl = `${origin}${downloadPath}`;

    return NextResponse.json({
      success: true,
      downloadPath,
      downloadUrl,
      expiresAt,
      quota: quotaInfo,
    });
  } catch (err: any) {
    console.error('[/api/downloads/link] Error:', err);
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message: err?.message || 'Failed to create download link.' },
      { status: 500 },
    );
  }
}

