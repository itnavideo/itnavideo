import { registerRoot } from '@/services/engine/runtime';
import { AutoCaptionGeneratorComposition } from '../AUTO_CAPTION_GENERATOR/VideoBuilder';
import { FacelessVideoComposition } from '../FACELESS_VIDEO/VideoBuilder';
import { ImageToVideoAiComposition } from '../IMAGE_TO_VIDEO_AI/VideoBuilder';
import { BookSummaryComposition } from '../BOOK_SUMMARY/VideoBuilder';
import { TalkingHeadVideoComposition } from '../TALKING_HEAD_VIDEO/VideoBuilder';
import { AiVideoGeneratorComposition } from '../AI_VIDEO_GENERATOR/VideoBuilder';
import { ScreenRecordingComposition } from '../SCREEN_RECORDING/VideoBuilder';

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
  TalkingHeadVideoComposition,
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

