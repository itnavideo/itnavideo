import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CameraLensViewfinderProps extends HtmlComponentBaseProps {
  resolution?: string;
  iso?: string;
  aperture?: string;
  shutter?: string;
}

export const CameraLensViewfinder: React.FC<CameraLensViewfinderProps> = ({
  resolution = '4K · 30 FPS',
  iso = 'ISO 400',
  aperture = 'f/1.8',
  shutter = '1/60s',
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

  const recOpacity = Math.floor(frame / 15) % 2 === 0 ? 1 : 0.3;
  const focusScale = interpolate(Math.sin(frame * 0.09), [-1, 1], [0.96, 1.04]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 24, backgroundColor: transparentBg ? 'transparent' : '#090D16', border: `2px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.34)', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 42, fontFamily: 'monospace' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#EF4444', opacity: recOpacity }} />
            <span style={{ fontSize: 16, fontWeight: 900, color: '#F8FAFC' }}>REC</span>
          </div>
          <span style={{ fontSize: 15, fontWeight: 800, color: '#38BDF8' }}>{resolution}</span>
        </div>
        <div style={{ height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 180, height: 110, border: `2px dashed ${theme.accent}`, borderRadius: 14, transform: `scale(${focusScale})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: theme.accent, fontSize: 14, fontWeight: 900, fontFamily: 'monospace' }}>
            AF-C LOCKED
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14, marginTop: 32, fontFamily: 'monospace', textAlign: 'center' }}>
          <div style={{ padding: 12, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)', color: '#F8FAFC', fontWeight: 800 }}>{iso}</div>
          <div style={{ padding: 12, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)', color: '#F8FAFC', fontWeight: 800 }}>{aperture}</div>
          <div style={{ padding: 12, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)', color: '#F8FAFC', fontWeight: 800 }}>{shutter}</div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

