import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ChampionshipTrophyCardProps extends HtmlComponentBaseProps {
  eventTitle?: string;
  winner?: string;
  record?: string;
  mvp?: string;
}

export const ChampionshipTrophyCard: React.FC<ChampionshipTrophyCardProps> = ({
  eventTitle = 'WORLD SERIES 2026',
  winner = 'APEX TITANS',
  record = '18W - 2L Season Record',
  mvp = 'MVP: Alex Rivera (42 PTS)',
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 12, stiffness: 120 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={940}>
      <div style={{ borderRadius: 26, background: 'linear-gradient(135deg, #1E1B4B, #0F172A)', border: '2px solid #FACC15', padding: 38, boxShadow: transparentBg ? 'none' : '0 26px 70px rgba(250,204,21,0.22)', textAlign: 'center', transform: `scale(${interpolate(p, [0, 1], [0.9, 1])})` }}>
        <div style={{ fontSize: 56, marginBottom: 10 }}>🏆</div>
        <div style={{ fontSize: 13, fontWeight: 900, color: '#FACC15', letterSpacing: '0.14em', marginBottom: 8 }}>{eventTitle}</div>
        <div style={{ fontSize: 46, fontWeight: 900, color: '#FFFFFF', marginBottom: 10 }}>{winner}</div>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#CBD5E1', marginBottom: 16 }}>{record}</div>
        <div style={{ display: 'inline-block', padding: '8px 18px', borderRadius: 999, backgroundColor: 'rgba(250,204,21,0.16)', border: '1px solid #FACC15', color: '#FDE047', fontSize: 14, fontWeight: 900 }}>
          {mvp}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

