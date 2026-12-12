/**
 * Direct FFmpeg Video Composition Builder
 *
 * Generates native FFmpeg `filter_complex` pipelines for zero-browser
 * cloud rendering:
 *   - Multi-clip trim, speed-ramp (setpts), scale/crop (16:9 or 9:16)
 *   - Ken Burns motion on still images
 *   - Beat/scene `xfade` transitions
 *   - Color grade + subtle physical grain + ASS subtitle burn-in
 *   - Multi-track Audio Mix (Voiceover + ducked BGM + timed SFX + -14 LUFS loudnorm)
 */

export interface FfmpegVisualClipInput {
  srcPath: string;
  isVideo: boolean;
  durationSec: number;
  trimStartSec?: number;
  speedMultiplier?: number; // e.g. 1.0 normal, 0.5 slow-mo, 1.5 fast
  transition?: 'fade' | 'wipeleft' | 'smoothleft' | 'circleopen' | 'dissolve';
  transitionDurationSec?: number;
}

export interface FfmpegSfxCueInput {
  srcPath: string;
  startSec: number;
  volume: number;
}

export type FfmpegColorGradePreset = 'warm-wedding' | 'clean-cinematic' | 'moody-film' | 'none';

export interface FfmpegCompositionSpec {
  aspectRatio: '16:9' | '9:16';
  fps?: number;
  clips: FfmpegVisualClipInput[];
  voiceoverPath?: string;
  bgmPath?: string;
  bgmVolume?: number;
  autoDuckBgm?: boolean;
  duckingDb?: number;
  sfxCues?: FfmpegSfxCueInput[];
  assSubtitlePath?: string;
  colorGradePreset?: FfmpegColorGradePreset;
  lutPath?: string;
  addFilmGrain?: boolean;
  outputPath: string;
}

function getFfmpegColorGradeFilter(preset?: FfmpegColorGradePreset, lutPath?: string): string | null {
  if (lutPath) {
    const escaped = lutPath.replace(/\\/g, '/').replace(/:/g, '\\:');
    return `lut3d='${escaped}'`;
  }
  switch (preset) {
    case 'warm-wedding':
      return 'colorbalance=rs=0.05:gs=0.02:bs=-0.04,eq=contrast=1.05:saturation=1.10:brightness=0.02';
    case 'clean-cinematic':
      return 'eq=contrast=1.06:saturation=1.04,unsharp=5:5:0.4:5:5:0.0';
    case 'moody-film':
      return 'colorbalance=rs=-0.02:gs=0.0:bs=0.04,eq=contrast=1.08:saturation=0.95';
    default:
      return null;
  }
}

