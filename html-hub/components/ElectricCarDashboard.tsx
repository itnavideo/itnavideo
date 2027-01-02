import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ElectricCarDashboardProps extends HtmlComponentBaseProps {
  model?: string;
  speedKmh?: number;
  batteryPct?: number;
  rangeKm?: string;
}

export const ElectricCarDashboard: React.FC<ElectricCarDashboardProps> = ({
  model = 'EV PERFORMANCE CLUSTER',
  speedKmh = 108,
  batteryPct = 84,
  rangeKm = '462 km Range',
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 100 } });
  const curSpeed = Math.round(interpolate(p, [0, 1], [0, speedKmh]));

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, backgroundColor: transparentBg ? 'transparent' : '#090D16', border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.34)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: '#38BDF8', letterSpacing: '0.12em' }}>{model}</span>
          <span style={{ padding: '5px 12px', borderRadius: 999, backgroundColor: '#10B98122', color: '#10B981', fontSize: 12, fontWeight: 900 }}>⚡ REGEN ACTIVE</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 18, alignItems: 'center' }}>
          <div style={{ padding: 20, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#94A3B8', marginBottom: 8 }}>BATTERY SOC</div>
            <div style={{ fontSize: 36, fontWeight: 900, color: '#10B981' }}>{batteryPct}%</div>
            <div style={{ fontSize: 13, color: '#CBD5E1', marginTop: 4 }}>{rangeKm}</div>
          </div>
          <div style={{ textAlign: 'center', padding: 20, borderRadius: 18, backgroundColor: 'rgba(56,189,248,0.08)', border: '1.5px solid #38BDF8' }}>
            <div style={{ fontSize: 64, fontWeight: 900, color: '#FFFFFF', lineHeight: 1, fontFamily: 'monospace' }}>{curSpeed}</div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#38BDF8', marginTop: 6 }}>KM / H</div>
          </div>
          <div style={{ padding: 20, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#94A3B8', marginBottom: 8 }}>DRIVE MODE</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: theme.accent }}>SPORT+</div>
            <div style={{ fontSize: 13, color: '#CBD5E1', marginTop: 4 }}>AWD Dual Motor</div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

