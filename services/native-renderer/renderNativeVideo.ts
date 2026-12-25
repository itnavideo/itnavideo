import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

function runFfmpegAsync(args: string[]): Promise<{ status: number; stderr: string }> {
  return new Promise((resolve) => {
    const proc = spawn('ffmpeg', args);
    let stderr = '';
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    proc.on('close', (code) => {
      resolve({ status: code ?? 1, stderr });
    });
    proc.on('error', (err) => {
      resolve({ status: 1, stderr: err.message });
    });
  });
}

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const { chromium } = require('playwright');

export interface NativeAudioInput {
  voiceUrl?: string;
  bgmUrl?: string;
  bgmVolume?: number;
  sfxEvents?: Array<{
    sfxUrl?: string;
    startSeconds?: number;
    timeSeconds?: number;
    volume?: number;
  }>;
}

export interface NativeVideoRenderOptions {
  compositionId?: string;
  inputProps: Record<string, unknown>;
  outputPath: string;
  durationSec: number;
  fps?: number;
  width?: number;
  height?: number;
  workers?: number;
  gl?: 'angle' | 'swangle';
  audio?: NativeAudioInput;
  enableFrameCache?: boolean;
  jpegQuality?: number;
  x264Preset?: string;
}

export interface NativeVideoRenderMetrics {
  outputPath: string;
  frames: number;
  workers: number;
  esbuildSec: number;
  captureSec: number;
  concatSec: number;
  audioMixSec: number;
  totalSec: number;
  effectiveFps: number;
  framesCaptured: number;
  framesReusedFromCache: number;
  fileSizeBytes: number;
}

function resolveTemplateEntry(repoRoot: string, compositionId?: string): { filePath: string; exportName: string } {
  const id = String(compositionId || 'FACELESS-LONG-VIDEO').toUpperCase();
  const videoTypesDir = path.join(repoRoot, 'VideoTypes');
  switch (id) {
    case 'FACELESS-VIDEO':
      return { filePath: path.join(videoTypesDir, 'FACELESS_VIDEO/VideoBuilder.tsx'), exportName: 'FacelessVideoTemplate' };
    case 'FACELESS-SHORTS':
      return { filePath: path.join(videoTypesDir, 'FACELESS_SHORTS/VideoBuilder.tsx'), exportName: 'FacelessShortsTemplate' };
    case 'BOOK-SUMMARY':
      return { filePath: path.join(videoTypesDir, 'BOOK_SUMMARY/VideoBuilder.tsx'), exportName: 'BookSummaryTemplate' };
    case 'IMAGE-TO-VIDEO-AI':
    case 'IMAGE-TO-VIDEO':
      return { filePath: path.join(videoTypesDir, 'IMAGE_TO_VIDEO_AI/VideoBuilder.tsx'), exportName: 'ImageToVideoAiTemplate' };
    case 'AI-VIDEO-GENERATOR':
      return { filePath: path.join(videoTypesDir, 'AI_VIDEO_GENERATOR/VideoBuilder.tsx'), exportName: 'AiVideoGeneratorTemplate' };
    case 'TALKING-HEAD-VIDEO':
    case 'AI-VIDEO-POLISHER':
      return { filePath: path.join(videoTypesDir, 'TALKING_HEAD_VIDEO/VideoBuilder.tsx'), exportName: 'TalkingHeadVideo' };
    case 'SCREEN-RECORDING':
      return { filePath: path.join(videoTypesDir, 'SCREEN_RECORDING/VideoBuilder.tsx'), exportName: 'ScreenRecordingTemplate' };
    case 'SPLIT-SCREEN-EXPLAINER':
      return { filePath: path.join(videoTypesDir, 'SPLIT_SCREEN_EXPLAINER/VideoBuilder.tsx'), exportName: 'SplitScreenExplainerTemplate' };
    case 'LONG-VIDEO-PROMO':
      return { filePath: path.join(videoTypesDir, 'LONG_VIDEO_PROMO/VideoBuilder.tsx'), exportName: 'LongVideoPromo' };
    case 'WHITEBOARD-VIDEO':
      return { filePath: path.join(videoTypesDir, 'WHITEBOARD_VIDEO/VideoBuilder.tsx'), exportName: 'WhiteboardVideo' };
    case 'COMPARE-EXPLAINER':
    case 'COMPARISONIMAGES':
      return { filePath: path.join(videoTypesDir, 'COMPARE_EXPLAINER/VideoBuilder.tsx'), exportName: 'CompareExplainer' };
    case 'AUTO-CAPTION-GENERATOR':
    case 'AUTO_CAPTION_GENERATOR':
    case 'AUTO-CAPTION-GENERATOR-LANDSCAPE':
    case 'YOUTUBE-SUBTITLE-GENERATOR':
      return { filePath: path.join(videoTypesDir, 'AUTO_CAPTION_GENERATOR/VideoBuilder.tsx'), exportName: 'AutoCaptionGenerator' };
    case 'TALKING-HEAD-SHORTS':
    case 'AI-SHORTS-POLISHER':
      return { filePath: path.join(videoTypesDir, 'TALKING_HEAD_SHORTS/VideoBuilder.tsx'), exportName: 'TalkingHeadShorts' };
    case 'FACELESS-LONG-VIDEO':
    default:
      return { filePath: path.join(videoTypesDir, 'FACELESS_LONG_VIDEO/VideoBuilder.tsx'), exportName: 'FacelessLongVideoTemplate' };
  }
}

