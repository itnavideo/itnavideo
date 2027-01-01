import React from 'react';
import { Img, Loop, OffthreadVideo, interpolate, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { ResponsiveTypography } from '@/video-components/16x9/components/ResponsiveTypography';
import { HighlightText } from '@/video-components/16x9/components/HighlightText';
import { getSlideAnimation } from '@/video-components/16x9/animations/Slide';
import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import type { BackgroundColorPalette } from '@/video-components/backgrounds/BackgroundCatalog';
import { resolveDynamicImageBorder } from '@/video-components/16x9/designSystem';

export interface ImageTextSceneProps {
  scene: SceneBlueprintItem;
  brollUrl?: string;
  headingFont?: string;
  bodyFont?: string;
  palette?: BackgroundColorPalette;
}

import { safeResolveMediaSrc, isVideoMedia } from '@/VideoTypes/utils/safeMedia';

export function ImageTextScene({
  scene,
  brollUrl,
  headingFont = 'Montserrat, sans-serif',
  bodyFont = 'Inter, sans-serif',
  palette,
}: ImageTextSceneProps) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const anim = getSlideAnimation(frame, fps, 'left');
  const kenBurnsScale = interpolate(frame, [0, 150], [1.0, 1.05], { extrapolateRight: 'clamp' });
  const [imgFailed, setImgFailed] = React.useState(false);
  React.useEffect(() => {
    setImgFailed(false);
  }, [brollUrl]);

  // Prevent duplicate narration text rendering
  const supportingBullet = scene.supportingText && scene.supportingText !== scene.narrationSegment?.text
    ? scene.supportingText
    : '';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '80px 140px', // Strict safe area margins (140px X, 80-100px Y)
        zIndex: 10,
        ...anim,
      }}
    >
      <div
        style={{
          maxWidth: '1350px',
          width: '100%',
          borderRadius: '32px',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
          padding: '48px 56px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(56, 189, 248, 0.15)',
          backdropFilter: 'blur(20px)',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ flex: 1, paddingRight: '48px', maxWidth: '720px' }}>
          <ResponsiveTypography
            text={scene.heading || 'VISUAL BREAKDOWN'}
            mode="body"
            fontFamily={headingFont}
            color="#FFFFFF"
            accentColor="#38BDF8"
            availableWidth={650}
            style={{ alignItems: 'flex-start', textAlign: 'left', marginBottom: '20px' }}
          />

          {supportingBullet && (
            <HighlightText
              text={supportingBullet}
              highlightedWords={scene.highlightedWords}
              accentColor="#38BDF8"
              fontFamily={bodyFont}
            />
          )}
        </div>

        <div
          style={{
            width: '450px',
            height: '320px',
            borderRadius: '24px',
            overflow: 'hidden',
            border: resolveDynamicImageBorder(palette?.accent, palette?.isDark ?? true),
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            position: 'relative',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
          }}
        >
          {(() => {
            const resolvedSrc = safeResolveMediaSrc(brollUrl, height > width ? '9:16' : '16:9');
            const isVid = isVideoMedia(brollUrl);
            if (resolvedSrc && (isVid || !imgFailed)) {
              return isVid ? (
                <Loop durationInFrames={120}>
                  <OffthreadVideo
                    src={resolvedSrc}
                    volume={0}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 25%' }}
                  />
                </Loop>
              ) : (
                <Img
                  src={resolvedSrc}
                  alt={scene.heading || 'Scene Visual'}
                  onError={() => setImgFailed(true)}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center 25%',
                    transform: `scale(${kenBurnsScale})`,
                    transformOrigin: 'center 25%',
                    transition: 'transform 0.1s ease-out',
                  }}
                />
              );
            }
            return (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(145deg, rgba(15, 23, 42, 0.92) 0%, rgba(30, 41, 59, 0.88) 100%)',
                  padding: '32px',
                  textAlign: 'center',
                }}
              >
                <span style={{ fontSize: '20px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#E2E8F0' }}>
                  {scene.visualAssetRequirement || ''}
                </span>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
