import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CandleDatum {
  open: number;
  close: number;
  high: number;
  low: number;
}

export interface StockMarketChartProps extends HtmlComponentBaseProps {
  ticker?: string;
  price?: string;
  changeLabel?: string;
  candles?: CandleDatum[];
}

const DEFAULT_CANDLES: CandleDatum[] = [
  { open: 40, close: 48, high: 52, low: 36 },
  { open: 48, close: 44, high: 51, low: 41 },
  { open: 44, close: 56, high: 60, low: 42 },
  { open: 56, close: 64, high: 68, low: 54 },
  { open: 64, close: 60, high: 67, low: 57 },
  { open: 60, close: 76, high: 80, low: 58 },
  { open: 76, close: 88, high: 92, low: 74 },
  { open: 88, close: 95, high: 99, low: 85 },
];

export const StockMarketChart: React.FC<StockMarketChartProps> = ({
  ticker = 'NVDA · NASDAQ',
  price = '$148.62',
  changeLabel = '+6.48% Today',
  candles = DEFAULT_CANDLES,
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 24,
          padding: 34,
          backgroundColor: transparentBg ? 'transparent' : theme.isDark ? '#0A0E17' : theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.45)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span style={{ fontSize: 16, fontWeight: 800, color: theme.textSecondary, letterSpacing: '0.06em' }}>{ticker}</span>
            <span style={{ fontSize: 38, fontWeight: 900, color: theme.textPrimary, fontVariantNumeric: 'tabular-nums' }}>{price}</span>
          </div>
          <span style={{ padding: '7px 16px', borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.18)', color: '#34D399', fontSize: 14, fontWeight: 900 }}>
            ▲ {changeLabel}
          </span>
        </div>

        <div style={{ height: 300, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', gap: 18, padding: '16px 12px', borderTop: '1px solid rgba(255,255,255,0.08)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          {candles.map((c, idx) => {
            const delay = 4 + idx * 5;
            const op = interpolate(frame, [delay, delay + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const isUp = c.close >= c.open;
            const color = isUp ? '#10B981' : '#EF4444';
            const bodyBottom = Math.min(c.open, c.close);
            const bodyH = Math.max(8, Math.abs(c.close - c.open));

            return (
              <div key={idx} style={{ flex: 1, height: '100%', position: 'relative', opacity: op, display: 'flex', justifyContent: 'center' }}>
                <div style={{ position: 'absolute', bottom: `${c.low}%`, height: `${c.high - c.low}%`, width: 3, backgroundColor: color, opacity: 0.7 }} />
                <div style={{ position: 'absolute', bottom: `${bodyBottom}%`, height: `${bodyH}%`, width: 36, borderRadius: 6, backgroundColor: color, boxShadow: `0 0 14px ${color}55` }} />
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

