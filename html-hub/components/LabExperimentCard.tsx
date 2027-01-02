import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface LabExperimentCardProps extends HtmlComponentBaseProps {
  title?: string;
  temperature?: string;
  phLevel?: string;
  status?: string;
}

export const LabExperimentCard: React.FC<LabExperimentCardProps> = ({
  title = 'Catalytic Synthesis Trial #12',
  temperature = '37.4 °C',
  phLevel = '7.35 pH',
  status = 'REACTION STABLE',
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

  const fillPct = interpolate(Math.sin(frame * 0.07), [-1, 1], [54, 72]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.75fr 1.25fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 220, borderRadius: 20, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: 24 }}>
          <div style={{ width: 110, height: 155, borderRadius: '10px 10px 26px 26px', border: `3px solid ${theme.textSecondary}`, position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'flex-end' }}>
            <div style={{ width: '100%', height: `${fillPct}%`, background: `linear-gradient(180deg, #38BDF8, ${theme.accent})` }} />
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>LABORATORY TELEMETRY</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 18 }}>{title}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div style={{ padding: 16, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary }}>TEMPERATURE</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#F59E0B' }}>{temperature}</div>
            </div>
            <div style={{ padding: 16, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary }}>ACIDITY</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#38BDF8' }}>{phLevel}</div>
            </div>
          </div>
          <div style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, backgroundColor: '#10B98122', color: '#10B981', fontSize: 12, fontWeight: 900 }}>{status}</div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

