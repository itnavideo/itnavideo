import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ParticleSystemProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
  particleCount?: number;
}

export const ParticleSystem: React.FC<ParticleSystemProps> = ({
  title = 'Particle Field Simulation',
  subtitle = 'Deterministic 32-node orbital energy system',
  particleCount = 32,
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

  const particles = Array.from({ length: particleCount }, (_, i) => {
    const angle = (i / particleCount) * Math.PI * 2 + frame * (0.018 + (i % 4) * 0.004);
    const ring = 65 + (i % 4) * 34 + Math.sin(frame * 0.06 + i) * 10;
    const x = Math.cos(angle) * ring * 1.45;
    const y = Math.sin(angle) * ring * 0.85;
    const size = 5 + (i % 4) * 3;
    const opacity = interpolate(Math.sin(frame * 0.08 + i * 0.7), [-1, 1], [0.35, 1]);
    return { id: i, x, y, size, opacity, color: i % 3 === 0 ? theme.accent : i % 3 === 1 ? '#38BDF8' : '#A855F7' };
  });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1040}>
      <div
        style={{
          borderRadius: 26,
          backgroundColor: theme.isDark ? '#090D16' : '#0F172A',
          border: `1.5px solid ${theme.border}`,
          padding: 28,
          boxShadow: '0 26px 70px rgba(0,0,0,0.35)',
          position: 'relative',
          overflow: 'hidden',
          height: 390,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 3 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#38BDF8', letterSpacing: '0.1em' }}>PARTICLE TELEMETRY</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: '#F8FAFC' }}>{title}</div>
          </div>
          <div style={{ padding: '7px 14px', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)', color: '#E2E8F0', fontSize: 13, fontWeight: 700 }}>
            {particleCount} Active Nodes
          </div>
        </div>

        <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', width: 220, height: 220, borderRadius: '50%', border: '1px dashed rgba(56,189,248,0.28)' }} />
          <div style={{ position: 'absolute', width: 340, height: 200, borderRadius: '50%', border: `1px solid ${theme.accent}33` }} />
          {particles.map((p) => (
            <div
              key={p.id}
              style={{
                position: 'absolute',
                width: p.size,
                height: p.size,
                borderRadius: '50%',
                backgroundColor: p.color,
                opacity: p.opacity,
                boxShadow: `0 0 14px ${p.color}`,
                transform: `translate(${p.x}px, ${p.y}px)`,
              }}
            />
          ))}
          <div style={{ zIndex: 2, padding: '12px 22px', borderRadius: 16, backgroundColor: 'rgba(15,23,42,0.84)', border: `1px solid ${theme.accent}66`, backdropFilter: 'blur(8px)', textAlign: 'center' }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#F8FAFC' }}>{subtitle}</div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

