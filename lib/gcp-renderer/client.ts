import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getGcpAccessToken } from '@/services/ai/googleCloudService';
import type { LambdaRenderRequest } from '@/lib/videos/jobs/constants';

const LANDSCAPE_16X9_COMPOSITIONS = new Set([
  'FACELESS-VIDEO',
  'BOOK-SUMMARY',
  'IMAGE-TO-VIDEO-AI',
  'IMAGE-TO-VIDEO',
  'YOUTUBE-SUBTITLE-GENERATOR',
  'AUTO-CAPTION-GENERATOR-LANDSCAPE',
  'TALKING-HEAD-VIDEO',
  'AI-VIDEO-POLISHER',
  'AI-VIDEO-GENERATOR',
  'SCREEN-RECORDING',
]);

function getS3Client(region: string) {
  const accessKeyId = (process.env.REMOTION_AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.REMOTION_AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || '').trim();
  return new S3Client({
    region: region || 'us-east-1',
    credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
  });
}

async function resolveGcpToken(): Promise<string> {
  const saToken = await getGcpAccessToken().catch(() => null);
  if (saToken) return saToken;

  const metaRes = await fetch(
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
    { headers: { 'Metadata-Flavor': 'Google' } }
  );
  if (!metaRes.ok) {
    throw new Error(`GCP_AUTH_FAILED: Unable to obtain GCP access token (${metaRes.status})`);
  }
  const data = (await metaRes.json()) as { access_token?: string };
  if (!data.access_token) throw new Error('GCP_AUTH_FAILED: Empty metadata access token');
  return data.access_token;
}

export function isGcp16x9RendererEnabled(): boolean {
  return Boolean((process.env.GCP_RENDER_JOB_NAME || '').trim());
}

export function isLandscape16x9Composition(
  compositionId: string,
  inputProps?: Record<string, unknown>
): boolean {
  if (LANDSCAPE_16X9_COMPOSITIONS.has(compositionId)) return true;
  if (inputProps?.aspectRatio === '16:9') return true;
  if (
    (compositionId === 'AUTO-CAPTION-GENERATOR' || compositionId === 'AUTO_CAPTION_GENERATOR') &&
    inputProps?.aspectRatio === '16:9'
  ) {
    return true;
  }
  return false;
}

export async function startGcp16x9Render(request: LambdaRenderRequest): Promise<{
  renderId: string;
  bucketName: string;
}> {
  const jobName = (process.env.GCP_RENDER_JOB_NAME || '').trim();
  const gcpProject = (process.env.GCP_PROJECT_ID || 'geometric-hull-501707-m2').trim();
  const gcpRegion = (process.env.GCP_RENDER_REGION || 'us-central1').trim();
  const bucketName = (
    process.env.REMOTION_LAMBDA_BUCKET_NAME ||
    process.env.AWS_ASSET_BUCKET ||
    'remotionlambda-useast1-2zq6twaok1'
  ).trim();
  const awsRegion = request.region || process.env.REMOTION_AWS_REGION || 'us-east-1';

  if (!jobName) {
    throw new Error('GCP_RENDER_JOB_NAME is not configured.');
  }

  const renderId = `gcp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const propsKey = `renders/gcp-jobs/${renderId}/props.json`;
  const statusKey = `renders/gcp-jobs/${renderId}/status.json`;
  const outName = request.outName || `renders/final/gcp/${renderId}.mp4`;
  const frameStart = Array.isArray(request.frameRange) ? Number(request.frameRange[0] || 0) : 0;
  const frameEnd = Array.isArray(request.frameRange) ? Number(request.frameRange[1] || 0) : 0;

  const s3 = getS3Client(awsRegion);
  await Promise.all([
    s3.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: propsKey,
        ContentType: 'application/json',
        Body: JSON.stringify(request.inputProps || {}),
      })
    ),
    s3.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: statusKey,
        ContentType: 'application/json',
        Body: JSON.stringify({
          renderId,
          bucketName,
          overallProgress: 0.03,
          done: false,
          outputFile: null,
          errors: [],
          fatalErrorTimestamp: null,
          lambdasInvoked: 1,
          updatedAt: Date.now(),
        }),
      })
    ),
  ]);

  const token = await resolveGcpToken();
  const runUrl = `https://run.googleapis.com/v2/projects/${encodeURIComponent(gcpProject)}/locations/${encodeURIComponent(gcpRegion)}/jobs/${encodeURIComponent(jobName)}:run`;

  const runRes = await fetch(runUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      overrides: {
        containerOverrides: [
          {
            env: [
              { name: 'RENDER_ID', value: renderId },
              { name: 'COMPOSITION_ID', value: request.composition },
              { name: 'PROPS_KEY', value: propsKey },
              { name: 'OUT_NAME', value: outName },
              { name: 'S3_BUCKET', value: bucketName },
              { name: 'AWS_REGION', value: awsRegion },
              { name: 'FRAME_START', value: String(frameStart) },
              { name: 'FRAME_END', value: String(frameEnd) },
            ],
          },
        ],
      },
    }),
  });

  if (!runRes.ok) {
    const errText = await runRes.text().catch(() => '');
    const errMsg = `GCP_CLOUD_RUN_JOB_FAILED (${runRes.status}): ${errText.slice(0, 300)}`;
    await s3
      .send(
        new PutObjectCommand({
          Bucket: bucketName,
          Key: statusKey,
          ContentType: 'application/json',
          Body: JSON.stringify({
            renderId,
            bucketName,
            overallProgress: 0,
            done: true,
            outputFile: null,
            errors: [{ message: errMsg, isFatal: true, willRetry: false }],
            fatalErrorTimestamp: Date.now(),
            lambdasInvoked: 1,
            updatedAt: Date.now(),
          }),
        })
      )
      .catch(() => {});
    throw new Error(errMsg);
  }

  const runData = (await runRes.json().catch(() => ({}))) as {
    name?: string;
    metadata?: { name?: string };
  };
  const executionName =
    runData?.metadata?.name ||
    (typeof runData?.name === 'string' && runData.name.includes('/executions/') ? runData.name : '') ||
    undefined;

  if (executionName) {
    const metaKey = `renders/gcp-jobs/${renderId}/meta.json`;
    await s3
      .send(
        new PutObjectCommand({
          Bucket: bucketName,
          Key: metaKey,
          ContentType: 'application/json',
          Body: JSON.stringify({
            renderId,
            executionName,
            jobName,
            gcpProject,
            gcpRegion,
            createdAt: Date.now(),
          }),
        })
      )
      .catch((metaErr) => console.warn('[GCP_META_WRITE_WARN]', metaErr));
  }

  console.log('[GCP_16X9_RENDER_STARTED]', { renderId, jobName, executionName, composition: request.composition, frameEnd });
  return { renderId, bucketName };
}

