import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface DonutSlice {
  label: string;
  pct: number;
  color: string;
}

export interface DonutChartProps extends HtmlComponentBaseProps {
  title?: string;
  centerValue?: string;
  centerLabel?: string;
  slices?: DonutSlice[];
}

const DEFAULT_SLICES: DonutSlice[] = [
  { label: 'Organic Search', pct: 44, color: '#EA580C' },
  { label: 'YouTube & Shorts', pct: 31, color: '#0EA5E9' },
  { label: 'Direct & Brand', pct: 15, color: '#10B981' },
  { label: 'Referrals', pct: 10, color: '#8B5CF6' },
];

export const DonutChart: React.FC<DonutChartProps> = ({
  title = 'Traffic Acquisition Mix',
  centerValue = '100%',
  centerLabel = 'Total Share',
  slices = DEFAULT_SLICES,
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

  const sweep = interpolate(frame, [4, 42], [0, 360], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  let acc = 0;
  const stops = slices
    .map((s) => {
      const start = acc;
      const end = acc + (s.pct / 100) * sweep;
      acc = end;
      return `${s.color} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
    })
    .join(', ');
  const bgTrack = theme.isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0';

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 24,
          padding: 36,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'grid',
          gridTemplateColumns: '1fr 1.1fr',
          gap: 36,
          alignItems: 'center',
        }}
      >
        {/* Donut Ring */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div
            style={{
              width: 300,
              height: 300,
              borderRadius: '50%',
              background: `conic-gradient(${stops}, ${bgTrack} ${acc.toFixed(1)}deg 360deg)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 16px 40px rgba(0,0,0,0.18)',
            }}
          >
            <div
              style={{
                width: 192,
                height: 192,
                borderRadius: '50%',
                backgroundColor: theme.surface,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ fontSize: 42, fontWeight: 900, color: theme.textPrimary }}>{centerValue}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: theme.textSecondary }}>{centerLabel}</span>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
            {title}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {slices.map((s) => (
              <div
                key={s.label}
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  backgroundColor: theme.surfaceAlt,
                  border: `1px solid ${theme.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ height: 14, width: 14, borderRadius: 4, backgroundColor: s.color }} />
                  <span style={{ fontSize: 16, fontWeight: 700, color: theme.textPrimary }}>{s.label}</span>
                </div>
                <span style={{ fontSize: 16, fontWeight: 900, color: s.color }}>{s.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

