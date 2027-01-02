import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface HeadphonesAudioPlayerProps extends HtmlComponentBaseProps {
  trackTitle?: string;
  artist?: string;
  quality?: string;
}

export const HeadphonesAudioPlayer: React.FC<HeadphonesAudioPlayerProps> = ({
  trackTitle = 'Cinematic Focus Synth',
  artist = 'Itnavideo Sound Lab',
  quality = 'LOSSLESS · SPATIAL AUDIO',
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

  const bars = Array.from({ length: 16 }, (_, i) => interpolate(Math.sin(frame * 0.2 + i * 0.5), [-1, 1], [10, 44]));

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.75fr 1.25fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 210, borderRadius: 20, background: `linear-gradient(135deg, ${theme.accent}, #7C3AED)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 66 }}>
          🎧
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#A855F7', letterSpacing: '0.1em', marginBottom: 8 }}>{quality}</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary, marginBottom: 4 }}>{trackTitle}</div>
          <div style={{ fontSize: 16, color: theme.textSecondary, fontWeight: 600, marginBottom: 20 }}>{artist}</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 48 }}>
            {bars.map((h, idx) => (
              <div key={idx} style={{ flex: 1, height: h, borderRadius: 999, backgroundColor: idx % 2 === 0 ? theme.accent : '#A855F7' }} />
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

