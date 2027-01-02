import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface GlassmorphicOrbSceneProps extends HtmlComponentBaseProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  metricBadge?: string;
}

export const GlassmorphicOrbScene: React.FC<GlassmorphicOrbSceneProps> = ({
  eyebrow = 'NEXT-GEN MOTION',
  title = 'Liquid Glass & Ambient Depth',
  subtitle = 'Pure CSS layered gradients, morphing geometry, and frosted surface hierarchy.',
  metricBadge = '60 FPS Smooth',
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

  const orb1X = interpolate(frame, [0, 90], [-40, 40]);
  const orb2X = interpolate(frame, [0, 90], [40, -35]);
  const morphRadius = `${44 + Math.sin(frame / 14) * 10}% ${56 - Math.sin(frame / 14) * 10}% ${52 + Math.cos(frame / 12) * 8}% ${48 - Math.cos(frame / 12) * 8}%`;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          position: 'relative',
          height: 540,
          borderRadius: 28,
          overflow: 'hidden',
          backgroundColor: theme.isDark ? '#070B14' : '#F1F5F9',
          border: `1.5px solid ${theme.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Subtle Technical Dot Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(circle, ${theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)'} 1.25px, transparent 1.25px)`,
            backgroundSize: '32px 32px',
          }}
        />

        {/* Morphing Liquid Orbs */}
        <div
          style={{
            position: 'absolute',
            left: '14%',
            top: '12%',
            width: 320,
            height: 320,
            borderRadius: morphRadius,
            background: `linear-gradient(135deg, ${theme.accent}, #F59E0B)`,
            opacity: 0.72,
            transform: `translateX(${orb1X}px)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: '14%',
            bottom: '10%',
            width: 340,
            height: 340,
            borderRadius: morphRadius,
            background: 'linear-gradient(135deg, #0284C7, #7C3AED)',
            opacity: 0.65,
            transform: `translateX(${orb2X}px)`,
          }}
        />

        {/* Frosted Glass Center Card */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            maxWidth: 820,
            padding: '44px 52px',
            borderRadius: 24,
            backgroundColor: theme.isDark ? 'rgba(15, 23, 42, 0.68)' : 'rgba(255, 255, 255, 0.75)',
            backdropFilter: 'blur(22px)',
            border: `1.5px solid ${theme.isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.85)'}`,
            boxShadow: '0 24px 64px rgba(0,0,0,0.28)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span
            style={{
              padding: '5px 14px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: '0.12em',
              backgroundColor: 'rgba(234,88,12,0.18)',
              color: theme.accent,
            }}
          >
            {eyebrow} · {metricBadge}
          </span>
          <h3 style={{ margin: 0, fontSize: 44, fontWeight: 900, letterSpacing: '-0.02em', color: theme.textPrimary }}>
            {title}
          </h3>
          <p style={{ margin: 0, fontSize: 18, fontWeight: 500, lineHeight: 1.5, color: theme.textSecondary, maxWidth: 640 }}>
            {subtitle}
          </p>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

