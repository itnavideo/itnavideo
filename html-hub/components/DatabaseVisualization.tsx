import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface DatabaseVisualizationProps extends HtmlComponentBaseProps {
  title?: string;
  collections?: Array<{ name: string; records: string; engine: string }>;
}

export const DatabaseVisualization: React.FC<DatabaseVisualizationProps> = ({
  title = 'Hybrid Database Architecture',
  collections = [
    { name: 'users & credits', records: 'ACID + RLS', engine: 'PostgreSQL' },
    { name: 'render_jobs', records: 'Real-time Ledger', engine: 'PostgreSQL' },
    { name: 'video_audit_reports', records: '30d TTL Telemetry', engine: 'MongoDB Atlas' },
    { name: 'outputs (48h MP4)', records: 'Edge Signed URLs', engine: 'Cloudflare R2' },
  ],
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

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <h3 style={{ margin: 0, fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{title}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18 }}>
          {collections.map((c, idx) => {
            const delay = 6 + idx * 7;
            const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={c.name} style={{ opacity: op, padding: 22, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', alignItems: 'center', gap: 18 }}>
                <div style={{ width: 46, height: 52, borderRadius: 12, backgroundColor: idx === 2 ? '#10B981' : idx === 3 ? theme.accent : '#0284C7', display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', padding: '6px 8px', boxSizing: 'border-box', flexShrink: 0 }}>
                  <div style={{ height: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.85)' }} />
                  <div style={{ height: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.65)' }} />
                  <div style={{ height: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.45)' }} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color: theme.accent }}>{c.engine}</div>
                  <div style={{ fontSize: 19, fontWeight: 800, color: theme.textPrimary, fontFamily: 'monospace', marginTop: 2 }}>{c.name}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: theme.textSecondary, marginTop: 2 }}>{c.records}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

