import {GetObjectCommand, HeadObjectCommand, PutBucketLifecycleConfigurationCommand, PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import {getSignedUrl} from '@aws-sdk/s3-request-presigner';
import {randomUUID} from 'node:crypto';

import {ASSET_BASE_URL} from '@/lib/assets/assetBaseUrl';

import {
  TEMP_MEDIA_EXPIRATION_DAYS,
  TEMP_MEDIA_RENDER_PREFIX,
  TEMP_MEDIA_UPLOAD_PREFIX,
  buildUserUploadPrefix,
  classifyStorageKeyOrigin,
  type AssetOrigin,
  type UserUploadCategory,
} from '@/lib/assets/assetBoundary';

export {
  TEMP_MEDIA_EXPIRATION_DAYS,
  TEMP_MEDIA_RENDER_PREFIX,
  TEMP_MEDIA_UPLOAD_PREFIX,
  buildUserUploadPrefix,
  classifyStorageKeyOrigin,
  type AssetOrigin,
  type UserUploadCategory,
};

export function getAwsRegion() {
  const envRegion = clean(process.env.REMOTION_AWS_REGION || process.env.AWS_REGION);
  if (envRegion) return envRegion;
  const bucket = getTemporaryMediaBucket();
  if (bucket.includes('useast1') || bucket.includes('us-east-1')) {
    return 'us-east-1';
  }
  return 'us-east-1';
}

export function getTemporaryMediaBucket() {
  if (isR2StorageConfigured()) {
    return getR2Bucket();
  }
  return clean(process.env.REMOTION_LAMBDA_BUCKET_NAME || process.env.AWS_ASSET_BUCKET);
}

export function isR2StorageConfigured() {
  return Boolean(
    clean(process.env.R2_ENDPOINT) &&
      clean(process.env.R2_ACCESS_KEY_ID) &&
      clean(process.env.R2_SECRET_ACCESS_KEY),
  );
}

export function getR2Bucket() {
  return clean(process.env.R2_BUCKET) || 'itnavideo-media-assets';
}

export function getR2PublicBaseUrl() {
  return ASSET_BASE_URL;
}

export function getR2Client() {
  const endpoint = clean(process.env.R2_ENDPOINT);
  const accessKeyId = clean(process.env.R2_ACCESS_KEY_ID);
  const secretAccessKey = clean(process.env.R2_SECRET_ACCESS_KEY);

  return new S3Client({
    region: 'auto',
    endpoint,
    forcePathStyle: true,
    credentials: {accessKeyId, secretAccessKey},
  });
}

export function getS3Client() {
  const accessKeyId = clean(process.env.AWS_ACCESS_KEY_ID);
  const secretAccessKey = clean(process.env.AWS_SECRET_ACCESS_KEY);

  return new S3Client({
    region: getAwsRegion(),
    credentials: accessKeyId && secretAccessKey ? {accessKeyId, secretAccessKey} : undefined,
  });
}

function getActiveMediaClientAndBucket() {
  if (isR2StorageConfigured()) {
    return {client: getR2Client(), bucket: getR2Bucket(), isR2: true};
  }
  return {client: getS3Client(), bucket: requiredBucket(), isR2: false};
}

export async function createUploadUrl({
  contentType,
  fileName,
  mode,
  userId,
}: {
  contentType: string;
  fileName: string;
  mode: 'audio' | 'video' | 'image';
  userId: string;
}) {
  const {client, bucket} = getActiveMediaClientAndBucket();
  // AW3 Fix: lifecycle applied at deploy time via `npm run aws:s3:lifecycle`, not per-request.
  const safeFileName = sanitizeFileName(fileName);
  const key = `${TEMP_MEDIA_UPLOAD_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-${randomUUID().slice(0, 8)}-${mode}-${safeFileName}`;
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, {expiresIn: 15 * 60});
  return {bucket, key, uploadUrl};
}

export async function uploadTemporaryMediaObject({
  body,
  contentType,
  fileName,
  mode,
  userId,
  purpose = 'processed',
}: {
  body: Uint8Array;
  contentType: string;
  fileName: string;
  mode: 'audio' | 'video' | 'image';
  userId: string;
  purpose?: string;
}) {
  const {client, bucket} = getActiveMediaClientAndBucket();
  // AW3 Fix: lifecycle applied at deploy time, not on every request.
  const safeFileName = sanitizeFileName(fileName);
  const key = `${TEMP_MEDIA_UPLOAD_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-${randomUUID().slice(0, 8)}-${sanitizeSegment(purpose)}-${mode}-${safeFileName}`;
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
  return {bucket, key};
}

export async function createReadUrl(
  key: string,
  expiresInSeconds = 48 * 60 * 60,
  options?: {preferS3?: boolean},
) {
  if (!key) return '';
  if (key.startsWith('http://') || key.startsWith('https://')) {
    return key;
  }
  const cleanKey = key.replace(/^\/+/, '');
  if (isR2StorageConfigured() && !options?.preferS3) {
    if (
      cleanKey.startsWith(TEMP_MEDIA_UPLOAD_PREFIX) ||
      cleanKey.startsWith(TEMP_MEDIA_RENDER_PREFIX) ||
      cleanKey.startsWith('renders/')
    ) {
      const command = new GetObjectCommand({Bucket: getR2Bucket(), Key: cleanKey});
      return getSignedUrl(getR2Client(), command, {expiresIn: expiresInSeconds});
    }
    const encodedPath = cleanKey.split('/').map((seg) => encodeURIComponent(seg)).join('/');
    return `${getR2PublicBaseUrl()}/${encodedPath}`;
  }
  const s3Bucket = clean(process.env.REMOTION_LAMBDA_BUCKET_NAME || process.env.AWS_ASSET_BUCKET) || requiredBucket();
  // AW3 Fix: lifecycle applied at deploy time, not on every read URL call.
  const command = new GetObjectCommand({Bucket: s3Bucket, Key: cleanKey});
  return getSignedUrl(getS3Client(), command, {expiresIn: expiresInSeconds});
}

