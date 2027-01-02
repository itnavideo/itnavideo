import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface AnimatedTextMaskProps extends HtmlComponentBaseProps {
  kicker?: string;
  headline?: string;
  subline?: string;
}

export const AnimatedTextMask: React.FC<AnimatedTextMaskProps> = ({
  kicker = 'MASKED REVEAL',
  headline = 'Precision Motion Without Keyframes',
  subline = 'Sliding gradient wipe & clip-path typography reveal',
  palette,
  sceneFrame,
  animationPreset = 'fade',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const reveal = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 16, stiffness: 100 } });
  const clipPct = interpolate(reveal, [0, 1], [100, 0]);
  const barX = interpolate(reveal, [0, 1], [0, 100]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div
        style={{
          borderRadius: 24,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          padding: 40,
          boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.12em', marginBottom: 14 }}>{kicker}</div>
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: theme.textPrimary,
              lineHeight: 1.15,
              clipPath: `inset(0 ${clipPct}% 0 0)`,
            }}
          >
            {headline}
          </div>
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${barX}%`,
              width: 5,
              borderRadius: 4,
              backgroundColor: theme.accent,
              opacity: reveal < 0.98 ? 1 : 0,
            }}
          />
        </div>
        <div style={{ fontSize: 17, color: theme.textSecondary }}>{subline}</div>
      </div>
    </MotionFrameContainer>
  );
};

