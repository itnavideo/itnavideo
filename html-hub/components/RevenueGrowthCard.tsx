import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface RevenueGrowthCardProps extends HtmlComponentBaseProps {
  title?: string;
  mrr?: string;
  growthPct?: string;
  months?: Array<{ label: string; value: number; amount: string }>;
}

export const RevenueGrowthCard: React.FC<RevenueGrowthCardProps> = ({
  title = 'Monthly Recurring Revenue',
  mrr = '$148,500',
  growthPct = '+34.2% MoM',
  months = [
    { label: 'Jul', value: 42, amount: '$62k' },
    { label: 'Aug', value: 55, amount: '$81k' },
    { label: 'Sep', value: 68, amount: '$101k' },
    { label: 'Oct', value: 82, amount: '$122k' },
    { label: 'Nov', value: 100, amount: '$148.5k' },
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

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 26 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>REVENUE VELOCITY</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 38, fontWeight: 900, color: theme.textPrimary, lineHeight: 1 }}>{mrr}</div>
            <div style={{ display: 'inline-block', marginTop: 6, padding: '4px 10px', borderRadius: 999, backgroundColor: '#05966922', color: '#10B981', fontSize: 12, fontWeight: 800 }}>
              {growthPct}
            </div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`, gap: 16, height: 190, alignItems: 'end' }}>
          {months.map((m, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 5), fps, config: { damping: 14, stiffness: 110 } });
            const h = interpolate(p, [0, 1], [10, m.value * 1.45]);
            const isLast = idx === months.length - 1;
            return (
              <div key={m.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: isLast ? theme.accent : theme.textSecondary }}>{m.amount}</div>
                <div style={{ width: '100%', height: h, borderRadius: '12px 12px 6px 6px', background: isLast ? `linear-gradient(180deg, ${theme.accent}, #F59E0B)` : theme.surfaceAlt, border: `1.5px solid ${isLast ? theme.accent : theme.border}` }} />
                <div style={{ fontSize: 13, fontWeight: 700, color: theme.textPrimary }}>{m.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