async function readGcpExecutionName(s3: S3Client, bucketName: string, renderId: string): Promise<string | undefined> {
  try {
    const metaKey = `renders/gcp-jobs/${renderId}/meta.json`;
    const metaRes = await s3.send(new GetObjectCommand({ Bucket: bucketName, Key: metaKey }));
    const metaText = await metaRes.Body?.transformToString('utf8');
    const meta = metaText ? (JSON.parse(metaText) as { executionName?: string }) : null;
    return meta?.executionName;
  } catch {
    return undefined;
  }
}

export async function cancelGcp16x9Render(renderId: string, bucketName?: string): Promise<{
  ok: boolean;
  executionCancelled: boolean;
}> {
  const targetBucket = (
    bucketName ||
    process.env.REMOTION_LAMBDA_BUCKET_NAME ||
    process.env.AWS_ASSET_BUCKET ||
    'remotionlambda-useast1-2zq6twaok1'
  ).trim();
  const awsRegion = process.env.REMOTION_AWS_REGION || process.env.AWS_REGION || 'us-east-1';
  const s3 = getS3Client(awsRegion);

  let executionCancelled = false;
  const executionName = await readGcpExecutionName(s3, targetBucket, renderId);
  if (executionName) {
    try {
      const token = await resolveGcpToken();
      const cancelUrl = `https://run.googleapis.com/v2/${executionName}:cancel`;
      const cancelRes = await fetch(cancelUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: '{}',
      });
      executionCancelled = cancelRes.ok;
      if (!cancelRes.ok) {
        const errText = await cancelRes.text().catch(() => '');
        console.warn('[GCP_CANCEL_EXECUTION_WARN]', cancelRes.status, errText.slice(0, 200));
      }
    } catch (err) {
      console.warn('[GCP_CANCEL_EXECUTION_ERR]', err);
    }
  }

  const statusKey = `renders/gcp-jobs/${renderId}/status.json`;
  await s3
    .send(
      new PutObjectCommand({
        Bucket: targetBucket,
        Key: statusKey,
        ContentType: 'application/json',
        Body: JSON.stringify({
          renderId,
          bucketName: targetBucket,
          overallProgress: 0,
          done: true,
          cancelled: true,
          outputFile: null,
          errors: [{ message: 'Render job was cancelled by user.', isFatal: true, willRetry: false }],
          fatalErrorTimestamp: Date.now(),
          lambdasInvoked: 1,
          updatedAt: Date.now(),
        }),
      })
    )
    .catch((err) => console.warn('[GCP_CANCEL_STATUS_WRITE_WARN]', err));

  return { ok: true, executionCancelled };
}

