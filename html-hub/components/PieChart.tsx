import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface PieDatum {
  label: string;
  pct: number;
  color: string;
}

export interface PieChartProps extends HtmlComponentBaseProps {
  title?: string;
  slices?: PieDatum[];
}

const DEFAULT_PIE: PieDatum[] = [
  { label: 'Core Product', pct: 48, color: '#EA580C' },
  { label: 'Enterprise', pct: 27, color: '#0284C7' },
  { label: 'Add-Ons', pct: 15, color: '#10B981' },
  { label: 'Services', pct: 10, color: '#8B5CF6' },
];

export const PieChart: React.FC<PieChartProps> = ({
  title = 'Revenue Breakdown',
  slices = DEFAULT_PIE,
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div
        style={{
          borderRadius: 24,
          padding: 36,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 36,
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              width: 300,
              height: 300,
              borderRadius: '50%',
              background: `conic-gradient(${stops}, ${bgTrack} ${acc.toFixed(1)}deg 360deg)`,
              boxShadow: '0 18px 42px rgba(0,0,0,0.24)',
              border: `4px solid ${theme.surface}`,
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
            {title}
          </h3>
          {slices.map((s, idx) => {
            const delay = 10 + idx * 6;
            const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div
                key={s.label}
                style={{
                  opacity: op,
                  padding: '12px 16px',
                  borderRadius: 12,
                  backgroundColor: theme.surfaceAlt,
                  border: `1px solid ${theme.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ height: 14, width: 14, borderRadius: '50%', backgroundColor: s.color }} />
                  <span style={{ fontSize: 16, fontWeight: 700, color: theme.textPrimary }}>{s.label}</span>
                </div>
                <span style={{ fontSize: 16, fontWeight: 900, color: theme.textPrimary }}>{s.pct}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

