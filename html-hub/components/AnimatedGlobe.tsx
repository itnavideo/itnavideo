import React from 'react';
import { useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface AnimatedGlobeProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
  metrics?: Array<{ label: string; value: string }>;
}

export const AnimatedGlobe: React.FC<AnimatedGlobeProps> = ({
  title = 'Worldwide Cloud Infrastructure',
  subtitle = '300+ edge locations serving 1080p renders globally',
  metrics = [
    { label: 'Countries', value: '140+' },
    { label: 'Uptime', value: '99.98%' },
    { label: 'Edge Latency', value: '18 ms' },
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
  const spinX = (frame * 2.2) % 360;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div
        style={{
          borderRadius: 24,
          padding: 40,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'grid',
          gridTemplateColumns: '1fr 1.25fr',
          gap: 36,
          alignItems: 'center',
        }}
      >
        {/* 3D CSS/SVG Rotating Globe */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', height: 320 }}>
          <div
            style={{
              width: 280,
              height: 280,
              borderRadius: '50%',
              background: `radial-gradient(circle at 32% 30%, #38BDF8 0%, #0284C7 45%, #0F172A 100%)`,
              boxShadow: '0 20px 50px rgba(2,132,199,0.35), inset -18px -18px 36px rgba(0,0,0,0.45)',
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Rotating Meridians */}
            {[0, 45, 90, 135].map((offset) => {
              const angle = (spinX + offset) % 180;
              const rx = Math.max(8, Math.abs(Math.cos((angle * Math.PI) / 180)) * 135);
              return (
                <div
                  key={offset}
                  style={{
                    position: 'absolute',
                    width: rx * 2,
                    height: 276,
                    borderRadius: '50%',
                    border: '1.5px solid rgba(255,255,255,0.28)',
                  }}
                />
              );
            })}
            {/* Latitude Rings */}
            {[-70, 0, 70].map((y) => (
              <div
                key={y}
                style={{
                  position: 'absolute',
                  top: `calc(50% + ${y}px)`,
                  left: 0,
                  right: 0,
                  height: 1.5,
                  backgroundColor: 'rgba(255,255,255,0.26)',
                }}
              />
            ))}
          </div>

          {/* Orbiting Satellite Dot */}
          <div
            style={{
              position: 'absolute',
              width: 330,
              height: 120,
              borderRadius: '50%',
              border: `1.5px dashed ${theme.accent}`,
              transform: 'rotate(-16deg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
          >
            <span style={{ height: 14, width: 14, borderRadius: '50%', backgroundColor: theme.accent, marginRight: -7, boxShadow: `0 0 14px ${theme.accent}` }} />
          </div>
        </div>

        {/* Right Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.accent }}>
            GLOBAL REACH
          </span>
          <h3 style={{ margin: 0, fontSize: 34, fontWeight: 900, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
            {title}
          </h3>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 500, color: theme.textSecondary, lineHeight: 1.5 }}>
            {subtitle}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, paddingTop: 8 }}>
            {metrics.map((m) => (
              <div key={m.label} style={{ padding: 14, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
                <div style={{ fontSize: 24, fontWeight: 900, color: theme.textPrimary }}>{m.value}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary, marginTop: 2 }}>{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

