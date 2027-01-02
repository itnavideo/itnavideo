import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps, type HtmlVisualVariant } from '../types';

export type GeometryShapeKind = 'circle' | 'ring' | 'hexagon' | 'cube' | 'blob';

export interface AnimatedGeometryPackProps extends HtmlComponentBaseProps {
  shape?: GeometryShapeKind;
  variant?: HtmlVisualVariant;
  centerLabel?: string;
  subLabel?: string;
}

export const AnimatedGeometryPack: React.FC<AnimatedGeometryPackProps> = ({
  shape = 'ring',
  variant = 'gradient',
  centerLabel = '360° MOTION',
  subLabel = 'Solid · Outline · Gradient · Neon · Glass',
  palette,
  sceneFrame,
  animationPreset = 'float',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const rot = (frame * 1.4) % 360;
  const morphRadius = `${42 + Math.sin(frame / 10) * 12}% ${58 - Math.sin(frame / 10) * 12}% ${54 + Math.cos(frame / 12) * 10}% ${46 - Math.cos(frame / 12) * 10}%`;

  const fillBg =
    variant === 'solid'
      ? theme.accent
      : variant === 'gradient'
        ? `linear-gradient(135deg, ${theme.accent}, #7C3AED)`
        : variant === 'glass'
          ? 'rgba(255,255,255,0.12)'
          : 'transparent';

  const borderStyle =
    variant === 'outline'
      ? `6px solid ${theme.accent}`
      : variant === 'neon'
        ? `4px solid #38BDF8`
        : variant === 'glass'
          ? '2px solid rgba(255,255,255,0.35)'
          : 'none';

  const glowShadow =
    variant === 'neon'
      ? '0 0 36px rgba(56,189,248,0.65), inset 0 0 24px rgba(56,189,248,0.35)'
      : '0 24px 60px rgba(0,0,0,0.28)';

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28, padding: 24 }}>
        {/* Multi-Variant Geometric Stage */}
        <div style={{ position: 'relative', width: 320, height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* Outer Orbit Ring */}
          <div
            style={{
              position: 'absolute',
              inset: -24,
              borderRadius: '50%',
              border: `2px dashed ${theme.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)'}`,
              transform: `rotate(${rot}deg)`,
            }}
          />

          {shape === 'ring' || shape === 'circle' ? (
            <div
              style={{
                width: 280,
                height: 280,
                borderRadius: '50%',
                background: shape === 'ring' ? 'transparent' : fillBg,
                border: shape === 'ring' ? `24px solid ${variant === 'neon' ? '#38BDF8' : theme.accent}` : borderStyle,
                boxShadow: glowShadow,
                backdropFilter: variant === 'glass' ? 'blur(18px)' : undefined,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ fontSize: 28, fontWeight: 900, color: shape === 'circle' && (variant === 'solid' || variant === 'gradient') ? '#FFFFFF' : theme.textPrimary }}>
                {centerLabel}
              </span>
            </div>
          ) : shape === 'blob' ? (
            <div
              style={{
                width: 300,
                height: 280,
                borderRadius: morphRadius,
                background: fillBg,
                border: borderStyle,
                boxShadow: glowShadow,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ fontSize: 26, fontWeight: 900, color: variant === 'solid' || variant === 'gradient' ? '#FFFFFF' : theme.textPrimary }}>
                {centerLabel}
              </span>
            </div>
          ) : (
            <div
              style={{
                width: 240,
                height: 240,
                borderRadius: shape === 'cube' ? 28 : 48,
                background: fillBg,
                border: borderStyle,
                boxShadow: glowShadow,
                transform: `perspective(900px) rotateX(${interpolate(frame, [0, 90], [18, -12])}deg) rotateY(${rot * 0.4}deg)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ fontSize: 26, fontWeight: 900, color: variant === 'solid' || variant === 'gradient' ? '#FFFFFF' : theme.textPrimary }}>
                {centerLabel}
              </span>
            </div>
          )}
        </div>

        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: theme.accent }}>
            {shape.toUpperCase()} · {variant.toUpperCase()} VARIANT
          </span>
          <p style={{ margin: '6px 0 0', fontSize: 16, fontWeight: 600, color: theme.textSecondary }}>
            {subLabel}
          </p>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

