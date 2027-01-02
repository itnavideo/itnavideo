import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface AnimatedComparisonProps extends HtmlComponentBaseProps {
  leftTitle?: string;
  rightTitle?: string;
  rows?: Array<{ metric: string; leftPct: number; rightPct: number; leftText: string; rightText: string }>;
}

export const AnimatedComparison: React.FC<AnimatedComparisonProps> = ({
  leftTitle = 'Manual Editing',
  rightTitle = 'Itnavideo AI',
  rows = [
    { metric: 'Production Speed', leftPct: 24, rightPct: 96, leftText: '4 hrs', rightText: '2 mins' },
    { metric: 'Visual Retention', leftPct: 48, rightPct: 92, leftText: '48%', rightText: '92%' },
    { metric: 'Caption Accuracy', leftPct: 65, rightPct: 99, leftText: '65%', rightText: '99%' },
  ],
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div style={{ borderRadius: 26, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 22 }}>
          <div style={{ padding: '12px 18px', borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 18, fontWeight: 900, color: theme.textSecondary, textAlign: 'center' }}>
            {leftTitle}
          </div>
          <div style={{ padding: '12px 18px', borderRadius: 14, backgroundColor: theme.accent, fontSize: 18, fontWeight: 900, color: '#FFFFFF', textAlign: 'center' }}>
            {rightTitle}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {rows.map((r, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 8), fps, config: { damping: 14, stiffness: 110 } });
            const lW = interpolate(p, [0, 1], [0, r.leftPct]);
            const rW = interpolate(p, [0, 1], [0, r.rightPct]);
            return (
              <div key={r.metric} style={{ padding: 16, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: theme.textPrimary, marginBottom: 10 }}>{r.metric}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: theme.textSecondary, marginBottom: 6 }}>
                      <span>Before</span><span>{r.leftText}</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
                      <div style={{ width: `${lW}%`, height: '100%', backgroundColor: '#64748B', borderRadius: 999 }} />
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, color: theme.accent, marginBottom: 6 }}>
                      <span>After</span><span>{r.rightText}</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
                      <div style={{ width: `${rW}%`, height: '100%', backgroundColor: theme.accent, borderRadius: 999 }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

