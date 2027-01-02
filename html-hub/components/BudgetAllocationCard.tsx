import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface BudgetAllocationCardProps extends HtmlComponentBaseProps {
  title?: string;
  totalBudget?: string;
  segments?: Array<{ label: string; pct: number; amount: string; color: string }>;
}

export const BudgetAllocationCard: React.FC<BudgetAllocationCardProps> = ({
  title = 'Q1 Operating Budget Allocation',
  totalBudget = '$250,000',
  segments = [
    { label: 'Engineering & AI', pct: 42, amount: '$105k', color: '#EA580C' },
    { label: 'Growth & Ads', pct: 28, amount: '$70k', color: '#0284C7' },
    { label: 'Cloud Infra', pct: 18, amount: '$45k', color: '#7C3AED' },
    { label: 'Reserve', pct: 12, amount: '$30k', color: '#10B981' },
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
  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 100 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>TREASURY PLAN</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: theme.textPrimary }}>{totalBudget}</div>
        </div>
        <div style={{ height: 28, borderRadius: 14, overflow: 'hidden', display: 'flex', gap: 4, marginBottom: 24 }}>
          {segments.map((s) => (
            <div key={s.label} style={{ width: `${interpolate(p, [0, 1], [0, s.pct])}%`, height: '100%', backgroundColor: s.color, borderRadius: 6 }} />
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 }}>
          {segments.map((s) => (
            <div key={s.label} style={{ padding: 16, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: s.color }} />
                <span style={{ fontSize: 13, fontWeight: 800, color: theme.textPrimary }}>{s.label}</span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: s.color }}>{s.amount}</div>
              <div style={{ fontSize: 12, color: theme.textSecondary, fontWeight: 700 }}>{s.pct}% of total</div>
            </div>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

