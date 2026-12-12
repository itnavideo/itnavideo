/**
 * Timeline Color Labels
 *
 * Color-codes storyboard scenes, motion comps, B-roll/camera angles,
 * SFX cues, and music tracks using the Studio 6-color semantic palette
 * so creators can scan and locate elements quickly.
 */

export type TimelineTrackColorKey =
  | "motion-comp"
  | "broll-angle"
  | "text-beat"
  | "sfx-cue"
  | "music-bed";

export interface TimelineColorSpec {
  key: TimelineTrackColorKey;
  label: string;
  dotClass: string;
  barClass: string;
  leftBorderClass: string;
  badgeClass: string;
}

export const TIMELINE_COLOR_SPECS: Record<TimelineTrackColorKey, TimelineColorSpec> = {
  "motion-comp": {
    key: "motion-comp",
    label: "Motion Comp",
    dotClass: "bg-violet-600",
    barClass: "bg-violet-500/85 hover:bg-violet-600",
    leftBorderClass: "border-l-4 border-l-violet-600",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  "broll-angle": {
    key: "broll-angle",
    label: "B-Roll / Angle",
    dotClass: "bg-sky-600",
    barClass: "bg-sky-500/85 hover:bg-sky-600",
    leftBorderClass: "border-l-4 border-l-sky-600",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  "text-beat": {
    key: "text-beat",
    label: "Text / Quote",
    dotClass: "bg-amber-600",
    barClass: "bg-amber-500/85 hover:bg-amber-600",
    leftBorderClass: "border-l-4 border-l-amber-600",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  "sfx-cue": {
    key: "sfx-cue",
    label: "SFX Cue",
    dotClass: "bg-orange-600",
    barClass: "bg-orange-500 hover:bg-orange-600",
    leftBorderClass: "border-l-4 border-l-orange-600",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
  },
  "music-bed": {
    key: "music-bed",
    label: "Music Bed",
    dotClass: "bg-emerald-600",
    barClass: "bg-emerald-500/80",
    leftBorderClass: "border-l-4 border-l-emerald-600",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export const TIMELINE_COLOR_LEGEND: TimelineColorSpec[] = [
  TIMELINE_COLOR_SPECS["motion-comp"],
  TIMELINE_COLOR_SPECS["broll-angle"],
  TIMELINE_COLOR_SPECS["text-beat"],
  TIMELINE_COLOR_SPECS["sfx-cue"],
  TIMELINE_COLOR_SPECS["music-bed"],
];

const MOTION_COMP_LAYOUTS = new Set([
  "stat_highlight",
  "stat_hero",
  "chart_bar",
  "chart_line",
  "comparison_split",
  "versus_split",
  "process_steps",
  "timeline_steps",
  "animated_diagram",
  "motion_comp",
]);

export function classifySceneColorLabel(
  scene: {
    colorLabel?: string;
    layoutType?: string;
    chartData?: unknown;
    comparison?: unknown;
  },
  hasVisualAsset: boolean
): "motion-comp" | "broll-angle" | "text-beat" {
  if (
    scene?.colorLabel === "motion-comp" ||
    scene?.colorLabel === "broll-angle" ||
    scene?.colorLabel === "text-beat"
  ) {
    return scene.colorLabel;
  }

  const layout = String(scene?.layoutType || "").toLowerCase();
  if (scene?.chartData || scene?.comparison || MOTION_COMP_LAYOUTS.has(layout)) {
    return "motion-comp";
  }

  if (
    hasVisualAsset ||
    layout.includes("broll") ||
    layout.includes("image") ||
    layout.includes("split") ||
    layout.includes("full_bleed")
  ) {
    return "broll-angle";
  }

  return "text-beat";
}

