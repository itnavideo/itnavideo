import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getR2Bucket, getR2Client, getS3Client, getTemporaryMediaBucket, isR2StorageConfigured } from '@/lib/aws/mediaStorage';
import { isGcp16x9RendererEnabled, startGcp16x9Render } from '@/lib/gcp-renderer/client';
import type { NativeRenderRequest } from '@/lib/videos/jobs/constants';

function getActiveClientAndBucket() {
  if (isR2StorageConfigured()) {
    return { client: getR2Client(), bucket: getR2Bucket(), isR2: true };
  }
  return {
    client: getS3Client(),
    bucket: getTemporaryMediaBucket() || 'itnavideo-media-assets',
    isR2: false,
  };
}

export async function startAwsNative9x16Render(request: NativeRenderRequest): Promise<{
  renderId: string;
  bucketName: string;
}> {
  const fnName = (process.env.AWS_NATIVE_LAMBDA_FUNCTION_NAME || '').trim();
  if (!fnName) {
    if (isGcp16x9RendererEnabled()) {
      return startGcp16x9Render(request);
    }
    throw new Error(
      'AWS_NATIVE_LAMBDA_FUNCTION_NAME is not configured for 9:16 native renders.'
    );
  }

  const renderId = `aws-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const { client, bucket } = getActiveClientAndBucket();
  const propsKey = `outputs/aws-jobs/${renderId}/props.json`;
  const statusKey = `outputs/aws-jobs/${renderId}/status.json`;
  const outName = request.outName || `outputs/9x16/${renderId}.mp4`;

  await Promise.all([
    client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: propsKey,
        ContentType: 'application/json',
        Body: JSON.stringify(request.inputProps || {}),
      })
    ),
    client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: statusKey,
        ContentType: 'application/json',
        Body: JSON.stringify({
          renderId,
          bucketName: bucket,
          overallProgress: 0.05,
          done: false,
          outputFile: null,
          errors: [],
          fatalErrorTimestamp: null,
          updatedAt: Date.now(),
        }),
      })
    ),
  ]);

  const { LambdaClient, InvokeCommand } = await import('@aws-sdk/client-lambda');
  const lambda = new LambdaClient({ region: request.region || process.env.AWS_REGION || 'us-east-1' });
  await lambda.send(
    new InvokeCommand({
      FunctionName: fnName,
      InvocationType: 'Event',
      Payload: Buffer.from(
        JSON.stringify({
          renderId,
          compositionId: request.composition,
          propsKey,
          statusKey,
          outName,
          bucketName: bucket,
        })
      ),
    })
  );

  return { renderId, bucketName: bucket };
}

export async function getAwsNative9x16RenderProgress(renderId: string, bucketName: string) {
  const { client, bucket } = getActiveClientAndBucket();
  const targetBucket = bucketName || bucket;
  const statusKey = `outputs/aws-jobs/${renderId}/status.json`;

  const res = await client.send(new GetObjectCommand({ Bucket: targetBucket, Key: statusKey }));
  const text = await res.Body?.transformToString('utf8');
  const parsed = text ? JSON.parse(text) : {};

  return {
    overallProgress: typeof parsed.overallProgress === 'number' ? parsed.overallProgress : 0.1,
    done: Boolean(parsed.done),
    cancelled: Boolean(parsed.cancelled),
    outputFile: (parsed.outputFile as string) || null,
    outKey: (parsed.outputFile as string) || null,
    outputSizeInBytes: typeof parsed.outputSizeInBytes === 'number' ? parsed.outputSizeInBytes : null,
    fatalErrorTimestamp: (parsed.fatalErrorTimestamp as number | null) ?? null,
    errors: (Array.isArray(parsed.errors) ? parsed.errors : []) as Array<{
      message?: string;
      isFatal?: boolean;
      willRetry?: boolean;
    }>,
    lambdasInvoked: 1,
    costs: null,
  };
}

