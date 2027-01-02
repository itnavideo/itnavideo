import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface GpsNavigationCardProps extends HtmlComponentBaseProps {
  instruction?: string;
  distance?: string;
  eta?: string;
}

export const GpsNavigationCard: React.FC<GpsNavigationCardProps> = ({
  instruction = 'Turn right onto Innovation Blvd',
  distance = '350 m',
  eta = '14 min · 6.8 km',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  const dashOffset = -(frame * 2.4);
  const pulse = interpolate(Math.sin(frame * 0.14), [-1, 1], [0.9, 1.12]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 30, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 26, alignItems: 'center' }}>
        <div style={{ height: 220, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="200" height="170" viewBox="0 0 200 170">
            <path d="M 35 145 L 35 72 Q 35 42 65 42 L 158 42" fill="none" stroke={theme.border} strokeWidth="14" strokeLinecap="round" />
            <path d="M 35 145 L 35 72 Q 35 42 65 42 L 158 42" fill="none" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" strokeDasharray="12 10" strokeDashoffset={dashOffset} />
            <circle cx="158" cy="42" r={10 * pulse} fill={theme.accent} />
          </svg>
        </div>
        <div>
          <div style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 10, backgroundColor: '#10B981', color: '#FFFFFF', fontSize: 18, fontWeight: 900, marginBottom: 14 }}>
            ↱ {distance}
          </div>
          <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary, lineHeight: 1.2, marginBottom: 14 }}>{instruction}</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: theme.textSecondary }}>ETA: {eta}</div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

