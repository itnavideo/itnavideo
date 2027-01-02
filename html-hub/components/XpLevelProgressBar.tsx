import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface XpLevelProgressBarProps extends HtmlComponentBaseProps {
  level?: number;
  rankTitle?: string;
  xpCurrent?: string;
  xpTarget?: string;
  progressPct?: number;
}

export const XpLevelProgressBar: React.FC<XpLevelProgressBarProps> = ({
  level = 24,
  rankTitle = 'GRANDMASTER CREATOR',
  xpCurrent = '18,400 XP',
  xpTarget = '20,000 XP',
  progressPct = 92,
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
  const w = interpolate(p, [0, 1], [0, progressPct]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 62, height: 62, borderRadius: 18, background: `linear-gradient(135deg, ${theme.accent}, #F59E0B)`, color: '#FFFFFF', fontSize: 26, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {level}
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>LEVEL PROGRESSION</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: theme.textPrimary }}>{rankTitle}</div>
            </div>
          </div>
          <div style={{ textAlign: 'right', fontFamily: 'monospace' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: theme.accent }}>{xpCurrent}</div>
            <div style={{ fontSize: 13, color: theme.textSecondary }}>of {xpTarget}</div>
          </div>
        </div>
        <div style={{ height: 18, borderRadius: 999, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, overflow: 'hidden' }}>
          <div style={{ width: `${w}%`, height: '100%', background: `linear-gradient(90deg, ${theme.accent}, #FACC15)`, borderRadius: 999 }} />
        </div>
      </div>
    </MotionFrameContainer>
  );
};

