import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface TournamentBracketCardProps extends HtmlComponentBaseProps {
  title?: string;
  champion?: string;
}

export const TournamentBracketCard: React.FC<TournamentBracketCardProps> = ({
  title = 'Grand Finals Knockout Bracket',
  champion = 'APEX UNITED',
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

  const p = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 110 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>KNOCKOUT STAGE</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 24 }}>{title}</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {['Apex United (3)', 'Storm FC (1)', 'Nova FC (2)', 'Titan SC (0)'].map((team, idx) => (
              <div key={team} style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${idx === 0 || idx === 2 ? theme.accent : theme.border}`, fontSize: 15, fontWeight: 800, color: theme.textPrimary }}>
                {team}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
            <div style={{ padding: '16px 18px', borderRadius: 14, backgroundColor: `${theme.accent}1a`, border: `1.5px solid ${theme.accent}`, fontSize: 17, fontWeight: 900, color: theme.textPrimary }}>
              Finalist A: Apex United
            </div>
            <div style={{ padding: '16px 18px', borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 17, fontWeight: 800, color: theme.textPrimary }}>
              Finalist B: Nova FC
            </div>
          </div>
          <div style={{ padding: 26, borderRadius: 20, background: `linear-gradient(135deg, ${theme.accent}, #F59E0B)`, color: '#FFFFFF', textAlign: 'center', transform: `scale(${interpolate(p, [0, 1], [0.88, 1])})` }}>
            <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.12em', marginBottom: 6 }}>CHAMPION</div>
            <div style={{ fontSize: 28, fontWeight: 900 }}>🏆 {champion}</div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

