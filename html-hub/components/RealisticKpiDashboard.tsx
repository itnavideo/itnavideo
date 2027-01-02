import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface KpiMetricCard {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  delta?: string;
  progressPct?: number;
}

export interface RealisticKpiDashboardProps extends HtmlComponentBaseProps {
  title?: string;
  periodLabel?: string;
  metrics?: KpiMetricCard[];
}

const DEFAULT_METRICS: KpiMetricCard[] = [
  { label: 'Monthly Revenue', value: 48200, prefix: '$', delta: '+34.2%', progressPct: 82 },
  { label: 'Watch Retention', value: 74, suffix: '%', delta: '+18.5%', progressPct: 74 },
  { label: 'Videos Exported', value: 1240, delta: '+52.0%', progressPct: 90 },
  { label: 'Avg Render Time', value: 46, suffix: 's', delta: '-41% faster', progressPct: 88 },
];

export const RealisticKpiDashboard: React.FC<RealisticKpiDashboardProps> = ({
  title = 'Performance Overview',
  periodLabel = 'Last 30 Days',
  metrics = DEFAULT_METRICS,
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

  const countProg = interpolate(frame, [6, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
    <div style={{ width: '100%', maxWidth: 1060, margin: '0 auto', userSelect: 'none', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
        <h3 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', color: theme.textPrimary }}>
          {title}
        </h3>
        <span
          style={{
            padding: '7px 16px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 700,
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
            color: theme.textSecondary,
          }}
        >
          {periodLabel}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 22 }}>
        {metrics.slice(0, 4).map((m, idx) => {
          const delay = idx * 6;
          const cardProg = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 16, stiffness: 130 },
          });
          const cardOpacity = interpolate(frame, [delay, delay + 10], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const cardY = interpolate(cardProg, [0, 1], [18, 0]);
          const animatedVal = Math.round(m.value * countProg).toLocaleString('en-US');
          const barWidth = Math.round((m.progressPct ?? 75) * countProg);

          return (
            <div
              key={idx}
              className="rounded-2xl p-6 shadow-xl flex flex-col justify-between gap-4"
              style={{
                opacity: cardOpacity,
                transform: `translateY(${cardY}px)`,
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold uppercase tracking-wider" style={{ color: theme.textSecondary }}>
                  {m.label}
                </span>
                {m.delta ? (
                  <span
                    className="px-2.5 py-1 rounded-full text-xs font-extrabold"
                    style={{
                      backgroundColor: 'rgba(16, 185, 129, 0.15)',
                      color: '#10B981',
                    }}
                  >
                    {m.delta}
                  </span>
                ) : null}
              </div>

              <div className="text-5xl font-black tracking-tight tabular-nums" style={{ color: theme.textPrimary }}>
                {m.prefix || ''}
                {animatedVal}
                {m.suffix || ''}
              </div>

              <div
                className="h-2.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: idx === 0 ? theme.accent : '#10B981',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </MotionFrameContainer>
  );
};

