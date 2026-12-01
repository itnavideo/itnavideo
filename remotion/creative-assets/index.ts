/**
 * CREATIVE ASSETS
 * Unified programmable visual asset library & scene composition engine.
 * This is the single source of truth for ALL visual components across every
 * Itnavideo video type. All components, graphics, infographics, and motion
 * cards are registered here and accessed through this module.
 */

import '../templates/FACELESS_LONG_VIDEO/components/headings/registerHeadings';
import '../templates/FACELESS_LONG_VIDEO/components/subheadings/registerSubheadings';
import '../templates/FACELESS_SHORTS/components/registerShortsHeadingsToCreativeAssets';
import './16x9/registerCuratedLibrary';
import './16x9/images/imageStyles';
import './16x9/text/textBlocks';
import './16x9/callouts/textCallouts';
import './animations/VideoAnimation';
import './animations/VideoMotionGraphics';
import './animations/transitions';
import './animations/videoeffects';
import './16x9/layers/backgroundLayers';
import './9x16/images/imageStyles';

export * from './engine/types';
export * from './engine/registry';
export * from './engine/composer';
export * from './engine/CreativeSceneRenderer';
export * from './engine/themeBridge';
export * from './fonts/fontCatalog';
export * from './animations/VideoAnimation';
export * from './animations/VideoMotionGraphics';
export * from './animations/transitions';
export * from './animations/videoeffects';
export * from './animations/keyframing';
export * from './captions/captionStyles';
export * from './captions/videocaptions';
export * from './backgrounds/backgroundColors';
export * from './16x9/images/s3Images';
export * from './9x16/images/s3Images';
