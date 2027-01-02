import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface DnaHelixVisualizerProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
  pairs?: Array<{ left: string; right: string; color: string }>;
}

export const DnaHelixVisualizer: React.FC<DnaHelixVisualizerProps> = ({
  title = 'DNA Double Helix Sequence',
  subtitle = 'Base-pair hydrogen bonding & helical twist simulation',
  pairs = [
    { left: 'A', right: 'T', color: '#38BDF8' },
    { left: 'G', right: 'C', color: '#EA580C' },
    { left: 'T', right: 'A', color: '#10B981' },
    { left: 'C', right: 'G', color: '#A855F7' },
    { left: 'A', right: 'T', color: '#38BDF8' },
    { left: 'G', right: 'C', color: '#EA580C' },
  ],
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={980}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 28, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 18, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
          {pairs.map((p, idx) => {
            const phase = frame * 0.08 + idx * 0.7;
            const span = interpolate(Math.cos(phase), [-1, 1], [32, 140]);
            return (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <span style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: p.color, color: '#FFFFFF', fontSize: 13, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{p.left}</span>
                <div style={{ width: span, height: 5, borderRadius: 999, background: `linear-gradient(90deg, ${p.color}, ${theme.accent})` }} />
                <span style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: theme.accent, color: '#FFFFFF', fontSize: 13, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{p.right}</span>
              </div>
            );
          })}
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>MOLECULAR GENETICS</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: theme.textPrimary, marginBottom: 12 }}>{title}</div>
          <div style={{ fontSize: 16, color: theme.textSecondary, lineHeight: 1.55, marginBottom: 20 }}>{subtitle}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ padding: 14, borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary }}>BASE PAIRS</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#38BDF8' }}>A–T / G–C</div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary }}>HELIX PITCH</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#10B981' }}>3.4 nm</div>
            </div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

