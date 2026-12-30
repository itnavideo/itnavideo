import React from 'react';
import { Img, interpolate } from '@/services/engine/runtime';
import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import type { BackgroundColorPalette } from '../backgrounds/BackgroundCatalog';
import { VectorDrawingIcon } from '../components/graphics/VectorDrawingIcon';
import { HandwritingHighlight } from '../components/graphics/HandwritingHighlight';
import { safeResolveMediaSrc } from '../../utils/safeMedia';
import { useVideoDesignSystem, resolveDynamicImageBorder } from '../config/designSystem';
import {
  EyebrowPill,
  SceneCanvas,
  StudioCard,
} from '../components/DesignSystemPrimitives';

export interface HookSceneProps {
  scene: SceneBlueprintItem;
  mediaUrl?: string;
  headingFont?: string;
  bodyFont?: string;
  sceneFrame?: number;
  palette?: BackgroundColorPalette;
}

export function HookScene({
  scene,
  mediaUrl,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  bodyFont = 'Inter, "Plus Jakarta Sans", sans-serif',
  sceneFrame,
  palette,
}: HookSceneProps) {
  const ds = useVideoDesignSystem({
    sceneFrame,
    durationSec: scene.duration,
    palette,
  });

  const headline = String(scene.heading || 'CORE INSIGHT').trim();
  const categoryPill = String(scene.categoryPill || 'KEY INSIGHT').trim();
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

  const visualKeyword =
    scene.vectorDrawingId || `${headline} ${supportingText} ${scene.narrationSegment?.text || ''}`;

  const [imgFailed, setImgFailed] = React.useState(false);
  const resolvedMediaUrl = safeResolveMediaSrc(mediaUrl, ds.layout.isVertical ? '9:16' : '16:9');

  return (
    <SceneCanvas
      sceneFrame={sceneFrame}
      durationSec={scene.duration}
      palette={palette}
      accentTone="coral"
      fontFamily={bodyFont}
    >
      <div
        style={{
          width: '100%',
          maxWidth: ds.layout.isVertical ? '920px' : '1480px',
          display: 'flex',
          flexDirection: ds.layout.splitDirection,
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: ds.layout.isVertical ? '32px' : '56px',
        }}
      >
        {/* Left / Top Editorial Hook Typography Stage */}
        <div
          style={{
            flex: 1.15,
            display: 'flex',
            flexDirection: 'column',
            alignItems: ds.layout.isVertical ? 'center' : 'flex-start',
            textAlign: ds.layout.isVertical ? 'center' : 'left',
            opacity: ds.motion.headerSpring,
            transform: `translateY(${interpolate(ds.motion.headerSpring, [0, 1], [24, 0])}px)`,
          }}
        >
          <div style={{ marginBottom: '18px' }}>
            <EyebrowPill
              label={categoryPill}
              tone="coral"
              palette={palette}
              progress={ds.motion.eyebrowSpring}
            />
          </div>

          <h1
            style={{
              fontFamily: headingFont,
              fontSize: `${ds.type.displayHero.fontSize}px`,
              fontWeight: ds.type.displayHero.fontWeight,
              letterSpacing: ds.type.displayHero.letterSpacing,
              lineHeight: ds.type.displayHero.lineHeight,
              color: ds.surface.textPrimary,
              margin: supportingText ? '0 0 20px 0' : 0,
            }}
          >
            {highlightIndex !== -1 ? (
              <>
                {headline.slice(0, highlightIndex)}
                <HandwritingHighlight
                  text={headline.slice(highlightIndex, highlightIndex + highlightWord.length)}
                  color="#FFE600"
                  variant="marker_box"
                  delayFrames={6}
                  drawDurationFrames={14}
                />
                {headline.slice(highlightIndex + highlightWord.length)}
              </>
            ) : (
              headline
            )}
          </h1>

          {supportingText && (
            <p
              style={{
                fontFamily: bodyFont,
                fontSize: `${ds.type.bodyLg.fontSize}px`,
                fontWeight: ds.type.bodyLg.fontWeight,
                lineHeight: ds.type.bodyLg.lineHeight,
                color: ds.surface.textSecondary,
                margin: 0,
                maxWidth: '680px',
              }}
            >
              {supportingText}
            </p>
          )}
        </div>

        {/* Right / Bottom Dedicated Visual Showcase Card */}
        <StudioCard
          tone="coral"
          elevated
          palette={palette}
          progress={ds.motion.contentSpring}
          style={{
            flex: 0.85,
            width: ds.layout.isVertical ? '100%' : 'auto',
            maxWidth: ds.layout.isVertical ? '520px' : '560px',
            minHeight: ds.layout.isVertical ? '360px' : '420px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: resolvedMediaUrl ? '14px' : '28px',
            overflow: 'hidden',
          }}
        >
          {resolvedMediaUrl && !imgFailed ? (
              <Img
              src={resolvedMediaUrl}
              onError={() => setImgFailed(true)}
              style={{
                width: '100%',
                height: ds.layout.isVertical ? '340px' : '392px',
                objectFit: 'cover',
                objectPosition: 'center 25%',
                borderRadius: '18px',
                border: ds.surface.imageBorder,
                boxSizing: 'border-box',
                display: 'block',
              }}
            />
          ) : (
            <VectorDrawingIcon
              keyword={visualKeyword}
              size={ds.layout.isVertical ? 320 : 380}
              strokeWidth={4}
              animated={true}
              frameOverride={ds.localFrame}
              theme={ds.surface.isDark ? 'dark' : 'light'}
            />
          )}
        </StudioCard>
      </div>
    </SceneCanvas>
  );
}
