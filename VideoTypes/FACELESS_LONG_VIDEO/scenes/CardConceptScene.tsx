import React from 'react';
import {
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
} from '@/services/engine/runtime';
import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import { getBackgroundPalette } from '../backgrounds/BackgroundCatalog';
import { safeResolveMediaSrc, isVideoMedia } from '../../utils/safeMedia';
import { VectorDrawingIcon } from '../components/graphics/VectorDrawingIcon';
import { useVideoDesignSystem, resolveDynamicImageBorder } from '../config/designSystem';
import {
  EyebrowPill,
  SceneCanvas,
  StudioCard,
} from '../components/DesignSystemPrimitives';
import { HandwritingHighlight } from '../components/graphics/HandwritingHighlight';

export interface CardConceptSceneProps {
  scene: SceneBlueprintItem;
  mediaUrl?: string;
  headingFont?: string;
  bodyFont?: string;
  backgroundTheme?: string;
  sceneFrame?: number;
  palette?: { isDark?: boolean } | null;
}

export function CardConceptScene({
  scene,
  mediaUrl,
  headingFont = 'Lora, "Playfair Display", Georgia, serif',
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  backgroundTheme,
  sceneFrame,
  palette: explicitPalette,
}: CardConceptSceneProps) {
  const resolvedPalette = React.useMemo(
    () => explicitPalette || getBackgroundPalette(backgroundTheme),
    [explicitPalette, backgroundTheme]
  );

  const ds = useVideoDesignSystem({
    sceneFrame,
    durationSec: scene.duration,
    palette: resolvedPalette,
  });

  const activeMediaUrl = mediaUrl || scene.visualAssetRequirement || '';
  const resolvedSrc = safeResolveMediaSrc(activeMediaUrl, ds.layout.isVertical ? '9:16' : '16:9');
  const isVid = isVideoMedia(activeMediaUrl);
  const [imgFailed, setImgFailed] = React.useState(false);
  React.useEffect(() => {
    setImgFailed(false);
  }, [resolvedSrc]);
  const hasMedia = Boolean(resolvedSrc && (isVid || !imgFailed));

  const headline = String(scene.heading || 'CORE PRINCIPLE').trim();
  const categoryPill = String(scene.categoryPill || 'CONCEPT BREAKDOWN').trim();
  const supportingText =
    scene.supportingText && scene.supportingText.trim().toLowerCase() !== headline.toLowerCase()
      ? scene.supportingText.trim()
      : '';

  const rawHighlight =
    scene.highlightedWords && typeof scene.highlightedWords[0] === 'string'
      ? scene.highlightedWords[0].trim()
      : '';
  const highlightWord = rawHighlight.length >= 2 ? rawHighlight : '';
  const highlightIndex = highlightWord
    ? headline.toLowerCase().indexOf(highlightWord.toLowerCase())
    : -1;

  const cinematography = (scene as {
    cinematography?: {
      shotType?: string;
      focalPoint?: { xPct?: number; yPct?: number };
      cameraMovement?: string;
    };
  })?.cinematography;
  const focalX = cinematography?.focalPoint?.xPct ?? 50;
  const focalY = cinematography?.focalPoint?.yPct ?? 38.2;
  const focalOrigin = `${focalX}% ${focalY}%`;
  const camMove = cinematography?.cameraMovement || 'slow_push_in';
  const visualPolish = (scene as {
    visualPolish?: { edgeStyle?: 'soft' | 'elevated' | 'bevel-3d'; lightingMood?: 'clean' | 'studio-rim' | 'warm-glow' };
  })?.visualPolish;
  const mediaBoxShadow =
    visualPolish?.edgeStyle === 'bevel-3d'
      ? 'inset 0 2px 0 rgba(255,255,255,0.45), inset 0 -3px 0 rgba(15,23,42,0.28), 0 22px 44px -14px rgba(15,23,42,0.42)'
      : visualPolish?.edgeStyle === 'elevated'
        ? '0 24px 48px -12px rgba(15,23,42,0.35)'
        : undefined;
  const mediaLightingFilter =
    visualPolish?.lightingMood === 'studio-rim'
      ? 'contrast(1.06) saturate(1.05)'
      : visualPolish?.lightingMood === 'warm-glow'
        ? 'sepia(0.08) brightness(1.03) saturate(1.06)'
        : undefined;

  const imageKenBurns =
    camMove === 'static_lock'
      ? 1.0
      : interpolate(
          ds.localFrame,
          [0, ds.totalFrames],
          camMove === 'punch_in_hold' ? [1.02, 1.1] : [1.0, 1.06],
          {
            extrapolateRight: 'clamp',
            easing: ds.motion.curves.easeInOutQuart,
          }
        );
  const imagePanX =
    camMove === 'subtle_pan_left'
      ? interpolate(ds.localFrame, [0, ds.totalFrames], [1.5, -1.5], {
          extrapolateRight: 'clamp',
          easing: ds.motion.curves.easeInOutQuart,
        })
      : camMove === 'subtle_pan_right'
        ? interpolate(ds.localFrame, [0, ds.totalFrames], [-1.5, 1.5], {
            extrapolateRight: 'clamp',
            easing: ds.motion.curves.easeInOutQuart,
          })
        : 0;

  const customMediaSize = scene.composition?.mediaSlot?.size;
  const mediaWidthPx = customMediaSize?.width && typeof customMediaSize.width === 'number' ? `${customMediaSize.width}px` : undefined;
  const mediaHeightPx = customMediaSize?.height && typeof customMediaSize.height === 'number' ? `${customMediaSize.height}px` : undefined;

  // Layout dictates WHERE (placement: left vs right) and IN WHAT SIZE (width & height); timestamp dictates WHEN
  const isReversed =
    scene.composition?.canvasLayout === 'split_screen_left_media'
      ? false
      : scene.composition?.canvasLayout === 'split_screen_right_media'
        ? true
        : !ds.layout.isVertical && (scene.sceneNumber || 0) % 2 === 1;

  return (
    <SceneCanvas
      sceneFrame={sceneFrame}
      durationSec={scene.duration}
      palette={resolvedPalette}
      accentTone="indigo"
      fontFamily={bodyFont}
    >
      <div
        style={{
          width: '100%',
          maxWidth: ds.layout.isVertical ? '960px' : '1760px',
          display: 'flex',
          flexDirection: ds.layout.isVertical
            ? 'column'
            : isReversed
              ? 'row-reverse'
              : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: ds.layout.isVertical ? '32px' : '64px',
        }}
      >
        {/* Visual Showcase Frame: High-retention cinematic frame (borderless for transparent PNGs) */}
        {(() => {
          const isTransparentAsset =
            Boolean(hasMedia && resolvedSrc) &&
            (/\.(png|webp)(\?|#|$)/i.test(resolvedSrc!) ||
              /whiteboard-2d|transparent|cutout|sticker/i.test(resolvedSrc!));
          return (
        <div
          style={{
            width: ds.layout.isVertical ? '100%' : (mediaWidthPx || '680px'),
            maxWidth: ds.layout.isVertical ? '580px' : (mediaWidthPx || '680px'),
            height: ds.layout.isVertical ? '400px' : (mediaHeightPx || '480px'),
            borderRadius: isTransparentAsset ? 0 : '24px',
            overflow: resolvedSrc && !isTransparentAsset ? 'hidden' : 'visible',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: resolvedSrc ? 0 : '24px',      // 24px padding for SVG so it never clips on edges
            flexShrink: 0,
            backgroundColor: 'transparent',
            boxShadow: hasMedia && !isTransparentAsset
              ? (ds.surface.isDark
                  ? '0 24px 64px -16px rgba(0, 0, 0, 0.55)'
                  : '0 20px 48px -12px rgba(15, 23, 42, 0.14)')
              : 'none',
            transform: `scale(${interpolate(ds.motion.contentSpring, [0, 1], [1.12, 1])})`,
            opacity: ds.motion.contentSpring,
            transformOrigin: 'center center',
            boxSizing: 'border-box',
          }}
        >
          {hasMedia ? (
            isVid ? (
              <Loop durationInFrames={180}>
                <OffthreadVideo
                  src={resolvedSrc}
                  volume={0}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: focalOrigin,
                    borderRadius: '24px',
                    border: ds.surface.imageBorder,
                    boxSizing: 'border-box',
                    boxShadow: mediaBoxShadow,
                    filter: mediaLightingFilter,
                  }}
                />
              </Loop>
            ) : (
              <Img
                src={resolvedSrc!}
                alt={headline}
                onError={() => setImgFailed(true)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: isTransparentAsset ? 'contain' : 'cover',
                  objectPosition: focalOrigin,
                  borderRadius: isTransparentAsset ? 0 : '24px',
                  border: isTransparentAsset ? 'none' : ds.surface.imageBorder,
                  boxSizing: 'border-box',
                  boxShadow: isTransparentAsset ? 'none' : mediaBoxShadow,
                  filter: isTransparentAsset ? 'none' : mediaLightingFilter,
                  transform: `scale(${imageKenBurns}) translateX(${imagePanX}%)`,
                  transformOrigin: focalOrigin,
                }}
              />
            )
          ) : (
            /* SVG wrapper: transparent, borderless, crisp stroke */
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'visible',
              }}
            >
              <VectorDrawingIcon
                keyword={scene.vectorDrawingId || `${headline} ${supportingText}`}
                size={ds.layout.isVertical ? 320 : 420}
                strokeWidth={2.4}
                animated={true}
                frameOverride={ds.localFrame}
                theme={ds.surface.isDark ? 'dark' : 'light'}
              />
            </div>
          )}
        </div>
          );
        })()}

        {/* Editorial Typography Column */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: ds.layout.isVertical ? 'center' : 'flex-start',
            textAlign: ds.layout.isVertical ? 'center' : 'left',
            opacity: ds.motion.headerSpring,
            transform: `translateY(${interpolate(ds.motion.headerSpring, [0, 1], [22, 0])}px)`,
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <EyebrowPill
              label={categoryPill}
              tone="indigo"
              palette={resolvedPalette}
              progress={ds.motion.eyebrowSpring}
            />
          </div>

          <h2
            style={{
              fontFamily: headingFont,
              fontSize: `${ds.type.sceneTitle.fontSize}px`,
              fontWeight: ds.type.sceneTitle.fontWeight,
              letterSpacing: ds.type.sceneTitle.letterSpacing,
              lineHeight: ds.type.sceneTitle.lineHeight,
              color: ds.surface.textPrimary,
              margin: supportingText ? '0 0 18px 0' : 0,
            }}
          >
            {highlightIndex !== -1 ? (
              <>
                {headline.slice(0, highlightIndex)}
                <HandwritingHighlight
                  text={headline.slice(highlightIndex, highlightIndex + highlightWord.length)}
                  color={(resolvedPalette as { highlightBg?: string }).highlightBg || '#FFE600'}
                  variant="marker_box"
                  delayFrames={8}
                  drawDurationFrames={14}
                />
                {headline.slice(highlightIndex + highlightWord.length)}
              </>
            ) : (
              headline
            )}
          </h2>

          {supportingText && (
            <p
              style={{
                fontFamily: bodyFont,
                fontSize: `${ds.type.bodyLg.fontSize}px`,
                fontWeight: 500,
                lineHeight: ds.type.bodyLg.lineHeight,
                color: ds.surface.textSecondary,
                margin: 0,
                maxWidth: '720px',
              }}
            >
              {supportingText}
            </p>
          )}
        </div>
      </div>
    </SceneCanvas>
  );
}
