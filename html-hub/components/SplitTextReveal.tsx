import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SplitTextRevealProps extends HtmlComponentBaseProps {
  topWord?: string;
  bottomWord?: string;
  tag?: string;
}

export const SplitTextReveal: React.FC<SplitTextRevealProps> = ({
  topWord = 'STORYTELLING',
  bottomWord = 'REIMAGINED',
  tag = 'DUAL-CURTAIN SPLIT REVEAL',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 120 } });
  const topX = interpolate(p, [0, 1], [-80, 0]);
  const botX = interpolate(p, [0, 1], [80, 0]);
  const lineW = interpolate(p, [0, 1], [0, 100]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div
        style={{
          borderRadius: 26,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          padding: 42,
          boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
          textAlign: 'center',
          overflow: 'hidden',
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.12em', marginBottom: 16 }}>{tag}</div>
        <div style={{ fontSize: 52, fontWeight: 900, color: theme.textPrimary, letterSpacing: '0.04em', transform: `translateX(${topX}px)`, opacity: p }}>
          {topWord}
        </div>
        <div style={{ height: 4, width: `${lineW}%`, maxWidth: 420, margin: '14px auto', borderRadius: 999, backgroundColor: theme.accent }} />
        <div style={{ fontSize: 52, fontWeight: 900, color: theme.accent, letterSpacing: '0.04em', transform: `translateX(${botX}px)`, opacity: p }}>
          {bottomWord}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

