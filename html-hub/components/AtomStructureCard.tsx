import React from 'react';
import { useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface AtomStructureCardProps extends HtmlComponentBaseProps {
  elementName?: string;
  protons?: number;
  neutrons?: number;
  electrons?: number;
}

export const AtomStructureCard: React.FC<AtomStructureCardProps> = ({
  elementName = 'Carbon-12 Atom',
  protons = 6,
  neutrons = 6,
  electrons = 6,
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

  const orbits = [0, 60, -60];

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={980}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 260, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 34, height: 34, borderRadius: '50%', background: `radial-gradient(circle, #FDE047, ${theme.accent})`, boxShadow: `0 0 28px ${theme.accent}` }} />
          {orbits.map((tilt, idx) => {
            const angle = frame * (0.06 + idx * 0.015) + idx * 2;
            const ex = Math.cos(angle) * 95;
            const ey = Math.sin(angle) * 34;
            return (
              <div key={tilt} style={{ position: 'absolute', width: 190, height: 68, borderRadius: '50%', border: '1.5px solid rgba(56,189,248,0.45)', transform: `rotate(${tilt}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#38BDF8', boxShadow: '0 0 12px #38BDF8', transform: `translate(${ex}px, ${ey}px)` }} />
              </div>
            );
          })}
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>ATOMIC MODEL</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: theme.textPrimary, marginBottom: 18 }}>{elementName}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            <div style={{ padding: 14, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary }}>PROTONS</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: theme.accent }}>{protons}</div>
            </div>
            <div style={{ padding: 14, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary }}>NEUTRONS</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#A855F7' }}>{neutrons}</div>
            </div>
            <div style={{ padding: 14, borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary }}>ELECTRONS</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#38BDF8' }}>{electrons}</div>
            </div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

