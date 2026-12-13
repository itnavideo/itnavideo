import * as fs from 'node:fs/promises';
import path from 'node:path';
import type { MainPipelineVisualContext } from '@/Visual Library/engine/core/mainPipelineBridge';
import { createMotionTimeline } from '@/Visual Library/engine/core/motionTimeline';
import {
  drawCanvasParticles,
  drawCanvasWaveform,
} from '@/Visual Library/engine/core/canvas2dPrimitives';

export type SkiaBackendKind = 'skia-canvas' | 'svg-ass-fallback';

export interface SkiaRuntimeInfo {
  available: boolean;
  backend: SkiaBackendKind;
  reason?: string;
}

export interface SkiaOverlayFrameSpec {
  title?: string;
  subtitle?: string;
  showWaveform?: boolean;
  showParticles?: boolean;
}

export interface RenderSkiaOverlaySequenceInput {
  outputDir: string;
  durationSeconds: number;
  fps?: number;
  visualContext: MainPipelineVisualContext;
  overlay?: SkiaOverlayFrameSpec;
}

export interface RenderSkiaOverlaySequenceResult {
  usedSkia: boolean;
  fallbackToAss: boolean;
  frameCount: number;
  framePattern: string;
  reason?: string;
}

interface SkiaCanvasInstance {
  getContext: (type: '2d') => CanvasRenderingContext2D;
  toBuffer: (format: 'png') => Promise<Buffer>;
}

interface SkiaCanvasModule {
  Canvas: new (width: number, height: number) => SkiaCanvasInstance;
}

async function tryLoadSkiaCanvas(): Promise<SkiaCanvasModule | null> {
  try {
    // Dynamic runtime import avoids hard bundler failure when optional native binary is absent.
    const dynamicImport = new Function('m', 'return import(m)') as (m: string) => Promise<unknown>;
    const mod = (await dynamicImport('skia-canvas')) as Partial<SkiaCanvasModule>;
    if (mod && typeof mod.Canvas === 'function') {
      return mod as SkiaCanvasModule;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Probes whether native `skia-canvas` is available in the current server/worker environment.
 */
export async function probeSkiaRuntime(): Promise<SkiaRuntimeInfo> {
  const skia = await tryLoadSkiaCanvas();
  if (skia) {
    return { available: true, backend: 'skia-canvas' };
  }
  return {
    available: false,
    backend: 'svg-ass-fallback',
    reason: 'skia-canvas is not installed in this environment; using native FFmpeg/ASS overlay fallback.',
  };
}

/**
 * Renders a deterministic transparent RGBA PNG overlay sequence via Skia when available.
 * Falls back gracefully with `fallbackToAss: true` if Skia is not installed.
 */
export async function renderOverlayPngSequence(
  input: RenderSkiaOverlaySequenceInput
): Promise<RenderSkiaOverlaySequenceResult> {
  const fps = Math.max(1, Math.min(60, input.fps || 30));
  const duration = Math.max(0.5, input.durationSeconds);
  const frameCount = Math.max(1, Math.round(duration * fps));
  const framePattern = path.join(input.outputDir, 'overlay_%05d.png');

  const skia = await tryLoadSkiaCanvas();
  if (!skia) {
    return {
      usedSkia: false,
      fallbackToAss: true,
      frameCount: 0,
      framePattern,
      reason: 'skia-canvas unavailable; falling back to native FFmpeg/ASS subtitles.',
    };
  }

  await fs.mkdir(input.outputDir, { recursive: true });

  const { width, height } = input.visualContext.canvasSize;
  const { palette, headingFont } = input.visualContext;
  const timeline = createMotionTimeline(duration).to(
    'title',
    0,
    Math.min(0.65, duration * 0.4),
    { opacity: [0, 1], y: [24, 0] },
    'power3.out'
  );

  for (let frameIdx = 0; frameIdx < frameCount; frameIdx++) {
    const timeSec = frameIdx / fps;
    const canvas = new skia.Canvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    if (input.overlay?.showParticles) {
      drawCanvasParticles(ctx, width, height, timeSec, {
        color: palette.accent,
        count: 18,
        opacity: 0.28,
      });
    }

    if (input.overlay?.showWaveform) {
      drawCanvasWaveform(ctx, width, height, timeSec, {
        color: palette.accent,
        barCount: input.visualContext.aspectRatio === '9:16' ? 28 : 44,
        yCenter: Math.round(height * 0.86),
        maxBarHeight: Math.round(height * 0.08),
      });
    }

    if (input.overlay?.title) {
      const titleAnim = timeline.seekTarget('title', timeSec);
      ctx.save();
      ctx.globalAlpha = titleAnim.opacity;
      ctx.fillStyle = palette.text;
      ctx.font = `700 ${input.visualContext.aspectRatio === '9:16' ? 56 : 64}px ${headingFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        input.overlay.title,
        width / 2,
        Math.round(height * 0.14 + titleAnim.y),
        width - 120
      );
      ctx.restore();
    }

    const pngBuffer = await canvas.toBuffer('png');
    const fileName = `overlay_${String(frameIdx + 1).padStart(5, '0')}.png`;
    await fs.writeFile(path.join(input.outputDir, fileName), pngBuffer);
  }

  return {
    usedSkia: true,
    fallbackToAss: false,
    frameCount,
    framePattern,
  };
}

