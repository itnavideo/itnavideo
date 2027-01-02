import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SmartHomeThermostatProps extends HtmlComponentBaseProps {
  room?: string;
  targetTemp?: number;
  mode?: string;
}

export const SmartHomeThermostat: React.FC<SmartHomeThermostatProps> = ({
  room = 'Living Room · Eco Climate',
  targetTemp = 22,
  mode = 'COOLING TO TARGET',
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 100 } });
  const dash = 377 * (1 - interpolate(p, [0, 1], [0, 0.72]));

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={920}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.85fr 1.15fr', gap: 28, alignItems: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: 190, height: 190, borderRadius: '50%', backgroundColor: '#090D16', border: `4px solid ${theme.border}`, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="160" height="160" viewBox="0 0 160 160" style={{ position: 'absolute' }}>
              <circle cx="80" cy="80" r="60" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="12" />
              <circle cx="80" cy="80" r="60" fill="none" stroke="#38BDF8" strokeWidth="12" strokeLinecap="round" strokeDasharray="377" strokeDashoffset={dash} transform="rotate(-90 80 80)" />
            </svg>
            <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF' }}>{targetTemp}°C</div>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#38BDF8', letterSpacing: '0.1em', marginBottom: 8 }}>SMART HOME CLIMATE</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 14 }}>{room}</div>
          <div style={{ display: 'inline-block', padding: '8px 16px', borderRadius: 999, backgroundColor: '#10B98122', color: '#10B981', fontSize: 13, fontWeight: 900 }}>
            🌿 {mode}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

