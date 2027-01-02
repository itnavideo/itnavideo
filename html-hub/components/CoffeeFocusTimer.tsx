import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CoffeeFocusTimerProps extends HtmlComponentBaseProps {
  sessionTitle?: string;
  remainingTime?: string;
  streak?: string;
}

export const CoffeeFocusTimer: React.FC<CoffeeFocusTimerProps> = ({
  sessionTitle = 'Deep Work Focus Sprint',
  remainingTime = '24:15',
  streak = '4th Pomodoro Today',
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

  const steamY = interpolate(Math.sin(frame * 0.1), [-1, 1], [0, -10]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={940}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.75fr 1.25fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 210, borderRadius: 20, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: 22, opacity: 0.7, transform: `translateY(${steamY}px)` }}>〰️〰️</div>
          <div style={{ fontSize: 64 }}>☕</div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>PRODUCTIVITY TIMER</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 10 }}>{sessionTitle}</div>
          <div style={{ fontSize: 52, fontWeight: 900, color: theme.accent, fontFamily: 'monospace', marginBottom: 10 }}>{remainingTime}</div>
          <div style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, backgroundColor: '#10B98122', color: '#10B981', fontSize: 13, fontWeight: 800 }}>{streak}</div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

