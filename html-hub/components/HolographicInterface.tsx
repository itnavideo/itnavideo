import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface HolographicInterfaceProps extends HtmlComponentBaseProps {
  systemName?: string;
  stats?: Array<{ label: string; value: string }>;
}

export const HolographicInterface: React.FC<HolographicInterfaceProps> = ({
  systemName = 'HUD CORE · SECTOR 07',
  stats = [
    { label: 'SIGNAL LOCK', value: '99.8%' },
    { label: 'LATENCY', value: '4.2 ms' },
    { label: 'THROUGHPUT', value: '12.4 GB/s' },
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

  const scanY = interpolate((frame % 90) / 90, [0, 1], [-10, 110]);
  const hudCyan = '#22D3EE';

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 22,
          backgroundColor: '#040B14',
          border: `1.5px solid ${hudCyan}66`,
          padding: 30,
          position: 'relative',
          overflow: 'hidden',
          boxShadow: `0 0 40px ${hudCyan}22`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${scanY}%`,
            height: 3,
            background: `linear-gradient(90deg, transparent, ${hudCyan}, transparent)`,
            opacity: 0.75,
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: hudCyan, letterSpacing: '0.14em', fontFamily: 'monospace' }}>{systemName}</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: theme.accent, fontFamily: 'monospace' }}>FRAME #{frame}</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 18 }}>
          {stats.map((s) => (
            <div
              key={s.label}
              style={{
                padding: 20,
                borderRadius: 14,
                backgroundColor: 'rgba(34, 211, 238, 0.06)',
                border: `1px solid ${hudCyan}44`,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em', marginBottom: 8 }}>{s.label}</div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#F8FAFC', fontFamily: 'monospace' }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

