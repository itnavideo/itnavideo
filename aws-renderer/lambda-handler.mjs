import path from 'node:path';
import fs from 'node:fs';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

function getStorageClient(useR2) {
  if (useR2 && process.env.R2_ENDPOINT && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY) {
    return {
      client: new S3Client({
        region: 'auto',
        endpoint: process.env.R2_ENDPOINT,
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID,
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
        },
      }),
      bucket: process.env.R2_BUCKET || 'itnavideo-media-assets',
      isR2: true,
    };
  }
  return {
    client: new S3Client({ region: process.env.AWS_REGION || 'us-east-1' }),
    bucket: process.env.AWS_ASSET_BUCKET || process.env.R2_BUCKET || 'itnavideo-media-assets',
    isR2: false,
  };
}

export async function handler(event) {
  const {
    renderId,
    compositionId = 'FACELESS-SHORTS',
    propsKey,
    statusKey,
    outName,
    bucketName,
  } = event || {};

  if (!renderId || !propsKey || !statusKey || !outName) {
    throw new Error('Missing required 9:16 native render payload fields.');
  }

  const storage = getStorageClient(true);
  const targetBucket = bucketName || storage.bucket;
  const r2PublicBase = (process.env.R2_PUBLIC_BASE_URL || 'https://media.itnavideo.com').replace(/\/+$/, '');
  const outPath = path.join('/tmp', `${renderId}.mp4`);

  const writeStatus = async (payload) => {
    await storage.client.send(
      new PutObjectCommand({
        Bucket: targetBucket,
        Key: statusKey,
        ContentType: 'application/json',
        Body: JSON.stringify({
          renderId,
          bucketName: targetBucket,
          updatedAt: Date.now(),
          ...payload,
        }),
      })
    );
  };

  try {
    await writeStatus({ overallProgress: 0.1, done: false, outputFile: null, errors: [] });

    const propsRes = await storage.client.send(new GetObjectCommand({ Bucket: targetBucket, Key: propsKey }));
    const inputProps = JSON.parse(await propsRes.Body.transformToString('utf8'));

    const { tsImport } = await import('tsx/esm/api');
    const { renderNativeVideo } = await tsImport('../services/native-renderer/renderNativeVideo.ts', import.meta.url);

    const scenes = Array.isArray(inputProps?.scenes) ? inputProps.scenes : [];
    const derivedDuration = scenes.reduce((mx, s) => Math.max(mx, Number(s?.endSeconds ?? 0)), 0);
    const durationSec = Math.min(
      90,
      Math.max(1, Number(inputProps?.durationSeconds ?? inputProps?.durationInSeconds ?? (derivedDuration || 30)))
    );

    await writeStatus({ overallProgress: 0.35, done: false, outputFile: null, errors: [] });

    await renderNativeVideo({
      compositionId,
      inputProps,
      outputPath: outPath,
      durationSec,
      fps: 30,
      width: 1080,
      height: 1920,
      workers: 2,
      gl: 'swangle',
      audio: {
        voiceUrl: typeof inputProps?.audioUrl === 'string' ? inputProps.audioUrl : undefined,
        bgmUrl: typeof inputProps?.bgmUrl === 'string' ? inputProps.bgmUrl : undefined,
        bgmVolume: typeof inputProps?.bgmVolume === 'number' ? inputProps.bgmVolume : undefined,
        sfxEvents: Array.isArray(inputProps?.sfxEvents) ? inputProps.sfxEvents : undefined,
      },
    });

    const stat = fs.statSync(outPath);
    const cleanOutKey = outName.replace(/^\/+/, '');
    await storage.client.send(
      new PutObjectCommand({
        Bucket: targetBucket,
        Key: cleanOutKey,
        Body: fs.createReadStream(outPath),
        ContentLength: stat.size,
        ContentType: 'video/mp4',
        ContentDisposition: 'attachment; filename="itnavideo-9x16.mp4"',
      })
    );

    const outputFile = storage.isR2
      ? `${r2PublicBase}/${cleanOutKey.split('/').map((s) => encodeURIComponent(s)).join('/')}`
      : cleanOutKey;

    await writeStatus({
      overallProgress: 1,
      done: true,
      outputFile,
      outputSizeInBytes: stat.size,
      errors: [],
      fatalErrorTimestamp: null,
    });

    return { ok: true, renderId, outputFile };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await writeStatus({
      overallProgress: 0,
      done: true,
      outputFile: null,
      fatalErrorTimestamp: Date.now(),
      errors: [{ message, isFatal: true, willRetry: false }],
    }).catch(() => {});
    throw err;
  } finally {
    fs.rmSync(outPath, { force: true });
  }
}

