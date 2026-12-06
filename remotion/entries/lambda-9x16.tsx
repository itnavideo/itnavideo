import { registerRoot } from 'remotion';
import { AutoCaptionGeneratorComposition } from '../templates/AUTO_CAPTION_GENERATOR/template';
import { CompareExplainerComposition } from '../templates/COMPARE_EXPLAINER/template';
import { LongVideoPromoComposition } from '../templates/LONG_VIDEO_PROMO/template';
import { WhiteboardVideoComposition } from '../templates/WHITEBOARD_VIDEO/template';
import { LongVideoClipsComposition } from '../templates/LONG_VIDEO_CLIPS/template';
import { FacelessShortsComposition } from '../templates/FACELESS_SHORTS/template';
import { SplitScreenExplainerComposition } from '../templates/SPLIT_SCREEN_EXPLAINER/template';
import { AiShortsPolisherComposition } from '../templates/AI_SHORTS_POLISHER/template';
import { ScreenRecordingComposition } from '../templates/SCREEN_RECORDING/template';

/**
 * Dedicated 9:16 Vertical Entry Point for AWS Lambda Renders.
 * Excludes 16:9-only compositions and dev-only gallery/explorer compositions
 * to keep the Lambda bundle small and cold-starts fast.
 */
const verticalCompositions = [
  AutoCaptionGeneratorComposition,
  CompareExplainerComposition,
  LongVideoPromoComposition,
  WhiteboardVideoComposition,
  LongVideoClipsComposition,
  FacelessShortsComposition,
  SplitScreenExplainerComposition,
  AiShortsPolisherComposition,
  ScreenRecordingComposition,
];

const Lambda9x16Root = () => (
  <>
    {verticalCompositions.map((Comp, idx) => (
      <Comp key={idx} />
    ))}
  </>
);

registerRoot(Lambda9x16Root);

