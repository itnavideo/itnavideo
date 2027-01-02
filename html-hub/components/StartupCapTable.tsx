import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface StartupCapTableProps extends HtmlComponentBaseProps {
  title?: string;
  valuation?: string;
  holders?: Array<{ group: string; equity: number; shares: string; color: string }>;
}

export const StartupCapTable: React.FC<StartupCapTableProps> = ({
  title = 'Post-Seed Equity Cap Table',
  valuation = '$18.5M Valuation',
  holders = [
    { group: 'Founders', equity: 62, shares: '6.2M', color: '#EA580C' },
    { group: 'Seed Investors', equity: 20, shares: '2.0M', color: '#0284C7' },
    { group: 'ESOP Option Pool', equity: 12, shares: '1.2M', color: '#7C3AED' },
    { group: 'Advisors', equity: 6, shares: '0.6M', color: '#10B981' },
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>EQUITY STRUCTURE</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
          </div>
          <span style={{ padding: '8px 16px', borderRadius: 12, backgroundColor: `${theme.accent}20`, color: theme.accent, fontSize: 15, fontWeight: 900 }}>{valuation}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 }}>
          {holders.map((h, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 6), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={h.group} style={{ padding: 20, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 17, fontWeight: 800, color: theme.textPrimary }}>{h.group}</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: theme.textSecondary }}>{h.shares} shares</span>
                </div>
                <div style={{ fontSize: 30, fontWeight: 900, color: h.color, marginBottom: 10 }}>{h.equity}%</div>
                <div style={{ height: 8, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
                  <div style={{ width: `${interpolate(p, [0, 1], [0, h.equity])}%`, height: '100%', backgroundColor: h.color, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

