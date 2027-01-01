/**
 * Shared types for Itnavideo's Unified Autonomous AI Workforce.
 * Supports decentralized, studio-specific product teams and future internal ops teams.
 * Internal AI provider names are strictly excluded from all user-facing structures.
 */

export type WorkforceScope = 'product' | 'internal';

export type StudioType =
  | 'facelessVideo'
  | 'facelessShorts'
  | 'whiteboardVideo'
  | 'bookSummary'
  | 'compare'
  | 'aiVideoGenerator'
  | 'autoCaption'
  | 'imageToVideoAi';

export type AgentRole =
  | 'creative_director'
  | 'storytelling_director'
  | 'scene_director'
  | 'visual_research_director'
  | 'motion_design_director'
  | 'video_production_agent'
  | 'render_inspector'
  | 'quality_improvement_agent';

export type WorkforceRunStatus =
  | 'planning'
  | 'producing'
  | 'inspecting'
  | 'improving'
  | 'approved'
  | 'completed_with_warnings'
  | 'failed';

export interface StudioProfile {
  studioType: StudioType;
  displayName: string;
  aspectRatio: '16:9' | '9:16';
  width: number;
  height: number;
  maxDurationSec: number;
  rendererTarget: 'gcp-cloud-run' | 'aws-lambda';
  autonomousTeamEnabled: boolean;
  requiresBrandWatermarkOnFree: boolean;
  allowedBackgroundThemes: string[];
  allowedVisualThemes: string[];
}

export interface CreativeBrief {
  topicSummary: string;
  targetAudience: string;
  narrativeTone: 'authoritative' | 'cinematic' | 'documentary' | 'energetic' | 'analytical' | 'storytelling';
  visualDirection: string;
  colorMood: 'editorial-dark' | 'clean-studio' | 'warm-documentary' | 'high-contrast-tech' | 'modern-saas';
  recommendedBackgroundTheme: string;
  recommendedVisualTheme: string;
  typographyPairing: {
    headingFont: string;
    bodyFont: string;
    accentFont: string;
  };
  pacingStrategy: 'fast-hook-steady-body' | 'building-tension' | 'rapid-explainer' | 'calm-deep-dive';
  cameraGrammar: string[];
  visualMotifs: string[];
  avoidPatterns: string[];
}

export interface RunScratchpad {
  runId: string;
  usedLayouts: string[];
  usedAssetUrls: string[];
  usedTransitions: string[];
  usedComponentIds: string[];
  notes: string[];
}

export interface AudioInspectionMetrics {
  hasAudioStream: boolean;
  integratedLufs: number | null;
  truePeakDbtp: number | null;
  durationSec: number | null;
  silenceIssues: string[];
}

export interface SceneDefect {
  sceneNumber: number;
  severity: 'critical' | 'major' | 'minor';
  category:
    | 'clipped_text'
    | 'blank_or_black_frame'
    | 'visual_mismatch'
    | 'repetitive_layout'
    | 'low_contrast'
    | 'audio_sync'
    | 'weak_motion';
  description: string;
  suggestedFix: string;
}

export interface QualityInspectionResult {
  checked: boolean;
  passed: boolean;
  overallScore: number;
  hasVideoStream: boolean;
  audioMetrics: AudioInspectionMetrics;
  sampledTimestampsSec: number[];
  defects: SceneDefect[];
  summary: string;
}

export interface ScenePatchAction {
  sceneNumber: number;
  action: 'swap_layout' | 'shorten_copy' | 'replace_asset' | 'upgrade_transition' | 'adjust_contrast';
  reason: string;
  updatedFields: Record<string, unknown>;
}

export interface AgentTaskReport {
  agentRole: AgentRole;
  status: 'completed' | 'failed' | 'skipped';
  summary: string;
  durationMs: number;
  artifact?: Record<string, unknown>;
}

export interface WorkforcePlanSummary {
  runId: string;
  studioType: StudioType;
  creativeBrief: CreativeBrief;
  diversityScore: number;
  agentReports: AgentTaskReport[];
}

