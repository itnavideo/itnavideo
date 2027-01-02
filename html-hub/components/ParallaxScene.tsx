import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ParallaxSceneProps extends HtmlComponentBaseProps {
  title?: string;
  layers?: Array<{ label: string; metric: string }>;
}

export const ParallaxScene: React.FC<ParallaxSceneProps> = ({
  title = 'Multi-Depth Parallax Stage',
  layers = [
    { label: 'FAR LAYER · 0.3x', metric: 'Grid Horizon' },
    { label: 'MID LAYER · 0.7x', metric: 'Motion Cards' },
    { label: 'NEAR LAYER · 1.2x', metric: 'Focal Subject' },
  ],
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

  const drift = interpolate(Math.sin(frame * 0.045), [-1, 1], [-22, 22]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 26,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          padding: 32,
          boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: -20,
            backgroundImage: `radial-gradient(${theme.border} 1.5px, transparent 1.5px)`,
            backgroundSize: '26px 26px',
            transform: `translateX(${drift * 0.35}px)`,
            opacity: 0.65,
          }}
        />
        <div style={{ position: 'relative', zIndex: 2, marginBottom: 22, transform: `translateX(${drift * 0.5}px)` }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: theme.accent, letterSpacing: '0.08em' }}>DEPTH CAMERA DRIFT</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
        </div>

        <div style={{ position: 'relative', zIndex: 3, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 18 }}>
          {layers.map((layer, idx) => {
            const mult = idx === 0 ? 0.35 : idx === 1 ? 0.75 : 1.15;
            return (
              <div
                key={layer.label}
                style={{
                  borderRadius: 18,
                  padding: 22,
                  backgroundColor: idx === 2 ? theme.accent : theme.surfaceAlt,
                  border: `1.5px solid ${idx === 2 ? theme.accent : theme.border}`,
                  color: idx === 2 ? '#FFFFFF' : theme.textPrimary,
                  transform: `translateX(${drift * mult}px)`,
                  boxShadow: idx === 2 ? `0 18px 40px ${theme.accent}44` : '0 10px 24px rgba(0,0,0,0.1)',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.78, letterSpacing: '0.08em', marginBottom: 8 }}>{layer.label}</div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>{layer.metric}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

