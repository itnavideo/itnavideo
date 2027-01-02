import React from 'react';
import { useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface HeartbeatMonitorProps extends HtmlComponentBaseProps {
  bpm?: number;
  label?: string;
  status?: string;
}

export const HeartbeatMonitor: React.FC<HeartbeatMonitorProps> = ({
  bpm = 74,
  label = 'CARDIAC TELEMETRY · ECG LEAD II',
  status = 'NORMAL SINUS RHYTHM',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);
  const sweepX = (frame * 12) % 900;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div style={{ borderRadius: 24, padding: 34, backgroundColor: transparentBg ? 'transparent' : theme.isDark ? '#050A0E' : theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.48)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontFamily: 'monospace', fontWeight: 800, color: '#34D399', letterSpacing: '0.1em' }}>{label}</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 48, fontFamily: 'monospace', fontWeight: 900, color: '#10B981' }}>{bpm}</span>
            <span style={{ fontSize: 14, fontFamily: 'monospace', fontWeight: 700, color: '#34D399' }}>BPM</span>
          </div>
        </div>

        <div style={{ position: 'relative', height: 220, borderRadius: 14, backgroundColor: '#081218', border: '1px solid rgba(16,185,129,0.2)', overflow: 'hidden' }}>
          <svg viewBox="0 0 900 220" style={{ width: '100%', height: '100%' }}>
            <path
              d="M 0 120 L 120 120 L 150 120 L 165 95 L 180 140 L 195 35 L 210 185 L 225 110 L 245 120 L 420 120 L 450 120 L 465 95 L 480 140 L 495 35 L 510 185 L 525 110 L 545 120 L 720 120 L 750 120 L 765 95 L 780 140 L 795 35 L 810 185 L 825 110 L 845 120 L 900 120"
              fill="none"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </svg>
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: sweepX, width: 32, background: 'linear-gradient(90deg, transparent, rgba(16,185,129,0.35), transparent)' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontFamily: 'monospace', fontWeight: 700, color: '#94A3B8' }}>
          <span style={{ color: '#34D399' }}>● {status}</span>
          <span>SpO2: 99% · BP: 118/76</span>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

