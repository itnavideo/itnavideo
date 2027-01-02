import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SpecialFxBadgeOverlayProps extends HtmlComponentBaseProps {
  fx?: 'glitch' | 'neon-pill' | 'scanline-hud';
  headline?: string;
  badgeText?: string;
  subtitle?: string;
}

export const SpecialFxBadgeOverlay: React.FC<SpecialFxBadgeOverlayProps> = ({
  fx = 'glitch',
  headline = 'BREAKTHROUGH MOMENT',
  badgeText = 'FX · STUDIO GRADE',
  subtitle = 'RGB chromatic split, neon rim lighting & scanline HUD effects',
  palette,
  sceneFrame,
  animationPreset = 'glow',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const jitter = fx === 'glitch' && frame % 18 < 3 ? Math.sin(frame * 13) * 5 : 0;
  const scanY = interpolate(frame % 45, [0, 45], [0, 100]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div
        style={{
          position: 'relative',
          padding: '54px 60px',
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: '#090D16',
          border: fx === 'neon-pill' ? '2px solid #38BDF8' : '1.5px solid rgba(255,255,255,0.16)',
          boxShadow: fx === 'neon-pill' ? '0 0 44px rgba(56,189,248,0.4)' : '0 24px 64px rgba(0,0,0,0.45)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}
      >
        {fx === 'scanline-hud' ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${scanY}%`,
              height: 3,
              backgroundColor: 'rgba(56,189,248,0.6)',
              boxShadow: '0 0 16px #38BDF8',
              pointerEvents: 'none',
            }}
          />
        ) : null}

        <span
          style={{
            padding: '6px 16px',
            borderRadius: 999,
            fontSize: 12,
            fontFamily: 'monospace',
            fontWeight: 900,
            letterSpacing: '0.14em',
            backgroundColor: 'rgba(234,88,12,0.2)',
            color: theme.accent,
          }}
        >
          {badgeText}
        </span>

        <h2
          style={{
            margin: 0,
            fontSize: 58,
            fontWeight: 900,
            letterSpacing: '-0.02em',
            color: '#FFFFFF',
            transform: `translateX(${jitter}px)`,
            textShadow:
              fx === 'glitch'
                ? '-4px 0 #EF4444, 4px 0 #06B6D4'
                : fx === 'neon-pill'
                  ? '0 0 24px rgba(56,189,248,0.75)'
                  : undefined,
          }}
        >
          {headline}
        </h2>

        <p style={{ margin: 0, fontSize: 18, fontWeight: 500, color: '#94A3B8', maxWidth: 680 }}>
          {subtitle}
        </p>
      </div>
    </MotionFrameContainer>
  );
};

