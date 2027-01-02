import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface VideoPlayerMockupProps extends HtmlComponentBaseProps {
  title?: string;
  duration?: string;
  subtitleText?: string;
}

export const VideoPlayerMockup: React.FC<VideoPlayerMockupProps> = ({
  title = 'How Compound Habits Work (1080p)',
  duration = '03:24',
  subtitleText = 'Every small action compounds over time',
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
  const playPct = interpolate(frame, [0, 90], [12, 78], { extrapolateRight: 'clamp' });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: '#070A12', border: '1.5px solid rgba(255,255,255,0.16)', boxShadow: '0 24px 64px rgba(0,0,0,0.4)' }}>
        <div style={{ height: 380, background: `linear-gradient(135deg, #0F172A, ${theme.accent}44)`, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <div style={{ width: 76, height: 76, borderRadius: '50%', backgroundColor: theme.accent, color: '#FFFFFF', fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 14px 36px rgba(234,88,12,0.45)' }}>▶</div>
          <div style={{ marginTop: 18, fontSize: 28, fontWeight: 900, color: '#FFFFFF' }}>{title}</div>
          <div style={{ position: 'absolute', bottom: 26, padding: '8px 20px', borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.75)', color: '#FFFFFF', fontSize: 18, fontWeight: 800 }}>
            {subtitleText}
          </div>
        </div>

        <div style={{ padding: '16px 24px', backgroundColor: '#0D111A', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${playPct}%`, backgroundColor: theme.accent }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontFamily: 'monospace', fontWeight: 700, color: '#94A3B8' }}>
            <span>▶ 01:12 / {duration}</span>
            <span>HD 1080p · CC ON · 🔊 100%</span>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

