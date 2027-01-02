import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ChemicalReactionCardProps extends HtmlComponentBaseProps {
  title?: string;
  reactants?: string;
  catalyst?: string;
  products?: string;
  energyNote?: string;
}

export const ChemicalReactionCard: React.FC<ChemicalReactionCardProps> = ({
  title = 'Photosynthesis Reaction',
  reactants = '6CO₂ + 6H₂O',
  catalyst = 'Sunlight + Chlorophyll',
  products = 'C₆H₁₂O₆ + 6O₂',
  energyNote = 'Endothermic · +2,870 kJ/mol',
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

  const p = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 120 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>CHEMICAL EQUATION</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</div>
          </div>
          <span style={{ padding: '6px 14px', borderRadius: 999, backgroundColor: '#10B98122', color: '#10B981', fontSize: 12, fontWeight: 800 }}>{energyNote}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 18, alignItems: 'center' }}>
          <div style={{ padding: 24, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary, marginBottom: 8 }}>REACTANTS</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{reactants}</div>
          </div>
          <div style={{ textAlign: 'center', transform: `scale(${interpolate(p, [0, 1], [0.8, 1])})` }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: theme.accent, marginBottom: 6 }}>{catalyst}</div>
            <div style={{ fontSize: 34, fontWeight: 900, color: theme.accent }}>→</div>
          </div>
          <div style={{ padding: 24, borderRadius: 18, backgroundColor: `${theme.accent}18`, border: `1.5px solid ${theme.accent}`, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: theme.accent, marginBottom: 8 }}>PRODUCTS</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{products}</div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

