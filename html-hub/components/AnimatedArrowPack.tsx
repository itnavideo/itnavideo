import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface AnimatedArrowPackProps extends HtmlComponentBaseProps {
  title?: string;
}

export const AnimatedArrowPack: React.FC<AnimatedArrowPackProps> = ({
  title = 'Animated Direction & Flow Arrows',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const dashOffset = -(frame * 2.5);
  const pulseX = interpolate(Math.sin(frame * 0.12), [-1, 1], [-6, 6]);
  const arrows = [
    { label: 'Growth Vector', path: 'M 18 76 L 96 24 M 96 24 L 74 24 M 96 24 L 94 44' },
    { label: 'Curved Callout', path: 'M 18 70 Q 55 12 98 52 M 98 52 L 82 54 M 98 52 L 94 36' },
    { label: 'Flow Loop', path: 'M 24 52 A 34 28 0 1 1 92 52 M 92 52 L 80 42 M 92 52 L 102 42' },
    { label: 'Target Pointer', path: 'M 16 50 L 98 50 M 98 50 L 80 34 M 98 50 L 80 66' },
  ];

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 30, boxShadow: '0 22px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>DIRECTIONAL CONNECTORS</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 22 }}>{title}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
          {arrows.map((a, idx) => (
            <div key={a.label} style={{ borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, padding: 20, textAlign: 'center' }}>
              <svg width="116" height="96" viewBox="0 0 116 96" style={{ margin: '0 auto 10px', display: 'block', transform: `translateX(${idx === 3 ? pulseX : 0}px)` }}>
                <path
                  d={a.path}
                  fill="none"
                  stroke={idx % 2 === 0 ? theme.accent : '#059669'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="10 8"
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div style={{ fontSize: 14, fontWeight: 800, color: theme.textPrimary }}>{a.label}</div>
            </div>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

