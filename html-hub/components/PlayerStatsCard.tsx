import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface PlayerStatsCardProps extends HtmlComponentBaseProps {
  playerName?: string;
  role?: string;
  overall?: number;
  attributes?: Array<{ label: string; score: number }>;
}

export const PlayerStatsCard: React.FC<PlayerStatsCardProps> = ({
  playerName = 'Marcus Vance',
  role = 'STRIKER · #10',
  overall = 94,
  attributes = [
    { label: 'Speed', score: 96 },
    { label: 'Accuracy', score: 92 },
    { label: 'Stamina', score: 89 },
    { label: 'Tactical IQ', score: 95 },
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '0.75fr 1.25fr', gap: 28, alignItems: 'center' }}>
        <div style={{ padding: 26, borderRadius: 20, background: `linear-gradient(155deg, ${theme.accent}, #B45309)`, color: '#FFFFFF', textAlign: 'center' }}>
          <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.12em', opacity: 0.9 }}>OVERALL</div>
          <div style={{ fontSize: 74, fontWeight: 900, lineHeight: 1.05, margin: '8px 0' }}>{overall}</div>
          <div style={{ fontSize: 22, fontWeight: 900 }}>{playerName}</div>
          <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>{role}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {attributes.map((a, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 5), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={a.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, color: theme.textPrimary, marginBottom: 6 }}>
                  <span>{a.label}</span>
                  <span style={{ color: theme.accent }}>{a.score}</span>
                </div>
                <div style={{ height: 10, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
                  <div style={{ width: `${interpolate(p, [0, 1], [0, a.score])}%`, height: '100%', backgroundColor: theme.accent, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

