import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import {
  buildDirectFfmpegArgs,
  type FfmpegCompositionSpec,
} from './ffmpegCommandBuilder';
import {
  buildAssSubtitleScript,
  type AssCaptionChunk,
  type AssStyleOptions,
} from './assSubtitleGenerator';
import {
  probeSkiaRuntime,
  type SkiaRuntimeInfo,
} from './skiaOverlayRenderer';
import {
  resolveApprovedMicroTemplateForBeat,
  type MicroTemplateId,
  type MicroTemplateSfxHint,
} from '@/video-components/visualLibraryIndex';

export type ServerOverlayMode = 'skia-png-sequence' | 'ass-ffmpeg-native';

export interface ServerMicroTemplateBeatInput {
  startSec: number;
  endSec: number;
  text: string;
  layoutType?: string;
}

export interface ServerResolvedMicroTemplateBeat {
  startSec: number;
  endSec: number;
  templateId: MicroTemplateId;
  sfxHint: MicroTemplateSfxHint;
  headline: string;
}

export interface ServerRenderPlanInput {
  composition: FfmpegCompositionSpec;
  overlayFramePattern?: string;
  captions?: AssCaptionChunk[];
  captionStyle?: AssStyleOptions;
  preferSkiaOverlay?: boolean;
  microTemplateBeats?: ServerMicroTemplateBeatInput[];
}

export interface ServerRenderPlan {
  aspectRatio: '16:9' | '9:16';
  dimensions: { width: number; height: number };
  fps: number;
  ffmpegPath: string | null;
  ffmpegAvailable: boolean;
  skia: SkiaRuntimeInfo;
  overlayMode: ServerOverlayMode;
  ffmpegArgs: string[];
  assSubtitleContent?: string;
  resolvedMicroTemplates?: ServerResolvedMicroTemplateBeat[];
}

export interface ServerRenderExecutionResult {
  ok: boolean;
  exitCode: number | null;
  outputPath: string;
  stderrTail: string;
  error?: string;
}

/**
 * Resolves the FFmpeg binary path safely without crashing if `ffmpeg-static` is unavailable.
 */
export async function resolveFfmpegBinaryPath(): Promise<string | null> {
  try {
    const dynamicImport = new Function('m', 'return import(m)') as (m: string) => Promise<unknown>;
    const mod = (await dynamicImport('ffmpeg-static')) as { default?: string | null };
    const candidate = typeof mod?.default === 'string' ? mod.default : '';
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  } catch {
    // Fall back to PATH lookup
  }

  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }

  return 'ffmpeg';
}

/**
 * Injects a transparent Skia PNG sequence input (`-framerate <fps> -i <pattern>`)
 * and `overlay=0:0:format=auto:shortest=1` filter into prepared FFmpeg args.
 */
function attachSkiaOverlayToFfmpegArgs(
  baseArgs: string[],
  overlayFramePattern: string,
  fps: number
): string[] {
  const args = [...baseArgs];
  const filterIdx = args.indexOf('-filter_complex');
  if (filterIdx === -1 || filterIdx + 1 >= args.length) {
    return args;
  }

  let inputCount = 0;
  for (let i = 0; i < filterIdx; i++) {
    if (args[i] === '-i') inputCount += 1;
  }

  const filterComplex = args[filterIdx + 1];
  const mapIdx = args.indexOf('-map', filterIdx + 2);
  const currentVideoLabel = mapIdx !== -1 && mapIdx + 1 < args.length ? args[mapIdx + 1] : '[0:v]';

  const overlayLabel = '[v_skia]';
  args[filterIdx + 1] = `${filterComplex};${currentVideoLabel}[${inputCount}:v]overlay=0:0:format=auto:shortest=1${overlayLabel}`;
  if (mapIdx !== -1 && mapIdx + 1 < args.length) {
    args[mapIdx + 1] = overlayLabel;
  }

  args.splice(filterIdx, 0, '-framerate', String(fps), '-i', overlayFramePattern);
  return args;
}

/**
 * Builds a deterministic server render plan pairing FFmpeg assembly (16:9 / 9:16, LUTs, ducking, SFX)
 * with either a Skia PNG overlay sequence or native ASS subtitle burn-in fallback.
 */
