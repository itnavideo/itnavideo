import { NextRequest, NextResponse } from 'next/server';
import {
  deleteRenderHistoryFromServer,
  listRecentRenderHistoryFromServer,
  upsertRenderHistoryFromServer,
} from '@/services/supabase/siteStore';
import { recordRenderUsageFromServer } from '@/services/billing/renderAccess';
import { getAuthenticatedUser } from '@/lib/auth/serverAuth';
import { listRecentRenderJobsForUser, settleRenderJobAtomically } from '@/services/supabase/renderJobsLedger';
import { getGcp16x9RenderProgress } from '@/lib/gcp-renderer/client';
import { getAwsNative9x16RenderProgress } from '@/lib/aws-renderer/client';
import { createReadUrl, isR2StorageConfigured, mirrorS3RenderToR2 } from '@/lib/aws/mediaStorage';
import { isJobCancelled } from '@/lib/jobs/cancellationRegistry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RENDER_RETENTION_HOURS = 48;
const RENDER_RETENTION_MS = RENDER_RETENTION_HOURS * 60 * 60 * 1000;

function isLandscapeMode(mode: string): boolean {
  const m = mode.toLowerCase();
  return (
    m === 'facelessvideo' ||
    m === 'imagetovideoai' ||
    m === 'booksummary' ||
    m === 'youtubesubtitles' ||
    m === 'aivideogenerator' ||
    m === 'talkingheadvideo' ||
    m === 'aivideopolisher'
  );
}