export function buildDirectFfmpegArgs(spec: FfmpegCompositionSpec): string[] {
  const fps = spec.fps || 30;
  const width = spec.aspectRatio === '9:16' ? 1080 : 1920;
  const height = spec.aspectRatio === '9:16' ? 1920 : 1080;

  const args: string[] = ['-y'];
  const filterParts: string[] = [];

  // 1. Add visual inputs
  spec.clips.forEach((clip) => {
    if (!clip.isVideo) {
      args.push('-loop', '1', '-t', String(clip.durationSec.toFixed(2)), '-i', clip.srcPath);
    } else {
      if (clip.trimStartSec && clip.trimStartSec > 0) {
        args.push('-ss', String(clip.trimStartSec.toFixed(2)));
      }
      args.push('-t', String(clip.durationSec.toFixed(2)), '-i', clip.srcPath);
    }
  });

  // 2. Add audio inputs (voiceover, bgm, sfx)
  let nextInputIdx = spec.clips.length;
  const voiceIdx = spec.voiceoverPath ? nextInputIdx++ : -1;
  if (spec.voiceoverPath) args.push('-i', spec.voiceoverPath);

  const bgmIdx = spec.bgmPath ? nextInputIdx++ : -1;
  if (spec.bgmPath) args.push('-stream_loop', '-1', '-i', spec.bgmPath);

  const sfxIndices: Array<{ idx: number; cue: FfmpegSfxCueInput }> = [];
  for (const cue of spec.sfxCues || []) {
    sfxIndices.push({ idx: nextInputIdx++, cue });
    args.push('-i', cue.srcPath);
  }

  // 3. Normalize each visual stream to exact WxH, fps, SAR 1:1
  spec.clips.forEach((clip, i) => {
    const speed = clip.speedMultiplier && clip.speedMultiplier > 0 ? 1 / clip.speedMultiplier : 1;
    const ptsExpr = speed !== 1 ? `setpts=${speed.toFixed(3)}*PTS,` : '';
    const kbFrames = Math.max(30, Math.round(clip.durationSec * fps));
    const visualFilter = clip.isVideo
      ? `[${i}:v]${ptsExpr}scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=${fps},setsar=1,format=yuv420p[v${i}]`
      : `[${i}:v]scale=${width * 2}:${height * 2}:force_original_aspect_ratio=increase,crop=${width * 2}:${height * 2},zoompan=z='min(zoom+0.0008,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${kbFrames}:s=${width}x${height}:fps=${fps},setsar=1,format=yuv420p[v${i}]`;
    filterParts.push(visualFilter);
  });

  // 4. Chain xfade transitions between clips
  let currentVideoLabel = '[v0]';
  let cumulativeSec = spec.clips[0]?.durationSec || 4;
  for (let i = 1; i < spec.clips.length; i++) {
    const clip = spec.clips[i];
    const xfadeDur = Math.min(0.6, clip.transitionDurationSec ?? 0.35, clip.durationSec * 0.4);
    const offset = Math.max(0, cumulativeSec - xfadeDur);
    const transitionName = clip.transition || 'fade';
    const outLabel = `[vx${i}]`;
    filterParts.push(
      `${currentVideoLabel}[v${i}]xfade=transition=${transitionName}:duration=${xfadeDur.toFixed(2)}:offset=${offset.toFixed(2)}${outLabel}`
    );
    currentVideoLabel = outLabel;
    cumulativeSec = offset + clip.durationSec;
  }

  // 5. Color Grading (LUT / Preset) + subtle film grain + ASS subtitle burn-in
  const postVideoFilters: string[] = [];
  const gradeFilter = getFfmpegColorGradeFilter(spec.colorGradePreset, spec.lutPath);
  if (gradeFilter) {
    postVideoFilters.push(gradeFilter);
  }
  if (spec.addFilmGrain) {
    postVideoFilters.push('noise=alls=4:allf=t+u');
  }
  if (spec.assSubtitlePath) {
    const escapedPath = spec.assSubtitlePath.replace(/\\/g, '/').replace(/:/g, '\\:');
    postVideoFilters.push(`ass='${escapedPath}'`);
  }
  if (postVideoFilters.length > 0) {
    filterParts.push(`${currentVideoLabel}${postVideoFilters.join(',')}[vout]`);
    currentVideoLabel = '[vout]';
  }

  // 6. Audio Mixing (Voiceover + Auto-Ducked BGM + SFX + -14 LUFS loudnorm)
  const audioMixInputs: string[] = [];
  if (voiceIdx >= 0) {
    filterParts.push(`[${voiceIdx}:a]aresample=48000,volume=1.0,asplit=2[vo][vo_sc]`);
    audioMixInputs.push('[vo]');
  }
  if (bgmIdx >= 0) {
    const bgmVol = Math.min(1, Math.max(0, spec.bgmVolume ?? 0.14));
    if (voiceIdx >= 0 && spec.autoDuckBgm !== false) {
      filterParts.push(`[${bgmIdx}:a]aresample=48000,volume=${bgmVol.toFixed(2)}[bgm_raw]`);
      filterParts.push(
        `[bgm_raw][vo_sc]sidechaincompress=threshold=0.03:ratio=6:attack=120:release=450[bgm]`
      );
    } else {
      filterParts.push(`[${bgmIdx}:a]aresample=48000,volume=${bgmVol.toFixed(2)}[bgm]`);
    }
    audioMixInputs.push('[bgm]');
  }
  sfxIndices.forEach(({ idx, cue }, i) => {
    const delayMs = Math.max(0, Math.round(cue.startSec * 1000));
    filterParts.push(
      `[${idx}:a]aresample=48000,adelay=${delayMs}|${delayMs},volume=${cue.volume.toFixed(2)}[sfx${i}]`
    );
    audioMixInputs.push(`[sfx${i}]`);
  });

  if (audioMixInputs.length > 0) {
    filterParts.push(
      `${audioMixInputs.join('')}amix=inputs=${audioMixInputs.length}:duration=longest:normalize=0,loudnorm=I=-14:TP=-1:LRA=11[aout]`
    );
  }

  args.push('-filter_complex', filterParts.join(';'));
  args.push('-map', currentVideoLabel);
  if (audioMixInputs.length > 0) {
    args.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '192k');
  } else {
    args.push('-an');
  }
  args.push(
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    spec.outputPath
  );

  return args;
}

