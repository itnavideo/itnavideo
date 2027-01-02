import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SmartphoneMockupProps extends HtmlComponentBaseProps {
  appTitle?: string;
  reelHeadline?: string;
  captionPreview?: string;
}

export const SmartphoneMockup: React.FC<SmartphoneMockupProps> = ({
  appTitle = '9:16 Vertical Reel',
  reelHeadline = '3 Habits That 10x Output',
  captionPreview = 'START SMALL TODAY',
  palette,
  sceneFrame,
  animationPreset = 'float',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const progress = interpolate(frame, [0, 90], [15, 95], { extrapolateRight: 'clamp' });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 56 }}>
        {/* iPhone Bezel */}
        <div style={{ width: 290, height: 540, borderRadius: 42, padding: 12, backgroundColor: '#0F172A', border: '4px solid #334155', boxShadow: '0 28px 64px rgba(0,0,0,0.4)', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
          {/* Dynamic Island */}
          <div style={{ width: 88, height: 22, borderRadius: 99, backgroundColor: '#000000', margin: '4px auto 12px' }} />

          {/* Screen Stage */}
          <div style={{ flex: 1, borderRadius: 28, background: `linear-gradient(160deg, #0F172A, ${theme.accent}55)`, padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', color: '#FFFFFF' }}>
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: '#FDBA74' }}>{appTitle}</span>
            <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.2 }}>{reelHeadline}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ padding: '10px 14px', borderRadius: 12, backgroundColor: theme.accent, textAlign: 'center', fontSize: 14, fontWeight: 900 }}>
                {captionPreview}
              </div>
              <div style={{ height: 4, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${progress}%`, backgroundColor: '#FFFFFF' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Right Companion Callout */}
        <div style={{ maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.12em', color: theme.accent }}>MOBILE FIRST</span>
          <h3 style={{ margin: 0, fontSize: 34, fontWeight: 900, color: theme.textPrimary }}>{reelHeadline}</h3>
          <p style={{ margin: 0, fontSize: 17, fontWeight: 500, color: theme.textSecondary, lineHeight: 1.5 }}>
            Vertical 1080×1920 preview with kinetic word-synced subtitles and safe-zone clearance.
          </p>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

