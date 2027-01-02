import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface EsportsLeaderboardProps extends HtmlComponentBaseProps {
  title?: string;
  teams?: Array<{ rank: number; name: string; wins: number; points: string }>;
}

export const EsportsLeaderboard: React.FC<EsportsLeaderboardProps> = ({
  title = 'Global Championship Standings',
  teams = [
    { rank: 1, name: 'Team Zenith', wins: 14, points: '2,840 PTS' },
    { rank: 2, name: 'Vortex Gaming', wins: 12, points: '2,610 PTS' },
    { rank: 3, name: 'Obsidian Five', wins: 11, points: '2,420 PTS' },
    { rank: 4, name: 'Pulse Esports', wins: 9, points: '2,150 PTS' },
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
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>TOURNAMENT LEADERBOARD</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 20 }}>{title}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {teams.map((t, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 6), fps, config: { damping: 14, stiffness: 120 } });
            const isFirst = t.rank === 1;
            return (
              <div key={t.name} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 100px 140px', alignItems: 'center', padding: '14px 18px', borderRadius: 14, backgroundColor: isFirst ? `${theme.accent}1f` : theme.surfaceAlt, border: `1.5px solid ${isFirst ? theme.accent : theme.border}`, transform: `translateX(${interpolate(p, [0, 1], [-18, 0])}px)`, opacity: p }}>
                <span style={{ fontSize: 20, fontWeight: 900, color: isFirst ? theme.accent : theme.textSecondary }}>#{t.rank}</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: theme.textPrimary }}>{t.name}</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#10B981' }}>{t.wins}W</span>
                <span style={{ fontSize: 16, fontWeight: 900, color: theme.textPrimary, textAlign: 'right', fontFamily: 'monospace' }}>{t.points}</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

