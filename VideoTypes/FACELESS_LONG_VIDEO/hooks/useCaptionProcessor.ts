import React from 'react';
import { splitCaptionChunksToShortPills, type CaptionChunk } from '../_vendor/video-components/captions/videocaptions';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';
import {
  buildMergedSpeechIntervals,
  buildValidatedCaptionTimeline,
  collectCaptionWords,
} from '../utils/captionUtils';

export function useCaptionProcessor(
  captions: CaptionChunk[] | undefined,
  subtitleChunks: CaptionChunk[] | undefined,
  showCaptions: boolean,
  sceneBlueprint: SceneBlueprintItem[],
  durationSeconds?: number,
  fps = 30
) {
  const usableCaptions = React.useMemo(
    () => buildValidatedCaptionTimeline(captions, durationSeconds, fps),
    [captions, durationSeconds, fps]
  );
  const usableSubtitleChunks = React.useMemo(
    () => buildValidatedCaptionTimeline(subtitleChunks, durationSeconds, fps),
    [subtitleChunks, durationSeconds, fps]
  );

  const rawActiveCaptions =
    showCaptions === false
      ? []
      : usableCaptions.length >= usableSubtitleChunks.length && usableCaptions.length > 0
        ? usableCaptions
        : usableSubtitleChunks.length > 0
          ? usableSubtitleChunks
          : usableCaptions;

  const activeCaptions = React.useMemo(
    () =>
      splitCaptionChunksToShortPills(rawActiveCaptions, {
        maxWords: 7,
        maxChars: 44,
        minDurationSec: 1.15,
      }),
    [rawActiveCaptions]
  );

  const mergedSpeechIntervals = React.useMemo(
    () => buildMergedSpeechIntervals(usableCaptions, usableSubtitleChunks, sceneBlueprint),
    [usableCaptions, usableSubtitleChunks, sceneBlueprint]
  );

  const allCaptionWords = React.useMemo(
    () => collectCaptionWords(activeCaptions, sceneBlueprint),
    [activeCaptions, sceneBlueprint]
  );

  const speechActiveIntervals = React.useMemo(() => {
    if (activeCaptions && activeCaptions.length > 0) {
      return activeCaptions.map((c) => ({
        start: Number(c.start ?? (c as any).startSeconds ?? 0),
        end: Number(c.end ?? (c as any).endSeconds ?? 0),
      }));
    }
    return sceneBlueprint.map((sc) => ({
      start: Number(sc.narrationSegment?.startSeconds ?? 0),
      end: Number(
        sc.narrationSegment?.endSeconds ??
          Number(sc.narrationSegment?.startSeconds ?? 0) + (sc.duration || 5)
      ),
    }));
  }, [activeCaptions, sceneBlueprint]);

  return {
    usableCaptions,
    usableSubtitleChunks,
    activeCaptions,
    mergedSpeechIntervals,
    allCaptionWords,
    speechActiveIntervals,
  };
}
