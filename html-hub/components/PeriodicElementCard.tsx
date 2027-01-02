import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface PeriodicElementCardProps extends HtmlComponentBaseProps {
  atomicNumber?: number;
  symbol?: string;
  name?: string;
  atomicMass?: string;
  categoryLabel?: string;
  facts?: string[];
}

export const PeriodicElementCard: React.FC<PeriodicElementCardProps> = ({
  atomicNumber = 14,
  symbol = 'Si',
  name = 'Silicon',
  atomicMass = '28.085 u',
  categoryLabel = 'Metalloid · Semiconductor',
  facts = ['Powers modern microchips & AI GPUs', '2nd most abundant element in Earth crust', '4 valence electrons for crystal bonding'],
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 120 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.75fr 1.25fr', gap: 28, alignItems: 'center' }}>
        <div style={{ borderRadius: 22, padding: 26, background: `linear-gradient(145deg, ${theme.accent}, #0284C7)`, color: '#FFFFFF', transform: `scale(${interpolate(p, [0, 1], [0.9, 1])})` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 900, opacity: 0.9 }}>
            <span>{atomicNumber}</span>
            <span>{atomicMass}</span>
          </div>
          <div style={{ fontSize: 82, fontWeight: 900, lineHeight: 1.05, margin: '12px 0 6px' }}>{symbol}</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{name}</div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>PERIODIC TABLE ELEMENT</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: theme.textPrimary, marginBottom: 16 }}>{categoryLabel}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {facts.map((f) => (
              <div key={f} style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 15, fontWeight: 600, color: theme.textPrimary }}>
                • {f}
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

