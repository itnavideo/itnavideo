import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { MAX_FACELESS_VIDEO_SECONDS } from '../../VideoTypes/constants';
import { NATIVE_RENDER_GOOGLE_FONT_FAMILIES } from '../../VideoTypes/FACELESS_LONG_VIDEO/fonts/fontCatalog';

function runFfmpegAsync(args: string[], timeoutMs = 10 * 60 * 1000): Promise<{ status: number; stderr: string }> {
  return new Promise((resolve) => {
    const proc = spawn('ffmpeg', args);
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        proc.kill('SIGKILL');
      } catch {}
      resolve({ status: 1, stderr: `${stderr}\nffmpeg timed out after ${timeoutMs}ms` });
    }, timeoutMs);
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    proc.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ status: code ?? 1, stderr });
    });
    proc.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ status: 1, stderr: err.message });
    });
  });
}

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const { chromium } = require('playwright');

export interface NativeAudioInput {
  voiceUrl?: string;
  sourceAudioVolume?: number;
  mediaTrimStartSeconds?: number;
  bgmUrl?: string;
  bgmVolume?: number;
  duckingDb?: number;
  autoDucking?: boolean;
  sfxEvents?: Array<{
    sfxUrl?: string;
    startSeconds?: number;
    timeSeconds?: number;
    startFrame?: number;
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
  onProgress?: (fraction: number) => void;
}

export interface NativeRenderManifest {
  compositionId: string;
  blueprintHash: string;
  chromiumVersion: string;
  fps: number;
  width: number;
  height: number;
  durationSec: number;
  totalFrames: number;
  fontFamiliesCount: number;
  hasVoice: boolean;
  hasBgm: boolean;
  bgmVolume: number | null;
  autoDucking: boolean;
  duckingDb: number | null;
  sfxCount: number;
  seed: string | number | null;
  renderedAt: string;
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
  manifest: NativeRenderManifest;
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

const MAX_FFMPEG_SFX_INPUTS = 24;
const MAX_BROLL_DOWNLOAD_BYTES = 150 * 1024 * 1024; // 150 MB

function isPrivateOrBlockedHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) {
    return true;
  }
  if (/^127\./.test(h) || /^10\./.test(h) || /^0\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  if (/^(fc|fd|fe80)/i.test(h)) return true;
  return false;
}

function isSafeRemoteMediaUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    // Allow internal loopback asset server used by gcp-renderer/render-worker.mjs (/tmp prefetch)
    if (parsed.protocol === 'http:' && parsed.hostname === '127.0.0.1') {
      return true;
    }
    if (parsed.protocol === 'http:' && process.env.NODE_ENV === 'production') return false;
    if (isPrivateOrBlockedHost(parsed.hostname)) return false;
    const extraAllow = (process.env.ALLOWED_MEDIA_HOSTS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (extraAllow.length > 0) {
      const host = parsed.hostname.toLowerCase();
      return extraAllow.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
    }
    return true;
  } catch {
    return false;
  }
}

async function streamDownloadToFile(
  url: string,
  destPath: string,
  maxBytes: number,
  timeoutMs: number
): Promise<boolean> {
  if (!isSafeRemoteMediaUrl(url)) {
    console.warn(`[native-renderer] Blocked unsafe remote media URL: ${url}`);
    return false;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    if (!resp.ok || !resp.body) {
      console.warn(`[native-renderer] B-roll fetch failed (${resp.status}) for ${url}`);
      return false;
    }
    if (resp.url && !isSafeRemoteMediaUrl(resp.url)) {
      console.warn(`[native-renderer] Blocked unsafe redirect destination: ${resp.url}`);
      return false;
    }
    const contentLen = Number(resp.headers.get('content-length') || 0);
    if (Number.isFinite(contentLen) && contentLen > maxBytes) {
      console.warn(`[native-renderer] B-roll exceeds max size (${contentLen} bytes): ${url}`);
      return false;
    }

    const reader = resp.body.getReader();
    const out = fs.createWriteStream(destPath);
    let received = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          received += value.byteLength;
          if (received > maxBytes) {
            throw new Error(`Exceeded max download size (${maxBytes} bytes)`);
          }
          if (!out.write(value)) {
            await new Promise<void>((r) => out.once('drain', r));
          }
        }
      }
      await new Promise<void>((resolve, reject) => {
        out.end(() => resolve());
        out.on('error', reject);
      });
      return true;
    } catch (streamErr) {
      out.destroy();
      fs.rmSync(destPath, { force: true });
      throw streamErr;
    }
  } catch (err) {
    console.warn(`[native-renderer] B-roll download error for ${url}:`, err instanceof Error ? err.message : String(err));
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function resolveLocalSfxInput(repoRoot: string, rawUrl: string): string | null {
  let clean = rawUrl.trim();
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) {
    try {
      const parsed = new URL(clean);
      // Allow local prefetch HTTP server URLs from gcp-renderer/render-worker.mjs
      if (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') {
        return clean;
      }
      clean = decodeURIComponent(parsed.pathname || '');
    } catch {
      return null;
    }
  }
  const rel = clean.replace(/^\/+/, '');
  if (!rel.startsWith('assets/sound-effects/')) return null;
  const sfxDir = path.resolve(repoRoot, 'public', 'assets', 'sound-effects');
  const candidate = path.resolve(repoRoot, 'public', rel);
  const relFromSfx = path.relative(sfxDir, candidate);
  if (!relFromSfx || relFromSfx.startsWith('..') || path.isAbsolute(relFromSfx)) return null;
  return fs.existsSync(candidate) ? candidate : null;
}

