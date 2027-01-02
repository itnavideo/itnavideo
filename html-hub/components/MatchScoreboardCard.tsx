import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface MatchScoreboardCardProps extends HtmlComponentBaseProps {
  league?: string;
  clock?: string;
  homeTeam?: string;
  awayTeam?: string;
  homeScore?: number;
  awayScore?: number;
}

export const MatchScoreboardCard: React.FC<MatchScoreboardCardProps> = ({
  league = 'CHAMPIONS FINAL · LIVE',
  clock = "78:42",
  homeTeam = 'APEX UNITED',
  awayTeam = 'NOVA FC',
  homeScore = 3,
  awayScore = 2,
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 120 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={980}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.24)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>{league}</span>
          <span style={{ padding: '5px 14px', borderRadius: 999, backgroundColor: '#EF444422', color: '#EF4444', fontSize: 13, fontWeight: 900, fontFamily: 'monospace' }}>● {clock}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 22, alignItems: 'center', transform: `scale(${interpolate(p, [0, 1], [0.94, 1])})` }}>
          <div style={{ padding: 22, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1.5px solid ${theme.accent}`, textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: theme.textSecondary, marginBottom: 6 }}>HOME</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: theme.textPrimary }}>{homeTeam}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 64, fontWeight: 900, color: theme.accent, fontFamily: 'monospace' }}>{homeScore}</span>
            <span style={{ fontSize: 32, fontWeight: 900, color: theme.textSecondary }}>:</span>
            <span style={{ fontSize: 64, fontWeight: 900, color: theme.textPrimary, fontFamily: 'monospace' }}>{awayScore}</span>
          </div>
          <div style={{ padding: 22, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: theme.textSecondary, marginBottom: 6 }}>AWAY</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: theme.textPrimary }}>{awayTeam}</div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

