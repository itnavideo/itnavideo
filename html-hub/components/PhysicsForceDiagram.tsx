import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface PhysicsForceDiagramProps extends HtmlComponentBaseProps {
  title?: string;
  objectLabel?: string;
  forces?: Array<{ name: string; value: string; pct: number; color: string }>;
}

export const PhysicsForceDiagram: React.FC<PhysicsForceDiagramProps> = ({
  title = 'Aerodynamic Free-Body Forces',
  objectLabel = 'AIRCRAFT',
  forces = [
    { name: 'Lift (↑)', value: '12,400 N', pct: 88, color: '#38BDF8' },
    { name: 'Thrust (→)', value: '9,800 N', pct: 74, color: '#10B981' },
    { name: 'Weight (↓)', value: '11,900 N', pct: 84, color: '#F59E0B' },
    { name: 'Drag (←)', value: '4,200 N', pct: 38, color: '#EF4444' },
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

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 240, borderRadius: 20, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
          <div style={{ padding: '14px 22px', borderRadius: 14, backgroundColor: theme.accent, color: '#FFFFFF', fontSize: 15, fontWeight: 900 }}>{objectLabel}</div>
          <div style={{ position: 'absolute', top: 20, color: '#38BDF8', fontWeight: 900, fontSize: 16 }}>↑ LIFT</div>
          <div style={{ position: 'absolute', bottom: 20, color: '#F59E0B', fontWeight: 900, fontSize: 16 }}>↓ WEIGHT</div>
          <div style={{ position: 'absolute', right: 16, color: '#10B981', fontWeight: 900, fontSize: 14 }}>THRUST →</div>
          <div style={{ position: 'absolute', left: 16, color: '#EF4444', fontWeight: 900, fontSize: 14 }}>← DRAG</div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>CLASSICAL MECHANICS</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: theme.textPrimary, marginBottom: 18 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {forces.map((f, idx) => {
              const p = spring({ frame: Math.max(0, frame - idx * 5), fps, config: { damping: 14, stiffness: 110 } });
              return (
                <div key={f.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 800, color: theme.textPrimary, marginBottom: 5 }}>
                    <span>{f.name}</span>
                    <span style={{ color: f.color }}>{f.value}</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
                    <div style={{ width: `${interpolate(p, [0, 1], [0, f.pct])}%`, height: '100%', backgroundColor: f.color, borderRadius: 999 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

