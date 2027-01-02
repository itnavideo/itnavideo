import React from 'react';
import { useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ThreeDObjectShowcaseProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
}

export const ThreeDObjectShowcase: React.FC<ThreeDObjectShowcaseProps> = ({
  title = '3D Perspective Cube Engine',
  subtitle = 'Pure CSS 3D transform-style preserve-3d deterministic rotation',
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

  const rotY = frame * 1.8;
  const rotX = 18 + Math.sin(frame * 0.04) * 10;

  const faceStyle = (transform: string, bg: string, label: string): React.ReactNode => (
    <div
      style={{
        position: 'absolute',
        width: 140,
        height: 140,
        background: bg,
        border: '2px solid rgba(255,255,255,0.45)',
        borderRadius: 16,
        transform,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#FFFFFF',
        fontWeight: 900,
        fontSize: 20,
        backfaceVisibility: 'visible',
      }}
    >
      {label}
    </div>
  );

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 26, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 36, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 900 }}>
          <div style={{ width: 140, height: 140, position: 'relative', transformStyle: 'preserve-3d', transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)` }}>
            {faceStyle('translateZ(70px)', `${theme.accent}dd`, 'FRONT')}
            {faceStyle('rotateY(180deg) translateZ(70px)', '#0284C7dd', 'BACK')}
            {faceStyle('rotateY(90deg) translateZ(70px)', '#7C3AEDdd', 'RIGHT')}
            {faceStyle('rotateY(-90deg) translateZ(70px)', '#059669dd', 'LEFT')}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>3D OBJECT SHOWCASE</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: theme.textPrimary, marginBottom: 12 }}>{title}</div>
          <div style={{ fontSize: 16, color: theme.textSecondary, lineHeight: 1.5, marginBottom: 18 }}>{subtitle}</div>
          <div style={{ display: 'inline-flex', gap: 16, padding: '10px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: theme.textPrimary }}>
            <span>rotX: {Math.round(rotX)}°</span>
            <span>rotY: {Math.round(rotY % 360)}°</span>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

