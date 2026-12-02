export type SocialVideoPlatform =
  | "youtube"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "twitter"
  | "unknown";

export interface SocialVideoInfo {
  platform: SocialVideoPlatform;
  /** Canonical URL passed to yt-dlp */
  canonicalUrl: string;
  /** Short ID or slug for file naming */
  videoId: string;
}

/**
 * Detects which platform a video URL belongs to and returns a normalized canonical URL.
 * Pure, browser-safe helper used by both Creative Dashboard UI and server extractors.
 * Supports: YouTube, Instagram Reels/Posts, Facebook videos, TikTok, Twitter/X.
 */
export function detectSocialVideoUrl(url: string): SocialVideoInfo | null {
  if (!url || typeof url !== "string") return null;
  const clean = url.trim();

  // YouTube
  const ytMatch = clean.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i,
  );
  if (ytMatch) {
    return {
      platform: "youtube",
      canonicalUrl: `https://www.youtube.com/watch?v=${ytMatch[1]}`,
      videoId: ytMatch[1],
    };
  }

  // Instagram Reels / Posts
  if (/instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i.test(clean)) {
    const igMatch = clean.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
    return {
      platform: "instagram",
      canonicalUrl: clean.split("?")[0].replace(/\/?$/, "/"),
      videoId: igMatch?.[1] || "ig-video",
    };
  }

  // Facebook videos
  if (
    /facebook\.com\/(watch|video|reel|share\/v|share\/r)/i.test(clean) ||
    /fb\.watch\//i.test(clean) ||
    /facebook\.com\/.*\/videos\/\d+/i.test(clean)
  ) {
    const fbMatch = clean.match(/(?:videos\/|v=)(\d+)/i);
    return {
      platform: "facebook",
      canonicalUrl: clean.split("?")[0],
      videoId: fbMatch?.[1] || "fb-video",
    };
  }

  // TikTok
  if (/tiktok\.com\/@[^/]+\/video\/\d+/i.test(clean) || /vm\.tiktok\.com\//i.test(clean)) {
    const ttMatch = clean.match(/\/video\/(\d+)/i);
    return {
      platform: "tiktok",
      canonicalUrl: clean.split("?")[0],
      videoId: ttMatch?.[1] || "tt-video",
    };
  }

  // Twitter / X
  if (/(?:twitter|x)\.com\/[^/]+\/status\/\d+/i.test(clean)) {
    const twMatch = clean.match(/\/status\/(\d+)/i);
    return {
      platform: "twitter",
      canonicalUrl: clean.split("?")[0],
      videoId: twMatch?.[1] || "tw-video",
    };
  }

  return null;
}

export function extractYoutubeId(url: string): string | null {
  const info = detectSocialVideoUrl(url);
  return info?.platform === "youtube" ? info.videoId : null;
}
