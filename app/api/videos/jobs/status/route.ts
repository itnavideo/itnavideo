import {NextResponse} from 'next/server';
type AwsRegion = string;
import {getAwsNative9x16RenderProgress} from '@/lib/aws-renderer/client';
import {getGcp16x9RenderProgress} from '@/lib/gcp-renderer/client';
import {recordRenderUsageFromServer, releaseReservedRenderUsageFromServer} from '@/services/billing/renderAccess';
import {getRenderJobByRenderId, settleRenderJobAtomically, updateRenderJobProgressMonotonic} from '@/services/supabase/renderJobsLedger';
import {createSupabaseServerClient, isSupabaseServerConfigured} from '@/lib/supabase/server';
import {createReadUrl, isR2StorageConfigured, mirrorS3RenderToR2} from '@/lib/aws/mediaStorage';
import {isJobCancelled} from '@/lib/jobs/cancellationRegistry';
import {recordWorkforceEventToMongo} from '@/services/mongodb/auditTelemetryStore';
import {runDedicatedVideoTypeAudit} from '@/services/workforce/auditAgents';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function authenticateStatusRequest(request: Request): Promise<{ id: string } | null> {
  if (!isSupabaseServerConfigured()) return null;
  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim();
  let token = bearerToken;

  if (!token) {
    const cookieHeader = request.headers.get('cookie') || '';
    const match = cookieHeader.match(/sb-[^=]+-auth-token=([^;]+)/);
    if (match?.[1]) {
      try {
        const decoded = decodeURIComponent(match[1]);
        const parsed = JSON.parse(decoded);
        token = typeof parsed === 'string' ? parsed : parsed?.access_token || parsed?.[0] || '';
      } catch {
        token = decodeURIComponent(match[1]);
      }
    }
  }

  if (!token) return null;
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user?.id) return null;
    return { id: data.user.id };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const renderId = clean(url.searchParams.get('renderId') || '');
  const requestedBucketName = clean(url.searchParams.get('bucketName') || '');
  const bucketNameFallback = requestedBucketName || clean(process.env.REMOTION_LAMBDA_BUCKET_NAME) || '';
  const requestedMode = clean(url.searchParams.get('mode') || '');
  const requestedTitle = clean(url.searchParams.get('title') || '');
  const attempt = Math.max(0, parseInt(url.searchParams.get('attempt') || '0', 10));
  const functionName = clean(process.env.REMOTION_LAMBDA_FUNCTION_NAME);
  const region = readAwsRegion(process.env.REMOTION_AWS_REGION || process.env.AWS_REGION);

  const authenticatedUser = await authenticateStatusRequest(request);
  if (!authenticatedUser) {
    return NextResponse.json({ok: false, error: 'Authentication required.'}, {status: 401});
  }

  if (!renderId) {
    return NextResponse.json({ok: false, error: 'renderId is required.'}, {status: 400});
  }

  const jobRecord = await getRenderJobByRenderId(renderId);
  if (jobRecord) {
    if (jobRecord.user_id !== authenticatedUser.id) {
      return NextResponse.json({ok: false, error: 'Forbidden: you do not own this render job.'}, {status: 403});
    }
    if (
      requestedBucketName &&
      jobRecord.bucket_name &&
      requestedBucketName !== clean(jobRecord.bucket_name)
    ) {
      return NextResponse.json({ok: false, error: 'Invalid bucket for this render job.'}, {status: 403});
    }
  }

  const bucketName = clean(jobRecord?.bucket_name || '') || bucketNameFallback;
  if (!bucketName) {
    return NextResponse.json({ok: false, error: 'renderId and bucketName are required.'}, {status: 400});
  }

  // Never trust client-supplied userId for billing/settlement
  const trustedUserId = jobRecord?.user_id || authenticatedUser.id;
  const mode = clean(jobRecord?.mode || '') || requestedMode;
  const title = clean(jobRecord?.title || '') || requestedTitle;

  // Check both durable DB cancellation state and in-memory registry BEFORE progress/settlement
  // to prevent cancellation racing with completion from charging credits.
  if (
    jobRecord?.state === 'cancelled' ||
    jobRecord?.state === 'cancelling' ||
    isJobCancelled(renderId)
  ) {
    return NextResponse.json({
      ok: true,
      state: 'cancelled',
      renderId,
      bucketName,
      done: true,
      progress: 0,
      outputFile: null,
      message: 'Render job was cancelled by user.',
      errors: [],
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  }

  const isGcpRender = renderId.startsWith('gcp-');

  try {
    const progress = isGcpRender
      ? await getGcp16x9RenderProgress(renderId, bucketName)
      : await getAwsNative9x16RenderProgress(renderId, bucketName);

    if ((progress as { cancelled?: boolean }).cancelled) {
      return NextResponse.json({
        ok: true,
        state: 'cancelled',
        renderId,
        bucketName,
        done: true,
        progress: 0,
        outputFile: null,
        message: 'Render job was cancelled by user.',
        errors: [],
      }, {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      });
    }
    const renderErrors = progress.errors || [];
    const hasOutput = Boolean(progress.outputFile);
    const succeeded = Boolean(progress.done && hasOutput);
    const missingOutput = Boolean(progress.done && !hasOutput && renderErrors.length === 0);
    const progressMeta = progress as {
      fatalErrorTimestamp?: number | null;
      fatalErrorEncountered?: boolean;
    };
    const hasFatalError = !succeeded && Boolean(
      progressMeta.fatalErrorTimestamp != null ||
      progressMeta.fatalErrorEncountered ||
      progress.done ||
      renderErrors.some((e: { isFatal?: boolean; willRetry?: boolean }) => e.isFatal && e.willRetry === false)
    );
    const isTerminalFailure = Boolean(trustedUserId && hasFatalError);

    const diagnostics = [
      `Mode: ${mode || 'unknown'}`,
      `Progress: ${Math.round((progress.overallProgress || 0) * 100)}%`,
      `Done: ${Boolean(progress.done)}`,
      `Output: ${hasOutput ? 'yes' : 'no'}`,
      `Workers invoked: ${progress.lambdasInvoked || 0}`,
      `Fatal error: ${hasFatalError ? 'yes' : 'no'}`,
      progress.costs ? `Costs: ${JSON.stringify(progress.costs).slice(0, 160)}` : '',
      renderErrors[0]?.message ? `Worker log: ${renderErrors[0].message.slice(0, 220)}` : '',
      missingOutput ? 'Raw error: render completed without an output file' : '',
    ].filter(Boolean);
    let usageWarning = '';
    let settledCompletedFirstTime = false;
    if (progress.done && trustedUserId && !hasFatalError && hasOutput) {
      try {
        const settlement = await settleRenderJobAtomically({
          renderId,
          nextState: 'completed',
          nextCreditState: 'committed',
          outputKey: progress.outKey || progress.outputFile || undefined,
        });
        settledCompletedFirstTime = settlement.shouldApplyLegacySettlement;
        if (settlement.shouldApplyLegacySettlement) {
          await recordRenderUsageFromServer({
            userId: trustedUserId,
            renderId,
            createdAt: new Date(),
            mode,
            title,
          });
        }
      } catch (error) {
        usageWarning = error instanceof Error ? error.message : 'Could not record usage.';
        console.error('Render usage write failed:', error);
      }
    } else if (isTerminalFailure) {
      try {
        const errorMsg = renderErrors[0]?.message || (missingOutput ? 'MISSING_OUTPUT_FILE' : 'Render failed');
        const settlement = await settleRenderJobAtomically({
          renderId,
          nextState: 'failed',
          nextCreditState: 'released',
          errorMessage: errorMsg,
        });
        if (settlement.shouldApplyLegacySettlement) {
          await releaseReservedRenderUsageFromServer({userId: trustedUserId, renderId});
          void recordWorkforceEventToMongo({
            studioType: mode || 'facelessVideo',
            eventType: 'render_failed',
            renderId,
            metadata: {
              errorMessage: errorMsg,
              progress: progress.overallProgress || 0,
              userId: trustedUserId,
            },
          }).catch(() => {});
        }
      } catch (error) {
        usageWarning = error instanceof Error ? error.message : 'Could not release reserved usage.';
        console.error('Render usage release failed:', error);
      }
    }
    const currentRenderState = hasFatalError ? 'error' : progress.done && hasOutput ? 'done' : 'rendering';
    if (mode === 'longVideoPromo' || hasFatalError) {
      console.log('[RENDER_STATUS_CHECK]', {
        renderId,
        state: currentRenderState,
        progress: progress.overallProgress || 0,
        done: progress.done,
        output: hasOutput,
        workers: progress.lambdasInvoked || 0,
        fatal: hasFatalError,
        firstError: renderErrors[0]?.message || (missingOutput ? 'MISSING_OUTPUT_FILE' : ''),
      });
    }

    let outputFile = progress.outputFile;
    if (progress.done && progress.outKey) {
      try {
        if (renderId.startsWith('gcp-') && /^https?:\/\//i.test(String(progress.outputFile || ''))) {
          outputFile = String(progress.outputFile);
        } else if (isR2StorageConfigured()) {
          const r2Url = await mirrorS3RenderToR2(bucketName, progress.outKey);
          outputFile = r2Url || (await createReadUrl(progress.outKey, 48 * 60 * 60, {preferS3: true}));
        } else {
          outputFile = await createReadUrl(progress.outKey, 48 * 60 * 60, {preferS3: true});
        }
      } catch (signErr) {
        console.warn('Could not resolve final output URL, falling back to progress.outputFile:', signErr);
      }
    }

    const isCompleteAndVerified = Boolean(progress.done && hasOutput && !hasFatalError);
    if (settledCompletedFirstTime && isCompleteAndVerified && outputFile) {
      const createdMs = Date.parse(jobRecord?.created_at || '');
      const renderElapsedSec = Number.isFinite(createdMs) ? Math.max(1, Math.round((Date.now() - createdMs) / 1000)) : undefined;
      void runDedicatedVideoTypeAudit({
        renderId,
        mode,
        mp4Url: String(outputFile),
        userId: trustedUserId,
        renderElapsedSec,
      })
        .then((report) =>
          recordWorkforceEventToMongo({
            studioType: report.mode,
            eventType: report.passed ? 'render_audit_passed' : 'render_audit_failed',
            renderId,
            metadata: {
              agentName: report.agentName,
              overallScore: report.overallScore,
              isSlowRender: report.isSlowRender,
              renderElapsedSec: report.renderElapsedSec,
              findings: report.reverseEngineeredFindings,
              hasAudioStream: report.inspection.audioMetrics.hasAudioStream,
              durationSec: report.inspection.audioMetrics.durationSec,
            },
          })
        )
        .catch((auditErr) => console.warn('[AUTO_AUDIT] Background export audit error:', auditErr));
    }
    const rawWorkerProgress = Math.max(0, Math.min(1, Number(progress.overallProgress || 0)));
    // Report accurate worker progress (0% -> 99% until final output is verified)
    const weightedCandidate = isCompleteAndVerified
      ? 1
      : progress.done && !hasOutput
        ? 0.99
        : Math.min(0.99, rawWorkerProgress);
    const monotonicProgress = await updateRenderJobProgressMonotonic(
      renderId,
      weightedCandidate,
      isCompleteAndVerified,
      jobRecord?.overall_progress ?? undefined,
    );

    return NextResponse.json({
      ok: true,
      state: currentRenderState,
      renderId,
      bucketName,
      done: progress.done,
      progress: monotonicProgress,
      outputFile,
      outputSizeInBytes: progress.outputSizeInBytes,
      isRetrying: !hasFatalError && renderErrors.length > 0,
      errors: hasFatalError ? [
        ...renderErrors.map((error) => ({
          message: sanitizeUserFacingStatus(error.message || ''),
          reason: error.message || '',
        })),
        ...(missingOutput ? [{
          message: 'Render finished but the MP4 was not created. Please retry.',
          reason: 'MISSING_OUTPUT_FILE',
        }] : []),
      ] : [],
      diagnostics,
      usageWarning: usageWarning || undefined,
      renderWorkersInvoked: progress.lambdasInvoked || 0,
      costs: progress.costs || null,
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    const rawErrorMessage = error instanceof Error ? error.message : String(error || '');
    const message = sanitizeUserFacingStatus(rawErrorMessage);
    const isTransient = isTemporaryRenderCapacityMessage(message) || isTransientProgressError(rawErrorMessage, attempt);

    if (!isTransient) {
      console.error('Fatal render progress read error:', error);
      return NextResponse.json({
        ok: false,
        state: 'error',
        renderId,
        bucketName,
        error: message,
        errors: [{ message }],
        debug:
          process.env.NODE_ENV === 'production'
            ? undefined
            : {
                errorMessage: rawErrorMessage,
                region,
                functionName,
                hasRenderId: Boolean(renderId),
                hasBucketName: Boolean(bucketName),
              },
      }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      state: 'rendering',
      renderId,
      bucketName,
      done: false,
      progress: 0,
      outputFile: null,
      errors: [],
      message: 'Render is still processing. Checking again shortly.',
      transient: true,
      debug:
        process.env.NODE_ENV === 'production'
          ? undefined
          : {
              errorMessage: rawErrorMessage,
              region,
              functionName,
              hasRenderId: Boolean(renderId),
              hasBucketName: Boolean(bucketName),
            },
    });
  }
}

function clean(value?: string) {
  return String(value || '').trim().replace(/^['"]|['"]$/g, '');
}

function readAwsRegion(value?: string): AwsRegion {
  return (clean(value) || 'ap-south-1') as AwsRegion;
}

function sanitizeUserFacingStatus(value: string) {
  const source = String(value || '');
  const normalized = source.toLowerCase();
  if (/nosuchkey|specified key does not exist/i.test(normalized)) {
    return 'Render job did not initialize in time or was cancelled. Your uploaded media is safe, please retry.';
  }
  if (/rate exceeded|too many requests|toomanyrequests|concurrent.*limit|concurrency.*limit|limit exceeded|throttl/i.test(normalized)) {
    return 'Render engine is warming up or processing previous tasks. Your upload stays selected, please retry in a moment.';
  }
  if (/timed out|timeout|chunks are missing|missing chunks|main function/i.test(source)) {
    return 'Render took too long with the current workload. Please try again; the render has been split into smaller parts now.';
  }

  return source
    .replace(/\s+at\s+[\s\S]*$/i, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b(?:REMOTION|GROQ|OPENAI|GEMINI|AWS|S3|FFMPEG)[A-Z0-9_]*\b/g, 'render system')
    .replace(/\bGroq\b/gi, 'transcription service')
    .replace(/\bAWS Lambda\b/gi, 'render system')
    .replace(/\bAWS\b/gi, 'render')
    .replace(/\bLambda\b/gi, 'render system')
    .replace(/\bRemotion\b/gi, 'video renderer')
    .replace(/\bS3\b/gi, 'secure storage')
    .replace(/\bffmpeg\b/gi, 'media processor')
    .replace(/\b(?:Gemini|Google AI|OpenAI|ChatGPT)\b/gi, 'AI Director')
    .trim() || 'Something went wrong. Please try again.';
}

function isTemporaryRenderCapacityMessage(value: string) {
  const norm = String(value || '').toLowerCase();
  return (
    norm.includes('warming up') ||
    norm.includes('traffic is high') ||
    norm.includes('throttl') ||
    norm.includes('rate exceeded') ||
    norm.includes('too many requests')
  );
}

function isTransientProgressError(rawError: unknown, attempt: number = 0): boolean {
  const msg = (rawError instanceof Error ? rawError.message : String(rawError || '')).toLowerCase();
  // S3 NoSuchKey is expected during the first 10-25 seconds (attempts 0-10) before Remotion Lambda writes progress.json
  // After ~12 attempts (> 30s), a missing progress.json indicates the Lambda coordinator failed to start
  if (msg.includes('nosuchkey') || msg.includes('specified key does not exist')) {
    return attempt < 12;
  }
  if (msg.includes('network') || msg.includes('econnreset') || msg.includes('etimedout') || msg.includes('socket hang up')) return true;
  return false;
}

