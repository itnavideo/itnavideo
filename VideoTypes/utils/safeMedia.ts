export const R2_MEDIA_BASE_URL =
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  process.env.R2_PUBLIC_URL ||
  'https://media.itnavideo.com';
export const S3_REMOTION_BASE_URL = R2_MEDIA_BASE_URL;
export const GCS_ASSETS_BASE_URL = R2_MEDIA_BASE_URL;

const LEGACY_ASSET_HOSTS = [
  'https://storage.googleapis.com/itnavideo-assets',
  'https://storage.googleapis.com/itnavideo-media-assets',
  'https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com',
  'https://remotionlambda-apsouth1-m59wp9dklj.s3.ap-south-1.amazonaws.com',
  'https://itnavideo-media-assets.s3.ap-south-1.amazonaws.com',
];

/**
 * Validates whether a string is a genuine media URL (http/https/data/blob or valid static asset path)
 * and NOT a prompt / text description from an AI planner.
 */
export function isValidMediaUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length < 5) return false;

  // Real HTTP / Cloud URL
  if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) {
    if (/^https?:\/\/[^/]*\/?$/i.test(trimmed)) return false;
    if (/\/assets\/reusable\/(?:images\/2d|widgets)\//i.test(trimmed)) return false;
    return !trimmed.includes(' ') || trimmed.includes('%20');
  }

  // S3 / Assets path with valid media extension
  const clean = trimmed.replace(/^\/+/, '');
  if (/^(?:public\/)?assets\/reusable\/(?:images\/2d|widgets)\//i.test(clean)) {
    return false;
  }
  if ((clean.startsWith('assets/') || clean.startsWith('public/assets/')) &&
      /\.(jpe?g|png|webp|gif|svg|mp4|webm|mov|m4v|mp3|wav|ogg|aac|m4a)(\?.*)?$/i.test(clean)) {
    return true;
  }

  return false;
}

/**
 * Resolves a media src safely for Remotion.
 * Guaranteed to return an empty string '' if input is invalid or a text prompt,
 * completely preventing Remotion Chromium from crashing on <img src=""> or 404s.
 */
export function safeResolveMediaSrc(
  src?: string | null,
  _aspectRatio: '16:9' | '9:16' = '9:16'
): string {
  if (!isValidMediaUrl(src)) return '';
  const trimmed = (src || '').trim();
  if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) {
    const base = R2_MEDIA_BASE_URL.replace(/\/+$/, '');
    for (const legacyHost of LEGACY_ASSET_HOSTS) {
      if (trimmed.startsWith(`${legacyHost}/assets/`) || trimmed.startsWith(`${legacyHost}/reusable-assets/`) || trimmed.startsWith(`${legacyHost}/images/`) || trimmed.startsWith(`${legacyHost}/Assets/`)) {
        return `${base}${trimmed.slice(legacyHost.length)}`;
      }
    }
    return trimmed;
  }
  let clean = trimmed.replace(/^\/+/, '');

  // Bulletproof fallback normalization for legacy/hallucinated SFX paths -> verified local public/assets/sound-effects/
  if (clean.includes('whoosh-swoosh') || clean.includes('whoosh_swoosh')) {
    clean = 'assets/sound-effects/whoosh-camera-whoosh-10.mp3';
  } else if (clean.includes('pop-clean') || clean.includes('bubble-pop-clean')) {
    clean = 'assets/sound-effects/chime-single-04.mp3';
  } else if (clean.includes('cash-register-ding') || clean.includes('cash_ding')) {
    clean = 'assets/sound-effects/money-coin-cup-insert-02.mp3';
  } else if (clean.includes('documentary-ambient') || clean.includes('cinematic-hype') || clean.includes('upbeat-corporate') || clean.includes('lofi-chill-beat')) {
    return '';
  }

  if (clean.startsWith('assets/') || clean.startsWith('reusable-assets/') || clean.startsWith('images/')) {
    const encoded = clean
      .split('/')
      .map((seg) => encodeURIComponent(decodeURIComponent(seg)))
      .join('/');
    return `${R2_MEDIA_BASE_URL.replace(/\/+$/, '')}/${encoded}`;
  }
  return '';
}

export function isVideoMedia(src?: string | null): boolean {
  if (!src || !isValidMediaUrl(src)) return false;
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(src) || src.includes('/video/');
}
