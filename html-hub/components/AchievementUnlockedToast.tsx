import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface AchievementUnlockedToastProps extends HtmlComponentBaseProps {
  label?: string;
  achievementTitle?: string;
  points?: string;
  rarity?: string;
}

export const AchievementUnlockedToast: React.FC<AchievementUnlockedToastProps> = ({
  label = 'ACHIEVEMENT UNLOCKED',
  achievementTitle = '100K Viral Streak Master',
  points = '+1,000 G',
  rarity = 'LEGENDARY · Top 0.4% of Players',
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 12, stiffness: 150 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={900}>
      <div style={{ borderRadius: 999, backgroundColor: theme.surface, border: `2px solid ${theme.accent}`, padding: '20px 32px', boxShadow: transparentBg ? 'none' : `0 20px 60px ${theme.accent}44`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 22, transform: `scale(${interpolate(p, [0, 1], [0.85, 1])})` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: `linear-gradient(135deg, ${theme.accent}, #FACC15)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, flexShrink: 0 }}>
            🏆
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.12em' }}>{label}</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: theme.textPrimary }}>{achievementTitle}</div>
            <div style={{ fontSize: 13, color: theme.textSecondary, fontWeight: 600 }}>{rarity}</div>
          </div>
        </div>
        <div style={{ padding: '10px 18px', borderRadius: 999, backgroundColor: `${theme.accent}22`, color: theme.accent, fontSize: 18, fontWeight: 900, fontFamily: 'monospace' }}>
          {points}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

