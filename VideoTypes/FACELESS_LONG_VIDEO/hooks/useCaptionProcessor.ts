import React from 'react';
import { splitCaptionChunksToShortPills, type CaptionChunk } from '../captions/videocaptions';
import type { SceneBlueprintItem } from '../../../services/ai/sceneBlueprintTypes';
import {
  buildMergedSpeechIntervals,
  buildValidatedCaptionTimeline,
  collectCaptionWords,
  normalizeToCaptionChunks,
  type FlatWordInput,
} from '../helpers/captionUtils';

export function useCaptionProcessor(
  captions: Array<CaptionChunk | FlatWordInput> | undefined,
  subtitleChunks: Array<CaptionChunk | FlatWordInput> | undefined,
  showCaptions: boolean,
  sceneBlueprint: SceneBlueprintItem[],
  durationSeconds?: number,
  fps = 30
) {
  const usableCaptions = React.useMemo(
    () => buildValidatedCaptionTimeline(normalizeToCaptionChunks(captions), durationSeconds, fps),
    [captions, durationSeconds, fps]
  );
  const usableSubtitleChunks = React.useMemo(
    () => buildValidatedCaptionTimeline(normalizeToCaptionChunks(subtitleChunks), durationSeconds, fps),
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
    const source = usableCaptions.length >= usableSubtitleChunks.length
      ? usableCaptions
      : usableSubtitleChunks;
    if (source.length > 0) {
      return source.map((c) => ({ start: c.start, end: c.end }));
    }
    return sceneBlueprint.map((sc) => {
      const start = Number(sc.narrationSegment?.startSeconds ?? 0);
      return { start, end: Number(sc.narrationSegment?.endSeconds ?? start + (sc.duration || 5)) };
    });
  }, [usableCaptions, usableSubtitleChunks, sceneBlueprint]);

  return {
    usableCaptions,
    usableSubtitleChunks,
    activeCaptions,
    mergedSpeechIntervals,
    allCaptionWords,
    speechActiveIntervals,
  };
}
