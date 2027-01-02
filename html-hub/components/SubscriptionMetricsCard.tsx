import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SubscriptionMetricsCardProps extends HtmlComponentBaseProps {
  title?: string;
  metrics?: Array<{ label: string; value: string; delta: string; sub: string }>;
}

export const SubscriptionMetricsCard: React.FC<SubscriptionMetricsCardProps> = ({
  title = 'SaaS Unit Economics',
  metrics = [
    { label: 'LTV : CAC Ratio', value: '5.4x', delta: '+0.8x', sub: 'Target > 3.0x' },
    { label: 'Net Dollar Retention', value: '128%', delta: '+6%', sub: 'Expansion driven' },
    { label: 'Monthly Churn', value: '1.4%', delta: '-0.5%', sub: 'Best-in-class' },
    { label: 'CAC Payback', value: '4.2 mo', delta: '-1.1 mo', sub: 'Fast recovery' },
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1040}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>RECURRING HEALTH</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 22 }}>{title}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
          {metrics.map((m, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 5), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={m.label} style={{ padding: 20, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, transform: `translateY(${interpolate(p, [0, 1], [14, 0])}px)`, opacity: p }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: theme.textSecondary, marginBottom: 10 }}>{m.label}</div>
                <div style={{ fontSize: 32, fontWeight: 900, color: theme.textPrimary, marginBottom: 6 }}>{m.value}</div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#10B981', marginBottom: 4 }}>{m.delta}</div>
                <div style={{ fontSize: 12, color: theme.textSecondary }}>{m.sub}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

