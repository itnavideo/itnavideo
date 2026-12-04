import type { DirectorSceneIntent, PlacedTextLayer, VideoWord } from '../types';

/**
 * Text & Captions Employee — Places headings, body copy, bullet points,
 * and word-level captions cleanly per scene.
 */
export function runTextEmployee(params: {
  intent: DirectorSceneIntent;
  text: string;
  words: VideoWord[];
  fontFamily: string;
  accentFont?: string;
  captionsEnabled: boolean;
}): PlacedTextLayer {
  const { intent, text, words, fontFamily, accentFont, captionsEnabled } = params;

  const heading = intent.headingHint
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);

  const bulletItems =
    intent.extractedPoints && intent.extractedPoints.length > 0
      ? intent.extractedPoints.slice(0, 4)
      : undefined;

  return {
    heading: heading || `SCENE ${intent.sceneIndex + 1}`,
    subheading: intent.supportingHint ? intent.supportingHint.slice(0, 90) : undefined,
    bodyText: !bulletItems && intent.visualIntent === 'quote' ? text.slice(0, 140) : undefined,
    bulletItems,
    fontFamily,
    accentFont,
    captionsEnabled,
    words,
  };
}
