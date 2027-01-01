/**
 * CREATIVE ASSETS
 * Unified programmable visual asset library & scene composition engine.
 * This is the single source of truth for ALL visual components across every
 * Itnavideo video type. All components, graphics, infographics, and motion
 * cards are registered here and accessed through this module.
 */

import './text/Headings';
import './text/Subheadings';
import './text/BulletPoints';
import './text/NumberedLists';
import './text/HighlightedText';
import './text/QuoteCards';
import './graphics/Arrows';
import './graphics/StatCallouts';
import './graphics/BadgesAndPills';
import './graphics/DividersAndFrames';
import './graphics/ProgressIndicators';
import './graphics/Subscribe';
import './graphics/Follow';
import './graphics/QuestionMarks';
import '@/VideoTypes/FACELESS_SHORTS/components/registerShortsHeadingsToVisualLibrary';
import './16x9/registerCuratedLibrary';
import './9x16/registerCuratedLibrary9x16';
import './16x9/images/imageStyles';
import './16x9/text/textBlocks';
import './16x9/callouts/textCallouts';
import './animations/VideoAnimation';
import './animations/VideoMotionGraphics';
import './animations/transitions';
import './animations/videoeffects';
import './16x9/layers/backgroundLayers';
import './9x16/images/imageStyles';

export * from '@/video-components/core/types';
export * from '@/video-components/core/registry';
export * from '@/video-components/core/composer';
export * from '@/video-components/core/CreativeSceneRenderer';
export * from '@/video-components/core/themeBridge';
export * from '@/video-components/core/motionTimeline';
export * from '@/video-components/core/svgMotionPrimitives';
export * from '@/video-components/core/canvas2dPrimitives';
export * from '@/video-components/core/mainPipelineBridge';
export * from '@/video-components/core/alphaImagePrimitives';
export * from '@/video-components/3d';
export * from '@/svg-hub/scenes/microTemplatesIndex';
export * from './fonts/fontCatalog';
export * from './text/Headings';
export * from './text/Subheadings';
export * from './text/BulletPoints';
export * from './text/NumberedLists';
export * from './text/HighlightedText';
export * from './text/QuoteCards';
export * from './graphics/Arrows';
export * from './graphics/StatCallouts';
export * from './graphics/BadgesAndPills';
export * from './graphics/DividersAndFrames';
export * from './graphics/ProgressIndicators';
export * from './graphics/Subscribe';
export * from './graphics/Follow';
export * from './graphics/QuestionMarks';
export * from '@/svg-hub/charts/charts';
export * from '@/svg-hub/charts/comparisons';
export * from '@/svg-hub/charts/statistics';
export * from '@/svg-hub/charts/timelines';
export * from '@/svg-hub/charts/diagrams';
export * from '@/svg-hub/charts/business';
export * from './animations/VideoAnimation';
export * from './animations/VideoMotionGraphics';
export * from './animations/transitions';
export * from './animations/videoeffects';
export * from './animations/keyframing';
export * from './captions/captionStyles';
export * from './captions/videocaptions';
export * from './backgrounds/backgroundColors';
export * from '@/Media/images/s3Images16x9';
export * from '@/Media/images/s3Images9x16';
export * from './shared/graphics';
export * from './shared/infographics';
export * from './shared/layers/CanvasGraphicsLayer';
export { BrandWatermark, type BrandWatermarkProps } from '@/VideoTypes/components/BrandWatermark';
