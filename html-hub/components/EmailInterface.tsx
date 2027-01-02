import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface EmailInterfaceProps extends HtmlComponentBaseProps {
  from?: string;
  subject?: string;
  bodyLines?: string[];
  badge?: string;
}

export const EmailInterface: React.FC<EmailInterfaceProps> = ({
  from = 'Itnavideo AI <alerts@itnavideo.com>',
  subject = 'Your 1080p Video Export is Ready to Publish',
  bodyLines = [
    'Hi Creator,',
    'Your 16:9 Faceless Video passed all 7 automated quality checks (audio sync, captions & visual variety).',
    'Click below to download your MP4 or publish directly.',
  ],
  badge = 'Delivered · Inbox',
  palette,
  sceneFrame,
  animationPreset = 'slide',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)' }}>
        <div style={{ padding: '18px 28px', backgroundColor: theme.surfaceAlt, borderBottom: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: theme.textSecondary }}>From: <strong style={{ color: theme.textPrimary }}>{from}</strong></span>
          <span style={{ padding: '5px 12px', borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.16)', color: '#10B981', fontSize: 12, fontWeight: 800 }}>{badge}</span>
        </div>

        <div style={{ padding: '32px 36px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{subject}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {bodyLines.map((line, idx) => {
              const op = interpolate(frame, [8 + idx * 8, 16 + idx * 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              return <p key={idx} style={{ margin: 0, opacity: op, fontSize: 17, lineHeight: 1.55, color: theme.textSecondary, fontWeight: 500 }}>{line}</p>;
            })}
          </div>
          <div style={{ paddingTop: 8 }}>
            <span style={{ display: 'inline-block', padding: '12px 24px', borderRadius: 12, backgroundColor: theme.accent, color: '#FFFFFF', fontSize: 15, fontWeight: 900 }}>
              Download 1080p MP4 →
            </span>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