export async function getGcp16x9RenderProgress(renderId: string, bucketName: string) {
  const awsRegion = process.env.REMOTION_AWS_REGION || process.env.AWS_REGION || 'us-east-1';
  const s3 = getS3Client(awsRegion);
  const statusKey = `renders/gcp-jobs/${renderId}/status.json`;

  const res = await s3.send(new GetObjectCommand({ Bucket: bucketName, Key: statusKey }));
  const text = await res.Body?.transformToString('utf8');
  const parsed = text ? JSON.parse(text) : {};

  let done = Boolean(parsed.done);
  let cancelled = Boolean(parsed.cancelled);
  let fatalErrorTimestamp = (parsed.fatalErrorTimestamp as number | null) ?? null;
  let errors = (Array.isArray(parsed.errors) ? parsed.errors : []) as Array<{
    message?: string;
    isFatal?: boolean;
    willRetry?: boolean;
  }>;

  // Guard against silent Cloud Run container crash/OOM/timeout leaving status.json stuck at done=false
  const updatedAt = typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0;
  const staleMs = updatedAt > 0 ? Date.now() - updatedAt : 0;

  if (!done && !cancelled && fatalErrorTimestamp == null && staleMs > 90_000) {
    let executionStillRunning = false;
    const executionName = await readGcpExecutionName(s3, bucketName, renderId);
    if (executionName) {
      try {
        const token = await resolveGcpToken();
        const execRes = await fetch(`https://run.googleapis.com/v2/${executionName}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (execRes.ok) {
          const execData = (await execRes.json().catch(() => ({}))) as {
            runningCount?: number;
            failedCount?: number;
            cancelledCount?: number;
            conditions?: Array<{ type?: string; state?: string; message?: string }>;
          };
          const completedCond = execData.conditions?.find((c) => c.type === 'Completed');
          if ((execData.cancelledCount || 0) > 0) {
            cancelled = true;
            done = true;
            fatalErrorTimestamp = Date.now();
            errors = [{ message: 'Render execution was cancelled.', isFatal: true, willRetry: false }];
          } else if (
            (execData.failedCount || 0) > 0 ||
            completedCond?.state === 'CONDITION_FAILED' ||
            (completedCond?.state === 'CONDITION_SUCCEEDED' && !parsed.outputFile)
          ) {
            done = true;
            fatalErrorTimestamp = Date.now();
            const failMsg = completedCond?.message || 'Cloud render worker exited unexpectedly without producing an output video.';
            errors = [{ message: failMsg, isFatal: true, willRetry: false }];
            await s3
              .send(
                new PutObjectCommand({
                  Bucket: bucketName,
                  Key: statusKey,
                  ContentType: 'application/json',
                  Body: JSON.stringify({
                    ...parsed,
                    done: true,
                    fatalErrorTimestamp,
                    errors,
                    updatedAt: Date.now(),
                  }),
                })
              )
              .catch(() => {});
          } else if ((execData.runningCount || 0) > 0 || completedCond?.state !== 'CONDITION_SUCCEEDED') {
            executionStillRunning = true;
          }
        }
      } catch (err) {
        console.warn('[GCP_EXEC_INSPECT_WARN]', err);
      }
    }

    // Hard timeout safety ceiling (15m if Cloud Run execution is still running, 5m if unknown/absent)
    const hardTimeoutMs = executionStillRunning ? 15 * 60 * 1000 : 5 * 60 * 1000;
    if (!done && staleMs > hardTimeoutMs) {
      done = true;
      fatalErrorTimestamp = Date.now();
      errors = [{ message: 'Render worker timed out with no progress update. Reserved credits released.', isFatal: true, willRetry: false }];
    }
  }

  return {
    overallProgress: typeof parsed.overallProgress === 'number' ? parsed.overallProgress : 0.05,
    done,
    cancelled,
    outputFile: (parsed.outputFile as string) || null,
    outKey: (parsed.outputFile as string) || null,
    outputSizeInBytes: typeof parsed.outputSizeInBytes === 'number' ? parsed.outputSizeInBytes : null,
    fatalErrorTimestamp,
    errors,
    lambdasInvoked: typeof parsed.lambdasInvoked === 'number' ? parsed.lambdasInvoked : 1,
    costs: null,
  };
}
