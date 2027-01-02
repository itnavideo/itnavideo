import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CurrencyExchangeCardProps extends HtmlComponentBaseProps {
  title?: string;
  baseAmount?: string;
  rates?: Array<{ code: string; flag: string; converted: string; rate: string; delta: string }>;
}

export const CurrencyExchangeCard: React.FC<CurrencyExchangeCardProps> = ({
  title = 'Global FX Conversion Rates',
  baseAmount = '$1,000 USD',
  rates = [
    { code: 'EUR', flag: '🇪🇺', converted: '€918.40', rate: '0.9184', delta: '+0.4%' },
    { code: 'GBP', flag: '🇬🇧', converted: '£786.20', rate: '0.7862', delta: '+0.2%' },
    { code: 'INR', flag: '🇮🇳', converted: '₹84,650', rate: '84.65', delta: '+0.6%' },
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
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>FX EXCHANGE DESK</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
          </div>
          <div style={{ padding: '8px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 16, fontWeight: 900, color: theme.textPrimary }}>
            Base: {baseAmount}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
          {rates.map((r, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 6), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={r.code} style={{ padding: 20, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, transform: `translateY(${interpolate(p, [0, 1], [16, 0])}px)`, opacity: p }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 18, fontWeight: 900, color: theme.textPrimary }}>{r.flag} {r.code}</span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#10B981' }}>{r.delta}</span>
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: theme.accent, fontFamily: 'monospace', marginBottom: 4 }}>{r.converted}</div>
                <div style={{ fontSize: 12, color: theme.textSecondary, fontFamily: 'monospace' }}>1 USD = {r.rate} {r.code}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

