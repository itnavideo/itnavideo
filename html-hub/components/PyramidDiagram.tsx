import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface PyramidTier {
  label: string;
  desc: string;
  color: string;
}

export interface PyramidDiagramProps extends HtmlComponentBaseProps {
  title?: string;
  tiers?: PyramidTier[];
}

const DEFAULT_TIERS: PyramidTier[] = [
  { label: 'Brand Authority', desc: 'Compounding audience trust', color: '#EA580C' },
  { label: 'Consistent Output', desc: 'Weekly long-form + daily shorts', color: '#0284C7' },
  { label: 'AI Production Engine', desc: 'Automated editing & B-roll', color: '#10B981' },
  { label: 'Clear Positioning', desc: 'Niche expertise & hook clarity', color: '#64748B' },
];

export const PyramidDiagram: React.FC<PyramidDiagramProps> = ({
  title = 'Creator Growth Pyramid',
  tiers = DEFAULT_TIERS,
  palette,
  sceneFrame,
  animationPreset = 'slide',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div
        style={{
          borderRadius: 24,
          padding: 36,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <h3 style={{ margin: 0, fontSize: 30, fontWeight: 900, textAlign: 'center', color: theme.textPrimary, letterSpacing: '-0.02em' }}>
          {title}
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          {tiers.map((tier, idx) => {
            const delay = 6 + (tiers.length - 1 - idx) * 7;
            const pop = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 135 } });
            const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const widthPct = 42 + idx * 18;

            return (
              <div
                key={tier.label}
                style={{
                  opacity: op,
                  transform: `translateY(${interpolate(pop, [0, 1], [14, 0])}px)`,
                  width: `${Math.min(100, widthPct)}%`,
                  padding: '16px 24px',
                  borderRadius: 14,
                  backgroundColor: tier.color,
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  boxShadow: '0 10px 24px rgba(0,0,0,0.16)',
                  boxSizing: 'border-box',
                }}
              >
                <span style={{ fontSize: 18, fontWeight: 900 }}>{tier.label}</span>
                <span style={{ fontSize: 14, fontWeight: 600, opacity: 0.92 }}>{tier.desc}</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

