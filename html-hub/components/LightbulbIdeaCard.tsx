import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface LightbulbIdeaCardProps extends HtmlComponentBaseProps {
  kicker?: string;
  headline?: string;
  points?: string[];
}

export const LightbulbIdeaCard: React.FC<LightbulbIdeaCardProps> = ({
  kicker = 'AHA! MOMENT',
  headline = 'One Idea Can 10x Retention',
  points = ['Hook viewers in the first 3 seconds', 'Replace static slides with living motion', 'End with a clear visual payoff'],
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

  const glow = interpolate(Math.sin(frame * 0.12), [-1, 1], [0.55, 1]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.7fr 1.3fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 220, borderRadius: 20, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 112, height: 112, borderRadius: '50%', background: 'radial-gradient(circle, #FDE047, #F59E0B)', boxShadow: `0 0 ${46 * glow}px #FACC15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 54 }}>
            💡
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#F59E0B', letterSpacing: '0.1em', marginBottom: 8 }}>{kicker}</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary, marginBottom: 16 }}>{headline}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {points.map((pt) => (
              <div key={pt} style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 15, fontWeight: 700, color: theme.textPrimary }}>
                ✦ {pt}
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

