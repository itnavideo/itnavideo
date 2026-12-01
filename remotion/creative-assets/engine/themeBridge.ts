import type { VideoVisualTheme } from '../../../services/design/visualDesignSystem';
import { resolveCreativeFontStack } from '../fonts/fontCatalog';
import type { AssetPaletteInput } from './types';

export interface ResolvedCreativeTokens {
  palette: AssetPaletteInput;
  headingFont: string;
  bodyFont: string;
}

/**
 * Broadcast typography & spacing floors for 1080p video (prevents web-card / PPT scaling drift).
 */
export const VIDEO_DESIGN_FLOORS = {
  minHeadingPx: 44,
  minCardTitlePx: 28,
  minBodyLabelPx: 18,
  videoCardPadding: '8px 12px',
  minWhitespacePct: 30,
  maxSimultaneousAnimations: 2,
} as const;

/**
 * Single Token Bridge: converts a 3-tier VideoVisualTheme into CREATIVE ASSETS runtime tokens.
 */
export function videoThemeToCreativeTokens(
  theme: VideoVisualTheme
): ResolvedCreativeTokens {
  return {
    palette: {
      isDark: theme.colors.mode === 'dark',
      primary: theme.colors.primary,
      accent: theme.colors.accent,
      bg: theme.colors.background,
      text: theme.colors.text,
      muted: theme.colors.textMuted,
    },
    headingFont: resolveCreativeFontStack(theme.typography.headingFont, 'display'),
    bodyFont: resolveCreativeFontStack(theme.typography.bodyFont, 'body'),
  };
}
