import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface GamingHudOverlayProps extends HtmlComponentBaseProps {
  playerTag?: string;
  hp?: number;
  shield?: number;
  score?: string;
}

export const GamingHudOverlay: React.FC<GamingHudOverlayProps> = ({
  playerTag = 'CYBER_PILOT_01',
  hp = 88,
  shield = 74,
  score = '24,850 PTS',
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

  const sweep = (frame * 4) % 360;
  const pulse = interpolate(Math.sin(frame * 0.14), [-1, 1], [0.8, 1]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 22, backgroundColor: transparentBg ? 'transparent' : '#050914', border: '1.5px solid #22D3EE66', padding: 30, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.36)', display: 'grid', gridTemplateColumns: '1.3fr 0.7fr', gap: 24, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 900, color: '#22D3EE', fontFamily: 'monospace', letterSpacing: '0.1em' }}>{playerTag}</span>
            <span style={{ fontSize: 20, fontWeight: 900, color: '#FACC15', fontFamily: 'monospace' }}>{score}</span>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, color: '#10B981', marginBottom: 6 }}>
              <span>HEALTH INTEGRITY</span><span>{hp}%</span>
            </div>
            <div style={{ height: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div style={{ width: `${hp}%`, height: '100%', backgroundColor: '#10B981', opacity: pulse }} />
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, color: '#38BDF8', marginBottom: 6 }}>
              <span>ENERGY SHIELD</span><span>{shield}%</span>
            </div>
            <div style={{ height: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div style={{ width: `${shield}%`, height: '100%', backgroundColor: '#38BDF8' }} />
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: 150, height: 150, borderRadius: '50%', border: '2px solid #22D3EE', backgroundColor: 'rgba(34,211,238,0.08)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 2, height: 70, backgroundColor: '#22D3EE', transformOrigin: 'bottom center', transform: `translateY(-35px) rotate(${sweep}deg)` }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: theme.accent, position: 'absolute' }} />
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

