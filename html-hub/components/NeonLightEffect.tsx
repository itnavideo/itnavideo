import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface NeonLightEffectProps extends HtmlComponentBaseProps {
  headline?: string;
  tag?: string;
  subtext?: string;
}

export const NeonLightEffect: React.FC<NeonLightEffectProps> = ({
  headline = 'NEON OVERDRIVE',
  tag = 'HIGH-VOLTAGE CALLOUT',
  subtext = 'Dual-tube glow aura with deterministic pulse modulation',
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

  const pulse = interpolate(Math.sin(frame * 0.14), [-1, 1], [0.65, 1]);
  const secondary = '#06B6D4';

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div
        style={{
          borderRadius: 28,
          backgroundColor: '#05070E',
          padding: 42,
          border: `2px solid ${theme.accent}`,
          boxShadow: `0 0 ${28 * pulse}px ${theme.accent}88, inset 0 0 ${24 * pulse}px ${secondary}44`,
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '6px 16px',
            borderRadius: 999,
            border: `1.5px solid ${secondary}`,
            color: secondary,
            fontSize: 12,
            fontWeight: 900,
            letterSpacing: '0.14em',
            boxShadow: `0 0 16px ${secondary}66`,
            marginBottom: 18,
          }}
        >
          {tag}
        </div>
        <div
          style={{
            fontSize: 56,
            fontWeight: 900,
            letterSpacing: '0.06em',
            color: '#FFFFFF',
            textShadow: `0 0 14px ${theme.accent}, 0 0 34px ${theme.accent}`,
            marginBottom: 12,
          }}
        >
          {headline}
        </div>
        <div style={{ fontSize: 17, color: '#94A3B8', fontWeight: 500 }}>{subtext}</div>
        <div style={{ marginTop: 26, height: 4, borderRadius: 999, background: `linear-gradient(90deg, transparent, ${secondary}, ${theme.accent}, transparent)`, opacity: pulse }} />
      </div>
    </MotionFrameContainer>
  );
};

