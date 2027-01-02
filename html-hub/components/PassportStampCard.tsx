import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface PassportStampCardProps extends HtmlComponentBaseProps {
  title?: string;
  stamps?: Array<{ city: string; code: string; date: string; color: string; rot: number }>;
}

export const PassportStampCard: React.FC<PassportStampCardProps> = ({
  title = 'International Travel Log',
  stamps = [
    { city: 'TOKYO', code: 'HND · JPN', date: '14 MAR 2026', color: '#EA580C', rot: -8 },
    { city: 'PARIS', code: 'CDG · FRA', date: '29 JUN 2026', color: '#0284C7', rot: 6 },
    { city: 'DUBAI', code: 'DXB · UAE', date: '11 NOV 2026', color: '#10B981', rot: -4 },
  ],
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

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>PASSPORT STAMPS</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 24 }}>{title}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 18 }}>
          {stamps.map((s, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 10), fps, config: { damping: 11, stiffness: 160 } });
            return (
              <div
                key={s.city}
                style={{
                  padding: 22,
                  borderRadius: 18,
                  border: `3px dashed ${s.color}`,
                  backgroundColor: `${s.color}12`,
                  textAlign: 'center',
                  transform: `rotate(${s.rot}deg) scale(${interpolate(p, [0, 1], [1.4, 1])})`,
                  opacity: p,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 900, color: s.color, letterSpacing: '0.12em' }}>ARRIVAL VERIFIED</div>
                <div style={{ fontSize: 30, fontWeight: 900, color: s.color, margin: '6px 0' }}>{s.city}</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: theme.textPrimary }}>{s.code}</div>
                <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 4 }}>{s.date}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

