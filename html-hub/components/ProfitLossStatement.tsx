import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ProfitLossStatementProps extends HtmlComponentBaseProps {
  title?: string;
  quarter?: string;
  lines?: Array<{ label: string; amount: string; pct: number; positive: boolean }>;
}

export const ProfitLossStatement: React.FC<ProfitLossStatementProps> = ({
  title = 'Quarterly P&L Summary',
  quarter = 'Q4 FY26',
  lines = [
    { label: 'Gross Revenue', amount: '$420,000', pct: 100, positive: true },
    { label: 'Cost of Goods (COGS)', amount: '-$78,000', pct: 19, positive: false },
    { label: 'Operating Expenses', amount: '-$164,000', pct: 39, positive: false },
    { label: 'Net Operating Profit', amount: '+$178,000', pct: 42, positive: true },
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
          <span style={{ padding: '6px 14px', borderRadius: 999, backgroundColor: `${theme.accent}20`, color: theme.accent, fontSize: 13, fontWeight: 900 }}>{quarter}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {lines.map((l, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 6), fps, config: { damping: 14, stiffness: 110 } });
            const w = interpolate(p, [0, 1], [0, l.pct]);
            const barColor = idx === lines.length - 1 ? '#10B981' : l.positive ? theme.accent : '#64748B';
            return (
              <div key={l.label} style={{ padding: 16, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, color: theme.textPrimary }}>{l.label}</span>
                  <span style={{ fontSize: 18, fontWeight: 900, color: barColor, fontFamily: 'monospace' }}>{l.amount}</span>
                </div>
                <div style={{ height: 8, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
                  <div style={{ width: `${w}%`, height: '100%', backgroundColor: barColor, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

