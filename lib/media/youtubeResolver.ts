import ytdl from '@distube/ytdl-core';
import {
  detectSocialVideoUrl,
  extractYoutubeId,
  type SocialVideoInfo,
  type SocialVideoPlatform,
} from './socialLinkParser';

export {
  detectSocialVideoUrl,
  extractYoutubeId,
  type SocialVideoInfo,
  type SocialVideoPlatform,
};

export interface YoutubeStreamInfo {
  streamUrl: string;
  title: string;
  durationSeconds: number;
  videoId: string;
  platform: SocialVideoPlatform;
}

export async function resolveYoutubeAudio(youtubeUrl: string): Promise<YoutubeStreamInfo> {
  const socialInfo = detectSocialVideoUrl(youtubeUrl);
  if (!socialInfo) {
    throw new Error('Invalid video link. Please paste a valid YouTube, Instagram, TikTok, or Facebook URL.');
  }

  if (socialInfo.platform !== 'youtube') {
    const { extractSocialVideoAudioToMp3 } = await import('./facelessAudioTrim');
    const { createReadUrl } = await import('@/lib/aws/mediaStorage');
    const extracted = await extractSocialVideoAudioToMp3({
      canonicalUrl: socialInfo.canonicalUrl,
      videoId: socialInfo.videoId,
      startSeconds: 0,
      endSeconds: 300,
      maxSeconds: 300,
      userId: 'social_resolver',
    });
    const streamUrl = await createReadUrl(extracted.mediaKey);
    return {
      streamUrl,
      title: extracted.title || `${socialInfo.platform} Video`,
      durationSeconds: extracted.trimmedDurationSeconds || extracted.originalDurationSeconds || 90,
      videoId: socialInfo.videoId,
      platform: socialInfo.platform,
    };
  }

  const videoId = socialInfo.videoId;

  try {
    const info = await ytdl.getInfo(youtubeUrl);
    const audioFormats = ytdl.filterFormats(info.formats, 'audioonly');

    let selectedFormat = audioFormats[0];
    if (!selectedFormat) {
      const combined = ytdl.filterFormats(info.formats, 'videoandaudio');
      selectedFormat = combined[0];
    }

    if (selectedFormat && selectedFormat.url) {
      const durationSeconds = Number(info.videoDetails.lengthSeconds) || 120;
      const title = info.videoDetails.title || `YouTube Video ${videoId}`;
      return { streamUrl: selectedFormat.url, title, durationSeconds, videoId, platform: 'youtube' };
    }
  } catch (err: any) {
    console.warn('[YouTube Resolver] Primary ytdl error:', err?.message || err);
  }

  return {
    streamUrl: `https://www.youtube.com/watch?v=${videoId}`,
    title: `YouTube Video ${videoId}`,
    durationSeconds: 180,
    videoId,
    platform: 'youtube',
  };
}
