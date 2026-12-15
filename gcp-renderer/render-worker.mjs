import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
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

const PREFETCH_MEDIA_RE = /\.(mp3|wav|m4a|aac|ogg|png|jpe?g|webp|gif|mp4|mov|webm)(\?|$)/i;
const MIME_BY_EXT = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

function collectMediaUrls(value, out = new Set()) {
  if (typeof value === 'string') {
    if (/^https?:\/\//i.test(value) && PREFETCH_MEDIA_RE.test(value)) {
      out.add(value);
    }
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectMediaUrls(item, out);
    return out;
  }
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectMediaUrls(v, out);
  }
  return out;
}

function replaceUrlsDeep(value, urlMap) {
  if (typeof value === 'string') {
    return urlMap.get(value) || value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => replaceUrlsDeep(item, urlMap));
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = replaceUrlsDeep(v, urlMap);
    }
    return out;
  }
  return value;
}

function startLocalAssetServer(assetDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const safeName = path.basename((req.url || '').split('?')[0]);
      const filePath = path.join(assetDir, safeName);
      if (!safeName || !fs.existsSync(filePath)) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      const stat = fs.statSync(filePath);
      const ext = path.extname(safeName).toLowerCase();
      const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
      const range = req.headers.range;

      if (range) {
        const m = range.match(/bytes=(\d+)-(\d*)/);
        const start = m ? Number.parseInt(m[1], 10) : 0;
        const end = m && m[2] ? Math.min(stat.size - 1, Number.parseInt(m[2], 10)) : stat.size - 1;
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': mime,
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }

      res.writeHead(200, {
        'Accept-Ranges': 'bytes',
        'Content-Length': stat.size,
        'Content-Type': mime,
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function prefetchAssetsToTmp(inputProps, assetDir) {
  const urls = Array.from(collectMediaUrls(inputProps));
  if (urls.length === 0) return { props: inputProps, server: null, downloadedCount: 0 };

  fs.mkdirSync(assetDir, { recursive: true });
  const { server, baseUrl } = await startLocalAssetServer(assetDir);
  const urlMap = new Map();
  let downloadedCount = 0;

  const queue = [...urls];
  const workers = Array.from({ length: Math.min(6, queue.length) }, async () => {
    while (queue.length > 0) {
      const url = queue.shift();
      if (!url) continue;
      try {
        const cleanPath = url.split('?')[0];
        const ext = path.extname(cleanPath).toLowerCase() || '.bin';
        const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 14);
        const fileName = `${hash}${ext}`;
        const destPath = path.join(assetDir, fileName);

        const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (!res.ok) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(destPath, buf);
        urlMap.set(url, `${baseUrl}/${fileName}`);
        downloadedCount += 1;
      } catch {
        // Keep original remote URL if prefetch fails for an individual asset
      }
    }
  });

  await Promise.all(workers);
  return {
    props: replaceUrlsDeep(inputProps, urlMap),
    server,
    downloadedCount,
  };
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
  const assetDir = path.join('/tmp', 'assets', renderId);
  let assetServer = null;
  try {
    const rawProps = await readProps();
    const prefetchStart = Date.now();
    const prefetched = await prefetchAssetsToTmp(rawProps, assetDir);
    const inputProps = prefetched.props;
    assetServer = prefetched.server;
    const prefetchMs = Date.now() - prefetchStart;

    const configuredConcurrency = Number(process.env.REMOTION_CONCURRENCY ?? 6);
    const workerConcurrency = Math.min(8, Math.max(1, Number.isFinite(configuredConcurrency) ? Math.floor(configuredConcurrency) : 6));
    let lastProgressPush = 0;

    const glRenderer = process.env.REMOTION_GL || 'swangle';
    const chromiumOptions = { gl: glRenderer };
    const renderEngine = String(process.env.RENDER_ENGINE || '').toLowerCase().trim() === 'native'
      ? 'native'
      : 'remotion';

    let selectMs = 0;
    let renderMs = 0;

    if (renderEngine === 'native' && compositionId === 'FACELESS-LONG-VIDEO') {
      const renderStart = Date.now();
      const { tsImport } = await import('tsx/esm/api');
      const { renderNativeVideo } = await tsImport('../services/native-renderer/renderNativeVideo.ts', import.meta.url);
      const scenes = Array.isArray(inputProps?.scenes) ? inputProps.scenes : [];
      const derivedDuration = scenes.reduce((mx, s) => Math.max(mx, Number(s?.endSeconds ?? 0)), 0);
      const durationSec = Math.max(
        1,
        Number(inputProps?.durationSeconds ?? inputProps?.durationInSeconds ?? (derivedDuration || 60))
      );
      await renderNativeVideo({
        inputProps,
        outputPath: outPath,
        durationSec,
        fps: 30,
        width: 1920,
        height: 1080,
        gl: glRenderer === 'angle' ? 'angle' : 'swangle',
        audio: {
          voiceUrl: typeof inputProps?.audioUrl === 'string' ? inputProps.audioUrl : undefined,
          bgmUrl: typeof inputProps?.bgmUrl === 'string' ? inputProps.bgmUrl : undefined,
          bgmVolume: typeof inputProps?.bgmVolume === 'number' ? inputProps.bgmVolume : undefined,
          sfxEvents: Array.isArray(inputProps?.sfxEvents) ? inputProps.sfxEvents : undefined,
        },
      });
      renderMs = Date.now() - renderStart;
    } else {
      const selectStart = Date.now();
      const composition = await selectComposition({
        serveUrl: BUNDLE_DIR,
        id: compositionId,
        inputProps,
        chromiumOptions,
      });
      selectMs = Date.now() - selectStart;
      const renderStart = Date.now();

      await renderMedia({
        composition,
        serveUrl: BUNDLE_DIR,
        codec: 'h264',
        audioCodec: 'aac',
        crf: 23,
        imageFormat: 'jpeg',
        jpegQuality: 92,
        x264Preset: 'veryfast',
        chromiumOptions,
        ffmpegOverride: ({ type, args }) => {
          if (type !== 'stitcher' || args.includes('-movflags')) return args;
          const next = [...args];
          next.splice(Math.max(0, next.length - 1), 0, '-movflags', '+faststart');
          return next;
        },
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
      renderMs = Date.now() - renderStart;
    }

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
      phaseTimingsMs: { prefetchMs, selectMs, renderMs, uploadMs },
    }, true);

    console.log(`[GCP_RENDERER] Completed ${renderId} in ${Math.round((Date.now() - startedAt) / 1000)}s (prefetch=${prefetchMs}ms [${prefetched.downloadedCount} files] select=${selectMs}ms render=${renderMs}ms upload=${uploadMs}ms, ${mp4Stat.size} bytes) -> ${outName}`);
  } finally {
    clearInterval(heartbeatTimer);
    if (assetServer) {
      await new Promise((r) => assetServer.close(() => r()));
    }
    fs.rmSync(assetDir, { recursive: true, force: true });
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
