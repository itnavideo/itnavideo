import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface HumanSilhouetteProps extends HtmlComponentBaseProps {
  title?: string;
  pose?: 'standing' | 'focus' | 'growth';
  callouts?: Array<{ label: string; value: string }>;
}

export const HumanSilhouette: React.FC<HumanSilhouetteProps> = ({
  title = 'Human Performance & Focus',
  callouts = [
    { label: 'Cognitive Load', value: 'Optimized' },
    { label: 'Focus Window', value: '90 min' },
    { label: 'Daily Energy', value: '94%' },
  ],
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
  const scanY = interpolate(frame % 50, [0, 50], [10, 90]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 36, alignItems: 'center' }}>
        <div style={{ height: 320, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg viewBox="0 0 120 200" style={{ height: 260 }}>
            <circle cx="60" cy="36" r="18" fill={theme.accent} />
            <path d="M34 68 C34 58 86 58 86 68 L92 122 L76 122 L74 188 L46 188 L44 122 L28 122 Z" fill={theme.isDark ? '#38BDF8' : '#0284C7'} opacity="0.88" />
          </svg>
          <div style={{ position: 'absolute', left: 0, right: 0, top: `${scanY}%`, height: 2, backgroundColor: theme.accent, boxShadow: `0 0 12px ${theme.accent}` }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.1em', color: theme.accent }}>BIOMETRIC PROFILE</span>
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{title}</h3>
          {callouts.map((c) => (
            <div key={c.label} style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: theme.textSecondary }}>{c.label}</span>
              <span style={{ fontSize: 15, fontWeight: 900, color: theme.textPrimary }}>{c.value}</span>
            </div>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

