/**
 * Pre-Render Scene Check & Quick Tweaks
 *
 * Catches empty/blank screens, clipped/overflowing text, and out-of-order
 * scenes or clips BEFORE spending cloud render compute, and provides 1-click
 * auto-fix helpers.
 */

export interface PreflightIssue {
  id: string;
  severity: 'blocker' | 'warning';
  sceneNumber?: number;
  message: string;
  autoFixable?: boolean;
}

export interface PreflightCheckResult {
  passed: boolean;
  blockers: PreflightIssue[];
  warnings: PreflightIssue[];
}

export function runFacelessPreflightCheck(input: {
  scenes: Array<{
    sceneNumber?: number;
    heading?: string;
    supportingText?: string;
    assetUrl?: string;
    brollUrl?: string;
    narrationSegment?: { startSeconds?: number; endSeconds?: number; text?: string };
  }>;
  brollUrls: Record<number, string>;
  hasAudio: boolean;
}): PreflightCheckResult {
  const issues: PreflightIssue[] = [];

  if (!input.hasAudio) {
    issues.push({
      id: 'missing-audio',
      severity: 'blocker',
      message: 'Voiceover audio missing — upload audio before rendering.',
    });
  }
  if (!input.scenes || input.scenes.length === 0) {
    issues.push({
      id: 'empty-scenes',
      severity: 'blocker',
      message: 'No scenes planned yet — generate scenes first.',
    });
  }

  let prevStart = -1;
  input.scenes.forEach((sc, idx) => {
    const num = Number(sc.sceneNumber || idx + 1);
    const heading = String(sc.heading || '').trim();
    const support = String(sc.supportingText || '').trim();
    const hasVisual = Boolean(input.brollUrls[num] || sc.assetUrl || sc.brollUrl);
    const startSec = Number(sc.narrationSegment?.startSeconds ?? 0);

    // 1. Blank screen check
    if (!heading && !support && !hasVisual) {
      issues.push({
        id: `blank-${num}`,
        severity: 'blocker',
        sceneNumber: num,
        message: `Scene #${num} is blank (no heading, text, or visual).`,
        autoFixable: true,
      });
    }

    // 2. Clipped / overflowing text check
    if (heading.length > 72) {
      issues.push({
        id: `long-head-${num}`,
        severity: 'warning',
        sceneNumber: num,
        message: `Scene #${num} headline is ${heading.length} chars (may clip on mobile).`,
        autoFixable: true,
      });
    }
    if (support.length > 145) {
      issues.push({
        id: `long-sub-${num}`,
        severity: 'warning',
        sceneNumber: num,
        message: `Scene #${num} supporting text is ${support.length} chars (recommend <= 140).`,
        autoFixable: true,
      });
    }

    // 3. Wrong order / timestamp regression check
    if (startSec < prevStart) {
      issues.push({
        id: `order-${num}`,
        severity: 'warning',
        sceneNumber: num,
        message: `Scene #${num} timestamp (${startSec}s) is out of order.`,
        autoFixable: true,
      });
    }
    prevStart = startSec;
  });

  const blockers = issues.filter((i) => i.severity === 'blocker');
  const warnings = issues.filter((i) => i.severity === 'warning');
  return {
    passed: blockers.length === 0,
    blockers,
    warnings,
  };
}

export function autoFixFacelessScenes<
  T extends {
    sceneNumber?: number;
    heading?: string;
    supportingText?: string;
    narrationSegment?: { text?: string; startSeconds?: number; endSeconds?: number };
  },
>(scenes: T[]): T[] {
  return scenes.map((sc, idx) => {
    const rawHead = String(sc.heading || '').trim();
    const rawSub = String(sc.supportingText || '').trim();
    const fallbackHead = String(sc.narrationSegment?.text || `Scene ${idx + 1}`).split(/\s+/).slice(0, 5).join(' ');
    const fixedHead = !rawHead ? fallbackHead : rawHead.length > 72 ? `${rawHead.slice(0, 69).trim()}…` : rawHead;
    const fixedSub = rawSub.length > 145 ? `${rawSub.slice(0, 140).replace(/\s+\S*$/, '').trim()}…` : rawSub;
    return {
      ...sc,
      sceneNumber: idx + 1,
      heading: fixedHead,
      supportingText: fixedSub,
    };
  });
}

export function runWeddingPreflightCheck(input: {
  clips: Array<{ label: string; status: string; clipUrl: string }>;
  songUrl: string;
}): PreflightCheckResult {
  const issues: PreflightIssue[] = [];
  if (!input.songUrl || /^(blob|data):/i.test(input.songUrl)) {
    issues.push({
      id: 'missing-song',
      severity: 'blocker',
      message: 'Wedding song is not uploaded to cloud storage yet.',
    });
  }
  if (input.clips.length === 0) {
    issues.push({
      id: 'no-clips',
      severity: 'blocker',
      message: 'Add at least 1 raw wedding video clip.',
    });
  }
  const uploadingCount = input.clips.filter((c) => c.status === 'uploading').length;
  if (uploadingCount > 0) {
    issues.push({
      id: 'clips-uploading',
      severity: 'blocker',
      message: `${uploadingCount} clip(s) still uploading — wait for upload completion.`,
    });
  }
  const failedClips = input.clips.filter((c) => c.status === 'error');
  if (failedClips.length > 0) {
    issues.push({
      id: 'clips-error',
      severity: 'warning',
      message: `${failedClips.length} clip(s) failed to upload and will be skipped.`,
    });
  }

  return {
    passed: issues.every((i) => i.severity !== 'blocker'),
    blockers: issues.filter((i) => i.severity === 'blocker'),
    warnings: issues.filter((i) => i.severity === 'warning'),
  };
}

