import fs from 'node:fs';
import path from 'node:path';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { renderMedia, selectComposition } from '@remotion/renderer';

const BUNDLE_DIR = '/app/remotion-bundle';
const renderId = process.env.RENDER_ID || '';
const compositionId = process.env.COMPOSITION_ID || 'FACELESS-VIDEO';
const propsKey = process.env.PROPS_KEY || '';
const outName = process.env.OUT_NAME || '';
const bucket = process.env.S3_BUCKET || process.env.REMOTION_LAMBDA_BUCKET_NAME || process.env.AWS_ASSET_BUCKET || '';
const region = process.env.AWS_REGION || process.env.REMOTION_AWS_REGION || 'us-east-1';
const frameStart = Number(process.env.FRAME_START || 0);
const frameEnd = Number(process.env.FRAME_END || 0);

if (!renderId || !propsKey || !outName || !bucket) {
  console.error('[GCP_RENDERER] Missing required env vars:', { renderId, propsKey, outName, bucket });
  process.exit(1);
}

const s3 = new S3Client({
  region,
  credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    }
    : undefined,
});

const statusKey = `renders/gcp-jobs/${renderId}/status.json`;
let workerStopping = false;
let statusWriteQueue = Promise.resolve();
let terminalStatusSent = false;
let lastProgressAt = Date.now();

async function writeStatus(payload, force = false) {
  if (workerStopping && !force) return;
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: statusKey,
    ContentType: 'application/json',
    Body: JSON.stringify({
      renderId,
      bucketName: bucket,
      updatedAt: Date.now(),
      lastProgressAt,
      ...payload,
    }),
  }));
}

function reportStatus(payload, terminal = false) {
  if (terminalStatusSent && !terminal) return statusWriteQueue;
  if (terminal) terminalStatusSent = true;
  statusWriteQueue = statusWriteQueue
    .then(() => writeStatus(payload, terminal))
    .catch((e) => console.warn('[GCP_RENDERER] status write failed:', e?.message || e));
  return statusWriteQueue;
}

const S3_ASSET_HOST = `https://${bucket}.s3.${region}.amazonaws.com/assets/reusable/`;
const GCS_ASSET_HOST = `https://storage.googleapis.com/${process.env.GCP_ASSET_BUCKET || 'itnavideo-assets'}/assets/reusable/`;

function rewriteReusableAssetsToGcs(value) {
  if (typeof value === 'string') {
    return value.includes(S3_ASSET_HOST) ? value.replaceAll(S3_ASSET_HOST, GCS_ASSET_HOST) : value;
  }
  if (Array.isArray(value)) {
    return value.map(rewriteReusableAssetsToGcs);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = rewriteReusableAssetsToGcs(v);
    }
    return out;
  }
  return value;
}

async function readProps() {
  const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: propsKey }));
  const text = await res.Body.transformToString('utf8');
  return rewriteReusableAssetsToGcs(JSON.parse(text));
}

async function main() {
  const startedAt = Date.now();
  let lastProgress = 0.05;
  await reportStatus({
    overallProgress: lastProgress,
    done: false,
    outputFile: null,
    errors: [],
    fatalErrorTimestamp: null,
    lambdasInvoked: 1,
  });

  const heartbeatTimer = setInterval(() => {
    reportStatus({
      overallProgress: lastProgress,
      done: false,
      outputFile: null,
      errors: [],
      fatalErrorTimestamp: null,
      lambdasInvoked: 1,
    });
  }, 15000);

  const onStopSignal = async () => {
    workerStopping = true;
    clearInterval(heartbeatTimer);
    console.warn(`[GCP_RENDERER] Received stop signal for ${renderId}; reporting interruption.`);
    await reportStatus({
      overallProgress: lastProgress,
      done: true,
      outputFile: null,
      fatalErrorTimestamp: Date.now(),
      errors: [{ message: 'Cloud Run worker received termination signal.', isFatal: true, willRetry: false }],
      lambdasInvoked: 1,
    }, true);
    process.exit(1);
  };
  process.once('SIGTERM', onStopSignal);
  process.once('SIGINT', onStopSignal);

  const outPath = path.join('/tmp', `${renderId}.mp4`);
  try {
    const inputProps = await readProps();
    const configuredConcurrency = Number(process.env.REMOTION_CONCURRENCY ?? 2);
    const workerConcurrency = Math.min(4, Math.max(1, Number.isFinite(configuredConcurrency) ? Math.floor(configuredConcurrency) : 2));
    let lastProgressPush = 0;

    const selectStart = Date.now();
    const composition = await selectComposition({
      serveUrl: BUNDLE_DIR,
      id: compositionId,
      inputProps,
    });
    const selectMs = Date.now() - selectStart;
    const renderStart = Date.now();

    await renderMedia({
      composition,
      serveUrl: BUNDLE_DIR,
      codec: 'h264',
      audioCodec: 'aac',
      outputLocation: outPath,
      inputProps,
      ...(frameEnd > frameStart ? { frameRange: [frameStart, frameEnd] } : {}),
      concurrency: workerConcurrency,
      timeoutInMilliseconds: 90000,
      onProgress: async ({ progress }) => {
        const clamped = Math.max(lastProgress, Math.max(0.08, Math.min(0.95, progress)));
        lastProgress = clamped;
        lastProgressAt = Date.now();
        if (lastProgressAt - lastProgressPush < 2500 && progress < 0.99) return;
        lastProgressPush = lastProgressAt;
        reportStatus({
          overallProgress: clamped,
          done: false,
          outputFile: null,
          errors: [],
          fatalErrorTimestamp: null,
          lambdasInvoked: 1,
        });
      },
    });
    const renderMs = Date.now() - renderStart;

    lastProgress = 0.97;
    lastProgressAt = Date.now();
    await reportStatus({
      overallProgress: 0.97,
      done: false,
      outputFile: null,
      errors: [],
      fatalErrorTimestamp: null,
      lambdasInvoked: 1,
    });

    const uploadStart = Date.now();
    const mp4Stat = fs.statSync(outPath);
    const mp4Stream = fs.createReadStream(outPath);
    await s3.send(new PutObjectCommand({
      Bucket: bucket,
      Key: outName,
      Body: mp4Stream,
      ContentLength: mp4Stat.size,
      ContentType: 'video/mp4',
      ContentDisposition: 'attachment; filename="itnavideo-16x9.mp4"',
    }));
    const uploadMs = Date.now() - uploadStart;

    clearInterval(heartbeatTimer);
    await reportStatus({
      overallProgress: 1,
      done: true,
      outputFile: outName,
      outputSizeInBytes: mp4Stat.size,
      errors: [],
      fatalErrorTimestamp: null,
      lambdasInvoked: 1,
      durationMs: Date.now() - startedAt,
      phaseTimingsMs: { selectMs, renderMs, uploadMs },
    }, true);

    console.log(`[GCP_RENDERER] Completed ${renderId} in ${Math.round((Date.now() - startedAt) / 1000)}s (select=${selectMs}ms render=${renderMs}ms upload=${uploadMs}ms, ${mp4Stat.size} bytes) -> ${outName}`);
  } finally {
    clearInterval(heartbeatTimer);
    fs.rmSync(outPath, { force: true });
  }
}

main().catch(async (err) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('[GCP_RENDERER] Render failed:', message);
  await reportStatus({
    overallProgress: 0,
    done: true,
    outputFile: null,
    fatalErrorTimestamp: Date.now(),
    errors: [{ message, isFatal: true, willRetry: false }],
    lambdasInvoked: 1,
  }, true);
  process.exit(1);
});
