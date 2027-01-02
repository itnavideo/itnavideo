import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface KineticHighlightHeadlineProps extends HtmlComponentBaseProps {
  kicker?: string;
  beforeText?: string;
  highlightText?: string;
  afterText?: string;
  footnote?: string;
}

export const KineticHighlightHeadline: React.FC<KineticHighlightHeadlineProps> = ({
  kicker = 'KEY TAKEAWAY',
  beforeText = 'Consistency beats',
  highlightText = 'overnight intensity',
  afterText = 'every single time.',
  footnote = 'Kinetic typography with underline sweep & marker reveal',
  palette,
  sceneFrame,
  animationPreset = 'slide',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const markerWidth = interpolate(frame, [14, 34], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const pop = spring({ frame: Math.max(0, frame - 12), fps, config: { damping: 14, stiffness: 150 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          padding: '48px 56px',
          borderRadius: 24,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <span
          style={{
            padding: '6px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(234,88,12,0.16)',
            color: theme.accent,
            fontSize: 13,
            fontWeight: 900,
            letterSpacing: '0.12em',
          }}
        >
          {kicker}
        </span>

        <h2 style={{ margin: 0, fontSize: 56, fontWeight: 900, lineHeight: 1.2, letterSpacing: '-0.025em', color: theme.textPrimary }}>
          {beforeText}{' '}
          <span
            style={{
              position: 'relative',
              display: 'inline-block',
              padding: '2px 14px',
              transform: `scale(${interpolate(pop, [0, 1], [0.94, 1.03])})`,
              color: '#FFFFFF',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: `${markerWidth}%`,
                backgroundColor: theme.accent,
                borderRadius: 12,
                zIndex: 0,
              }}
            />
            <span style={{ position: 'relative', zIndex: 1 }}>{highlightText}</span>
          </span>{' '}
          {afterText}
        </h2>

        <div style={{ width: `${markerWidth * 0.45}%`, height: 4, borderRadius: 99, backgroundColor: theme.accent, opacity: 0.7 }} />

        <p style={{ margin: 0, fontSize: 18, fontWeight: 600, color: theme.textSecondary }}>
          {footnote}
        </p>
      </div>
    </MotionFrameContainer>
  );
};

