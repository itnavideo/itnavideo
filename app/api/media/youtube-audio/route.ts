import { NextResponse } from 'next/server';
import ytdl from '@distube/ytdl-core';
import { detectSocialVideoUrl } from '@/lib/media/youtubeResolver';
import {
  extractSocialVideoAudioToMp3,
  trimMediaToMp3AndUpload,
} from '@/lib/media/facelessAudioTrim';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FACELESS_AUDIO_SECONDS = 300; // 5 minutes max

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    // Accept both old field name (youtubeUrl) and new generic field (videoUrl)
    const rawUrl = String(body.videoUrl || body.youtubeUrl || '').trim();
    const userId = String(body.userId || 'guest_user').trim();
    const startSeconds = Math.max(0, Math.floor(Number(body.startSeconds) || 0));
    const rawEndSeconds =
      body.endSeconds !== undefined
        ? Math.floor(Number(body.endSeconds))
        : startSeconds + MAX_FACELESS_AUDIO_SECONDS;
    const requestedSpan =
      rawEndSeconds > startSeconds ? rawEndSeconds - startSeconds : MAX_FACELESS_AUDIO_SECONDS;
    const clipMaxSeconds = Math.max(5, Math.min(MAX_FACELESS_AUDIO_SECONDS, requestedSpan));
    const endSeconds = startSeconds + clipMaxSeconds;

    // Detect platform
    const videoInfo = detectSocialVideoUrl(rawUrl);
    if (!videoInfo) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Unsupported link. Please paste a YouTube, Instagram Reel, Facebook video, TikTok, or Twitter/X video link.',
        },
        { status: 400 },
      );
    }

    const { platform, canonicalUrl, videoId } = videoInfo;

    // ── Primary: yt-dlp with browser impersonation (works for all platforms) ──
    try {
      const result = await extractSocialVideoAudioToMp3({
        canonicalUrl,
        videoId,
        startSeconds,
        endSeconds,
        maxSeconds: MAX_FACELESS_AUDIO_SECONDS,
        userId,
      });
      return NextResponse.json({ ok: true, videoId, platform, ...result });
    } catch (ytdlpErr: any) {
      console.warn(
        `[SOCIAL_AUDIO] yt-dlp failed for ${platform} (${videoId}):`,
        ytdlpErr?.message || ytdlpErr,
      );
    }

    // ── YouTube-only fallback: @distube/ytdl-core ──
    if (platform === 'youtube') {
      let info: ytdl.videoInfo;
      try {
        info = await ytdl.getInfo(canonicalUrl, {
          requestOptions: {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
              'Accept-Language': 'en-US,en;q=0.9',
            },
          },
        });
      } catch (err: any) {
        console.error('[SOCIAL_AUDIO] ytdl-core fallback also failed:', err?.message || err);
        return NextResponse.json(
          {
            ok: false,
            error:
              'Could not extract audio from this video. If it is a YouTube video, it may have playback restrictions in our cloud region. Please try uploading the audio file directly.',
          },
          { status: 422 },
        );
      }

      const originalDurationSeconds = Number(info.videoDetails?.lengthSeconds) || 0;
      const title = String(info.videoDetails?.title || `YouTube Video ${videoId}`).trim();
      const audioFormats = ytdl.filterFormats(info.formats, 'audioonly');
      const selectedFormat =
        audioFormats.sort((a, b) => (b.audioBitrate || 0) - (a.audioBitrate || 0))[0] ||
        ytdl.filterFormats(info.formats, 'videoandaudio')[0];

      if (!selectedFormat) {
        return NextResponse.json(
          { ok: false, error: 'No playable audio stream found for this YouTube video.' },
          { status: 422 },
        );
      }

      const ytStream = ytdl.downloadFromInfo(info, { format: selectedFormat });
      const safeSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 40) || videoId;

      const { mediaKey, audioUrl } = await trimMediaToMp3AndUpload({
        inputStream: ytStream,
        startSeconds,
        maxSeconds: clipMaxSeconds,
        userId,
        fileName: `yt-${safeSlug}-${startSeconds}s-${endSeconds}s.mp3`,
      });

      const trimmedDurationSeconds =
        originalDurationSeconds > 0
          ? Math.max(0, Math.min(clipMaxSeconds, originalDurationSeconds - startSeconds))
          : clipMaxSeconds;

      return NextResponse.json({
        ok: true,
        videoId,
        platform: 'youtube',
        title,
        mediaKey,
        audioUrl,
        originalDurationSeconds,
        trimmedDurationSeconds,
        wasTrimmed: originalDurationSeconds > clipMaxSeconds || startSeconds > 0,
      });
    }

    // Non-YouTube platform — yt-dlp was the only option, already failed above
    return NextResponse.json(
      {
        ok: false,
        error: `Could not extract audio from this ${platform} video. Please try uploading the audio file directly.`,
      },
      { status: 422 },
    );
  } catch (err: any) {
    console.error('[SOCIAL_AUDIO] Extraction failed:', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to extract audio from this video link.' },
      { status: 500 },
    );
  }
}
