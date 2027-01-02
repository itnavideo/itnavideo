import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface FunnelStageItem {
  stage: string;
  count: string;
  rateLabel: string;
  widthPct: number;
  tone?: 'sky' | 'violet' | 'accent' | 'emerald';
}

export interface RealisticSalesFunnelProps extends HtmlComponentBaseProps {
  title?: string;
  roiBadge?: string;
  stages?: FunnelStageItem[];
}

const DEFAULT_STAGES: FunnelStageItem[] = [
  { stage: '1. Impressions & Reach', count: '120,000', rateLabel: '100%', widthPct: 100, tone: 'sky' },
  { stage: '2. Engaged Viewers', count: '44,500', rateLabel: '37.1% CTR', widthPct: 76, tone: 'violet' },
  { stage: '3. Qualified Leads', count: '8,400', rateLabel: '18.8% Opt-in', widthPct: 54, tone: 'accent' },
  { stage: '4. Paid Customers', count: '1,680', rateLabel: '20.0% Close', widthPct: 36, tone: 'emerald' },
];

export const RealisticSalesFunnel: React.FC<RealisticSalesFunnelProps> = ({
  title = 'Conversion & Growth Funnel',
  roiBadge = '4.2x ROI',
  stages = DEFAULT_STAGES,
  palette,
  sceneFrame,
  animationPreset = 'slide',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const toneColor = (tone?: FunnelStageItem['tone']) => {
    if (tone === 'emerald') return '#10B981';
    if (tone === 'violet') return '#8B5CF6';
    if (tone === 'sky') return '#0EA5E9';
    return theme.accent;
  };

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1180}>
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
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
            {title}
          </h3>
          <span style={{ padding: '7px 16px', borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.16)', color: '#10B981', fontSize: 14, fontWeight: 900 }}>
            {roiBadge}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {stages.map((st, idx) => {
            const delay = 6 + idx * 8;
            const prog = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 130 } });
            const w = st.widthPct * interpolate(prog, [0, 1], [0.2, 1]);
            const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const color = toneColor(st.tone);

            return (
              <div key={idx} style={{ opacity: op, display: 'grid', gridTemplateColumns: '260px 1fr 140px', gap: 18, alignItems: 'center' }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: theme.textPrimary }}>{st.stage}</span>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <div
                    style={{
                      width: `${w}%`,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      fontSize: 18,
                      fontWeight: 900,
                      boxShadow: '0 8px 20px rgba(0,0,0,0.16)',
                    }}
                  >
                    {st.count}
                  </div>
                </div>
                <span style={{ textAlign: 'right', fontSize: 14, fontWeight: 800, color }}>{st.rateLabel}</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

