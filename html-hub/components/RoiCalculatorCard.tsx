import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface RoiCalculatorCardProps extends HtmlComponentBaseProps {
  title?: string;
  invested?: string;
  returned?: string;
  roiMultiplier?: string;
  paybackDays?: string;
}

export const RoiCalculatorCard: React.FC<RoiCalculatorCardProps> = ({
  title = 'Campaign Return on Investment',
  invested = '$2,500',
  returned = '$14,250',
  roiMultiplier = '5.7x ROI',
  paybackDays = '11 Days',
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
  const barW = interpolate(p, [0, 1], [0, 86]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>ROI BREAKDOWN</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
          </div>
          <div style={{ padding: '10px 18px', borderRadius: 14, backgroundColor: '#10B98122', color: '#10B981', fontSize: 24, fontWeight: 900 }}>
            {roiMultiplier}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16, marginBottom: 22 }}>
          <div style={{ padding: 18, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: theme.textSecondary }}>AD SPEND</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{invested}</div>
          </div>
          <div style={{ padding: 18, borderRadius: 16, backgroundColor: `${theme.accent}18`, border: `1.5px solid ${theme.accent}` }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: theme.accent }}>REVENUE GENERATED</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{returned}</div>
          </div>
          <div style={{ padding: 18, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: theme.textSecondary }}>PAYBACK PERIOD</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: '#10B981' }}>{paybackDays}</div>
          </div>
        </div>
        <div style={{ height: 14, borderRadius: 999, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, overflow: 'hidden' }}>
          <div style={{ width: `${barW}%`, height: '100%', background: `linear-gradient(90deg, ${theme.accent}, #10B981)`, borderRadius: 999 }} />
        </div>
      </div>
    </MotionFrameContainer>
  );
};

