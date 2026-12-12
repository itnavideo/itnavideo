import {
  planCreativeAssetsForScenes,
  type BridgeSceneInput,
} from '@/services/ai/visualLibraryBridge';
import type { AspectRatio, SceneCompositionPlan } from '@/Visual Library/engine/core/types';
import type {
  DirectorSceneIntent,
  PlacedGraphicLayer,
  PlacedMotionPreset,
  PlacedTextLayer,
  PlacedVisualLayer,
} from '../types';

export interface SceneLayoutMotionResult {
  layoutType: string;
  compositionPlan: SceneCompositionPlan;
  motion: PlacedMotionPreset;
}

function chooseMotionForScene(
  intent: DirectorSceneIntent,
  durationSeconds: number
): PlacedMotionPreset {
  const transitionDurationSeconds = durationSeconds <= 2.5 ? 0.25 : 0.45;

  const transitionMap: Record<DirectorSceneIntent['visualIntent'], PlacedMotionPreset['transitionType']> = {
    hook: 'zoom',
    chapter: 'wipe',
    stat: 'cut',
    metric: 'cut',
    comparison: 'slide',
    process: 'slide',
    quote: 'fade',
    editorial: 'fade',
    context: 'fade',
    kicker: 'cut',
    concept: 'fade',
    story: 'fade',
    tech: 'cut',
    cta: 'zoom',
  };

  return {
    enterAnimation: intent.pacing === 'fast' ? 'spring-pop' : 'smooth-fade-up',
    transitionType: transitionMap[intent.visualIntent] || 'fade',
    transitionDurationSeconds,
    cameraMove:
      intent.needsPhoto || intent.needsVideoClip
        ? intent.sceneIndex % 2 === 0
          ? 'slow-zoom-in'
          : 'pan-right'
        : 'static',
  };
}

/**
 * Layout, Layers & Motion Employee — Bridges all scene intents through
 * Creative Assets Bridge (`planCreativeAssetsForScenes`) so every layout,
 * region, z-index, and font follows the Single Source of Truth.
 */
export function runLayoutAndMotionForAllScenes(params: {
  aspectRatio: AspectRatio;
  backgroundTheme: string;
  fontFamily: string;
  captionsEnabled: boolean;
  bgmMood?: string;
  scenes: Array<{
    durationSeconds: number;
    intent: DirectorSceneIntent;
    textLayer: PlacedTextLayer;
    visualLayer: PlacedVisualLayer;
    graphicLayer: PlacedGraphicLayer;
    chapterNumber: number;
  }>;
}): SceneLayoutMotionResult[] {
  const bridgeInputs: BridgeSceneInput[] = params.scenes.map((s) => {
    const stepData = s.graphicLayer.kind === 'steps'
      ? (s.graphicLayer.data?.steps as Array<{ title: string }> | undefined)
      : undefined;
    const statData = s.graphicLayer.kind === 'stat'
      ? (s.graphicLayer.data as { value?: string; label?: string } | undefined)
      : undefined;
    const compData = s.graphicLayer.kind === 'comparison'
      ? (s.graphicLayer.data as BridgeSceneInput['comparison'] | undefined)
      : undefined;

    return {
      headingText: s.textLayer.heading,
      subheadingText: s.textLayer.subheading,
      bodyText: s.textLayer.bodyText,
      bulletItems: s.textLayer.bulletItems,
      steps: stepData,
      comparison: compData,
      numberStat: statData?.value
        ? {
            value: parseFloat(statData.value.replace(/[^0-9.]/g, '')) || 0,
            label: statData.label || s.textLayer.heading,
          }
        : undefined,
      intent: s.intent.visualIntent,
      durationSec: s.durationSeconds,
      imageUrl: s.visualLayer.url,
      imageRegion:
        s.visualLayer.region === 'none' ? undefined : s.visualLayer.region,
      imageEffect: s.visualLayer.effect,
      chapterId: `chapter-${s.chapterNumber}`,
    };
  });

  const bridged = planCreativeAssetsForScenes(bridgeInputs, {
    aspectRatio: params.aspectRatio,
    captionsEnabled: params.captionsEnabled,
    headingFont: params.fontFamily,
    bodyFont: params.fontFamily,
    backgroundTheme: params.backgroundTheme,
    visualTheme: params.backgroundTheme,
    bgmMood: params.bgmMood,
    autoAttachS3Images: false, // Visual Media Employee already resolved & deduplicated S3 images
  });

  return params.scenes.map((s, idx) => {
    const compositionPlan = bridged.scenes[idx]?.plan;
    const layoutType =
      s.visualLayer.kind === 'none' && s.intent.visualIntent === 'concept'
        ? 'card_concept'
        : s.intent.visualIntent === 'hook'
          ? 'hook'
          : s.intent.visualIntent === 'chapter'
            ? 'chapter_title'
            : s.graphicLayer.kind === 'stat'
              ? 'stat_card'
              : s.graphicLayer.kind === 'comparison'
                ? 'comparison'
                : s.graphicLayer.kind === 'steps'
                  ? 'horizontal_process'
                  : s.visualLayer.kind !== 'none'
                    ? 'image_text'
                    : 'card_concept';

    return {
      layoutType,
      compositionPlan,
      motion: chooseMotionForScene(s.intent, s.durationSeconds),
    };
  });
}
