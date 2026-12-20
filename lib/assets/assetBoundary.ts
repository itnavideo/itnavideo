/**
 * Unified Asset Separation Boundary — Platform Library vs. User Uploads
 *
 * Strictly separates:
 *   1. 'platform-visual-library' -> Visual Library/ (curated Lottie, icons, maps, motion graphics, B-roll)
 *   2. 'platform-media'          -> Media/ (platform-owned general images, video clips, BGM, SFX)
 *   3. 'user-upload'             -> uploads/raw/{userId}/{category}/... (user-supplied files)
 */

export type AssetOrigin =
  | 'platform-visual-library'
  | 'platform-media'
  | 'user-upload';

export type UserUploadCategory =
  | 'voice-audio'
  | 'screen-recording'
  | 'custom-bgm'
  | 'raw-footage'
  | 'wedding-clips';

export const USER_UPLOAD_CATEGORIES: readonly UserUploadCategory[] = [
  'voice-audio',
  'screen-recording',
  'custom-bgm',
  'raw-footage',
  'wedding-clips',
] as const;

export const PLATFORM_VISUAL_LIBRARY_PREFIX = 'visual-library/';
export const PLATFORM_MEDIA_PREFIX = 'media/';
export const TEMP_MEDIA_UPLOAD_PREFIX = 'uploads/';
export const TEMP_MEDIA_RENDER_PREFIX = 'outputs/';
export const TEMP_MEDIA_EXPIRATION_DAYS = 2;
export const OUTPUT_MEDIA_EXPIRATION_DAYS = 7;

export function buildUserUploadPrefix(
  userId: string,
  category?: UserUploadCategory
): string {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'anonymous';
  if (!category) return `${TEMP_MEDIA_UPLOAD_PREFIX}${safeUser}/`;
  return `${TEMP_MEDIA_UPLOAD_PREFIX}${safeUser}/${category}/`;
}

export function isUserUploadKey(key: string): boolean {
  return key.replace(/^\/+/, '').startsWith(TEMP_MEDIA_UPLOAD_PREFIX);
}

export function isPlatformAssetKey(key: string): boolean {
  const clean = key.replace(/^\/+/, '').toLowerCase();
  return (
    clean.startsWith(PLATFORM_VISUAL_LIBRARY_PREFIX) ||
    clean.startsWith(PLATFORM_MEDIA_PREFIX)
  );
}

export function classifyStorageKeyOrigin(key: string): AssetOrigin | 'unknown' {
  const clean = key.replace(/^\/+/, '').toLowerCase();
  if (clean.startsWith(TEMP_MEDIA_UPLOAD_PREFIX)) return 'user-upload';
  if (clean.startsWith(PLATFORM_VISUAL_LIBRARY_PREFIX) || clean.startsWith('visual library/')) {
    return 'platform-visual-library';
  }
  if (clean.startsWith(PLATFORM_MEDIA_PREFIX) || clean.startsWith('media/')) {
    return 'platform-media';
  }
  return 'unknown';
}

