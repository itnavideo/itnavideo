import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface EcommerceProductCardProps extends HtmlComponentBaseProps {
  badge?: string;
  productName?: string;
  price?: string;
  originalPrice?: string;
  rating?: string;
  features?: string[];
}

export const EcommerceProductCard: React.FC<EcommerceProductCardProps> = ({
  badge = 'BEST SELLER · 40% OFF',
  productName = 'Studio Pro Wireless Mic',
  price = '$149',
  originalPrice = '$249',
  rating = '4.9 ★ (2,410)',
  features = ['48kHz Studio Audio', 'AI Noise Cancel', '24h Battery Case'],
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
  const added = frame >= 36;
  const btnScale = added ? interpolate(spring({ frame: frame - 36, fps, config: { damping: 12 } }), [0, 1], [0.94, 1.04]) : 1;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '1fr 1.2fr' }}>
        <div style={{ background: `linear-gradient(145deg, ${theme.accent}22, ${theme.surfaceAlt})`, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 36, position: 'relative' }}>
          <span style={{ position: 'absolute', top: 20, left: 20, padding: '5px 12px', borderRadius: 999, backgroundColor: theme.accent, color: '#FFFFFF', fontSize: 11, fontWeight: 900 }}>{badge}</span>
          <div style={{ width: 170, height: 170, borderRadius: 28, background: `linear-gradient(135deg, ${theme.accent}, #F59E0B)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', fontSize: 54, fontWeight: 900, boxShadow: '0 20px 44px rgba(234,88,12,0.35)' }}>
            🎙
          </div>
        </div>

        <div style={{ padding: 36, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
          <div>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#F59E0B' }}>{rating}</span>
            <h3 style={{ margin: '6px 0 0', fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{productName}</h3>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 10 }}>
              <span style={{ fontSize: 38, fontWeight: 900, color: theme.textPrimary }}>{price}</span>
              <span style={{ fontSize: 18, fontWeight: 700, color: theme.textSecondary, textDecoration: 'line-through' }}>{originalPrice}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
              {features.map((f) => (
                <span key={f} style={{ padding: '6px 12px', borderRadius: 10, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 13, fontWeight: 700, color: theme.textPrimary }}>
                  ✓ {f}
                </span>
              ))}
            </div>
          </div>

          <div style={{ padding: '14px 24px', borderRadius: 14, backgroundColor: added ? '#10B981' : theme.accent, color: '#FFFFFF', fontSize: 16, fontWeight: 900, textAlign: 'center', transform: `scale(${btnScale})` }}>
            {added ? 'Added to Cart ✓' : 'Add to Cart →'}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

