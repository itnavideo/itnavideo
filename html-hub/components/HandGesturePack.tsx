import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface HandGesturePackProps extends HtmlComponentBaseProps {
  title?: string;
  gestures?: Array<{ icon: string; label: string; action: string }>;
}

export const HandGesturePack: React.FC<HandGesturePackProps> = ({
  title = 'Interactive Action Cues',
  gestures = [
    { icon: '👆', label: 'Tap & Select', action: 'Click CTA' },
    { icon: '👉', label: 'Point Focus', action: 'Highlight Key Fact' },
    { icon: '👍', label: 'Approve', action: '98% Satisfaction' },
    { icon: '🤝', label: 'Partnership', action: 'Deal Closed' },
  ],
  palette,
  sceneFrame,
  animationPreset = 'bounce',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <h3 style={{ margin: 0, fontSize: 30, fontWeight: 900, textAlign: 'center', color: theme.textPrimary }}>{title}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 18 }}>
          {gestures.map((g, idx) => {
            const delay = 5 + idx * 7;
            const pop = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 11, stiffness: 170 } });
            const op = interpolate(frame, [delay, delay + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={g.label} style={{ opacity: op, transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`, padding: 24, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 46 }}>{g.icon}</span>
                <span style={{ fontSize: 17, fontWeight: 800, color: theme.textPrimary }}>{g.label}</span>
                <span style={{ fontSize: 12, fontWeight: 800, color: theme.accent }}>{g.action}</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

