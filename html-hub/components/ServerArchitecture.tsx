import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ServerArchitectureProps extends HtmlComponentBaseProps {
  title?: string;
  tiers?: Array<{ name: string; role: string; status: string; load: number }>;
}

export const ServerArchitecture: React.FC<ServerArchitectureProps> = ({
  title = 'Cloud Run & Serverless Render Cluster',
  tiers = [
    { name: 'API Gateway', role: 'Next.js SSR & Auth', status: 'Healthy', load: 42 },
    { name: 'AI Workforce', role: 'Gemini & Groq Pipeline', status: 'Active', load: 68 },
    { name: 'Video Workers', role: 'Cloud Run + AWS Native', status: 'Scaling', load: 84 },
    { name: 'R2 & S3 CDN', role: '48h Export Storage', status: 'Online', load: 31 },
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{title}</h3>
          <span style={{ padding: '6px 14px', borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.16)', color: '#10B981', fontSize: 13, fontWeight: 900 }}>
            ● 99.99% Uptime
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 18 }}>
          {tiers.map((t, idx) => {
            const delay = 5 + idx * 7;
            const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={t.name} style={{ opacity: op, padding: 20, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 900, color: '#10B981' }}>● {t.status}</span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: theme.textSecondary }}>{t.load}%</span>
                </div>
                <div>
                  <div style={{ fontSize: 19, fontWeight: 800, color: theme.textPrimary }}>{t.name}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: theme.textSecondary, marginTop: 4 }}>{t.role}</div>
                </div>
                <div style={{ height: 6, borderRadius: 99, backgroundColor: theme.border, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${t.load}%`, backgroundColor: idx === 2 ? theme.accent : '#0EA5E9' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

