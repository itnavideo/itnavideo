import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface MagnifyingGlassSearchProps extends HtmlComponentBaseProps {
  query?: string;
  insight?: string;
  matchCount?: string;
}

export const MagnifyingGlassSearch: React.FC<MagnifyingGlassSearchProps> = ({
  query = 'why retention drops at 0:15',
  insight = 'Static slides cause 42% viewer drop-off; kinetic visuals recover watch time.',
  matchCount = '142 Verified Signals',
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

  const scanX = interpolate(Math.sin(frame * 0.08), [-1, 1], [-12, 12]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 20px', borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1.5px solid ${theme.accent}`, marginBottom: 22 }}>
          <span style={{ fontSize: 28, transform: `translateX(${scanX}px)` }}>🔍</span>
          <span style={{ fontSize: 22, fontWeight: 800, color: theme.textPrimary }}>{query}</span>
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, color: theme.textPrimary, lineHeight: 1.45, marginBottom: 14 }}>{insight}</div>
        <div style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, backgroundColor: `${theme.accent}20`, color: theme.accent, fontSize: 13, fontWeight: 900 }}>
          {matchCount}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