export async function mirrorS3RenderToR2(s3BucketName: string, key: string): Promise<string | null> {
  if (!isR2StorageConfigured() || !key) return null;
  if (key.startsWith('http://') || key.startsWith('https://')) return key;
  const cleanKey = key.replace(/^\/+/, '');
  const r2 = getR2Client();
  const r2Bucket = getR2Bucket();
  const encodedPath = cleanKey.split('/').map((seg) => encodeURIComponent(seg)).join('/');
  const publicUrl = `${getR2PublicBaseUrl()}/${encodedPath}`;

  try {
    await r2.send(new HeadObjectCommand({Bucket: r2Bucket, Key: cleanKey}));
    return publicUrl;
  } catch {
    // Not yet mirrored to R2; copy from S3 below.
  }

  try {
    const s3Res = await getS3Client().send(new GetObjectCommand({Bucket: s3BucketName, Key: cleanKey}));
    if (!s3Res.Body) return null;
    const bytes = await s3Res.Body.transformToByteArray();
    await r2.send(
      new PutObjectCommand({
        Bucket: r2Bucket,
        Key: cleanKey,
        Body: bytes,
        ContentLength: bytes.byteLength,
        ContentType: s3Res.ContentType || 'video/mp4',
        ContentDisposition: 'attachment',
      }),
    );
    return publicUrl;
  } catch (err) {
    console.warn('[R2_MIRROR_WARN]', err instanceof Error ? err.message : err);
    return null;
  }
}

let lifecycleApplied = false;

export async function ensureTemporaryMediaLifecycleApplied() {
  if (lifecycleApplied) return;
  try {
    await applyTemporaryMediaLifecycle();
    lifecycleApplied = true;
    console.log('[S3_STORAGE] 48-hour temporary media lifecycle rules confirmed active.');
  } catch (err) {
    // AW7 Fix: Set lifecycleApplied=true even on failure to prevent repeated failed calls
    // on every request. Run `npm run aws:s3:lifecycle` manually if this warning appears.
    lifecycleApplied = true;
    console.warn('[S3_STORAGE] Lifecycle auto-apply failed — run `npm run aws:s3:lifecycle` manually:', err instanceof Error ? err.message : err);
  }
}

export async function applyTemporaryMediaLifecycle() {
  const bucket = requiredBucket();
  // AW9 Fix: Lifecycle prefix filters are `uploads/raw/` and `renders/final/` only.
  // They do NOT touch `sites/itnavideo-render-30fps/` where the Lambda serve bundle lives.
  // So the lifecycle is safe to apply even though user media and Lambda bundle share one bucket.
  void ensureTemporaryMediaLifecycleApplied();
  await getS3Client().send(
    new PutBucketLifecycleConfigurationCommand({
      Bucket: bucket,
      LifecycleConfiguration: {
        Rules: [
          {
            ID: 'itnavideo-delete-temp-user-uploads-after-48h',
            Status: 'Enabled',
            Filter: {Prefix: TEMP_MEDIA_UPLOAD_PREFIX},
            Expiration: {Days: TEMP_MEDIA_EXPIRATION_DAYS},
            AbortIncompleteMultipartUpload: {DaysAfterInitiation: 1},
            NoncurrentVersionExpiration: {NoncurrentDays: TEMP_MEDIA_EXPIRATION_DAYS},
          },
          {
            ID: 'itnavideo-delete-temp-final-renders-after-48h',
            Status: 'Enabled',
            Filter: {Prefix: TEMP_MEDIA_RENDER_PREFIX},
            Expiration: {Days: TEMP_MEDIA_EXPIRATION_DAYS},
            AbortIncompleteMultipartUpload: {DaysAfterInitiation: 1},
            NoncurrentVersionExpiration: {NoncurrentDays: TEMP_MEDIA_EXPIRATION_DAYS},
          },
        ],
      },
    }),
  );
  return {bucket, expirationDays: TEMP_MEDIA_EXPIRATION_DAYS};
}

function requiredBucket() {
  const bucket = getTemporaryMediaBucket();
  if (!bucket) {
    throw new Error('Secure upload storage is not configured yet.');
  }
  return bucket;
}

function sanitizeFileName(value: string) {
  const raw = String(value || '').trim();
  const lastDot = raw.lastIndexOf('.');
  const ext = lastDot > 0 ? raw.slice(lastDot).toLowerCase() : '';
  const base = lastDot > 0 ? raw.slice(0, lastDot) : raw;

  const cleanBase = base
    .replace(/[/\\?%*:|"<>\[\](),']/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  const cleanExt = ext.replace(/[^a-z0-9.]/gi, '').slice(0, 10);
  return `${cleanBase || 'upload'}${cleanExt || '.bin'}`;
}

function sanitizeSegment(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'anonymous';
}

function clean(value?: string) {
  return String(value || '').trim().replace(/^['"]|['"]$/g, '');
}
