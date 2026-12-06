import { registerRoot } from 'remotion';
import { AutoCaptionGeneratorComposition } from '../templates/AUTO_CAPTION_GENERATOR/template';
import { FacelessVideoComposition } from '../templates/FACELESS_VIDEO/template';
import { ImageToVideoAiComposition } from '../templates/IMAGE_TO_VIDEO_AI/template';
import { BookSummaryComposition } from '../templates/BOOK_SUMMARY/template';
import { AiVideoPolisherComposition } from '../templates/AI_VIDEO_POLISHER/template';
import { AiVideoGeneratorComposition } from '../templates/AI_VIDEO_GENERATOR/template';
import { ScreenRecordingComposition } from '../templates/SCREEN_RECORDING/template';

/**
 * Dedicated 16:9 Widescreen Entry Point for Google Cloud Run Renders (up to 5 min).
 * Excludes 9:16-only vertical templates and dev-only compositions to keep the
 * Cloud Run container bundle lean and fast.
 */
const horizontalCompositions = [
  AutoCaptionGeneratorComposition,
  FacelessVideoComposition,
  ImageToVideoAiComposition,
  BookSummaryComposition,
  AiVideoPolisherComposition,
  AiVideoGeneratorComposition,
  ScreenRecordingComposition,
];

const CloudRun16x9Root = () => (
  <>
    {horizontalCompositions.map((Comp, idx) => (
      <Comp key={idx} />
    ))}
  </>
);

registerRoot(CloudRun16x9Root);

