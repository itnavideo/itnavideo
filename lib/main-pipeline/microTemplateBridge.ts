import {
  resolveApprovedMicroTemplateForBeat,
  resolveVisualTokensFromMainPipeline,
  type MainPipelineVisualContext,
  type MicroTemplateDefinition,
  type MicroTemplateId,
  type MicroTemplateRenderProps,
} from '@/video-components/visualLibraryIndex';
import type { MainPipelineCreativeConfig } from './creativeConfig';
import type { MainPipelineAspectRatio } from './types';

export interface MainPipelineMicroTemplateBeatInput {
  aspectRatio: MainPipelineAspectRatio;
  creativeConfig: Pick<MainPipelineCreativeConfig, 'visualStyle' | 'captions'>;
  text: string;
  layoutType?: string;
  timeSeconds: number;
  durationSeconds?: number;
  sublabel?: string;
  alphaIconUrl?: string;
  tileCount?: number;
  tileIconUrls?: string[];
  items?: string[];
  itemTimestampsSec?: number[];
  wordTimestamps?: Array<{ word: string; start: number; end: number }>;
  beatStartSec?: number;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  scale?: number;
  stepNumber?: number;
  totalSteps?: number;
  previousTemplateId?: MicroTemplateId;
  beatIndex?: number;
}

export interface MainPipelineMicroTemplateBeatResult {
  template: MicroTemplateDefinition;
  visualContext: MainPipelineVisualContext;
  renderProps: MicroTemplateRenderProps;
}

/**
 * End-to-end bridge connecting Main Pipeline's shared creative config
 * (`visualStyle`, `captions`, `aspectRatio`) to Visual Library's approved Micro-Templates.
 */
export function buildMainPipelineMicroTemplateBeat(
  input: MainPipelineMicroTemplateBeatInput
): MainPipelineMicroTemplateBeatResult {
  const aspectRatio: '16:9' | '9:16' = input.aspectRatio === '9:16' ? '9:16' : '16:9';
  const visualContext = resolveVisualTokensFromMainPipeline({
    aspectRatio,
    visualStyle: input.creativeConfig.visualStyle,
    captions: input.creativeConfig.captions,
  });
  const template = resolveApprovedMicroTemplateForBeat({
    text: input.text,
    layoutType: input.layoutType,
    previousTemplateId: input.previousTemplateId,
    beatIndex: input.beatIndex,
  });

  return {
    template,
    visualContext,
    renderProps: {
      templateId: template.id,
      aspectRatio,
      timeSeconds: input.timeSeconds,
      durationSeconds: input.durationSeconds ?? template.defaultDurationSec,
      visualContext,
      headline: input.text || template.defaults.headline,
      sublabel: input.sublabel ?? template.defaults.sublabel,
      badgeText: template.defaults.badgeText,
      showBadge: template.defaultShowBadge ?? false,
      sfxHint: template.defaultSfxHint,
      backgroundColor: input.backgroundColor,
      textColor: input.textColor,
      accentColor: input.accentColor,
      fontFamily: visualContext.headingFont,
      scale: input.scale,
      alphaIconUrl: input.alphaIconUrl,
      tileCount: input.tileCount ?? (input.items?.length ? input.items.length : undefined),
      tileIconUrls: input.tileIconUrls,
      stepNumber: input.stepNumber ?? template.defaults.stepNumber,
      totalSteps: input.totalSteps ?? template.defaults.totalSteps,
      items: input.items,
      itemTimestampsSec: input.itemTimestampsSec,
      wordTimestamps: input.wordTimestamps,
      beatStartSec: input.beatStartSec,
      respectUserTheme: true,
    },
  };
}

