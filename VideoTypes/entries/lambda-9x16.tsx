import { registerRoot } from '@/services/engine/runtime';
import { AutoCaptionGeneratorComposition } from '../AUTO_CAPTION_GENERATOR/VideoBuilder';
import { CompareExplainerComposition } from '../COMPARE_EXPLAINER/VideoBuilder';
import { LongVideoPromoComposition } from '../LONG_VIDEO_PROMO/VideoBuilder';
import { WhiteboardVideoComposition } from '../WHITEBOARD_VIDEO/VideoBuilder';
import { LongVideoClipsComposition } from '../LONG_VIDEO_CLIPS/VideoBuilder';
import { FacelessShortsComposition } from '../FACELESS_SHORTS/VideoBuilder';
import { SplitScreenExplainerComposition } from '../SPLIT_SCREEN_EXPLAINER/VideoBuilder';
import { TalkingHeadShortsComposition } from '../TALKING_HEAD_SHORTS/VideoBuilder';
import { ScreenRecordingComposition } from '../SCREEN_RECORDING/VideoBuilder';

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
  TalkingHeadShortsComposition,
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

