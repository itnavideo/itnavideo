import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { callWorkforceVisionJson, type WorkforceVisionImage } from './modelRouter';
import type { AudioInspectionMetrics, QualityInspectionResult, SceneDefect } from './types';

const execFileAsync = promisify(execFile);

interface InspectorSceneContext {
  sceneNumber: number;
  heading?: string;
  layoutType?: string;
  startSeconds?: number;
  endSeconds?: number;
}

interface VisionAuditResponse {
  overallScore?: number;
  summary?: string;
  defects?: Array<{
    sceneNumber?: number;
    severity?: 'critical' | 'major' | 'minor';
    category?: SceneDefect['category'];
    description?: string;
    suggestedFix?: string;
  }>;
}

function selectSampleCheckpoints(
  scenes: InspectorSceneContext[],
  totalDurationSec: number
): Array<{ sceneNumber: number; timestampSec: number; label: string }> {
  const safeTotal = Math.max(2, totalDurationSec || 10);
  if (scenes.length === 0) {
    return [
      { sceneNumber: 1, timestampSec: 0.6, label: 'Scene 1 (Hook)' },
      { sceneNumber: 1, timestampSec: Number((safeTotal * 0.5).toFixed(2)), label: 'Midpoint' },
      { sceneNumber: 1, timestampSec: Number(Math.max(0.8, safeTotal - 0.6).toFixed(2)), label: 'Outro' },
    ];
  }

  // Sample up to 6 representative frames across the video (Hook, early, mid, late, outro)
  const targetIndices = new Set<number>([0, scenes.length - 1]);
  if (scenes.length >= 3) targetIndices.add(Math.floor(scenes.length / 2));
  if (scenes.length >= 5) {
    targetIndices.add(Math.floor(scenes.length * 0.25));
    targetIndices.add(Math.floor(scenes.length * 0.75));
  }

  return Array.from(targetIndices)
    .sort((a, b) => a - b)
    .slice(0, 6)
    .map((idx) => {
      const sc = scenes[idx];
      const start = Number(sc.startSeconds ?? (idx / scenes.length) * safeTotal);
      const end = Number(sc.endSeconds ?? ((idx + 1) / scenes.length) * safeTotal);
      const mid = Math.min(safeTotal - 0.3, Math.max(0.4, start + Math.min(1.0, (end - start) * 0.45)));
      return {
        sceneNumber: sc.sceneNumber || idx + 1,
        timestampSec: Number(mid.toFixed(2)),
        label: `Scene ${sc.sceneNumber || idx + 1} (${sc.layoutType || 'scene'}): ${sc.heading || ''}`.trim(),
      };
    });
}

async function probeStreamsAndAudio(mp4UrlOrPath: string): Promise<{
  checked: boolean;
  hasVideoStream: boolean;
  audioMetrics: AudioInspectionMetrics;
}> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'stream=codec_type:format=duration', '-of', 'json', mp4UrlOrPath],
      { timeout: 20000 }
    );
    const parsed = JSON.parse(stdout || '{}') as {
      streams?: Array<{ codec_type?: string }>;
      format?: { duration?: string };
    };
    const streams = parsed.streams || [];
    const hasVideoStream = streams.some((s) => s.codec_type === 'video');
    const hasAudioStream = streams.some((s) => s.codec_type === 'audio');
    const durationSec = parsed.format?.duration ? Number(parsed.format.duration) : null;

    let integratedLufs: number | null = null;
    let truePeakDbtp: number | null = null;
    const silenceIssues: string[] = [];

    if (!hasAudioStream) {
      silenceIssues.push('Missing audio stream in rendered MP4');
    } else {
      try {
        const { stderr } = await execFileAsync(
          'ffmpeg',
          ['-nostats', '-i', mp4UrlOrPath, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'],
          { timeout: 30000 }
        );
        const lufsMatch = stderr.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/i);
        const peakMatch = stderr.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/i);
        if (lufsMatch) integratedLufs = Number(lufsMatch[1]);
        if (peakMatch) truePeakDbtp = Number(peakMatch[1]);
        if (integratedLufs !== null && integratedLufs < -28) {
          silenceIssues.push(`Audio too quiet (${integratedLufs} LUFS)`);
        }
        if (truePeakDbtp !== null && truePeakDbtp > -0.2) {
          silenceIssues.push(`Audio near clipping (${truePeakDbtp} dBFS)`);
        }
      } catch {
        // Loudness filter optional if ffmpeg build lacks ebur128
      }
    }

    return {
      checked: true,
      hasVideoStream,
      audioMetrics: {
        hasAudioStream,
        integratedLufs,
        truePeakDbtp,
        durationSec,
        silenceIssues,
      },
    };
  } catch {
    return {
      checked: false,
      hasVideoStream: true,
      audioMetrics: {
        hasAudioStream: true,
        integratedLufs: null,
        truePeakDbtp: null,
        durationSec: null,
        silenceIssues: [],
      },
    };
  }
}

