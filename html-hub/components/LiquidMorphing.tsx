import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface LiquidMorphingProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
  metricLabel?: string;
  metricValue?: string;
}

export const LiquidMorphing: React.FC<LiquidMorphingProps> = ({
  title = 'Adaptive Fluid Engine',
  subtitle = 'Organic morphing geometry synced frame-by-frame for seamless motion storytelling.',
  metricLabel = 'FLUIDITY INDEX',
  metricValue = '99.4%',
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

  const t = frame * 0.05;
  const r1 = Math.round(48 + Math.sin(t) * 14);
  const r2 = Math.round(52 + Math.cos(t * 1.2) * 14);
  const r3 = Math.round(44 + Math.sin(t * 0.8 + 1) * 16);
  const r4 = Math.round(56 + Math.cos(t * 1.1 + 2) * 14);
  const blobRadius = `${r1}% ${100 - r1}% ${r2}% ${100 - r2}% / ${r3}% ${r4}% ${100 - r4}% ${100 - r3}%`;

  const rB1 = Math.round(55 + Math.cos(t * 0.9) * 15);
  const rB2 = Math.round(45 + Math.sin(t * 1.3) * 15);
  const blob2Radius = `${rB1}% ${100 - rB1}% ${rB2}% ${100 - rB2}% / ${rB2}% ${rB1}% ${100 - rB1}% ${100 - rB2}%`;
  const floatY = interpolate(Math.sin(t * 0.9), [-1, 1], [-10, 10]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 28,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          padding: 36,
          boxShadow: '0 26px 70px rgba(0,0,0,0.22)',
          display: 'grid',
          gridTemplateColumns: '1.15fr 0.85fr',
          gap: 32,
          alignItems: 'center',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 14px', borderRadius: 999, backgroundColor: `${theme.accent}1a`, color: theme.accent, fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', marginBottom: 16 }}>
            LIQUID MORPHING · 30 FPS
          </div>
          <div style={{ fontSize: 40, fontWeight: 900, color: theme.textPrimary, lineHeight: 1.12, marginBottom: 14 }}>
            {title}
          </div>
          <div style={{ fontSize: 17, color: theme.textSecondary, lineHeight: 1.55, marginBottom: 24 }}>
            {subtitle}
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 18, padding: '14px 20px', borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary, letterSpacing: '0.08em' }}>{metricLabel}</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: theme.accent }}>{metricValue}</div>
            </div>
            <div style={{ width: 1, height: 36, backgroundColor: theme.border }} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary, letterSpacing: '0.08em' }}>RADIUS STATE</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary, fontFamily: 'monospace' }}>{r1}% / {r2}% / {r3}%</div>
            </div>
          </div>
        </div>

        <div style={{ height: 300, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div
            style={{
              position: 'absolute',
              width: 250,
              height: 250,
              borderRadius: blob2Radius,
              background: `linear-gradient(135deg, #06B6D444, ${theme.accent}33)`,
              transform: `translate(${floatY * 0.8}px, ${-floatY}px) rotate(${frame * 0.6}deg)`,
              filter: 'blur(2px)',
            }}
          />
          <div
            style={{
              position: 'relative',
              width: 215,
              height: 215,
              borderRadius: blobRadius,
              background: `linear-gradient(135deg, ${theme.accent}, #F59E0B, #EC4899)`,
              boxShadow: `0 24px 60px ${theme.accent}55`,
              transform: `translateY(${floatY}px)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: 900,
              fontSize: 22,
              letterSpacing: '0.04em',
            }}
          >
            MORPH
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

