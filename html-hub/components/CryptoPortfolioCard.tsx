import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CryptoPortfolioCardProps extends HtmlComponentBaseProps {
  title?: string;
  totalValue?: string;
  assets?: Array<{ symbol: string; name: string; share: number; change: string; color: string }>;
}

export const CryptoPortfolioCard: React.FC<CryptoPortfolioCardProps> = ({
  title = 'Digital Asset Portfolio',
  totalValue = '$84,920.40',
  assets = [
    { symbol: 'BTC', name: 'Bitcoin', share: 52, change: '+6.4%', color: '#F59E0B' },
    { symbol: 'ETH', name: 'Ethereum', share: 31, change: '+4.8%', color: '#6366F1' },
    { symbol: 'SOL', name: 'Solana', share: 17, change: '+11.2%', color: '#10B981' },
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
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>CRYPTO ALLOCATION</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: theme.textPrimary, fontFamily: 'monospace' }}>{totalValue}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
          {assets.map((a, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 6), fps, config: { damping: 14, stiffness: 120 } });
            const w = interpolate(p, [0, 1], [0, a.share]);
            return (
              <div key={a.symbol} style={{ borderRadius: 18, padding: 20, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ padding: '4px 10px', borderRadius: 8, backgroundColor: `${a.color}22`, color: a.color, fontSize: 13, fontWeight: 900 }}>{a.symbol}</span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: '#10B981' }}>{a.change}</span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: theme.textPrimary, marginBottom: 4 }}>{a.name}</div>
                <div style={{ fontSize: 26, fontWeight: 900, color: a.color, marginBottom: 10 }}>{a.share}%</div>
                <div style={{ height: 8, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
                  <div style={{ width: `${w}%`, height: '100%', backgroundColor: a.color, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

