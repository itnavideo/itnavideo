import {GetObjectCommand, PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import {getSignedUrl} from '@aws-sdk/s3-request-presigner';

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
  return clean(process.env.REMOTION_AWS_REGION || process.env.AWS_REGION) || 'us-east-1';
}

export function getTemporaryMediaBucket() {
  return clean(process.env.REMOTION_LAMBDA_BUCKET_NAME || process.env.AWS_ASSET_BUCKET);
}

export function getS3Client() {
  const accessKeyId = clean(process.env.AWS_ACCESS_KEY_ID);
  const secretAccessKey = clean(process.env.AWS_SECRET_ACCESS_KEY);

  return new S3Client({
    region: getAwsRegion(),
    credentials:
      accessKeyId && secretAccessKey
        ? {accessKeyId, secretAccessKey}
        : undefined,
  });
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
  const bucket = requiredBucket();
  const safeFileName = sanitizeFileName(fileName);
  const key = `${TEMP_MEDIA_UPLOAD_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-${mode}-${safeFileName}`;
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(getS3Client(), command, {expiresIn: 15 * 60});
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
  const bucket = requiredBucket();
  const safeFileName = sanitizeFileName(fileName);
  const key = `${TEMP_MEDIA_UPLOAD_PREFIX}${sanitizeSegment(userId)}/${Date.now()}-${sanitizeSegment(purpose)}-${mode}-${safeFileName}`;
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: Buffer.from(body),
      ContentType: contentType,
    }),
  );
  return {bucket, key};
}

export async function createReadUrl(key: string, expiresInSeconds = 48 * 60 * 60) {
  if (!key) return '';
  if (key.startsWith('http://') || key.startsWith('https://')) {
    return key;
  }
  const bucket = requiredBucket();
  const command = new GetObjectCommand({Bucket: bucket, Key: key});
  return getSignedUrl(getS3Client(), command, {expiresIn: expiresInSeconds});
}

export async function applyTemporaryMediaLifecycle() {
  const bucket = requiredBucket();
  console.log(`[S3] Lifecycle rule managed externally for ${bucket}`);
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
  const cleanName = value
    .replace(/[/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100);
  return cleanName || 'upload.bin';
}

function sanitizeSegment(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'anonymous';
}

function clean(value?: string) {
  return String(value || '').trim().replace(/^['"]|['"]$/g, '');
}