export async function buildServerRenderPlan(
  input: ServerRenderPlanInput
): Promise<ServerRenderPlan> {
  const fps = input.composition.fps || 30;
  const isPortrait = input.composition.aspectRatio === '9:16';
  const dimensions = isPortrait ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };

  const [ffmpegPath, skia] = await Promise.all([
    resolveFfmpegBinaryPath(),
    probeSkiaRuntime(),
  ]);

  const useSkiaOverlay = Boolean(
    input.preferSkiaOverlay && skia.available && input.overlayFramePattern
  );
  const overlayMode: ServerOverlayMode = useSkiaOverlay
    ? 'skia-png-sequence'
    : 'ass-ffmpeg-native';

  const baseFfmpegArgs = buildDirectFfmpegArgs(input.composition);
  const ffmpegArgs =
    useSkiaOverlay && input.overlayFramePattern
      ? attachSkiaOverlayToFfmpegArgs(baseFfmpegArgs, input.overlayFramePattern, fps)
      : baseFfmpegArgs;
  const assSubtitleContent =
    !useSkiaOverlay && input.captions && input.captions.length > 0
      ? buildAssSubtitleScript(input.captions, {
          aspectRatio: input.composition.aspectRatio,
          ...input.captionStyle,
        })
      : undefined;

  const resolvedMicroTemplates: ServerResolvedMicroTemplateBeat[] | undefined =
    input.microTemplateBeats && input.microTemplateBeats.length > 0
      ? input.microTemplateBeats.reduce<ServerResolvedMicroTemplateBeat[]>((acc, beat, idx) => {
          const prevId = idx > 0 ? acc[idx - 1]?.templateId : undefined;
          const tpl = resolveApprovedMicroTemplateForBeat({
            text: beat.text,
            layoutType: beat.layoutType,
            previousTemplateId: prevId,
            beatIndex: idx,
          });
          acc.push({
            startSec: beat.startSec,
            endSec: beat.endSec,
            templateId: tpl.id,
            sfxHint: tpl.defaultSfxHint,
            headline: beat.text || tpl.defaults.headline,
          });
          return acc;
        }, [])
      : undefined;

  return {
    aspectRatio: input.composition.aspectRatio,
    dimensions,
    fps,
    ffmpegPath,
    ffmpegAvailable: Boolean(ffmpegPath),
    skia,
    overlayMode,
    ffmpegArgs,
    assSubtitleContent,
    resolvedMicroTemplates,
  };
}

/**
 * Executes a prepared `ServerRenderPlan` with FFmpeg and captures bounded stderr diagnostics.
 */
export async function executeServerRenderPlan(
  plan: ServerRenderPlan,
  timeoutMs = 5 * 60_000
): Promise<ServerRenderExecutionResult> {
  if (!plan.ffmpegPath) {
    return {
      ok: false,
      exitCode: null,
      outputPath: plan.ffmpegArgs[plan.ffmpegArgs.length - 1] || '',
      stderrTail: '',
      error: 'FFmpeg binary is not available in this environment.',
    };
  }

  const outputPath = plan.ffmpegArgs[plan.ffmpegArgs.length - 1] || '';

  return new Promise((resolve) => {
    const child = spawn(plan.ffmpegPath!, plan.ffmpegArgs, {
      stdio: ['ignore', 'ignore', 'pipe'],
    });

    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve({
        ok: false,
        exitCode: null,
        outputPath,
        stderrTail: stderr.slice(-1500),
        error: `FFmpeg render timed out after ${Math.round(timeoutMs / 1000)}s.`,
      });
    }, timeoutMs);

    child.stderr?.on('data', (chunk: Buffer) => {
      stderr = (stderr + chunk.toString('utf8')).slice(-4000);
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        ok: false,
        exitCode: null,
        outputPath,
        stderrTail: stderr.slice(-1500),
        error: err.message,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        ok: code === 0,
        exitCode: code,
        outputPath,
        stderrTail: stderr.slice(-1500),
        error: code === 0 ? undefined : `FFmpeg exited with code ${code}.`,
      });
    });
  });
}
