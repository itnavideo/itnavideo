import { getVideoTypeProfile, VIDEO_TYPE_PROFILES } from './profiles/registry';
import { runFacelessPlannerAdapter } from './pipeline/facelessAdapter';
import type { VideoPlanRequest, VideoPlanResult } from './types';

export { getVideoTypeProfile, VIDEO_TYPE_PROFILES };
export type { VideoPlanRequest, VideoPlanResult, VideoTypeId, VideoTypeProfile } from './types';

/**
 * Central Video Planner Orchestrator.
 * Routes any of the 15 active video types through its VideoTypeProfile and
 * appropriate planner adapter without duplicating transcription/alignment logic.
 */
export async function planVideo(request: VideoPlanRequest): Promise<VideoPlanResult> {
  const profile = getVideoTypeProfile(request.videoType);

  switch (profile.id) {
    case 'facelessVideo':
    case 'facelessShorts':
      return runFacelessPlannerAdapter(request, profile);
    default:
      return {
        ok: false,
        videoType: profile.id,
        aspectRatio: profile.aspectRatio,
        renderTarget: profile.renderTarget,
        compositionId: profile.compositionId,
        statusCode: 501,
        error: `VideoType '${profile.id}' uses its dedicated studio route and is scheduled for incremental adapter migration.`,
      };
  }
}

