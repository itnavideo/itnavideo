import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SmartwatchHealthRingProps extends HtmlComponentBaseProps {
  title?: string;
  moveKcal?: string;
  exerciseMin?: string;
  bpm?: string;
}

export const SmartwatchHealthRing: React.FC<SmartwatchHealthRingProps> = ({
  title = 'Daily Activity Rings',
  moveKcal = '540 / 600 kcal',
  exerciseMin = '42 / 45 min',
  bpm = '72 BPM',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 90 } });
  const r1 = 327 * (1 - interpolate(p, [0, 1], [0, 0.88]));
  const r2 = 239 * (1 - interpolate(p, [0, 1], [0, 0.82]));

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={940}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: 28, alignItems: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: 190, height: 220, borderRadius: 42, backgroundColor: '#090D16', border: `4px solid ${theme.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="140" height="140" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="52" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="12" />
              <circle cx="70" cy="70" r="52" fill="none" stroke="#EF4444" strokeWidth="12" strokeLinecap="round" strokeDasharray="327" strokeDashoffset={r1} transform="rotate(-90 70 70)" />
              <circle cx="70" cy="70" r="38" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="12" />
              <circle cx="70" cy="70" r="38" fill="none" stroke="#10B981" strokeWidth="12" strokeLinecap="round" strokeDasharray="239" strokeDashoffset={r2} transform="rotate(-90 70 70)" />
            </svg>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>WEARABLE TELEMETRY</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary, marginBottom: 18 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 16, fontWeight: 800, color: '#EF4444' }}>Move: {moveKcal}</div>
            <div style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 16, fontWeight: 800, color: '#10B981' }}>Exercise: {exerciseMin}</div>
            <div style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 16, fontWeight: 800, color: theme.accent }}>Heart Rate: {bpm}</div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

