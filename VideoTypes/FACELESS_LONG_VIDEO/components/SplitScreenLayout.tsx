import React from 'react';
import {
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
} from '@/services/engine/runtime';
import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import type { BackgroundColorPalette } from '../backgrounds/BackgroundCatalog';
import { safeResolveMediaSrc, isVideoMedia } from '../../utils/safeMedia';
import { VectorDrawingIcon } from './graphics/VectorDrawingIcon';
import { useVideoDesignSystem } from '../config/designSystem';
import { SceneCanvas, EyebrowPill, StudioCard } from './DesignSystemPrimitives';
import { HandwritingHighlight } from './graphics/HandwritingHighlight';

export interface SplitScreenLayoutProps {
  scene: SceneBlueprintItem;
  mediaUrl?: string;
  headingFont?: string;
  bodyFont?: string;
  sceneFrame?: number;
  palette?: BackgroundColorPalette;
}

export function SplitScreenLayout({
  scene,
  mediaUrl,
  headingFont = 'Montserrat, Inter, sans-serif',
  bodyFont = 'Plus Jakarta Sans, Inter, sans-serif',
  sceneFrame,
  palette,
}: SplitScreenLayoutProps) {
  const ds = useVideoDesignSystem({
    sceneFrame,
    durationSec: scene.duration || 4,
    palette,
  });

  const { isVertical } = ds.layout;
  const localFrame = sceneFrame ?? 0;
  const durationFrames = Math.max(1, Math.round((scene.duration || 4) * 30));
  const activeMediaUrl = mediaUrl || scene.visualAssetRequirement || '';
  const resolvedSrc = safeResolveMediaSrc(activeMediaUrl, isVertical ? '9:16' : '16:9');
  const isVid = isVideoMedia(activeMediaUrl);
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const imgFailed = Boolean(resolvedSrc && failedSrc === resolvedSrc);

  const headline = (scene.heading || 'Key Concept Breakdown').trim();
  const highlightWord = (scene.highlightedWords && scene.highlightedWords[0]) || '';
  const supportingText = (scene.supportingText || '').trim();
  const bullets = (scene.listItems || []).filter(Boolean).slice(0, 3);

  const illustrationNode = (
    <VectorDrawingIcon
      keyword={scene.vectorDrawingId || `${headline} ${supportingText} ${scene.brollSearchQuery || ''}`}
      size={isVertical ? 280 : 340}
      strokeWidth={4}
      animated={true}
      frameOverride={localFrame}
      theme={ds.surface.isDark ? 'dark' : 'light'}
    />
  );

  // Subtle camera motion for media or vector showcase
  const mediaScale = interpolate(
    localFrame,
    [0, durationFrames],
    [1.02, 1.12],
    { extrapolateRight: 'clamp' }
  );

  return (
    <SceneCanvas
      sceneFrame={sceneFrame}
      durationSec={scene.duration || 4}
      palette={palette}
      fontFamily={bodyFont}
    >
      <div
        style={{
          width: '100%',
          maxWidth: ds.layout.maxContentWidth,
          display: 'flex',
          flexDirection: ds.layout.splitDirection,
          alignItems: 'stretch',
          justifyContent: 'center',
          gap: ds.layout.gapMd,
        }}
      >
        {/* ── EDITORIAL COPY PANEL ── */}
        <StudioCard
          topAccentBar={true}
          progress={ds.motion.headerSpring}
          palette={palette}
          style={{
            flex: isVertical ? '0 0 auto' : '1.08 1 0%',
            justifyContent: 'center',
            padding: isVertical ? '36px 36px' : '48px 52px',
          }}
        >
          <div style={{ marginBottom: 20 }}>
            <EyebrowPill
              label="CORE INSIGHT"
              tone="coral"
            />
          </div>

          <h1
            style={{
              fontFamily: headingFont,
              fontSize: isVertical ? ds.type.sceneTitle.fontSize - 2 : ds.type.sceneTitle.fontSize,
              fontWeight: ds.type.sceneTitle.fontWeight,
              lineHeight: ds.type.sceneTitle.lineHeight,
              letterSpacing: ds.type.sceneTitle.letterSpacing,
              color: ds.surface.textPrimary,
              margin: '0 0 18px 0',
              textWrap: 'balance',
            }}
          >
            {highlightWord && headline.toLowerCase().includes(highlightWord.toLowerCase()) ? (
              <>
                {headline.slice(0, headline.toLowerCase().indexOf(highlightWord.toLowerCase()))}
                <HandwritingHighlight
                  text={headline.slice(
                    headline.toLowerCase().indexOf(highlightWord.toLowerCase()),
                    headline.toLowerCase().indexOf(highlightWord.toLowerCase()) + highlightWord.length
                  )}
                  variant="marker_box"
                  color={ds.accents.yellow.solid}
                  delayFrames={8}
                  drawDurationFrames={18}
                />
                {headline.slice(
                  headline.toLowerCase().indexOf(highlightWord.toLowerCase()) + highlightWord.length
                )}
              </>
            ) : (
              headline
            )}
          </h1>

          {supportingText && supportingText.toLowerCase() !== headline.toLowerCase() && (
            <p
              style={{
                fontFamily: bodyFont,
                fontSize: ds.type.bodyLg.fontSize,
                fontWeight: ds.type.bodyLg.fontWeight,
                lineHeight: ds.type.bodyLg.lineHeight,
                color: ds.surface.textSecondary,
                margin: bullets.length > 0 ? '0 0 22px 0' : 0,
              }}
            >
              {supportingText}
            </p>
          )}

          {bullets.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {bullets.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: ds.layout.cardRadius,
                    backgroundColor: ds.surface.cardBgMuted,
                    border: ds.surface.borderSubtle,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: ds.accents.coral.solid,
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: bodyFont,
                      fontSize: ds.type.bodyMd.fontSize,
                      fontWeight: 600,
                      color: ds.surface.textPrimary,
                    }}
                  >
                    {item}
                  </span>
                </div>
              ))}
            </div>
          )}
        </StudioCard>

        {/* ── VISUAL / ILLUSTRATION PANEL ── */}
        {(() => {
          const isTransparentAsset =
            Boolean(resolvedSrc && !imgFailed) &&
            (/\.(png|webp)(\?|#|$)/i.test(resolvedSrc!) ||
              /whiteboard-2d|transparent|cutout|sticker/i.test(resolvedSrc!));
          const mediaInner = resolvedSrc && !imgFailed ? (
            <div
              style={{
                width: '100%',
                height: '100%',
                minHeight: isVertical ? 350 : 410,
                borderRadius: isTransparentAsset ? 0 : ds.layout.cardRadius,
                border: isTransparentAsset ? 'none' : ds.surface.imageBorder,
                boxSizing: 'border-box',
                overflow: isTransparentAsset ? 'visible' : 'hidden',
                position: 'relative',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: `scale(${mediaScale})`,
                  transformOrigin: 'center center',
                }}
              >
                {isVid ? (
                  <Loop durationInFrames={180}>
                    <OffthreadVideo
                      src={resolvedSrc}
                      volume={0}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </Loop>
                ) : (
                  <Img
                    key={resolvedSrc}
                    src={resolvedSrc}
                    alt={headline}
                    onError={() => setFailedSrc(resolvedSrc || null)}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: isTransparentAsset ? 'contain' : 'cover',
                    }}
                  />
                )}
              </div>
            </div>
          ) : null;

          if (isTransparentAsset && mediaInner) {
            return (
              <div
                style={{
                  flex: isVertical ? '0 0 auto' : '0.92 1 0%',
                  minHeight: isVertical ? 380 : 440,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'transparent',
                  opacity: ds.motion.contentSpring,
                }}
              >
                {mediaInner}
              </div>
            );
          }

          return (
            <StudioCard
              muted={true}
              progress={ds.motion.contentSpring}
              palette={palette}
              style={{
                flex: isVertical ? '0 0 auto' : '0.92 1 0%',
                minHeight: isVertical ? 380 : 440,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                padding: resolvedSrc ? '12px' : isVertical ? '32px' : '40px',
              }}
            >
              {mediaInner || (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${interpolate(ds.motion.contentSpring, [0, 1], [0.9, 1])})`,
              }}
            >
                  {illustrationNode}
                </div>
              )}
            </StudioCard>
          );
        })()}
      </div>
    </SceneCanvas>
  );
}

export default SplitScreenLayout;
