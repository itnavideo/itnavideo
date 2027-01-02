import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CircularInfographicProps extends HtmlComponentBaseProps {
  centerTitle?: string;
  items?: Array<{ title: string; desc: string; color: string }>;
}

const DEFAULT_ITEMS = [
  { title: '1. Hook', desc: 'Capture attention in first 3s', color: '#EA580C' },
  { title: '2. Story', desc: 'Build clear narrative arc', color: '#0284C7' },
  { title: '3. Proof', desc: 'Show data & real visuals', color: '#10B981' },
  { title: '4. Motion', desc: 'Kinetic text & smooth cuts', color: '#8B5CF6' },
  { title: '5. CTA', desc: 'Drive action & retention', color: '#F59E0B' },
];

export const CircularInfographic: React.FC<CircularInfographicProps> = ({
  centerTitle = '5-Pillar System',
  items = DEFAULT_ITEMS,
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

  const sweep = interpolate(frame, [4, 38], [0, 360], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const segDeg = sweep / items.length;
  const stops = items.map((it, i) => `${it.color} ${(i * segDeg).toFixed(1)}deg ${((i + 1) * segDeg).toFixed(1)}deg`).join(', ');

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1160}>
      <div
        style={{
          borderRadius: 24,
          padding: 36,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'grid',
          gridTemplateColumns: '1fr 1.2fr',
          gap: 36,
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              width: 310,
              height: 310,
              borderRadius: '50%',
              background: `conic-gradient(${stops}, transparent ${sweep.toFixed(1)}deg 360deg)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 18px 44px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ width: 176, height: 176, borderRadius: '50%', backgroundColor: theme.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 16 }}>
              <span style={{ fontSize: 24, fontWeight: 900, color: theme.textPrimary }}>{centerTitle}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((it, idx) => {
            const delay = 8 + idx * 6;
            const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div
                key={it.title}
                style={{
                  opacity: op,
                  padding: '12px 18px',
                  borderRadius: 14,
                  backgroundColor: theme.surfaceAlt,
                  borderLeft: `5px solid ${it.color}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 17, fontWeight: 800, color: theme.textPrimary }}>{it.title}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: theme.textSecondary }}>{it.desc}</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

