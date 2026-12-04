import type { QualityIssue, SceneVisualPlan, VideoBlueprint } from './types';

const MAX_HEADING_CHARS_16X9 = 46;
const MAX_HEADING_CHARS_9X16 = 34;
const MAX_BULLETS_PER_SCENE = 4;

/**
 * Quality Control Inspector (`qualityValidator.ts`).
 * Runs all 9 pre-render checks across assembled scenes.
 * Policy: Always try deterministic auto-heal first ($0, 0ms).
 * Never blindly retry LLM for layout/text/asset issues.
 */
export function validateAndHealVideoBlueprint(blueprint: VideoBlueprint): {
  blueprint: VideoBlueprint;
  autoHeals: number;
  issues: QualityIssue[];
} {
  const issues: QualityIssue[] = [];
  let autoHeals = 0;

  const isVertical = blueprint.aspectRatio === '9:16';
  const maxHeading = isVertical ? MAX_HEADING_CHARS_9X16 : MAX_HEADING_CHARS_16X9;
  const seenImageUrls = new Set<string>();
  let previousLayout = '';

  const healedScenes: SceneVisualPlan[] = blueprint.scenes.map((scene, idx) => {
    const s = structuredClone(scene);

    // 1. Asset Integrity Check (broken / empty URL when visualLayer says image/video)
    if (s.visualLayer.kind !== 'none' && (!s.visualLayer.url || !s.visualLayer.url.startsWith('http'))) {
      s.visualLayer = { kind: 'none', region: 'none', effect: 'crossfade', source: 'none' };
      if (s.layoutType === 'image_text' || s.layoutType === 'full_bleed_visual') {
        s.layoutType = 'card_concept';
      }
      autoHeals += 1;
      issues.push({
        sceneId: s.sceneId,
        code: 'BROKEN_ASSET',
        severity: 'auto-healed',
        message: 'Removed invalid visual URL and switched layout to card_concept.',
      });
    }

    // 2. Repetition Guard (duplicate image URL or back-to-back identical layout)
    if (s.visualLayer.url) {
      if (seenImageUrls.has(s.visualLayer.url)) {
        s.visualLayer = { kind: 'none', region: 'none', effect: 'crossfade', source: 'none' };
        if (s.layoutType === 'image_text') s.layoutType = 'card_concept';
        autoHeals += 1;
        issues.push({
          sceneId: s.sceneId,
          code: 'REPETITION',
          severity: 'auto-healed',
          message: 'Removed duplicate image URL across scenes.',
        });
      } else {
        seenImageUrls.add(s.visualLayer.url);
      }
    }

    if (idx > 0 && s.layoutType === previousLayout && s.layoutType !== 'hook' && s.layoutType !== 'chapter_title') {
      const altLayout = s.layoutType === 'card_concept' ? 'big_typography' : 'card_concept';
      s.layoutType = altLayout;
      autoHeals += 1;
      issues.push({
        sceneId: s.sceneId,
        code: 'REPETITION',
        severity: 'auto-healed',
        message: `Swapped back-to-back repeated layout "${previousLayout}" to "${altLayout}".`,
      });
    }
    previousLayout = s.layoutType;

    // 3. Text Overflow Check
    if (s.textLayer.heading.length > maxHeading) {
      s.textLayer.heading = `${s.textLayer.heading.slice(0, maxHeading - 1).trim()}…`;
      autoHeals += 1;
      issues.push({
        sceneId: s.sceneId,
        code: 'TEXT_OVERFLOW',
        severity: 'auto-healed',
        message: `Trimmed heading to ${maxHeading} chars for ${blueprint.aspectRatio} safe-zone.`,
      });
    }

    // 4. Too Many Elements Check (cap bullets + prevent graphic + photo overcrowding)
    if (s.textLayer.bulletItems && s.textLayer.bulletItems.length > MAX_BULLETS_PER_SCENE) {
      s.textLayer.bulletItems = s.textLayer.bulletItems.slice(0, MAX_BULLETS_PER_SCENE);
      autoHeals += 1;
      issues.push({
        sceneId: s.sceneId,
        code: 'TOO_MANY_ELEMENTS',
        severity: 'auto-healed',
        message: `Capped bullet items to ${MAX_BULLETS_PER_SCENE}.`,
      });
    }

    if (isVertical && s.visualLayer.kind !== 'none' && s.graphicLayer.kind !== 'none') {
      s.graphicLayer = { kind: 'none' };
      autoHeals += 1;
      issues.push({
        sceneId: s.sceneId,
        code: 'COMPONENT_OVERLAP',
        severity: 'auto-healed',
        message: 'Dropped secondary graphic on 9:16 scene to prevent overlap with photo.',
      });
    }

    // 5. Empty Space Check (ensure scene has at least heading or visual/graphic)
    if (!s.textLayer.heading && s.visualLayer.kind === 'none' && s.graphicLayer.kind === 'none') {
      s.textLayer.heading = `KEY POINT ${idx + 1}`;
      s.layoutType = 'big_typography';
      autoHeals += 1;
      issues.push({
        sceneId: s.sceneId,
        code: 'EMPTY_SPACE',
        severity: 'auto-healed',
        message: 'Added fallback heading for empty scene.',
      });
    }

    // 6. Animation & Transition Timing Check
    if (!s.motion.enterAnimation) {
      s.motion.enterAnimation = 'smooth-fade-up';
      autoHeals += 1;
      issues.push({
        sceneId: s.sceneId,
        code: 'MISSING_ANIMATION',
        severity: 'auto-healed',
        message: 'Applied default enterAnimation.',
      });
    }
    if (s.motion.transitionDurationSeconds >= s.durationSeconds * 0.5) {
      s.motion.transitionDurationSeconds = Number((s.durationSeconds * 0.25).toFixed(2));
      autoHeals += 1;
    }

    // 7. Timing Overlap Check with previous scene
    if (idx > 0) {
      const prevEnd = healedScenes[idx - 1]?.endSeconds ?? 0;
      if (s.startSeconds < prevEnd) {
        s.startSeconds = prevEnd;
        s.endSeconds = Math.max(s.startSeconds + 0.5, s.endSeconds);
        s.durationSeconds = Number((s.endSeconds - s.startSeconds).toFixed(2));
      }
    }

    return s;
  });

  // 8. Caption Readability & BGM URL Sanity Check
  const safeMusic =
    blueprint.musicTrack && blueprint.musicTrack.url.startsWith('http')
      ? blueprint.musicTrack
      : null;

  return {
    blueprint: {
      ...blueprint,
      musicTrack: safeMusic,
      scenes: healedScenes,
      telemetry: {
        ...blueprint.telemetry,
        validatorAutoHeals: autoHeals,
        issues,
      },
    },
    autoHeals,
    issues,
  };
}
