import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ProductShowcaseProps extends HtmlComponentBaseProps {
  badge?: string;
  title?: string;
  specs?: string[];
}

export const ProductShowcase: React.FC<ProductShowcaseProps> = ({
  badge = 'FLAGSHIP RELEASE',
  title = 'Creator Studio Pro X',
  specs = ['4K 60fps Pipeline', 'Zero-Latency Sync', 'Cloud Render Ready'],
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const floatY = interpolate(Math.sin(frame * 0.08), [-1, 1], [-8, 8]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1040}>
      <div style={{ borderRadius: 28, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 36, boxShadow: '0 26px 70px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 30, alignItems: 'center' }}>
        <div style={{ height: 280, borderRadius: 22, background: `radial-gradient(circle at 50% 45%, ${theme.accent}33, ${theme.surfaceAlt})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
          <div style={{ width: 150, height: 150, borderRadius: 32, background: `linear-gradient(135deg, ${theme.accent}, #F59E0B)`, transform: `translateY(${floatY}px) rotate(-6deg)`, boxShadow: `0 26px 50px ${theme.accent}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', fontSize: 44, fontWeight: 900 }}>
            PRO
          </div>
          <div style={{ width: 130, height: 16, borderRadius: '50%', backgroundColor: 'rgba(0,0,0,0.25)', marginTop: 22, filter: 'blur(4px)' }} />
        </div>
        <div>
          <span style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, backgroundColor: `${theme.accent}1f`, color: theme.accent, fontSize: 12, fontWeight: 900, letterSpacing: '0.08em', marginBottom: 14 }}>{badge}</span>
          <div style={{ fontSize: 38, fontWeight: 900, color: theme.textPrimary, marginBottom: 18 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {specs.map((s) => (
              <div key={s} style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 16, fontWeight: 700, color: theme.textPrimary }}>
                ✓ {s}
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