function extractR2ObjectKey(urlOrKey: string): string {
  const clean = String(urlOrKey || '').trim();
  if (!/^https?:\/\//i.test(clean)) return clean.replace(/^\/+/, '');
  try {
    const parsed = new URL(clean);
    const decoded = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
    if (decoded.startsWith('outputs/') || decoded.startsWith('temp-media/')) {
      return decoded;
    }
  } catch {
    // ignore
  }
  return '';
}

async function resolveDownloadUrlForOutput(outputKeyOrUrl: string): Promise<string> {
  const clean = String(outputKeyOrUrl || '').trim();
  if (!clean) return '';
  try {
    const primaryUrl = /^https?:\/\//i.test(clean) ? clean : await createReadUrl(clean, 48 * 60 * 60);
    if (primaryUrl && /^https?:\/\//i.test(primaryUrl)) {
      const head = await fetch(primaryUrl, { method: 'HEAD', signal: AbortSignal.timeout(2500) }).catch(() => null);
      if (head?.ok) return primaryUrl;
    }
    const objectKey = extractR2ObjectKey(clean);
    if (objectKey) {
      if (isR2StorageConfigured()) {
        const bucket = (process.env.REMOTION_LAMBDA_BUCKET_NAME || process.env.AWS_ASSET_BUCKET || 'remotionlambda-useast1-2zq6twaok1').trim();
        const mirrored = await mirrorS3RenderToR2(bucket, objectKey);
        if (mirrored) return mirrored;
      }
      return await createReadUrl(objectKey, 48 * 60 * 60, { preferS3: true });
    }
    return primaryUrl || clean;
  } catch {
    return clean;
  }
}

export async function GET(request: NextRequest) {
  try {
    const authenticatedUser = await getAuthenticatedUser(request);
    if (!authenticatedUser) {
      return NextResponse.json({ ok: false, renders: [], error: 'Authentication required' }, { status: 401 });
    }
    const userId = authenticatedUser.id;
    const now = Date.now();

    const [historyRows, ledgerJobs] = await Promise.all([
      listRecentRenderHistoryFromServer(userId, 24).catch((err) => {
        if (isMissingRenderHistoryTable(err)) return [];
        throw err;
      }),
      listRecentRenderJobsForUser(userId, 24),
    ]);

    const clientRenders = historyRows
      .map(toClientRender)
      .filter((item) => Date.parse(item.expiresAt || '') > now)
      .map((item) => ({
        ...item,
        status: item.outputFile ? 'ready' : 'rendering',
        aspectRatio: isLandscapeMode(item.mode) ? '16:9' : '9:16',
      }));

    const seenIds = new Set(clientRenders.map((r) => r.renderId));
    const defaultBucket =
      (process.env.REMOTION_AWS_BUCKET_NAME || process.env.AWS_S3_BUCKET_NAME || '').trim();

    // Reconcile any render_jobs not yet persisted in render_history (e.g. user closed browser tab during export)
    const missingJobs = ledgerJobs.filter((j) => j.render_id && !seenIds.has(j.render_id));
    const reconciled = await Promise.all(
      missingJobs.map(async (job) => {
        const mode = normalizeMode(job.mode);
        const aspectRatio = isLandscapeMode(mode) ? '16:9' : '9:16';
        const createdAt = job.created_at || new Date().toISOString();
        const expiresAt = new Date(Date.parse(createdAt) + RENDER_RETENTION_MS).toISOString();
        const bucketName = (job.bucket_name || defaultBucket).trim();
        const title = job.title || 'Itnavideo Export';

        if (job.state === 'cancelled' || job.state === 'cancelling' || isJobCancelled(job.render_id)) {
          return null;
        }

        if (job.state === 'failed') {
          return {
            id: job.render_id,
            renderId: job.render_id,
            bucketName: bucketName || null,
            mode,
            design: 'Auto from script',
            title,
            outputFile: '',
            outputSizeInBytes: null,
            costs: null,
            createdAt,
            expiresAt,
            status: 'failed',
            aspectRatio,
          };
        }

        if (job.state === 'completed' && job.output_key) {
          const resolvedUrl = await resolveDownloadUrlForOutput(job.output_key);
          if (resolvedUrl) {
            await upsertRenderHistoryFromServer({
              userId,
              renderId: job.render_id,
              bucketName: bucketName || undefined,
              mode,
              design: 'Auto from script',
              title,
              outputFile: resolvedUrl,
              createdAt,
              expiresAt,
            }).catch(() => {});
          }
          return {
            id: job.render_id,
            renderId: job.render_id,
            bucketName: bucketName || null,
            mode,
            design: 'Auto from script',
            title,
            outputFile: resolvedUrl,
            outputSizeInBytes: null,
            costs: null,
            createdAt,
            expiresAt,
            status: resolvedUrl ? 'ready' : 'failed',
            aspectRatio,
          };
        }

        // Still in an active state ('reserved' | 'dispatching' | 'rendering' | 'uploading') -> poll cloud provider
        if (bucketName) {
          try {
            const isGcp = job.render_id.startsWith('gcp-') || job.provider === 'gcp_cloud_run';
            const progress = isGcp
              ? await getGcp16x9RenderProgress(job.render_id, bucketName)
              : await getAwsNative9x16RenderProgress(job.render_id, bucketName);

            if ((progress as { cancelled?: boolean }).cancelled) {
              return null;
            }

            if (progress.done && progress.outputFile) {
              const finalUrl = progress.outKey
                ? await resolveDownloadUrlForOutput(progress.outKey)
                : progress.outputFile;
              await settleRenderJobAtomically({
                renderId: job.render_id,
                nextState: 'completed',
                nextCreditState: 'committed',
                outputKey: progress.outKey || progress.outputFile,
              }).catch(() => {});
              await recordRenderUsageFromServer({
                userId,
                renderId: job.render_id,
                createdAt,
                mode,
                title,
              }).catch(() => {});
              await upsertRenderHistoryFromServer({
                userId,
                renderId: job.render_id,
                bucketName: bucketName || undefined,
                mode,
                design: 'Auto from script',
                title,
                outputFile: finalUrl,
                outputSizeInBytes: progress.outputSizeInBytes,
                costs: progress.costs,
                createdAt,
                expiresAt,
              }).catch(() => {});
              return {
                id: job.render_id,
                renderId: job.render_id,
                bucketName: bucketName || null,
                mode,
                design: 'Auto from script',
                title,
                outputFile: finalUrl,
                outputSizeInBytes: progress.outputSizeInBytes ?? null,
                costs: progress.costs ?? null,
                createdAt,
                expiresAt,
                status: 'ready',
                aspectRatio,
              };
            }

            const renderErrors = progress.errors || [];
            if (progress.done && !progress.outputFile) {
              await settleRenderJobAtomically({
                renderId: job.render_id,
                nextState: 'failed',
                nextCreditState: 'released',
                errorMessage: renderErrors[0]?.message || 'Export completed without an output file',
              }).catch(() => {});
              return {
                id: job.render_id,
                renderId: job.render_id,
                bucketName: bucketName || null,
                mode,
                design: 'Auto from script',
                title,
                outputFile: '',
                outputSizeInBytes: null,
                costs: null,
                createdAt,
                expiresAt,
                status: 'failed',
                aspectRatio,
              };
            }
          } catch (pollErr) {
            console.warn('[HISTORY_RECONCILE_WARN]', job.render_id, pollErr);
          }
        }

        // Still exporting in the cloud
        return {
          id: job.render_id,
          renderId: job.render_id,
          bucketName: bucketName || null,
          mode,
          design: 'Auto from script',
          title,
          outputFile: '',
          outputSizeInBytes: null,
          costs: null,
          createdAt,
          expiresAt,
          status: 'rendering',
          aspectRatio,
        };
      })
    );

    const merged = [
      ...reconciled.filter((x): x is NonNullable<typeof x> => Boolean(x)),
      ...clientRenders,
    ].sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || ''));

    return NextResponse.json({
      ok: true,
      renders: merged.slice(0, 24),
    });
  } catch (error) {
    console.error('Render history read failed:', error);

    if (isMissingRenderHistoryTable(error)) {
      return NextResponse.json({
        ok: true,
        renders: [],
        warning: 'Render history table is not configured yet. Browser local history will be used.',
      });
    }

    return NextResponse.json(
      { ok: false, renders: [], error: 'Could not load render history.' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown> = {};

  try {
    const authenticatedUser = await getAuthenticatedUser(request);
    if (!authenticatedUser) {
      return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
    }
    body = await request.json();

    const userId = authenticatedUser.id;
    const renderId = sanitizeString(body.renderId);

    if (!renderId) {
      return NextResponse.json({ ok: false, error: 'renderId is required' }, { status: 400 });
    }

    const expiresAt =
      sanitizeString(body.expiresAt) ||
      new Date(Date.now() + RENDER_RETENTION_MS).toISOString();

    const saved = await upsertRenderHistoryFromServer({
      userId,
      renderId,
      bucketName: sanitizeString(body.bucketName),
      mode: normalizeMode(body.mode),
      design: sanitizeString(body.design),
      title: sanitizeString(body.title),
      outputFile: sanitizeString(body.outputFile),
      outputSizeInBytes: body.outputSizeInBytes,
      costs: body.costs,
      createdAt: sanitizeString(body.createdAt) || new Date().toISOString(),
      expiresAt,
    });

    let usageWarning = '';
    try {
      await recordRenderUsageFromServer({
        userId,
        renderId,
        createdAt: sanitizeString(body.createdAt) || new Date().toISOString(),
        mode: normalizeMode(body.mode),
        title: sanitizeString(body.title),
      });
    } catch (error) {
      usageWarning = error instanceof Error ? error.message : 'Could not record usage.';
      console.error('Render usage write failed:', error);
    }

    return NextResponse.json({
      ok: true,
      render: toClientRender(saved),
      usageWarning: usageWarning || undefined,
    });
  } catch (error) {
    console.error('Render history write failed:', error);

    if (isMissingRenderHistoryTable(error)) {
      return NextResponse.json({
        ok: true,
        render: fallbackClientRenderFromBody(body),
        warning: 'Render history table is not configured yet. Saved locally only.',
      });
    }

    return NextResponse.json(
      { ok: false, error: 'Could not save render history.' },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authenticatedUser = await getAuthenticatedUser(request);
    if (!authenticatedUser) {
      return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    const userId = authenticatedUser.id;
    const renderId = sanitizeString(body.renderId || request.nextUrl.searchParams.get('renderId'));

    if (!renderId) {
      return NextResponse.json({ ok: false, error: 'renderId is required' }, { status: 400 });
    }

    await deleteRenderHistoryFromServer({ userId, renderId });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Render history delete failed:', error);

    if (isMissingRenderHistoryTable(error)) {
      return NextResponse.json({ ok: true, warning: 'Render history table is not configured yet.' });
    }

    return NextResponse.json(
      { ok: false, error: 'Could not delete render history.' },
      { status: 500 },
    );
  }
}

function fallbackClientRenderFromBody(body: Record<string, unknown>) {
  const renderId = sanitizeString(body.renderId);
  const now = new Date();
  const expiresAt =
    sanitizeString(body.expiresAt) ||
    new Date(Date.now() + RENDER_RETENTION_MS).toISOString();

  return {
    id: renderId,
    renderId,
    bucketName: nullableString(body.bucketName),
    mode: normalizeMode(body.mode),
    design: sanitizeString(body.design) || 'Auto from script',
    title: sanitizeString(body.title) || 'Itnavideo reel',
    outputFile: sanitizeString(body.outputFile),
    outputSizeInBytes: typeof body.outputSizeInBytes === 'number' ? body.outputSizeInBytes : null,
    costs: body.costs || null,
    createdAt: sanitizeString(body.createdAt) || now.toISOString(),
    expiresAt,
  };
}

function toClientRender(value: unknown) {
  const item = value as Record<string, unknown>;
  const expiresAt =
    String(item.expires_at || '') ||
    new Date(Date.now() + RENDER_RETENTION_MS).toISOString();

  return {
    id: String(item.render_id || ''),
    renderId: String(item.render_id || ''),
    bucketName: nullableString(item.bucket_name),
    mode: normalizeMode(item.mode),
    design: String(item.design || 'Auto from script'),
    title: String(item.title || 'Itnavideo reel'),
    outputFile: String(item.output_file || ''),
    outputSizeInBytes: typeof item.output_size_in_bytes === 'number' ? item.output_size_in_bytes : null,
    costs: item.costs || null,
    createdAt: String(item.created_at || ''),
    expiresAt,
  };
}

function isMissingRenderHistoryTable(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || '');
  return (
    message.includes('public.render_history') ||
    message.includes('schema cache') ||
    message.includes('Could not find the table') ||
    message.includes('render_history')
  );
}

function sanitizeString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeMode(value: unknown) {
  const mode = sanitizeString(value).toLowerCase().replace(/[-_\s]+/g, '');
  if (mode === 'audioclean' || mode === 'audiocleaner' || mode === 'aiaudiocleaner' || mode === 'audio') return 'audioClean';
  if (mode === 'autocaption' || mode === 'autocaptionreel' || mode === 'videocaption' || mode === 'caption' || mode === 'captions' || mode === 'subtitle') return 'autoCaption';
  if (mode === 'compare' || mode === 'comparison' || mode === 'compareexplainer' || mode === 'vs') return 'compare';
  if (mode === 'autodraw' || mode === 'autodrawexplainer' || mode === 'whiteboard') return 'autoDraw';
  if (mode === 'longvideopromo' || mode === 'longvideopromotion' || mode === 'promo') return 'longVideoPromo';
  if (mode === 'longCaptionPro' || mode === 'longformcaptioned' || mode === 'longvideocaptioned') return 'longCaptionPro';
  if (mode === 'dynamiccreator' || mode === 'dynamiccreatorreel' || mode === 'dynamicedit') return 'dynamicCreator';
  if (mode === 'customaireel' || mode === 'customai' || mode === 'customreel') return 'customAiReel';
  if (mode === 'notes' || mode === 'handwriting') return 'notes';
  if (mode === 'facelessvideo' || mode === 'facelesslongvideo') return 'facelessVideo';
  if (mode === 'facelessshorts') return 'facelessShorts';
  if (mode === 'booksummary') return 'bookSummary';
  if (mode === 'youtubesubtitles' || mode === 'youtubesubtitlegenerator') return 'youtubeSubtitles';
  if (mode === 'whiteboardvideo') return 'whiteboardVideo';
  if (mode === 'imagetovideoai' || mode === 'imagetovideo' || mode === 'imagetovideogenerator' || mode === 'imageto' || mode === 'cinema') return 'imageToVideoAi';
  if (mode === 'imagestory' || mode === 'imagestorycollage' || mode === 'image' || mode === 'photo') return 'imageStory';
  return 'videoExplainer';
}

function nullableString(value: unknown) {
  const text = sanitizeString(value);
  return text || null;
}
