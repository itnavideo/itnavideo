import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ShippingRouteMapProps extends HtmlComponentBaseProps {
  title?: string;
  ports?: Array<{ port: string; code: string; status: string; done: boolean }>;
}

export const ShippingRouteMap: React.FC<ShippingRouteMapProps> = ({
  title = 'Global Maritime Freight Corridor',
  ports = [
    { port: 'Shanghai', code: 'CNSHA', status: 'Departed', done: true },
    { port: 'Singapore', code: 'SGSIN', status: 'Cleared', done: true },
    { port: 'Suez Canal', code: 'EGSCN', status: 'In Transit', done: true },
    { port: 'Rotterdam', code: 'NLRTM', status: 'ETA 36h', done: false },
  ],
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 90 } });
  const barW = interpolate(p, [0, 1], [0, 74]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: '#38BDF8', letterSpacing: '0.1em', marginBottom: 6 }}>LOGISTICS & TRADE</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 22 }}>{title}</div>
        <div style={{ height: 10, borderRadius: 999, backgroundColor: theme.border, marginBottom: 24, overflow: 'hidden' }}>
          <div style={{ width: `${barW}%`, height: '100%', background: `linear-gradient(90deg, #38BDF8, ${theme.accent})`, borderRadius: 999 }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 }}>
          {ports.map((pt) => (
            <div key={pt.code} style={{ padding: 18, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1.5px solid ${pt.done ? theme.accent : theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 900, color: theme.textSecondary, fontFamily: 'monospace' }}>{pt.code}</div>
              <div style={{ fontSize: 19, fontWeight: 900, color: theme.textPrimary, margin: '4px 0' }}>{pt.port}</div>
              <div style={{ fontSize: 12, fontWeight: 800, color: pt.done ? '#10B981' : theme.accent }}>{pt.status}</div>
            </div>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

