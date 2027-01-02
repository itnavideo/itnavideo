import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface HandDrawnDoodlesProps extends HtmlComponentBaseProps {
  title?: string;
}

export const HandDrawnDoodles: React.FC<HandDrawnDoodlesProps> = ({
  title = 'Hand-Drawn Doodle Pack',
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

  const draw = interpolate(Math.min(frame, 36), [0, 36], [240, 0]);
  const items = [
    { label: 'Sketch Circle', path: 'M 25 55 C 20 20, 95 15, 100 50 C 104 85, 28 88, 25 55' },
    { label: 'Marker Underline', path: 'M 15 62 Q 60 46 108 60' },
    { label: 'Spark Star', path: 'M 60 14 L 68 42 L 98 46 L 74 64 L 82 92 L 60 74 L 38 92 L 46 64 L 22 46 L 52 42 Z' },
    { label: 'Check Stroke', path: 'M 24 56 L 48 78 L 96 26' },
  ];

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 30, boxShadow: '0 22px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>ORGANIC STROKE ANIMATION</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 22 }}>{title}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
          {items.map((item, idx) => (
            <div key={item.label} style={{ borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, padding: 20, textAlign: 'center' }}>
              <svg width="120" height="104" viewBox="0 0 120 104" style={{ margin: '0 auto 10px', display: 'block' }}>
                <path
                  d={item.path}
                  fill="none"
                  stroke={idx % 2 === 0 ? theme.accent : '#0284C7'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="240"
                  strokeDashoffset={draw}
                />
              </svg>
              <div style={{ fontSize: 14, fontWeight: 800, color: theme.textPrimary }}>{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