function resolveSafeAudioInputUrl(rawUrl?: string): string | undefined {
  const clean = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!clean || ['none', 'null', 'undefined'].includes(clean.toLowerCase())) return undefined;
  if (/^https?:\/\//i.test(clean)) {
    return isSafeRemoteMediaUrl(clean) ? clean : undefined;
  }
  return fs.existsSync(clean) ? clean : undefined;
}

function buildAudioMixFilterAndArgs(
  repoRoot: string,
  audio: NativeAudioInput | undefined,
  durationSec: number,
  fps: number = 30
): { inputs: string[]; filterComplex: string; hasAudio: boolean } {
  const inputs: string[] = [];
  const filterParts: string[] = [];
  let idx = 1; // Input 0 is videoOnlyMp4

  const safeVoiceUrl = resolveSafeAudioInputUrl(audio?.voiceUrl);
  const safeBgmUrl = resolveSafeAudioInputUrl(audio?.bgmUrl);
  const hasVoice = Boolean(safeVoiceUrl);
  const hasBgm = Boolean(safeBgmUrl);
  const safeDuration = Math.max(0.1, Number(durationSec) || 60);
  const safeFps = Math.max(1, Number(fps) || 30);
  const validSfx = (audio?.sfxEvents || [])
    .map((s) => {
      const startSec = Number(
        s.startSeconds ??
          s.timeSeconds ??
          (typeof s.startFrame === 'number' ? s.startFrame / safeFps : 0)
      );
      const resolvedUrl = s.sfxUrl ? resolveLocalSfxInput(repoRoot, s.sfxUrl) : null;
      return { ...s, startSec, resolvedUrl };
    })
    .filter((s) => Boolean(s.resolvedUrl) && Number.isFinite(s.startSec) && s.startSec >= 0 && s.startSec < safeDuration)
    .sort((a, b) => a.startSec - b.startSec)
    .slice(0, MAX_FFMPEG_SFX_INPUTS);

  if (!hasVoice && !hasBgm && validSfx.length === 0) {
    return { inputs: [], filterComplex: '', hasAudio: false };
  }

  const shouldDuck = audio?.autoDucking !== false;
  const rawDuckDb = Number(audio?.duckingDb);
  const clampedDuckDb = Number.isFinite(rawDuckDb) ? Math.max(-28, Math.min(-2, rawDuckDb)) : -14;
  const duckRatio = Math.max(2, Math.min(14, Number((Math.abs(clampedDuckDb) / 2.2).toFixed(1))));
  const duckThreshold = Math.abs(clampedDuckDb) >= 18 ? '0.015' : Math.abs(clampedDuckDb) <= 9 ? '0.03' : '0.02';

  let voiceLabel = '';
  let voiceSidechainLabel = '';
  if (hasVoice && safeVoiceUrl) {
    const trimStart = Math.max(0, Number(audio?.mediaTrimStartSeconds || 0));
    const voiceVol = Math.max(0, Math.min(2, Number(audio?.sourceAudioVolume ?? 1)));
    if (trimStart > 0.01) {
      inputs.push('-ss', trimStart.toFixed(3));
    }
    inputs.push('-i', safeVoiceUrl);
    if (hasBgm && shouldDuck) {
      filterParts.push(
        `[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${safeDuration},asetpts=PTS-STARTPTS,volume=${voiceVol.toFixed(3)},apad=whole_dur=${safeDuration},asplit=2[voice][voice_sc]`
      );
      voiceLabel = '[voice]';
      voiceSidechainLabel = '[voice_sc]';
    } else {
      filterParts.push(
        `[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${safeDuration},asetpts=PTS-STARTPTS,volume=${voiceVol.toFixed(3)},apad=whole_dur=${safeDuration}[voice]`
      );
      voiceLabel = '[voice]';
    }
    idx++;
  }

  let bgmLabel = '';
  if (hasBgm && safeBgmUrl) {
    inputs.push('-stream_loop', '-1', '-i', safeBgmUrl);
    const bgmVol = Math.max(0, Math.min(1, Number(audio?.bgmVolume ?? 0.22)));
    const fadeInDur = Math.min(1, safeDuration * 0.25);
    const fadeOutDur = Math.min(2, safeDuration * 0.35);
    const fadeOutStart = Math.max(0, Number((safeDuration - fadeOutDur).toFixed(3)));
    filterParts.push(
      `[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:${safeDuration},asetpts=PTS-STARTPTS,volume=${bgmVol},afade=t=in:st=0:d=${fadeInDur},afade=t=out:st=${fadeOutStart}:d=${fadeOutDur}[bgm_raw]`
    );
    if (hasVoice && shouldDuck) {
      filterParts.push(
        `[bgm_raw]${voiceSidechainLabel}sidechaincompress=threshold=${duckThreshold}:ratio=${duckRatio}:attack=25:release=250[bgm_ducked]`
      );
      bgmLabel = '[bgm_ducked]';
    } else {
      bgmLabel = '[bgm_raw]';
    }
    idx++;
  }

  const sfxLabels: string[] = [];
  for (const sfx of validSfx) {
    if (!sfx.resolvedUrl) continue;
    inputs.push('-i', sfx.resolvedUrl);
    const delayMs = Math.max(0, Math.round(sfx.startSec * 1000));
    const vol = Math.max(0, Math.min(1, Number(sfx.volume ?? 0.45)));
    const lbl = `[sfx${idx}]`;
    filterParts.push(
      `[${idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${vol},adelay=${delayMs}|${delayMs},atrim=0:${safeDuration},asetpts=PTS-STARTPTS,apad=whole_dur=${safeDuration}${lbl}`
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

  const resolvedWorkDir = path.resolve(workDir);
  const server = http.createServer((req, res) => {
    let cleanRel = '';
    try {
      cleanRel = decodeURIComponent((req.url || '/').split('?')[0].replace(/^\/+/, ''));
    } catch {
      res.statusCode = 400;
      res.end();
      return;
    }
    const full = path.resolve(resolvedWorkDir, cleanRel);
    const rel = path.relative(resolvedWorkDir, full);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || !fs.existsSync(full)) {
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
  const MAX_EXTRACTED_FRAMES_BYTES = 800 * 1024 * 1024;
  let totalExtractedBytes = 0;

  const extractOne = async (vUrl: string, i: number) => {
    if (totalExtractedBytes >= MAX_EXTRACTED_FRAMES_BYTES) {
      console.warn(`[native-renderer] Skipping frame extraction for ${vUrl}: tmpfs frame budget reached`);
      return;
    }
    const subDirName = `vframes_${i}`;
    const outDir = path.join(workDir, subDirName);
    fs.mkdirSync(outDir, { recursive: true });
    let localInput = vUrl;
    let dlPath = '';
    if (/^https?:\/\//i.test(vUrl)) {
      dlPath = path.join(workDir, `vsrc_${i}.mp4`);
      let downloaded = false;
      for (let attempt = 0; attempt < 2 && !downloaded; attempt++) {
        downloaded = await streamDownloadToFile(vUrl, dlPath, MAX_BROLL_DOWNLOAD_BYTES, 20000);
        if (downloaded) {
          localInput = dlPath;
        }
      }
      if (!downloaded) return;
    } else if (!fs.existsSync(vUrl)) {
      return;
    }
    try {
      const pattern = path.join(outDir, 'f_%06d.jpg');
      const res = await runFfmpegAsync(
        ['-v', 'error', '-y', '-threads', '2', '-i', localInput, '-vf', `fps=${fps}`, '-q:v', '4', pattern]
      );
      if (res.status === 0) {
        const files = fs.readdirSync(outDir).filter((f) => f.endsWith('.jpg')).sort();
        for (const f of files) {
          totalExtractedBytes += fs.statSync(path.join(outDir, f)).size;
        }
        frameMap[vUrl] = files.map((f) => `${baseUrl}/${subDirName}/${f}`);
      }
    } finally {
      if (dlPath) fs.rmSync(dlPath, { force: true });
    }
  };

  // Extract up to 3 videos concurrently instead of sequentially
  const CONCURRENCY = 3;
  for (let i = 0; i < videoUrls.length; i += CONCURRENCY) {
    await Promise.all(
      videoUrls.slice(i, i + CONCURRENCY).map((vUrl, offset) => extractOne(vUrl, i + offset))
    );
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
  if (!Number.isFinite(options.durationSec) || options.durationSec <= 0) {
    throw new Error(`Invalid render durationSec: ${options.durationSec}`);
  }
  if (
    (!options.compositionId || /^FACELESS-(LONG-)?VIDEO$/i.test(options.compositionId)) &&
    options.durationSec > MAX_FACELESS_VIDEO_SECONDS
  ) {
    throw new Error(
      `Faceless Video duration (${options.durationSec}s) exceeds maximum ${MAX_FACELESS_VIDEO_SECONDS}s.`
    );
  }
  const repoRoot = process.cwd();
  const fps = options.fps ?? 30;
  const width = options.width ?? 1920;
  const height = options.height ?? 1080;
  const totalFrames = Math.max(1, Math.round(options.durationSec * fps));
  const isLandscape16x9 = width > height;
  const cpuLimit = Math.max(1, os.cpus().length);
  const totalMemGb = os.totalmem() / (1024 * 1024 * 1024);
  const freeMemGb = os.freemem() / (1024 * 1024 * 1024);
  const effectiveMemGb = Math.min(totalMemGb, Math.max(1.5, freeMemGb + 0.5));
  const memLimit = Math.max(1, Math.floor(effectiveMemGb / 1.5));
  const glMode = options.gl ?? 'angle';
  // Leave CPU headroom for per-shard FFmpeg x264 encoding & software GL so workers don't thrash
  const maxRecommendedWorkers = glMode === 'swangle' ? Math.max(1, Math.floor(cpuLimit / 2)) : cpuLimit;
  const defaultWorkers = Math.max(
    1,
    Math.min(4, Number(process.env.NATIVE_RENDER_WORKERS) || Math.min(maxRecommendedWorkers, memLimit))
  );
  const workers = Math.max(1, Math.min(totalFrames, options.workers ?? defaultWorkers));
  const frameCacheEnabled =
    options.enableFrameCache ??
    (process.env.NATIVE_FRAME_CACHE ? process.env.NATIVE_FRAME_CACHE !== '0' : true);
  const jpegQuality = Math.min(
    100,
    Math.max(50, options.jpegQuality ?? (Number(process.env.NATIVE_JPEG_QUALITY) || 82))
  );
  const x264Preset =
    options.x264Preset || (process.env.NATIVE_X264_PRESET || 'superfast');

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

    const googleFontsHref = `https://fonts.googleapis.com/css2?${NATIVE_RENDER_GOOGLE_FONT_FAMILIES.map((f) => `family=${f}`).join('&')}&display=swap`;
    const htmlShell = `<!DOCTYPE html><html><head><meta charset="utf-8" />
      <link href="${googleFontsHref}" rel="stylesheet" />
      <style>*{box-sizing:border-box}*,*::before,*::after{transition:none !important}html,body{width:${width}px;height:${height}px;margin:0;padding:0;overflow:hidden}</style>
      <script>window.__videoFrameMap=${JSON.stringify(videoExtract.frameMap)};</script>
      </head><body><div id="root"></div></body></html>`;

    const browserArgs = [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu-vsync',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-features=CalculateNativeWinOcclusion',
      '--use-gl=angle',
      ...(glMode === 'swangle' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []),
    ];

    const launchWorkerBrowser = () =>
      chromium.launch({
        ...(process.env.PLAYWRIGHT_CHROME_CHANNEL
          ? { channel: process.env.PLAYWRIGHT_CHROME_CHANNEL }
          : process.platform === 'win32'
            ? { channel: 'chrome' }
            : {}),
        headless: true,
        args: browserArgs,
      });

    const tLaunch0 = Date.now();
    // Launch a dedicated browser per worker and track each instance immediately so partial failures clean up
    const browsers: any[] = [];
    const activeFfmpegProcs = new Set<ReturnType<typeof spawn>>();
    let launchSec = 0;
    let chromiumVersion = 'unknown';

    let totalCaptured = 0;
    let totalReused = 0;
    let completedFrames = 0;
    const shardPaths: string[] = [];
    const tCap0 = Date.now();
    const ffmpegThreadsPerShard = String(Math.max(1, Math.min(2, Math.floor(cpuLimit / workers))));

    try {
      await Promise.all(
        Array.from({ length: workers }, async (_, idx) => {
          const b = await launchWorkerBrowser();
          browsers[idx] = b;
        })
      );
      if (browsers[0] && typeof browsers[0].version === 'function') {
        chromiumVersion = String(browsers[0].version());
      }
      launchSec = Number(((Date.now() - tLaunch0) / 1000).toFixed(2));

      const chunkSize = Math.ceil(totalFrames / workers);

      await Promise.all(
        Array.from({ length: workers }, async (_, wIdx) => {
          const startFrame = wIdx * chunkSize;
          const endFrame = Math.min(totalFrames, startFrame + chunkSize);
          if (startFrame >= endFrame) return;

          const shardMp4 = path.join(workDir, `shard_${String(wIdx).padStart(2, '0')}.mp4`);
          shardPaths[wIdx] = shardMp4;

          const context = await browsers[wIdx].newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
          const page = await context.newPage();
          const publicAssetsDir = path.resolve(repoRoot, 'public', 'assets');
          await page.route('**/*', async (route: any) => {
            try {
              const reqUrl = route.request().url();
              let relPath = '';
              if (reqUrl.startsWith('https://media.itnavideo.com/assets/') || reqUrl.startsWith('http://media.itnavideo.com/assets/')) {
                relPath = decodeURIComponent(new URL(reqUrl).pathname.replace(/^\/+/, ''));
              } else if (/^(about:|http:\/\/127\.0\.0\.1|file:\/\/)/.test(reqUrl) && reqUrl.includes('/assets/')) {
                const idx = reqUrl.indexOf('/assets/');
                relPath = decodeURIComponent(reqUrl.slice(idx + 1).split('?')[0]);
              }
              if (relPath && relPath.startsWith('assets/')) {
                const localFile = path.resolve(repoRoot, 'public', relPath);
                const relFromAssets = path.relative(publicAssetsDir, localFile);
                if (relFromAssets && !relFromAssets.startsWith('..') && !path.isAbsolute(relFromAssets) && fs.existsSync(localFile)) {
                  const ext = path.extname(localFile).toLowerCase();
                  const contentType =
                    ext === '.png' ? 'image/png'
                    : ext === '.webp' ? 'image/webp'
                    : ext === '.svg' ? 'image/svg+xml'
                    : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg'
                    : ext === '.mp3' ? 'audio/mpeg'
                    : 'application/octet-stream';
                  await route.fulfill({ status: 200, contentType, body: fs.readFileSync(localFile) });
                  return;
                }
              }
            } catch {
              // Fall through to network
            }
            await route.continue();
          });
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
            '-threads', ffmpegThreadsPerShard,
            '-preset', x264Preset,
            '-crf', '23',
            '-pix_fmt', 'yuv420p',
            shardMp4,
          ]);
          activeFfmpegProcs.add(ff);
          const ffDone = new Promise<void>((res, rej) => {
            let err = '';
            let settled = false;
            const shardTimeout = setTimeout(() => {
              if (settled) return;
              settled = true;
              try { ff.kill('SIGKILL'); } catch {}
              rej(new Error(`shard ${wIdx} ffmpeg timed out`));
            }, 10 * 60 * 1000);
            ff.stderr.on('data', (d) => (err += d.toString()));
            ff.stdin.on('error', (pipeErr) => {
              if (settled) return;
              settled = true;
              clearTimeout(shardTimeout);
              rej(new Error(`shard ${wIdx} ffmpeg stdin error: ${pipeErr.message}`));
            });
            ff.on('error', (procErr) => {
              if (settled) return;
              settled = true;
              clearTimeout(shardTimeout);
              rej(new Error(`shard ${wIdx} ffmpeg spawn error: ${procErr.message}`));
            });
            ff.on('close', (c) => {
              activeFfmpegProcs.delete(ff);
              if (settled) return;
              settled = true;
              clearTimeout(shardTimeout);
              if (c === 0) res();
              else rej(new Error(`shard ${wIdx} ffmpeg error: ${err}`));
            });
          });

          let prevHash = '';
          let prevBuf: Buffer | null = null;

          for (let f = startFrame; f < endFrame; f++) {
            const evalRes = await page.evaluate(async ({ fr, hashDom }: { fr: number; hashDom: boolean }) => {
              const w = window as unknown as {
                __setFrame: (n: number) => void;
                __ready?: boolean;
                __decodedImgSrcs?: Set<string>;
                __failedImgSrcs?: Set<string>;
              };
              w.__setFrame(fr);
              if (!w.__decodedImgSrcs) w.__decodedImgSrcs = new Set<string>();
              if (!w.__failedImgSrcs) w.__failedImgSrcs = new Set<string>();

              const imgs = document.images;
              if (imgs.length > 0) {
                const pending: Promise<void>[] = [];
                for (let i = 0; i < imgs.length; i++) {
                  const img = imgs[i];
                  const src = img.currentSrc || img.src || '';
                  if (src && (w.__decodedImgSrcs.has(src) || w.__failedImgSrcs.has(src))) continue;
                  pending.push(
                    Promise.race([
                      img.complete
                        ? (img.naturalWidth > 0
                            ? img.decode().catch(() => {}).then(() => { if (src) w.__decodedImgSrcs!.add(src); })
                            : Promise.resolve().then(() => { if (src) w.__failedImgSrcs!.add(src); }))
                        : new Promise<void>((res) => {
                            img.addEventListener(
                              'load',
                              () => img.decode().catch(() => {}).finally(() => { if (src) w.__decodedImgSrcs!.add(src); res(); }),
                              { once: true }
                            );
                            img.addEventListener(
                              'error',
                              () => { if (src) w.__failedImgSrcs!.add(src); res(); },
                              { once: true }
                            );
                          }),
                      new Promise<void>((res) => setTimeout(() => { if (src) w.__failedImgSrcs!.add(src); res(); }, 3000)),
                    ])
                  );
                }
                if (pending.length > 0) await Promise.all(pending);
              }

              let stateHash = '';
              if (hashDom) {
                const rootEl = document.getElementById('root');
                const hasDynamicMedia = rootEl
                  ? rootEl.querySelector('canvas, video, svg animate, svg animateTransform, svg animateMotion') !== null
                  : false;
                if (rootEl) {
                  if (hasDynamicMedia) {
                    stateHash = `dynamic:${fr}`;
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
              }
              return {
                ready: w.__ready !== false,
                stateHash,
              };
            }, { fr: f, hashDom: frameCacheEnabled });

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
            completedFrames++;
            if (options.onProgress && totalFrames > 0 && (completedFrames % 15 === 0 || completedFrames === totalFrames)) {
              options.onProgress(completedFrames / totalFrames);
            }
          }

          ff.stdin.end();
          await ffDone;
          await page.close();
          await context.close();
        })
      );
    } finally {
      for (const proc of activeFfmpegProcs) {
        try { proc.kill('SIGKILL'); } catch {}
      }
      activeFfmpegProcs.clear();
      await Promise.all(browsers.filter(Boolean).map((b) => b.close().catch(() => {})));
    }
    const captureSec = Number(((Date.now() - tCap0) / 1000).toFixed(2));

    // Verify & Concat shards (-c copy)
    const tConcat0 = Date.now();
    const validShards = shardPaths.filter((p) => Boolean(p) && fs.existsSync(p) && fs.statSync(p).size > 0);
    if (validShards.length === 0) {
      throw new Error('No valid video shards were produced by Chromium workers.');
    }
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
    const sfxEnabledByProps = options.inputProps.enableSfx !== false;
    const bridgedPropSfx =
      sfxEnabledByProps && Array.isArray(options.inputProps.sfxEvents)
        ? (options.inputProps.sfxEvents as Array<Record<string, unknown>>)
            .map((ev) => ({
              sfxUrl: typeof ev?.audioUrl === 'string' ? ev.audioUrl : typeof ev?.sfxUrl === 'string' ? ev.sfxUrl : undefined,
              startSeconds:
                typeof ev?.startSeconds === 'number'
                  ? ev.startSeconds
                  : typeof ev?.startFrame === 'number'
                    ? ev.startFrame / fps
                    : undefined,
              volume: typeof ev?.volume === 'number' ? ev.volume : 0.32,
            }))
            .filter((ev) => Boolean(ev.sfxUrl) && typeof ev.startSeconds === 'number')
        : [];
    const propVoiceUrl =
      typeof options.inputProps.mediaSrc === 'string' && options.inputProps.mediaType !== 'video'
        ? options.inputProps.mediaSrc
        : undefined;
    const propBgmUrl =
      typeof options.inputProps.bgmUrl === 'string' && options.inputProps.bgmUrl !== 'none'
        ? options.inputProps.bgmUrl
        : undefined;
    const propBgmVol =
      typeof options.inputProps.bgmVolume === 'number' ? options.inputProps.bgmVolume : undefined;

    const baseAudio: NativeAudioInput = {
      ...(options.audio || {}),
      voiceUrl: options.audio?.voiceUrl ?? propVoiceUrl,
      bgmUrl: options.audio?.bgmUrl ?? propBgmUrl,
      bgmVolume: options.audio?.bgmVolume ?? propBgmVol,
      sfxEvents: !sfxEnabledByProps
        ? []
        : options.audio?.sfxEvents && options.audio.sfxEvents.length > 0
          ? options.audio.sfxEvents
          : bridgedPropSfx,
    };
    const hasAnyAudio = Boolean(baseAudio.voiceUrl || baseAudio.bgmUrl || (baseAudio.sfxEvents && baseAudio.sfxEvents.length > 0));
    const resolvedAudio: NativeAudioInput | undefined = hasAnyAudio
      ? {
          ...baseAudio,
          duckingDb:
            baseAudio.duckingDb ??
            (typeof options.inputProps.duckingDb === 'number' ? options.inputProps.duckingDb : undefined),
          autoDucking:
            baseAudio.autoDucking ??
            (typeof options.inputProps.autoDucking === 'boolean' ? options.inputProps.autoDucking : undefined),
        }
      : undefined;
    if (resolvedAudio?.bgmUrl && /^https?:\/\//i.test(resolvedAudio.bgmUrl.trim())) {
      try {
        const bgmProbe = await fetch(resolvedAudio.bgmUrl.trim(), {
          method: 'HEAD',
          signal: AbortSignal.timeout(4000),
        });
        if (!bgmProbe.ok) {
          console.warn(
            `[native-renderer] BGM URL returned HTTP ${bgmProbe.status}, falling back without BGM: ${resolvedAudio.bgmUrl}`
          );
          resolvedAudio.bgmUrl = undefined;
        }
      } catch (bgmErr) {
        console.warn(
          `[native-renderer] BGM URL unreachable, falling back without BGM: ${resolvedAudio.bgmUrl}`,
          bgmErr instanceof Error ? bgmErr.message : String(bgmErr)
        );
        resolvedAudio.bgmUrl = undefined;
      }
    }
    const audioPlan = buildAudioMixFilterAndArgs(repoRoot, resolvedAudio, options.durationSec, fps);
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
        '-ar', '48000',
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
    const blueprintHash = createHash('sha256')
      .update(JSON.stringify(options.inputProps.sceneBlueprint ?? options.inputProps))
      .digest('hex')
      .slice(0, 16);

    const manifest: NativeRenderManifest = {
      compositionId: options.compositionId || 'FACELESS-LONG-VIDEO',
      blueprintHash,
      chromiumVersion,
      fps,
      width,
      height,
      durationSec: options.durationSec,
      totalFrames,
      fontFamiliesCount: NATIVE_RENDER_GOOGLE_FONT_FAMILIES.length,
      hasVoice: Boolean(resolvedAudio?.voiceUrl),
      hasBgm: Boolean(resolvedAudio?.bgmUrl),
      bgmVolume: resolvedAudio?.bgmVolume ?? null,
      autoDucking: resolvedAudio?.autoDucking !== false,
      duckingDb: resolvedAudio?.duckingDb ?? null,
      sfxCount: resolvedAudio?.sfxEvents?.length ?? 0,
      seed: (options.inputProps.renderSeed as string | number | undefined) ?? null,
      renderedAt: new Date().toISOString(),
    };

    console.log('[NATIVE_RENDER_TIMINGS]', {
      ...manifest,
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
      manifest,
    };
  } finally {
    await closeVideoServer().catch(() => {});
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
