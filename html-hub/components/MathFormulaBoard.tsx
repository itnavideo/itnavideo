import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface MathFormulaBoardProps extends HtmlComponentBaseProps {
  title?: string;
  formula?: string;
  variables?: Array<{ symbol: string; meaning: string }>;
}

export const MathFormulaBoard: React.FC<MathFormulaBoardProps> = ({
  title = "Einstein's Mass-Energy Equivalence",
  formula = 'E = mc²',
  variables = [
    { symbol: 'E', meaning: 'Total relativistic energy (Joules)' },
    { symbol: 'm', meaning: 'Rest mass of object (kg)' },
    { symbol: 'c', meaning: 'Speed of light (299,792,458 m/s)' },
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
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 110 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={980}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>MATHEMATICAL THEOREM</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 20 }}>{title}</div>
        <div style={{ padding: '24px 32px', borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1.5px solid ${theme.accent}`, textAlign: 'center', fontSize: 58, fontWeight: 900, color: theme.accent, fontFamily: 'serif', marginBottom: 22, transform: `scale(${interpolate(p, [0, 1], [0.92, 1])})` }}>
          {formula}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}>
          {variables.map((v) => (
            <div key={v.symbol} style={{ padding: 16, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 24, fontWeight: 900, color: theme.accent, fontFamily: 'serif', marginBottom: 4 }}>{v.symbol}</div>
              <div style={{ fontSize: 13, color: theme.textSecondary, lineHeight: 1.4 }}>{v.meaning}</div>
            </div>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

