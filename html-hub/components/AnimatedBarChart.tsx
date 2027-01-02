import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface BarDatum {
  label: string;
  value: number;
  highlight?: boolean;
}

export interface AnimatedBarChartProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
  unitSuffix?: string;
  bars?: BarDatum[];
}

const DEFAULT_BARS: BarDatum[] = [
  { label: 'Q1', value: 42 },
  { label: 'Q2', value: 58 },
  { label: 'Q3', value: 74 },
  { label: 'Q4', value: 96, highlight: true },
  { label: 'Q1 Next', value: 118, highlight: true },
];

export const AnimatedBarChart: React.FC<AnimatedBarChartProps> = ({
  title = 'Quarterly Revenue Growth',
  subtitle = 'Animated bar chart with baseline grid & peak highlight',
  unitSuffix = 'K',
  bars = DEFAULT_BARS,
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  variant = 'gradient',
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);
  const maxVal = Math.max(1, ...bars.map((b) => b.value));

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1160}>
      <div
        style={{
          borderRadius: 24,
          padding: 36,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 30, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
              {title}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 600, color: theme.textSecondary }}>
              {subtitle}
            </p>
          </div>
          <span style={{ padding: '6px 14px', borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.16)', color: '#10B981', fontSize: 13, fontWeight: 900 }}>
            +181% YoY
          </span>
        </div>

        <div style={{ height: 320, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', gap: 24, padding: '24px 16px 8px', borderBottom: `2px solid ${theme.border}`, position: 'relative' }}>
          {bars.map((b, idx) => {
            const delay = 6 + idx * 6;
            const prog = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 15, stiffness: 125 } });
            const hPct = (b.value / maxVal) * 100 * interpolate(prog, [0, 1], [0.05, 1]);
            const displayVal = Math.round(b.value * interpolate(prog, [0, 1], [0, 1]));

            const barBg =
              variant === 'outline'
                ? 'transparent'
                : b.highlight
                  ? variant === 'gradient'
                    ? `linear-gradient(180deg, ${theme.accent}, #F59E0B)`
                    : theme.accent
                  : theme.isDark
                    ? 'rgba(148,163,184,0.28)'
                    : '#CBD5E1';

            return (
              <div key={b.label} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                <span style={{ fontSize: 16, fontWeight: 900, color: b.highlight ? theme.accent : theme.textPrimary, fontVariantNumeric: 'tabular-nums' }}>
                  {displayVal}{unitSuffix}
                </span>
                <div
                  style={{
                    width: '68%',
                    maxWidth: 96,
                    height: `${Math.max(4, hPct)}%`,
                    borderRadius: '12px 12px 4px 4px',
                    background: barBg,
                    border: variant === 'outline' ? `3px solid ${b.highlight ? theme.accent : theme.textSecondary}` : 'none',
                    boxShadow: b.highlight ? `0 12px 28px rgba(234,88,12,0.28)` : undefined,
                  }}
                />
                <span style={{ fontSize: 14, fontWeight: 800, color: theme.textSecondary }}>{b.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

