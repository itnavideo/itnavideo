import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface MedicalInfographicProps extends HtmlComponentBaseProps {
  title?: string;
  metrics?: Array<{ label: string; value: string; note: string }>;
}

export const MedicalInfographic: React.FC<MedicalInfographicProps> = ({
  title = 'Health & Cellular Recovery Overview',
  metrics = [
    { label: 'Deep Sleep', value: '2h 15m', note: 'Tissue & neural repair' },
    { label: 'Hydration', value: '3.2 L', note: 'Optimal blood viscosity' },
    { label: 'VO2 Max', value: '52.4', note: 'Top 10% aerobic fitness' },
  ],
  palette,
  sceneFrame,
  animationPreset = 'slide',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1140}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(16,185,129,0.16)', color: '#10B981', fontSize: 24, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✚</div>
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{title}</h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 20 }}>
          {metrics.map((m, idx) => {
            const op = interpolate(frame, [6 + idx * 7, 14 + idx * 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={m.label} style={{ opacity: op, padding: 24, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, borderTop: '4px solid #10B981', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 800, textTransform: 'uppercase', color: '#10B981' }}>{m.label}</span>
                <span style={{ fontSize: 36, fontWeight: 900, color: theme.textPrimary }}>{m.value}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: theme.textSecondary }}>{m.note}</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

