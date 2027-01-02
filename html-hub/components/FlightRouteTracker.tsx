import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface FlightRouteTrackerProps extends HtmlComponentBaseProps {
  flightNo?: string;
  originCode?: string;
  originCity?: string;
  destCode?: string;
  destCity?: string;
  duration?: string;
}

export const FlightRouteTracker: React.FC<FlightRouteTrackerProps> = ({
  flightNo = 'EK 007 · LIVE FLIGHT',
  originCode = 'DXB',
  originCity = 'Dubai',
  destCode = 'LHR',
  destCity = 'London',
  duration = '7h 20m',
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 16, stiffness: 80 } });
  const planePct = interpolate(p, [0, 1], [10, 78]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>{flightNo}</span>
          <span style={{ padding: '5px 12px', borderRadius: 999, backgroundColor: '#10B98122', color: '#10B981', fontSize: 12, fontWeight: 800 }}>ON TIME · {duration}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 24, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 44, fontWeight: 900, color: theme.textPrimary }}>{originCode}</div>
            <div style={{ fontSize: 14, color: theme.textSecondary, fontWeight: 700 }}>{originCity}</div>
          </div>
          <div style={{ position: 'relative', height: 8, borderRadius: 999, backgroundColor: theme.border }}>
            <div style={{ width: `${planePct}%`, height: '100%', borderRadius: 999, backgroundColor: theme.accent }} />
            <div style={{ position: 'absolute', left: `${planePct}%`, top: -14, transform: 'translateX(-50%)', fontSize: 24 }}>✈️</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 44, fontWeight: 900, color: theme.textPrimary }}>{destCode}</div>
            <div style={{ fontSize: 14, color: theme.textSecondary, fontWeight: 700 }}>{destCity}</div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

