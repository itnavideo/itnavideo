import React from 'react';
import { useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SolarSystemProps extends HtmlComponentBaseProps {
  title?: string;
}

export const SolarSystem: React.FC<SolarSystemProps> = ({
  title = 'Orbital Solar System',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const planets = [
    { name: 'Mercury', r: 58, size: 10, speed: 0.06, color: '#94A3B8' },
    { name: 'Earth', r: 92, size: 15, speed: 0.04, color: '#38BDF8' },
    { name: 'Mars', r: 126, size: 13, speed: 0.028, color: '#F97316' },
    { name: 'Saturn', r: 162, size: 19, speed: 0.018, color: '#FACC15' },
  ];

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 26, backgroundColor: '#050814', border: `1.5px solid ${theme.border}`, padding: 30, boxShadow: '0 24px 64px rgba(0,0,0,0.38)', display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 24, alignItems: 'center' }}>
        <div style={{ height: 340, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'radial-gradient(circle, #FDE047, #EA580C)', boxShadow: '0 0 42px #F59E0B' }} />
          {planets.map((pl) => {
            const a = frame * pl.speed;
            const x = Math.cos(a) * pl.r;
            const y = Math.sin(a) * pl.r * 0.72;
            return (
              <React.Fragment key={pl.name}>
                <div style={{ position: 'absolute', width: pl.r * 2, height: pl.r * 2 * 0.72, borderRadius: '50%', border: '1px dashed rgba(148,163,184,0.28)' }} />
                <div style={{ position: 'absolute', width: pl.size, height: pl.size, borderRadius: '50%', backgroundColor: pl.color, boxShadow: `0 0 14px ${pl.color}`, transform: `translate(${x}px, ${y}px)` }} />
              </React.Fragment>
            );
          })}
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#FACC15', letterSpacing: '0.1em', marginBottom: 8 }}>SPACE & ORBITAL</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC', marginBottom: 18 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {planets.map((pl) => (
              <div key={pl.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: pl.color }} />
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#F8FAFC' }}>{pl.name}</span>
                </div>
                <span style={{ fontSize: 12, color: '#94A3B8', fontFamily: 'monospace' }}>r={pl.r}px</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

