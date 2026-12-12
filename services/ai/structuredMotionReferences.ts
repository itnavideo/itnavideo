/**
 * Structured Motion References
 *
 * Drives complex mechanical or conceptual motion with deterministic
 * structured motion rigs (keyframe anchors, stagger curves, and layout bindings)
 * rather than relying on ambiguous text prompts alone.
 */

export type StructuredMotionRigId =
  | "mechanical_gear_chain"
  | "conceptual_flywheel"
  | "balance_scale_versus"
  | "funnel_pipeline_flow";

export interface StructuredMotionRig {
  id: StructuredMotionRigId;
  label: string;
  description: string;
  targetLayouts: string[];
  easingCurve: "easeOutExpo" | "easeInOutQuart" | "overshootOut";
  staggerFrames: number;
  keyframeAnchors: Array<{ pct: number; action: string }>;
}

export const STRUCTURED_MOTION_REFERENCES: Record<StructuredMotionRigId, StructuredMotionRig> = {
  mechanical_gear_chain: {
    id: "mechanical_gear_chain",
    label: "Mechanical Gear Chain",
    description: "Sequential interlocking step reveals for technical, engineering, or system breakdowns.",
    targetLayouts: ["horizontal_process", "workflow", "checklist"],
    easingCurve: "easeInOutQuart",
    staggerFrames: 7,
    keyframeAnchors: [
      { pct: 0, action: "anchor-frame-in" },
      { pct: 0.25, action: "gear-step-1-engage" },
      { pct: 0.55, action: "gear-step-2-transfer" },
      { pct: 0.85, action: "output-lock-settle" },
    ],
  },
  conceptual_flywheel: {
    id: "conceptual_flywheel",
    label: "Conceptual Flywheel",
    description: "Compounding momentum ramp for growth loops, metrics, and habit/system flywheels.",
    targetLayouts: ["stat_card", "data_visualization", "data_dashboard"],
    easingCurve: "easeOutExpo",
    staggerFrames: 5,
    keyframeAnchors: [
      { pct: 0, action: "core-hub-appear" },
      { pct: 0.35, action: "metric-accelerate" },
      { pct: 0.75, action: "flywheel-peak-emphasis" },
      { pct: 1, action: "hold-clear-frame" },
    ],
  },
  balance_scale_versus: {
    id: "balance_scale_versus",
    label: "Balance Scale Comparison",
    description: "Opposing symmetrical entry for A vs B, before/after, and risk/reward comparisons.",
    targetLayouts: ["comparison", "vs_battle", "before_after_transformation"],
    easingCurve: "overshootOut",
    staggerFrames: 4,
    keyframeAnchors: [
      { pct: 0, action: "fulcrum-center-set" },
      { pct: 0.3, action: "left-pan-enter" },
      { pct: 0.5, action: "right-pan-counterweight" },
      { pct: 0.85, action: "verdict-settle" },
    ],
  },
  funnel_pipeline_flow: {
    id: "funnel_pipeline_flow",
    label: "Pipeline Flow",
    description: "Directional left-to-right flow for funnels, architectures, and conversion stages.",
    targetLayouts: ["workflow", "horizontal_process", "card_concept"],
    easingCurve: "easeOutExpo",
    staggerFrames: 6,
    keyframeAnchors: [
      { pct: 0, action: "input-stage-open" },
      { pct: 0.4, action: "filter-stage-compress" },
      { pct: 0.8, action: "final-output-emit" },
    ],
  },
};

export function matchStructuredMotionReference(
  text: string,
  layoutType: string
): StructuredMotionRig | undefined {
  const lower = (text || "").toLowerCase();
  const layout = (layoutType || "").toLowerCase();

  if (
    layout === "comparison" ||
    layout === "vs_battle" ||
    layout === "before_after_transformation" ||
    /\b(vs|versus|compare|comparison|tradeoff|before|after)\b/.test(lower)
  ) {
    return STRUCTURED_MOTION_REFERENCES.balance_scale_versus;
  }

  if (
    /\b(gear|engine|mechanic|mechanical|system|circuit|architecture|interlock|hardware)\b/.test(lower)
  ) {
    return STRUCTURED_MOTION_REFERENCES.mechanical_gear_chain;
  }

  if (
    layout === "stat_card" ||
    layout === "data_visualization" ||
    layout === "data_dashboard" ||
    /\b(flywheel|compound|compounding|loop|cycle|momentum|growth)\b/.test(lower)
  ) {
    return STRUCTURED_MOTION_REFERENCES.conceptual_flywheel;
  }

  if (
    layout === "horizontal_process" ||
    layout === "workflow" ||
    /\b(pipeline|funnel|workflow|step by step|process|stages)\b/.test(lower)
  ) {
    return STRUCTURED_MOTION_REFERENCES.funnel_pipeline_flow;
  }

  return undefined;
}

