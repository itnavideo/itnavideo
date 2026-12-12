/**
 * Cinematography, Rule-of-Thirds & Storytelling Shot Planner
 *
 * Assigns deliberate shot types, Rule-of-Thirds focal anchors, camera movements,
 * and narrative story beats per scene so cuts alternate scale naturally
 * (Wide -> Medium -> Close-Up) and graphics sit on balanced focal intersections.
 */

export type ShotType =
  | "establishing_wide"
  | "medium_editorial"
  | "close_up_emphasis"
  | "detail_macro";

export type CameraMovementType =
  | "slow_push_in"
  | "subtle_pan_left"
  | "subtle_pan_right"
  | "punch_in_hold"
  | "static_lock";

export type StorytellingBeat =
  | "hook_setup"
  | "rising_context"
  | "climax_proof"
  | "resolution_takeaway";

export interface SceneCinematographyPlan {
  shotType: ShotType;
  /** Rule-of-Thirds focal intersection (33.3% / 50% / 66.7%) */
  focalPoint: { xPct: number; yPct: number };
  cameraMovement: CameraMovementType;
  storytellingBeat: StorytellingBeat;
  recommendedCutType: "match-cut" | "action-cut" | "jump-cut" | "crossfade" | "cut";
}

export function planSceneCinematography(
  scene: {
    sceneType?: string;
    layoutType?: string;
    composition?: { canvasLayout?: string };
  },
  index: number,
  totalScenes: number
): SceneCinematographyPlan {
  const isFirst = index === 0;
  const isLast = totalScenes > 1 && index === totalScenes - 1;
  const layout = String(scene.layoutType || "").toLowerCase();
  const canvasLayout = String(scene.composition?.canvasLayout || "").toLowerCase();

  // 1. Storytelling Beat
  const storytellingBeat: StorytellingBeat = isFirst || scene.sceneType === "hook"
    ? "hook_setup"
    : isLast
      ? "resolution_takeaway"
      : layout === "stat_card" || layout === "comparison" || layout === "vs_battle"
        ? "climax_proof"
        : "rising_context";

  // 2. Shot Type (alternate shot scale across consecutive scenes)
  let shotType: ShotType = "medium_editorial";
  if (isFirst) {
    shotType = "establishing_wide";
  } else if (layout === "stat_card" || layout === "quote") {
    shotType = "close_up_emphasis";
  } else if (
    layout === "data_visualization" ||
    layout === "data_dashboard" ||
    layout === "horizontal_process" ||
    layout === "workflow" ||
    layout === "comparison"
  ) {
    shotType = "detail_macro";
  } else {
    shotType = index % 3 === 2 ? "close_up_emphasis" : "medium_editorial";
  }

  // 3. Rule-of-Thirds Focal Point aligned with split/hero placement
  const xPct = canvasLayout === "split_screen_left_media"
    ? 33.3
    : canvasLayout === "split_screen_right_media"
      ? 66.7
      : 50;
  const yPct = shotType === "establishing_wide" ? 33.3 : 38.2; // Upper third / golden-ratio eye line

  // 4. Camera Movement calibrated to shot type (static lock for dense data/charts)
  let cameraMovement: CameraMovementType = "slow_push_in";
  if (shotType === "detail_macro") {
    cameraMovement = "static_lock";
  } else if (shotType === "close_up_emphasis") {
    cameraMovement = "punch_in_hold";
  } else if (shotType === "medium_editorial") {
    cameraMovement = index % 2 === 0 ? "subtle_pan_right" : "subtle_pan_left";
  }

  const recommendedCutType: SceneCinematographyPlan["recommendedCutType"] =
    storytellingBeat === "climax_proof"
      ? "jump-cut"
      : shotType === "detail_macro"
        ? "match-cut"
        : cameraMovement !== "static_lock" && storytellingBeat === "rising_context"
          ? "action-cut"
          : "crossfade";

  return {
    shotType,
    focalPoint: { xPct, yPct },
    cameraMovement,
    storytellingBeat,
    recommendedCutType,
  };
}

