import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface StudioMicrophoneCardProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
  sampleRate?: string;
}

export const StudioMicrophoneCard: React.FC<StudioMicrophoneCardProps> = ({
  title = 'Voiceover Studio Mic',
  subtitle = 'Broadcast-grade clarity with real-time noise suppression',
  sampleRate = '48 kHz · 24-bit',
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

  const bars = Array.from({ length: 14 }, (_, i) => {
    const h = interpolate(Math.sin(frame * 0.22 + i * 0.65), [-1, 1], [14, 68]);
    return h;
  });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={980}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '0.85fr 1.15fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 220, borderRadius: 20, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <div style={{ width: 54, height: 84, borderRadius: 999, background: `linear-gradient(180deg, ${theme.accent}, #F59E0B)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🎙️</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 48 }}>
            {bars.map((h, i) => (
              <div key={i} style={{ width: 6, height: h * 0.65, borderRadius: 999, backgroundColor: theme.accent }} />
            ))}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>AUDIO CAPTURE</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary, marginBottom: 10 }}>{title}</div>
          <div style={{ fontSize: 16, color: theme.textSecondary, lineHeight: 1.5, marginBottom: 18 }}>{subtitle}</div>
          <div style={{ display: 'inline-block', padding: '8px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 14, fontWeight: 800, color: '#10B981', fontFamily: 'monospace' }}>
            ● {sampleRate}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

