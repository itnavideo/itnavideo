import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface KineticTypographyProps extends HtmlComponentBaseProps {
  words?: string[];
  highlightIndex?: number;
  caption?: string;
}

export const KineticTypography: React.FC<KineticTypographyProps> = ({
  words = ['CREATE', 'FASTER', 'SCALE', 'SMARTER'],
  highlightIndex = 1,
  caption = 'Beat-synced kinetic typography with staggered spring emphasis',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 26,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          padding: 40,
          boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
          textAlign: 'center',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginBottom: 24 }}>
          {words.map((word, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 8), fps, config: { damping: 12, stiffness: 150 } });
            const isHi = idx === highlightIndex;
            return (
              <div
                key={`${word}-${idx}`}
                style={{
                  padding: '12px 24px',
                  borderRadius: 16,
                  backgroundColor: isHi ? theme.accent : theme.surfaceAlt,
                  border: `1.5px solid ${isHi ? theme.accent : theme.border}`,
                  color: isHi ? '#FFFFFF' : theme.textPrimary,
                  fontSize: 44,
                  fontWeight: 900,
                  letterSpacing: '-0.02em',
                  transform: `translateY(${interpolate(p, [0, 1], [28, 0])}px) scale(${interpolate(p, [0, 1], [0.85, 1])})`,
                  opacity: interpolate(p, [0, 1], [0, 1]),
                }}
              >
                {word}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 16, fontWeight: 600, color: theme.textSecondary }}>{caption}</div>
      </div>
    </MotionFrameContainer>
  );
};

