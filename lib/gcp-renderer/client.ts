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
    throw new Error(`GCP_CLOUD_RUN_JOB_FAILED (${runRes.status}): ${errText.slice(0, 300)}`);
  }

  console.log('[GCP_16X9_RENDER_STARTED]', { renderId, jobName, composition: request.composition, frameEnd });
  return { renderId, bucketName };
}

export async function getGcp16x9RenderProgress(renderId: string, bucketName: string) {
  const awsRegion = process.env.REMOTION_AWS_REGION || process.env.AWS_REGION || 'us-east-1';
  const s3 = getS3Client(awsRegion);
  const statusKey = `renders/gcp-jobs/${renderId}/status.json`;

  const res = await s3.send(new GetObjectCommand({ Bucket: bucketName, Key: statusKey }));
  const text = await res.Body?.transformToString('utf8');
  const parsed = text ? JSON.parse(text) : {};

  return {
    overallProgress: typeof parsed.overallProgress === 'number' ? parsed.overallProgress : 0.05,
    done: Boolean(parsed.done),
    outputFile: (parsed.outputFile as string) || null,
    outKey: (parsed.outputFile as string) || null,
    outputSizeInBytes: typeof parsed.outputSizeInBytes === 'number' ? parsed.outputSizeInBytes : null,
    fatalErrorTimestamp: (parsed.fatalErrorTimestamp as number | null) ?? null,
    errors: (Array.isArray(parsed.errors) ? parsed.errors : []) as Array<{ message?: string; isFatal?: boolean; willRetry?: boolean }>,
    lambdasInvoked: typeof parsed.lambdasInvoked === 'number' ? parsed.lambdasInvoked : 1,
    costs: null,
  };
}