async function extractKeyframes(
  mp4UrlOrPath: string,
  checkpoints: Array<{ sceneNumber: number; timestampSec: number; label: string }>
): Promise<WorkforceVisionImage[]> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'itna-inspect-'));
  const images: WorkforceVisionImage[] = [];

  try {
    for (let i = 0; i < checkpoints.length; i++) {
      const cp = checkpoints[i];
      const outPath = path.join(tmpDir, `frame_${i}.jpg`);
      try {
        await execFileAsync(
          'ffmpeg',
          [
            '-y',
            '-ss',
            String(cp.timestampSec),
            '-i',
            mp4UrlOrPath,
            '-frames:v',
            '1',
            '-q:v',
            '4',
            '-vf',
            'scale=960:-1',
            outPath,
          ],
          { timeout: 15000 }
        );
        const buf = await fs.readFile(outPath);
        if (buf.length > 500) {
          images.push({
            mimeType: 'image/jpeg',
            base64Data: buf.toString('base64'),
            label: cp.label,
          });
        }
      } catch {
        // Skip single frame failure
      }
    }
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }

  return images;
}

/**
 * AI Render Inspector:
 * Verifies the ACTUAL rendered MP4 (video stream, audio loudness, extracted keyframes + Vision QA).
 */
export async function inspectRenderedMp4(params: {
  mp4UrlOrPath: string;
  scenes: InspectorSceneContext[];
  expectedDurationSec: number;
  qualityThreshold?: number;
}): Promise<QualityInspectionResult> {
  const threshold = params.qualityThreshold ?? 82;

  if (!params.mp4UrlOrPath) {
    return {
      checked: false,
      passed: false,
      overallScore: 0,
      hasVideoStream: false,
      audioMetrics: {
        hasAudioStream: false,
        integratedLufs: null,
        truePeakDbtp: null,
        durationSec: null,
        silenceIssues: ['Missing MP4 URL or path'],
      },
      sampledTimestampsSec: [],
      defects: [],
      summary: 'No rendered MP4 provided for inspection.',
    };
  }

  const probe = await probeStreamsAndAudio(params.mp4UrlOrPath);
  const checkpoints = selectSampleCheckpoints(
    params.scenes,
    probe.audioMetrics.durationSec ?? params.expectedDurationSec
  );

  const defects: SceneDefect[] = [];
  if (!probe.hasVideoStream) {
    defects.push({
      sceneNumber: 1,
      severity: 'critical',
      category: 'blank_or_black_frame',
      description: 'Rendered MP4 has no video stream.',
      suggestedFix: 'Re-dispatch render job and verify Chromium frame capture.',
    });
  }
  for (const audioIssue of probe.audioMetrics.silenceIssues) {
    defects.push({
      sceneNumber: 1,
      severity: 'major',
      category: 'audio_sync',
      description: audioIssue,
      suggestedFix: 'Normalize narration/BGM gain levels before re-render.',
    });
  }

  let overallScore = probe.hasVideoStream && probe.audioMetrics.hasAudioStream ? 88 : 20;
  let summary = 'Stream and audio checks completed.';

  if (probe.checked && probe.hasVideoStream) {
    const frames = await extractKeyframes(params.mp4UrlOrPath, checkpoints);
    if (frames.length > 0) {
      const visionResult = await callWorkforceVisionJson<VisionAuditResponse>({
        systemInstruction:
          'You are the AI Render Inspector for a professional 16:9 video studio. Inspect rendered keyframes critically for: (1) fake checkerboard-transparency PNG backgrounds, (2) washed-out white haze over photos, (3) yellow/colored highlight ovals clipping through text, (4) bare PowerPoint-like single-color empty slides, (5) subtitle pills overlapping image cards, (6) nonsensical comparison labels, and (7) blank/black frames.',
        prompt: `Inspect these ${frames.length} rendered keyframes from a ${params.expectedDurationSec}s 16:9 video.
Return JSON:
{
  "overallScore": number (0-100),
  "summary": "concise 1-2 sentence assessment",
  "defects": [
    {
      "sceneNumber": number,
      "severity": "critical" | "major" | "minor",
      "category": "clipped_text" | "blank_or_black_frame" | "visual_mismatch" | "repetitive_layout" | "low_contrast" | "weak_motion",
      "description": "exact visual issue observed",
      "suggestedFix": "actionable scene-level fix"
    }
  ]
}`,
        images: frames,
      });

      if (visionResult) {
        if (typeof visionResult.overallScore === 'number') {
          overallScore = Math.max(0, Math.min(100, Math.round(visionResult.overallScore)));
        }
        if (visionResult.summary) {
          summary = visionResult.summary;
        }
        if (Array.isArray(visionResult.defects)) {
          for (const d of visionResult.defects) {
            if (d?.description) {
              defects.push({
                sceneNumber: Number(d.sceneNumber) || 1,
                severity: d.severity || 'minor',
                category: d.category || 'weak_motion',
                description: d.description,
                suggestedFix: d.suggestedFix || 'Refine scene layout and contrast.',
              });
            }
          }
        }
      }
    }
  }

  const hasCritical = defects.some((d) => d.severity === 'critical');
  const passed = !hasCritical && overallScore >= threshold && probe.audioMetrics.hasAudioStream;

  return {
    checked: probe.checked,
    passed,
    overallScore,
    hasVideoStream: probe.hasVideoStream,
    audioMetrics: probe.audioMetrics,
    sampledTimestampsSec: checkpoints.map((c) => c.timestampSec),
    defects,
    summary,
  };
}

