export type HtmlAnimationPreset =
  | 'fade'
  | 'slide'
  | 'scale'
  | 'bounce'
  | 'reveal'
  | 'rotate'
  | 'pulse'
  | 'morph'
  | 'float'
  | 'spin'
  | 'glow';

export type HtmlVisualVariant = 'solid' | 'outline' | 'gradient' | 'neon' | 'glass';

export interface HtmlComponentPalette {
  isDark?: boolean;
  bg?: string;
  textPrimary?: string;
  textSecondary?: string;
  accent?: string;
  cardBg?: string;
  cardBorder?: string;
}

export type HtmlSceneType =
  | 'hook'
  | 'explanation'
  | 'statistic'
  | 'comparison'
  | 'story'
  | 'timeline'
  | 'process'
  | 'cta'
  | 'highlight';

export const ALL_HTML_ANIMATION_PRESETS: HtmlAnimationPreset[] = [
  'fade',
  'slide',
  'scale',
  'bounce',
  'reveal',
  'rotate',
  'pulse',
  'morph',
  'float',
  'spin',
  'glow',
];

export interface HtmlComponentBaseProps {
  palette?: HtmlComponentPalette;
  sceneFrame?: number;
  fps?: number;
  className?: string;
  animationPreset?: HtmlAnimationPreset;
  animationSpeed?: number;
  variant?: HtmlVisualVariant;
  accentColor?: string;
  scale?: number;
  transparentBg?: boolean;
  entranceDelayFrames?: number;
  progressiveBeats?: string[];
}

export function resolveHtmlTheme(
  palette?: HtmlComponentPalette,
  accentOverride?: string,
  transparentBg?: boolean
) {
  const isDark = palette?.isDark ?? true;
  return {
    isDark,
    transparentBg: Boolean(transparentBg),
    accent: accentOverride || palette?.accent || '#EA580C',
    textPrimary: palette?.textPrimary || (isDark ? '#F8FAFC' : '#0F172A'),
    textSecondary: palette?.textSecondary || (isDark ? '#94A3B8' : '#475569'),
    surface: transparentBg
      ? 'transparent'
      : palette?.cardBg || (isDark ? 'rgba(15, 23, 42, 0.92)' : '#FFFFFF'),
    surfaceAlt: transparentBg
      ? isDark
        ? 'rgba(15, 23, 42, 0.42)'
        : 'rgba(255, 255, 255, 0.65)'
      : isDark
      ? 'rgba(30, 41, 59, 0.72)'
      : '#F8FAFC',
    border: palette?.cardBorder || (isDark ? 'rgba(148, 163, 184, 0.18)' : '#E2E8F0'),
  };
}
