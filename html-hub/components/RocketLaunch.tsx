import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface RocketLaunchProps extends HtmlComponentBaseProps {
  missionTitle?: string;
  target?: string;
}

export const RocketLaunch: React.FC<RocketLaunchProps> = ({
  missionTitle = 'MISSION LIFTOFF · T+00:42',
  target = 'ORBITAL VELOCITY',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const climb = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 16, stiffness: 60 } });
  const rocketY = interpolate(climb, [0, 1], [65, -28]);
  const flame = interpolate(Math.sin(frame * 0.6), [-1, 1], [34, 52]);
  const altitude = Math.round(interpolate(climb, [0, 1], [0, 142]));

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 26, background: 'linear-gradient(180deg, #040814, #0F172A)', border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: '0 24px 64px rgba(0,0,0,0.36)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 290, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ transform: `translateY(${rocketY}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: 0, height: 0, borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderBottom: `36px solid ${theme.accent}` }} />
            <div style={{ width: 44, height: 74, backgroundColor: '#F8FAFC', borderRadius: '0 0 8px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 16, height: 16, borderRadius: '50%', backgroundColor: '#0284C7', border: '3px solid #CBD5E1' }} />
            </div>
            <div style={{ width: 22, height: flame, borderRadius: '0 0 999px 999px', background: 'linear-gradient(180deg, #FDE047, #EA580C, transparent)' }} />
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>{missionTitle}</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#F8FAFC', marginBottom: 18 }}>{target}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={{ padding: 16, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 800 }}>ALTITUDE</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: '#38BDF8', fontFamily: 'monospace' }}>{altitude} km</div>
            </div>
            <div style={{ padding: 16, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 800 }}>THRUST</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: '#10B981', fontFamily: 'monospace' }}>100%</div>
            </div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

