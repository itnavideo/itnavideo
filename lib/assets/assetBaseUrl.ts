/**
 * Single centralized Cloudflare R2 public base URL for all reusable platform assets
 * (images, SFX, background music, B-rolls).
 */
export const ASSET_BASE_URL = (
  process.env.R2_PUBLIC_BASE_URL ||
  process.env.NEXT_PUBLIC_R2_ASSET_BASE_URL ||
  'https://media.itnavideo.com'
).replace(/\/+$/, '');

export function toAssetUrl(relativePath: string): string {
  const clean = String(relativePath || '').replace(/^\/+/, '');
  if (!clean) return ASSET_BASE_URL;
  if (/^https?:\/\//i.test(clean)) return clean;
  const encoded = clean.split('/').map((seg) => encodeURIComponent(seg)).join('/');
  return `${ASSET_BASE_URL}/${encoded}`;
}

