import type { StudioProfile, StudioType } from './types';

/**
 * Studio Profile Registry.
 * Enforces strict separation between video types (dimensions, renderer, themes, rules).
 * Only studios with `autonomousTeamEnabled: true` route through an independent AI team.
 */
export const STUDIO_PROFILES: Record<StudioType, StudioProfile> = {
  facelessVideo: {
    studioType: 'facelessVideo',
    displayName: 'Faceless Video (16:9)',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    maxDurationSec: 300,
    rendererTarget: 'gcp-cloud-run',
    autonomousTeamEnabled: true,
    requiresBrandWatermarkOnFree: true,
    allowedBackgroundThemes: ['studio-white', 'obsidian-dark', 'slate-editorial', 'warm-paper', 'midnight-indigo'],
    allowedVisualThemes: ['modern-saas', 'editorial-clean', 'cinematic-slate', 'tech-blueprint'],
  },
  facelessShorts: {
    studioType: 'facelessShorts',
    displayName: 'Faceless Shorts (9:16)',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    maxDurationSec: 90,
    rendererTarget: 'aws-lambda',
    autonomousTeamEnabled: false, // Phase 2
    requiresBrandWatermarkOnFree: true,
    allowedBackgroundThemes: ['solid-white', 'obsidian-dark'],
    allowedVisualThemes: ['modern-saas', 'high-retention-shorts'],
  },
  whiteboardVideo: {
    studioType: 'whiteboardVideo',
    displayName: 'Whiteboard Video (9:16)',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    maxDurationSec: 90,
    rendererTarget: 'aws-lambda',
    autonomousTeamEnabled: false, // Phase 2
    requiresBrandWatermarkOnFree: true,
    allowedBackgroundThemes: ['whiteboard-classic', 'grid-paper'],
    allowedVisualThemes: ['hand-drawn-2d'],
  },
  bookSummary: {
    studioType: 'bookSummary',
    displayName: 'Book Summary (16:9)',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    maxDurationSec: 300,
    rendererTarget: 'gcp-cloud-run',
    autonomousTeamEnabled: false,
    requiresBrandWatermarkOnFree: true,
    allowedBackgroundThemes: ['warm-paper', 'studio-white'],
    allowedVisualThemes: ['editorial-clean'],
  },
  compare: {
    studioType: 'compare',
    displayName: 'Compare Explainer (9:16)',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    maxDurationSec: 90,
    rendererTarget: 'aws-lambda',
    autonomousTeamEnabled: false,
    requiresBrandWatermarkOnFree: true,
    allowedBackgroundThemes: ['obsidian-dark', 'studio-white'],
    allowedVisualThemes: ['versus-bold'],
  },
  aiVideoGenerator: {
    studioType: 'aiVideoGenerator',
    displayName: 'AI Video Generator (16:9)',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    maxDurationSec: 300,
    rendererTarget: 'gcp-cloud-run',
    autonomousTeamEnabled: false,
    requiresBrandWatermarkOnFree: true,
    allowedBackgroundThemes: ['obsidian-dark'],
    allowedVisualThemes: ['cinematic-slate'],
  },
  autoCaption: {
    studioType: 'autoCaption',
    displayName: 'Auto Caption Reel (9:16)',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    maxDurationSec: 90,
    rendererTarget: 'aws-lambda',
    autonomousTeamEnabled: false,
    requiresBrandWatermarkOnFree: true,
    allowedBackgroundThemes: ['transparent'],
    allowedVisualThemes: ['karaoke-captions'],
  },
  imageToVideoAi: {
    studioType: 'imageToVideoAi',
    displayName: 'Image to Video AI (16:9)',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    maxDurationSec: 300,
    rendererTarget: 'gcp-cloud-run',
    autonomousTeamEnabled: false,
    requiresBrandWatermarkOnFree: true,
    allowedBackgroundThemes: ['obsidian-dark', 'studio-white'],
    allowedVisualThemes: ['cinematic-slate'],
  },
};

export function getStudioProfile(studioType: StudioType): StudioProfile {
  return STUDIO_PROFILES[studioType];
}

