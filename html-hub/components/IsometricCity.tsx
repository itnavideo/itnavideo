import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface IsometricCityProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
}

export const IsometricCity: React.FC<IsometricCityProps> = ({
  title = 'Smart City Infrastructure',
  subtitle = '3D isometric skyline with rising towers & live energy grid',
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

  const buildings = [
    { h: 120, color: '#38BDF8', delay: 0 },
    { h: 185, color: theme.accent, delay: 5 },
    { h: 145, color: '#818CF8', delay: 10 },
    { h: 215, color: '#10B981', delay: 15 },
    { h: 155, color: '#F59E0B', delay: 20 },
  ];

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1040}>
      <div style={{ borderRadius: 26, backgroundColor: '#0B1120', border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: '0 24px 64px rgba(0,0,0,0.34)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 26 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#38BDF8', letterSpacing: '0.1em' }}>ISOMETRIC SKYLINE</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC' }}>{title}</div>
          </div>
          <div style={{ fontSize: 14, color: '#94A3B8' }}>{subtitle}</div>
        </div>

        <div style={{ height: 240, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 22, paddingBottom: 12, borderBottom: '2px solid rgba(56,189,248,0.28)' }}>
          {buildings.map((b, idx) => {
            const p = spring({ frame: Math.max(0, frame - b.delay), fps, config: { damping: 14, stiffness: 110 } });
            const curH = interpolate(p, [0, 1], [16, b.h]);
            return (
              <div
                key={idx}
                style={{
                  width: 96,
                  height: curH,
                  borderRadius: '10px 10px 0 0',
                  background: `linear-gradient(180deg, ${b.color}, ${b.color}55)`,
                  border: `1.5px solid ${b.color}`,
                  boxShadow: `0 0 26px ${b.color}33`,
                  padding: 12,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                  alignContent: 'start',
                }}
              >
                {Array.from({ length: 6 }, (_, w) => (
                  <div key={w} style={{ height: 10, borderRadius: 3, backgroundColor: (frame + w + idx) % 24 < 16 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.2)' }} />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

