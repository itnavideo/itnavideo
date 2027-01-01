import { getStudioProfile } from './studioProfiles';
import type { StudioType } from './types';

export interface TeamRouteDecision {
  studioType: StudioType;
  autonomousTeamEnabled: boolean;
  rendererTarget: 'gcp-cloud-run' | 'aws-lambda';
  reason: string;
}

/**
 * Decentralized AI Team Router.
 * Routes a video generation request to the dedicated specialist team for its StudioType.
 * Never makes creative decisions itself.
 */
export function routeToStudioTeam(studioType: StudioType): TeamRouteDecision {
  const profile = getStudioProfile(studioType);
  return {
    studioType: profile.studioType,
    autonomousTeamEnabled: profile.autonomousTeamEnabled,
    rendererTarget: profile.rendererTarget,
    reason: profile.autonomousTeamEnabled
      ? `Routed to independent ${profile.displayName} AI Team.`
      : `${profile.displayName} uses its existing studio pipeline (autonomous team scheduled for Phase 2).`,
  };
}

