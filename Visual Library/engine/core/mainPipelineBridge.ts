import type {
  MainPipelineAspectRatio,
  MainPipelineAudioConfig,
  MainPipelineCaptionConfig,
  MainPipelineVisualStyleConfig,
} from '@/lib/main-pipeline';
import { resolveCreativeFontStack } from '../fonts/fontCatalog';
import type { AssetPaletteInput } from './types';
import { VIDEO_DESIGN_FLOORS } from './themeBridge';

export interface MainPipelineVisualContext {
  aspectRatio: '16:9' | '9:16';
  canvasSize: { width: number; height: number };
  palette: Required<AssetPaletteInput>;
  headingFont: string;
  bodyFont: string;
  accentFont: string;
  backgroundTheme: string;
  customBgUrl: string;
  visualTheme: string;
  assetSourceMode: 'library' | 'upload' | 'mix';
  captions: MainPipelineCaptionConfig;
  designFloors: typeof VIDEO_DESIGN_FLOORS;
}

const THEME_PALETTES: Record<string, Required<AssetPaletteInput>> = {
  'solid-white': {
    isDark: false,
    primary: '#0F172A',
    accent: '#EA580C',
    bg: '#FFFFFF',
    text: '#0F172A',
    muted: '#64748B',
  },
  'warm-cream': {
    isDark: false,
    primary: '#1C1917',
    accent: '#D97706',
    bg: '#FFFBEB',
    text: '#1C1917',
    muted: '#78716C',
  },
  'dark-studio': {
    isDark: true,
    primary: '#F8FAFC',
    accent: '#38BDF8',
    bg: '#09090B',
    text: '#F8FAFC',
    muted: '#94A3B8',
  },
  'midnight-navy': {
    isDark: true,
    primary: '#F8FAFC',
    accent: '#F97316',
    bg: '#070B14',
    text: '#F8FAFC',
    muted: '#94A3B8',
  },
};

/**
 * Bridges Main Pipeline's shared `visualStyle` and `captions` config into
 * Visual Library runtime tokens, canvas dimensions, and font stacks.
 */
export function resolveVisualTokensFromMainPipeline(params: {
  aspectRatio: MainPipelineAspectRatio;
  visualStyle: MainPipelineVisualStyleConfig;
  captions: MainPipelineCaptionConfig;
  audio?: MainPipelineAudioConfig;
}): MainPipelineVisualContext {
  const normalizedAspect: '16:9' | '9:16' = params.aspectRatio === '9:16' ? '9:16' : '16:9';
  const canvasSize =
    normalizedAspect === '9:16'
      ? { width: 1080, height: 1920 }
      : { width: 1920, height: 1080 };

  const palette = THEME_PALETTES[params.visualStyle.backgroundTheme] || THEME_PALETTES['solid-white'];

  return {
    aspectRatio: normalizedAspect,
    canvasSize,
    palette,
    headingFont: resolveCreativeFontStack(params.visualStyle.fontFamily, 'display'),
    bodyFont: resolveCreativeFontStack(params.visualStyle.fontFamily, 'body'),
    accentFont: resolveCreativeFontStack(params.visualStyle.accentFont, 'display'),
    backgroundTheme: params.visualStyle.backgroundTheme,
    customBgUrl: params.visualStyle.customBgUrl,
    visualTheme: params.visualStyle.visualTheme,
    assetSourceMode: params.visualStyle.assetSourceMode,
    captions: params.captions,
    designFloors: VIDEO_DESIGN_FLOORS,
  };
}