async function buildEngineAppBundle(
  repoRoot: string,
  compositionId: string | undefined,
  inputProps: Record<string, unknown>,
  totalFrames: number,
  fps: number,
  width: number,
  height: number
): Promise<{ js: string; esbuildSec: number }> {
  const t0 = Date.now();
  const tmpEntry = path.join(os.tmpdir(), `native_entry_${process.pid}_${Date.now()}.tsx`);
  const template = resolveTemplateEntry(repoRoot, compositionId);
  const runtimePath = path.join(repoRoot, 'services/engine/runtime.tsx');
  const entryCode = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { flushSync } from 'react-dom';
    import { EngineContext } from ${JSON.stringify(runtimePath)};
    import { ${template.exportName} as TargetTemplate } from ${JSON.stringify(template.filePath)};

    const props = ${JSON.stringify(inputProps)};
    function App({ frame }: { frame: number }) {
      return (
        <EngineContext.Provider value={{ frame, fps: ${fps}, width: ${width}, height: ${height}, durationInFrames: ${totalFrames}, offsetFrame: 0 }}>
          <div style={{ position: 'relative', width: ${width}, height: ${height}, overflow: 'hidden' }}>
            <TargetTemplate {...(props as any)} />
          </div>
        </EngineContext.Provider>
      );
    }

    const root = createRoot(document.getElementById('root')!);
    (window as any).__setFrame = (f: number) => {
      flushSync(() => root.render(<App frame={f} />));
    };
    flushSync(() => root.render(<App frame={0} />));
  `;
  fs.writeFileSync(tmpEntry, entryCode);
  try {
    const engineDir = path.join(repoRoot, 'services/engine');
    const res = await esbuild.build({
      entryPoints: [tmpEntry],
      bundle: true,
      minify: true,
      write: false,
      format: 'iife',
      define: {
        'process.env.NODE_ENV': '"production"',
        'process.env': '{}',
      },
      absWorkingDir: repoRoot,
      nodePaths: [path.join(repoRoot, 'node_modules')],
      alias: {
        '@': repoRoot,
      },
      plugins: [
        {
          name: 'itna-engine-resolver',
          setup(build: {
            onResolve: (opts: { filter: RegExp }, cb: (args: { path: string }) => { path: string; namespace?: string }) => void;
            onLoad: (opts: { filter: RegExp; namespace: string }, cb: (args: { path: string }) => { contents: string; loader: string; resolveDir: string }) => void;
          }) {
            build.onResolve({ filter: /^remotion(\/.*)?$/ }, () => ({ path: path.join(engineDir, 'runtime.tsx') }));
            build.onResolve({ filter: /^@remotion\/shapes$/ }, () => ({ path: path.join(engineDir, 'shapes.tsx') }));
            build.onResolve({ filter: /^@remotion\/lottie$/ }, () => ({ path: path.join(engineDir, 'lottie.tsx') }));
            build.onResolve({ filter: /^@remotion\/paths$/ }, () => ({ path: path.join(engineDir, 'paths.ts') }));
            build.onResolve({ filter: /^@remotion\/three$/ }, () => ({ path: path.join(engineDir, 'three.tsx') }));
            build.onResolve({ filter: /^@remotion\/noise$/ }, () => ({ path: path.join(engineDir, 'noise.ts') }));
            build.onResolve({ filter: /^@remotion\/motion-blur$/ }, () => ({ path: path.join(engineDir, 'motion-blur.tsx') }));
            build.onResolve({ filter: /^@remotion\/media-utils$/ }, () => ({ path: path.join(engineDir, 'media-utils.ts') }));
            build.onResolve({ filter: /^@remotion\/transitions(\/.*)?$/ }, () => ({ path: path.join(engineDir, 'transitions.tsx') }));
            build.onResolve({ filter: /^@remotion\/google-fonts\/.+$/ }, (args) => ({
              path: args.path,
              namespace: 'itna-gfonts',
            }));
            build.onLoad({ filter: /.*/, namespace: 'itna-gfonts' }, (args) => {
              const fontName = args.path.replace(/^@remotion\/google-fonts\//, '');
              return {
                resolveDir: engineDir,
                loader: 'ts',
                contents: `import { createGoogleFontLoader } from './google-fonts';\nexport const loadFont = createGoogleFontLoader(${JSON.stringify(fontName)});\n`,
              };
            });
          },
        },
      ],
      loader: { '.tsx': 'tsx', '.ts': 'ts' },
    });
    return {
      js: res.outputFiles[0].text,
      esbuildSec: Number(((Date.now() - t0) / 1000).toFixed(2)),
    };
  } finally {
    fs.rmSync(tmpEntry, { force: true });
  }
}

function buildAudioMixFilterAndArgs(
  audio: NativeAudioInput | undefined,
  durationSec: number
): { inputs: string[]; filterComplex: string; hasAudio: boolean } {
  const inputs: string[] = [];
  const filterParts: string[] = [];
  let idx = 1; // Input 0 is videoOnlyMp4

  const hasVoice = Boolean(audio?.voiceUrl);
  const hasBgm = Boolean(audio?.bgmUrl);
  const validSfx = (audio?.sfxEvents || []).filter((s) => Boolean(s.sfxUrl));

  if (!hasVoice && !hasBgm && validSfx.length === 0) {
    return { inputs: [], filterComplex: '', hasAudio: false };
  }

  let voiceLabel = '';
  let voiceSidechainLabel = '';
  if (hasVoice && audio?.voiceUrl) {
    inputs.push('-i', audio.voiceUrl);
    if (hasBgm) {
      filterParts.push(
        `[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=2[voice][voice_sc]`
      );
      voiceLabel = '[voice]';
      voiceSidechainLabel = '[voice_sc]';
    } else {
      filterParts.push(`[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[voice]`);
      voiceLabel = '[voice]';
    }
    idx++;
  }

  let bgmLabel = '';
  if (hasBgm && audio?.bgmUrl) {
    inputs.push('-stream_loop', '-1', '-i', audio.bgmUrl);
    const bgmVol = audio.bgmVolume ?? 0.22;
    filterParts.push(
      `[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${durationSec},asetpts=PTS-STARTPTS,volume=${bgmVol}[bgm_raw]`
    );
    if (hasVoice) {
      filterParts.push(`[bgm_raw]${voiceSidechainLabel}sidechaincompress=threshold=0.02:ratio=6:attack=25:release=250[bgm_ducked]`);
      bgmLabel = '[bgm_ducked]';
    } else {
      bgmLabel = '[bgm_raw]';
    }
    idx++;
  }

  const sfxLabels: string[] = [];
  for (const sfx of validSfx) {
    if (!sfx.sfxUrl) continue;
    inputs.push('-i', sfx.sfxUrl);
    const delayMs = Math.max(0, Math.round(Number(sfx.startSeconds ?? sfx.timeSeconds ?? 0) * 1000));
    const vol = sfx.volume ?? 0.45;
    const lbl = `[sfx${idx}]`;
    filterParts.push(
      `[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${vol},adelay=${delayMs}|${delayMs}${lbl}`
    );
    sfxLabels.push(lbl);
    idx++;
  }

  const mixInputs = [voiceLabel, bgmLabel, ...sfxLabels].filter(Boolean);
  if (mixInputs.length === 1) {
    filterParts.push(`${mixInputs[0]}loudnorm=I=-16:TP=-1.5:LRA=11[aout]`);
  } else {
    filterParts.push(
      `${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`
    );
  }

  return {
    inputs,
    filterComplex: filterParts.join(';'),
    hasAudio: true,
  };
}

function collectVideoUrls(inputProps: Record<string, unknown>): string[] {
  const urls = new Set<string>();
  const addIfVideo = (v: unknown) => {
    if (typeof v !== 'string' || !v.trim()) return;
    if (/\.(mp4|mov|webm|m4v)(\?|$)/i.test(v)) urls.add(v.trim());
  };
  addIfVideo(inputProps.backgroundVideoUrl);
  addIfVideo(inputProps.videoUrl);
  addIfVideo(inputProps.mediaUrl);
  const lists = [
    Array.isArray(inputProps.scenes) ? inputProps.scenes : [],
    Array.isArray(inputProps.sceneBlueprint) ? inputProps.sceneBlueprint : [],
    Array.isArray(inputProps.mediaLayers) ? inputProps.mediaLayers : [],
  ];
  for (const list of lists) {
    for (const s of list) {
      if (s && typeof s === 'object') {
        const rec = s as Record<string, unknown>;
        addIfVideo(rec.backgroundVideoUrl);
        addIfVideo(rec.videoUrl);
        addIfVideo(rec.brollUrl);
        addIfVideo(rec.assetUrl);
        addIfVideo(rec.mediaUrl);
        addIfVideo(rec.src);
      }
    }
  }
  return Array.from(urls);
}

async function preExtractVideoFrames(
  videoUrls: string[],
  workDir: string,
  fps: number
): Promise<{ frameMap: Record<string, string[]>; closeServer: () => Promise<void> }> {
  if (videoUrls.length === 0) {
    return { frameMap: {}, closeServer: async () => {} };
  }

  const server = http.createServer((req, res) => {
    const cleanRel = decodeURIComponent((req.url || '/').replace(/^\/+/, ''));
    const full = path.join(workDir, cleanRel);
    if (!full.startsWith(workDir) || !fs.existsSync(full)) {
      res.statusCode = 404;
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Access-Control-Allow-Origin', '*');
    fs.createReadStream(full).pipe(res);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;

  const frameMap: Record<string, string[]> = {};
  for (let i = 0; i < videoUrls.length; i++) {
    const vUrl = videoUrls[i];
    const subDirName = `vframes_${i}`;
    const outDir = path.join(workDir, subDirName);
    fs.mkdirSync(outDir, { recursive: true });
    let localInput = vUrl;
    if (/^https?:\/\//i.test(vUrl)) {
      const dlPath = path.join(workDir, `vsrc_${i}.mp4`);
      const resp = await fetch(vUrl);
      if (resp.ok) {
        fs.writeFileSync(dlPath, Buffer.from(await resp.arrayBuffer()));
        localInput = dlPath;
      }
    }
    const pattern = path.join(outDir, 'f_%06d.jpg');
    const res = await runFfmpegAsync(
      ['-v', 'error', '-y', '-i', localInput, '-vf', `fps=${fps}`, '-q:v', '4', pattern]
    );
    if (res.status === 0) {
      const files = fs.readdirSync(outDir).filter((f) => f.endsWith('.jpg')).sort();
      frameMap[vUrl] = files.map((f) => `${baseUrl}/${subDirName}/${f}`);
    }
  }

  return {
    frameMap,
    closeServer: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

/**
 * Full multi-worker native video renderer:
 * 1) esbuild + native engine runtime bundle
 * 2) N parallel Chromium pages sharding frame ranges -> shard_i.mp4
 * 3) ffmpeg concat (-c copy) + audio mix (voice + sidechain ducked BGM + adelay SFX + loudnorm) + +faststart
 */
export async function renderNativeVideo(
  options: NativeVideoRenderOptions
): Promise<NativeVideoRenderMetrics> {
  const repoRoot = process.cwd();
  const fps = options.fps ?? 30;
  const width = options.width ?? 1920;
  const height = options.height ?? 1080;
  const totalFrames = Math.max(1, Math.round(options.durationSec * fps));
  const isLandscape16x9 = width > height;
  const cpuLimit = Math.max(1, os.cpus().length);
  const memGb = os.totalmem() / (1024 * 1024 * 1024);
  const memLimit = Math.max(1, Math.floor(memGb / 1.5));
  const defaultWorkers = Math.max(1, Math.min(8, Number(process.env.NATIVE_RENDER_WORKERS) || Math.min(cpuLimit, memLimit)));
  const workers = Math.max(1, Math.min(totalFrames, options.workers ?? defaultWorkers));
  const glMode = options.gl ?? 'angle';
  const frameCacheEnabled =
    options.enableFrameCache ??
    (process.env.NATIVE_FRAME_CACHE ? process.env.NATIVE_FRAME_CACHE !== '0' : isLandscape16x9);
  const jpegQuality = Math.min(
    100,
    Math.max(50, options.jpegQuality ?? (Number(process.env.NATIVE_JPEG_QUALITY) || 82))
  );
  const x264Preset =
    options.x264Preset || (isLandscape16x9 ? process.env.NATIVE_X264_PRESET || 'superfast' : 'veryfast');

  const tAll0 = Date.now();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'itnavideo-native-'));
  let closeVideoServer: () => Promise<void> = async () => {};

  try {
    const videoExtract = await preExtractVideoFrames(collectVideoUrls(options.inputProps), workDir, fps);
    closeVideoServer = videoExtract.closeServer;

    const { js: bundleJs, esbuildSec } = await buildEngineAppBundle(
      repoRoot,
      options.compositionId,
      options.inputProps,
      totalFrames,
      fps,
      width,
      height
    );
    const bundlePath = path.join(workDir, 'app.bundle.js');
    fs.writeFileSync(bundlePath, bundleJs);

    const htmlShell = `<!DOCTYPE html><html><head><meta charset="utf-8" />
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800;900&family=Oswald:wght@700&family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Lora:wght@400;600;700&family=Playfair+Display:wght@600;700;800&display=swap" rel="stylesheet" />
      <style>*{box-sizing:border-box}html,body{width:${width}px;height:${height}px;margin:0;padding:0;overflow:hidden}</style>
      <script>window.__videoFrameMap=${JSON.stringify(videoExtract.frameMap)};</script>
      </head><body><div id="root"></div></body></html>`;

    const browserArgs = [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-features=CalculateNativeWinOcclusion',
      `--use-gl=${glMode === 'swangle' ? 'angle' : 'angle'}`,
      ...(glMode === 'swangle' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []),
    ];

    const tLaunch0 = Date.now();
    const browser = await chromium.launch({
      ...(process.env.PLAYWRIGHT_CHROME_CHANNEL
        ? { channel: process.env.PLAYWRIGHT_CHROME_CHANNEL }
        : process.platform === 'win32'
          ? { channel: 'chrome' }
          : {}),
      headless: true,
      args: browserArgs,
    });
    const launchSec = Number(((Date.now() - tLaunch0) / 1000).toFixed(2));

    let totalCaptured = 0;
    let totalReused = 0;
    const shardPaths: string[] = [];
    const tCap0 = Date.now();

    try {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      const chunkSize = Math.ceil(totalFrames / workers);

      await Promise.all(
        Array.from({ length: workers }, async (_, wIdx) => {
          const startFrame = wIdx * chunkSize;
          const endFrame = Math.min(totalFrames, startFrame + chunkSize);
          if (startFrame >= endFrame) return;

          const shardMp4 = path.join(workDir, `shard_${String(wIdx).padStart(2, '0')}.mp4`);
          shardPaths[wIdx] = shardMp4;

          const page = await context.newPage();
          await page.setContent(htmlShell, { waitUntil: 'domcontentloaded' });
          await page.addScriptTag({ path: bundlePath });
          await page.evaluate(
            () =>
              Promise.race([
                document.fonts.ready,
                new Promise((resolve) => setTimeout(resolve, 3000)),
              ])
          );
          await page.waitForFunction(
            () => (window as unknown as { __ready?: boolean }).__ready !== false,
            undefined,
            { timeout: 10000 }
          ).catch(() => {});

          const cdp = await context.newCDPSession(page);
          const ff = spawn('ffmpeg', [
            '-v', 'error', '-y',
            '-f', 'image2pipe',
            '-vcodec', 'mjpeg',
            '-framerate', String(fps),
            '-i', 'pipe:0',
            '-c:v', 'libx264',
            '-preset', x264Preset,
            '-crf', '23',
            '-pix_fmt', 'yuv420p',
            shardMp4,
          ]);
          const ffDone = new Promise<void>((res, rej) => {
            let err = '';
            ff.stderr.on('data', (d) => (err += d.toString()));
            ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`shard ffmpeg error: ${err}`))));
          });

          let prevHash = '';
          let prevBuf: Buffer | null = null;

          for (let f = startFrame; f < endFrame; f++) {
            const evalRes = await page.evaluate(async (fr: number) => {
              const w = window as unknown as {
                __setFrame: (n: number) => void;
                __ready?: boolean;
                __decodedImgSrcs?: Set<string>;
              };
              w.__setFrame(fr);
              if (!w.__decodedImgSrcs) w.__decodedImgSrcs = new Set<string>();

              const imgs = document.images;
              if (imgs.length > 0) {
                const pending: Promise<void>[] = [];
                for (let i = 0; i < imgs.length; i++) {
                  const img = imgs[i];
                  const src = img.currentSrc || img.src || '';
                  if (img.complete && src && w.__decodedImgSrcs.has(src)) continue;
                  pending.push(
                    img.complete
                      ? img.decode().catch(() => {}).then(() => { if (src) w.__decodedImgSrcs!.add(src); })
                      : new Promise<void>((res) => {
                          img.addEventListener(
                            'load',
                            () => img.decode().catch(() => {}).finally(() => { if (src) w.__decodedImgSrcs!.add(src); res(); }),
                            { once: true }
                          );
                          img.addEventListener('error', () => res(), { once: true });
                        })
                  );
                }
                if (pending.length > 0) await Promise.all(pending);
              }

              const rootEl = document.getElementById('root');
              const hasCanvas = rootEl ? rootEl.querySelector('canvas') !== null : false;
              let stateHash = '';
              if (rootEl) {
                if (hasCanvas) {
                  stateHash = `canvas:${fr}`;
                } else {
                  const html = rootEl.innerHTML;
                  let h = 2166136261;
                  for (let i = 0; i < html.length; i++) {
                    h ^= html.charCodeAt(i);
                    h = Math.imul(h, 16777619);
                  }
                  stateHash = `${html.length}:${h >>> 0}`;
                }
              }
              return {
                ready: w.__ready !== false,
                stateHash,
              };
            }, f);

            if (!evalRes.ready) {
              await page.waitForFunction(
                () => (window as unknown as { __ready?: boolean }).__ready !== false,
                undefined,
                { timeout: 3000 }
              ).catch(() => {});
            }

            const stateHash = evalRes.stateHash;
            let frameBuf: Buffer;
            if (frameCacheEnabled && prevBuf && stateHash && stateHash === prevHash) {
              frameBuf = prevBuf;
              totalReused++;
            } else {
              const { data } = await cdp.send('Page.captureScreenshot', {
                format: 'jpeg',
                quality: jpegQuality,
                fromSurface: true,
                optimizeForSpeed: true,
                clip: { x: 0, y: 0, width, height, scale: 1 },
              });
              frameBuf = Buffer.from(data, 'base64');
              prevHash = stateHash;
              prevBuf = frameBuf;
              totalCaptured++;
            }

            if (!ff.stdin.write(frameBuf)) {
              await new Promise<void>((r) => ff.stdin.once('drain', r));
            }
          }

          ff.stdin.end();
          await ffDone;
          await page.close();
        })
      );

      await context.close();
    } finally {
      await browser.close();
    }
    const captureSec = Number(((Date.now() - tCap0) / 1000).toFixed(2));

    // Concat shards (-c copy)
    const tConcat0 = Date.now();
    const validShards = shardPaths.filter(Boolean);
    const concatListPath = path.join(workDir, 'concat.txt');
    fs.writeFileSync(
      concatListPath,
      validShards.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n')
    );
    const videoOnlyMp4 = path.join(workDir, 'video_only.mp4');
    const concatRes = await runFfmpegAsync(
      ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', concatListPath, '-c', 'copy', videoOnlyMp4]
    );
    if (concatRes.status !== 0) {
      throw new Error(`ffmpeg concat failed: ${concatRes.stderr}`);
    }
    const concatSec = Number(((Date.now() - tConcat0) / 1000).toFixed(2));

    // Audio mix + final mux (+faststart)
    const tAudio0 = Date.now();
    const audioPlan = buildAudioMixFilterAndArgs(options.audio, options.durationSec);
    if (audioPlan.hasAudio) {
      const muxArgs = [
        '-v', 'error', '-y',
        '-i', videoOnlyMp4,
        ...audioPlan.inputs,
        '-filter_complex', audioPlan.filterComplex,
        '-map', '0:v:0',
        '-map', '[aout]',
        '-c:v', 'copy',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-shortest',
        '-movflags', '+faststart',
        options.outputPath,
      ];
      const muxRes = await runFfmpegAsync(muxArgs);
      if (muxRes.status !== 0) {
        throw new Error(`ffmpeg audio mux failed: ${muxRes.stderr}`);
      }
    } else {
      const fastRes = await runFfmpegAsync(
        ['-v', 'error', '-y', '-i', videoOnlyMp4, '-c', 'copy', '-movflags', '+faststart', options.outputPath]
      );
      if (fastRes.status !== 0) {
        throw new Error(`ffmpeg faststart failed: ${fastRes.stderr}`);
      }
    }
    const audioMixSec = Number(((Date.now() - tAudio0) / 1000).toFixed(2));
    const totalSec = Number(((Date.now() - tAll0) / 1000).toFixed(2));
    const fileSizeBytes = fs.statSync(options.outputPath).size;
    const peakRssMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    console.log('[NATIVE_RENDER_TIMINGS]', {
      compositionId: options.compositionId || 'FACELESS-LONG-VIDEO',
      frames: totalFrames,
      workers,
      cpuCount: os.cpus().length,
      frameCacheEnabled,
      jpegQuality,
      x264Preset,
      framesCaptured: totalCaptured,
      framesReusedFromCache: totalReused,
      esbuildSec,
      launchSec,
      captureSec,
      concatSec,
      audioMixSec,
      totalSec,
      effectiveFps: Number((totalFrames / Math.max(0.01, totalSec)).toFixed(2)),
      peakRssMb,
      fileSizeBytes,
    });

    return {
      outputPath: options.outputPath,
      frames: totalFrames,
      workers,
      esbuildSec,
      captureSec,
      concatSec,
      audioMixSec,
      totalSec,
      effectiveFps: Number((totalFrames / Math.max(0.01, totalSec)).toFixed(2)),
      framesCaptured: totalCaptured,
      framesReusedFromCache: totalReused,
      fileSizeBytes,
    };
  } finally {
    await closeVideoServer().catch(() => {});
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
