import React from 'react';
import { interpolate } from '@/services/engine/runtime';
import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import type { BackgroundColorPalette } from '@/video-components/backgrounds/BackgroundCatalog';
import { HandwritingHighlight } from '@/video-components/shared/graphics/HandwritingHighlight';
import { useVideoDesignSystem } from '@/video-components/16x9/designSystem';
import {
  EyebrowPill,
  SceneCanvas,
  StudioCard,
} from '@/video-components/16x9/components/DesignSystemPrimitives';

export interface ChapterTitleSceneProps {
  scene: SceneBlueprintItem;
  mediaUrl?: string;
  headingFont?: string;
  bodyFont?: string;
  chapterNumber?: number;
  sceneFrame?: number;
  palette?: BackgroundColorPalette;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function ChapterTitleScene({
  scene,
  headingFont = 'Montserrat, "Plus Jakarta Sans", sans-serif',
  bodyFont = 'Plus Jakarta Sans, Inter, sans-serif',
  chapterNumber,
  sceneFrame,
  palette,
}: ChapterTitleSceneProps) {
  const ds = useVideoDesignSystem({
    sceneFrame,
    durationSec: scene.duration,
    palette,
  });

  const rawBadge = chapterNumber ?? scene.numberBadge ?? 1;
  const chNum = typeof rawBadge === 'number' ? rawBadge : parseInt(String(rawBadge), 10) || 1;

  const rawHeading = String(scene.heading || '').trim();
  const narrationFallback = String(scene.narrationSegment?.text || '')
    .trim()
    .split(/\s+/)
    .slice(0, 7)
    .join(' ');
  const headline = rawHeading || narrationFallback;

  const categoryPill = scene.categoryPill || `CHAPTER ${String(chNum).padStart(2, '0')}`;
  const supportingText =
    scene.supportingText && scene.supportingText.trim().toLowerCase() !== headline.toLowerCase()
      ? scene.supportingText.trim()
      : '';

  // Whole-word highlight matching so e.g. "AI" never matches inside "Chain"
  const rawHighlight =
    scene.highlightedWords && typeof scene.highlightedWords[0] === 'string'
      ? scene.highlightedWords[0].trim()
      : '';
  const highlightWord = rawHighlight.length >= 2 ? rawHighlight : '';
  const highlightMatch =
    highlightWord && headline
      ? headline.match(new RegExp(`\\b(${escapeRegExp(highlightWord)})\\b`, 'i'))
      : null;
  const highlightIndex = highlightMatch?.index ?? -1;
  const matchedLength = highlightMatch?.[1]?.length ?? 0;

  // Responsive font size based on heading length
  const baseHeroSize = ds.type.displayHero.fontSize;
  const headlineFontSize =
    headline.length > 75
      ? Math.round(baseHeroSize * 0.72)
      : headline.length > 50
        ? Math.round(baseHeroSize * 0.84)
        : headline.length > 32
          ? Math.round(baseHeroSize * 0.92)
          : baseHeroSize;

  // Staggered fade + slide-up entry animations
  const headlineProgress = ds.motion.headerSpring;
  const headlineOpacity = interpolate(headlineProgress, [0, 1], [0, 1], { extrapolateRight: 'clamp' });
  const headlineTranslateY = interpolate(headlineProgress, [0, 1], [18, 0], { extrapolateRight: 'clamp' });

  const supportProgress = ds.motion.stagger(1, 10, 6);
  const supportOpacity = interpolate(supportProgress, [0, 1], [0, 1], { extrapolateRight: 'clamp' });
  const supportTranslateY = interpolate(supportProgress, [0, 1], [14, 0], { extrapolateRight: 'clamp' });

  return (
    <SceneCanvas
      sceneFrame={sceneFrame}
      durationSec={scene.duration}
      palette={palette}
      accentTone="coral"
      fontFamily={bodyFont}
    >
      <StudioCard
        tone="coral"
        topAccentBar
        elevated
        palette={palette}
        progress={ds.motion.contentSpring}
        style={{
          width: '100%',
          maxWidth: ds.layout.isVertical ? '900px' : '1540px',
          padding: ds.layout.isVertical ? '52px 36px' : '68px 80px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <div style={{ marginBottom: '22px' }}>
          <EyebrowPill
            label={categoryPill}
            tone="coral"
            palette={palette}
            progress={ds.motion.eyebrowSpring}
          />
        </div>

        {headline && (
          <h1
            style={{
              fontFamily: headingFont,
              fontSize: `${headlineFontSize}px`,
              fontWeight: ds.type.displayHero.fontWeight,
              letterSpacing: ds.type.displayHero.letterSpacing,
              lineHeight: ds.type.displayHero.lineHeight,
              color: ds.surface.textPrimary,
              margin: supportingText ? '0 0 20px 0' : 0,
              maxWidth: '1020px',
              opacity: headlineOpacity,
              transform: `translateY(${headlineTranslateY}px)`,
            }}
          >
            {highlightIndex !== -1 && matchedLength > 0 ? (
              <>
                {headline.slice(0, highlightIndex)}
                <HandwritingHighlight
                  text={headline.slice(highlightIndex, highlightIndex + matchedLength)}
                  color="#FFE600"
                  variant="marker_box"
                  delayFrames={8}
                  drawDurationFrames={15}
                />
                {headline.slice(highlightIndex + matchedLength)}
              </>
            ) : (
              headline
            )}
          </h1>
        )}

        {supportingText && (
          <p
            style={{
              fontFamily: bodyFont,
              fontSize: `${ds.type.bodyLg.fontSize}px`,
              fontWeight: 500,
              lineHeight: ds.type.bodyLg.lineHeight,
              color: ds.surface.textSecondary,
              margin: 0,
              maxWidth: '780px',
              opacity: supportOpacity,
              transform: `translateY(${supportTranslateY}px)`,
            }}
          >
            {supportingText}
          </p>
        )}
      </StudioCard>
    </SceneCanvas>
  );
}
