import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

export interface NativeRenderResult {
  outputPath: string;
  frames: number;
  captureSec: number;
  encodeSec: number;
  totalSec: number;
  effectiveFps: number;
}

/**
 * Renders a deterministic HTML scene (with `window.__setFrame(frame, totalFrames)`)
 * using Playwright Chrome CDP `Page.captureScreenshot` piped directly into FFmpeg.
 */
export async function renderNativeHtmlToMp4(options: {
  html: string;
  outputPath: string;
  durationSec: number;
  fps?: number;
  width?: number;
  height?: number;
}): Promise<NativeRenderResult> {
  const fps = options.fps ?? 30;
  const width = options.width ?? 1920;
  const height = options.height ?? 1080;
  const totalFrames = Math.max(1, Math.round(options.durationSec * fps));

  const t0 = Date.now();
  const browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROME_CHANNEL
      ? { channel: process.env.PLAYWRIGHT_CHROME_CHANNEL }
      : process.platform === 'win32'
        ? { channel: 'chrome' }
        : {}),
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.setContent(options.html, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);

    const cdp = await context.newCDPSession(page);

    const ff = spawn('ffmpeg', [
      '-v', 'error',
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-framerate', String(fps),
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '23',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      options.outputPath,
    ]);

    let ffErr = '';
    ff.stderr.on('data', (d) => {
      ffErr += d.toString();
    });

    const ffDone = new Promise<void>((resolve, reject) => {
      ff.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}: ${ffErr}`));
      });
    });

    const tCapture0 = Date.now();
    for (let f = 0; f < totalFrames; f++) {
      await page.evaluate(
        ([frame, total]: [number, number]) => {
          (window as unknown as { __setFrame: (a: number, b: number) => void }).__setFrame(frame, total);
        },
        [f, totalFrames]
      );
      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 90,
      });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) {
        await new Promise<void>((res) => ff.stdin.once('drain', res));
      }
    }
    const captureMs = Date.now() - tCapture0;

    ff.stdin.end();
    const tEncode0 = Date.now();
    await ffDone;
    const encodeFlushMs = Date.now() - tEncode0;
    const totalMs = Date.now() - t0;

    return {
      outputPath: options.outputPath,
      frames: totalFrames,
      captureSec: Number((captureMs / 1000).toFixed(2)),
      encodeSec: Number((encodeFlushMs / 1000).toFixed(2)),
      totalSec: Number((totalMs / 1000).toFixed(2)),
      effectiveFps: Number((totalFrames / (totalMs / 1000)).toFixed(2)),
    };
  } finally {
    await browser.close();
  }
}
