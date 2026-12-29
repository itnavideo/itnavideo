import { z } from "zod";

export const SCENE_PLAN_CONTRACT_VERSION = "1.0.0" as const;

export const ScenePlanItemSchema = z
  .object({
    startSeconds: z.number().finite().min(0),
    endSeconds: z.number().finite().positive(),
    text: z.string().optional(),
    narration: z.string().optional(),
    headline: z.string().optional(),
    visualType: z.string().optional(),
    assignedAssetId: z.string().nullable().optional(),
    brollQuery: z.string().optional(),
  })
  .passthrough()
  .refine((scene) => scene.endSeconds > scene.startSeconds, {
    message: "Scene endSeconds must be strictly greater than startSeconds",
  });

export const FacelessSceneBlueprintSchema = z.object({
  contractVersion: z.literal(SCENE_PLAN_CONTRACT_VERSION),
  durationSeconds: z.number().finite().positive(),
  scenes: z.array(ScenePlanItemSchema).min(1),
});

export type ValidatedScenePlanItem = z.infer<typeof ScenePlanItemSchema>;

export interface SceneContractValidationResult<T extends Record<string, any>> {
  ok: boolean;
  contractVersion: typeof SCENE_PLAN_CONTRACT_VERSION;
  scenes: T[];
  continuityIssuesFixed: number;
  errors: string[];
}

/**
 * Validates AI-generated scene blueprints against the versioned Zod contract
 * and enforces strict timeline continuity (zero time gaps or overlaps between scenes).
 */
export function validateAndEnforceSceneContract<T extends Record<string, any>>(
  rawScenes: T[],
  totalDurationSeconds: number
): SceneContractValidationResult<T> {
  if (!Array.isArray(rawScenes) || rawScenes.length === 0) {
    return {
      ok: false,
      contractVersion: SCENE_PLAN_CONTRACT_VERSION,
      scenes: [],
      continuityIssuesFixed: 0,
      errors: ["Scene blueprint must contain at least one scene."],
    };
  }

  let continuityIssuesFixed = 0;

  // Sort by startSeconds (preferring narrationSegment.startSeconds) to guarantee chronological order
  const sorted = [...rawScenes]
    .map((sc) => {
      const rawStart = sc.narrationSegment?.startSeconds ?? sc.startSeconds;
      const rawEnd = sc.narrationSegment?.endSeconds ?? sc.endSeconds;
      const startSeconds = Number.isFinite(Number(rawStart)) ? Math.max(0, Number(rawStart)) : 0;
      const endSeconds = Number.isFinite(Number(rawEnd)) ? Number(rawEnd) : startSeconds + Math.max(2, Number(sc.duration || 5));
      return {
        ...sc,
        startSeconds,
        endSeconds,
      };
    })
    .sort((a, b) => a.startSeconds - b.startSeconds);

  const normalized: T[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const current = { ...sorted[i] };

    if (i === 0) {
      if (Math.abs(current.startSeconds - 0) > 0.01) {
        current.startSeconds = 0;
        continuityIssuesFixed++;
      }
    } else {
      const prevEnd = normalized[i - 1].endSeconds;
      if (Math.abs(current.startSeconds - prevEnd) > 0.005) {
        current.startSeconds = prevEnd;
        continuityIssuesFixed++;
      }
    }

    if (current.endSeconds <= current.startSeconds) {
      current.endSeconds = Number((current.startSeconds + 1.5).toFixed(3));
      continuityIssuesFixed++;
    } else {
      current.startSeconds = Number(current.startSeconds.toFixed(3));
      current.endSeconds = Number(current.endSeconds.toFixed(3));
    }

    normalized.push(current as T);
  }

  // Snap final scene end to totalDurationSeconds if provided and valid
  if (Number.isFinite(totalDurationSeconds) && totalDurationSeconds > 0 && normalized.length > 0) {
    const last = normalized[normalized.length - 1];
    if (Math.abs(last.endSeconds - totalDurationSeconds) > 0.05) {
      (last as any).endSeconds = Number(Math.max(last.startSeconds + 0.5, totalDurationSeconds).toFixed(3));
      continuityIssuesFixed++;
    }
  }

  const parsed = FacelessSceneBlueprintSchema.safeParse({
    contractVersion: SCENE_PLAN_CONTRACT_VERSION,
    durationSeconds: Math.max(1, Number(totalDurationSeconds) || normalized[normalized.length - 1]?.endSeconds || 1),
    scenes: normalized,
  });

  if (!parsed.success) {
    return {
      ok: false,
      contractVersion: SCENE_PLAN_CONTRACT_VERSION,
      scenes: normalized,
      continuityIssuesFixed,
      errors: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    };
  }

  return {
    ok: true,
    contractVersion: SCENE_PLAN_CONTRACT_VERSION,
    scenes: normalized,
    continuityIssuesFixed,
    errors: [],
  };
}
