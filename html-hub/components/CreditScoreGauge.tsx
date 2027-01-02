import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CreditScoreGaugeProps extends HtmlComponentBaseProps {
  title?: string;
  score?: number;
  tier?: string;
  factors?: string[];
}

export const CreditScoreGauge: React.FC<CreditScoreGaugeProps> = ({
  title = 'Financial Credit Rating',
  score = 795,
  tier = 'EXCELLENT',
  factors = ['100% On-Time Payments', '8% Credit Utilization', 'Zero Hard Inquiries'],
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 15, stiffness: 90 } });
  const animatedScore = Math.round(interpolate(p, [0, 1], [300, score]));
  const pct = Math.max(0, Math.min(1, (animatedScore - 300) / 550));
  const arcLen = 251;
  const dashOffset = arcLen * (1 - pct);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 28, alignItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <svg width="240" height="140" viewBox="0 0 220 130" style={{ margin: '0 auto', display: 'block' }}>
            <path d="M 30 110 A 80 80 0 0 1 190 110" fill="none" stroke={theme.border} strokeWidth="18" strokeLinecap="round" />
            <path d="M 30 110 A 80 80 0 0 1 190 110" fill="none" stroke="#10B981" strokeWidth="18" strokeLinecap="round" strokeDasharray={arcLen} strokeDashoffset={dashOffset} />
          </svg>
          <div style={{ fontSize: 52, fontWeight: 900, color: theme.textPrimary, marginTop: -36 }}>{animatedScore}</div>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#10B981', letterSpacing: '0.12em' }}>{tier}</div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>CREDIT TELEMETRY</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 16 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {factors.map((f) => (
              <div key={f} style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 15, fontWeight: 700, color: theme.textPrimary }}>
                ✓ {f}
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

