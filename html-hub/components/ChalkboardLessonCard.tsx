import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ChalkboardLessonCardProps extends HtmlComponentBaseProps {
  lessonTag?: string;
  title?: string;
  points?: string[];
}

export const ChalkboardLessonCard: React.FC<ChalkboardLessonCardProps> = ({
  lessonTag = 'LESSON 04 · CORE CONCEPT',
  title = 'How Compound Interest Multiplies Wealth',
  points = [
    'Start early: time beats initial capital size',
    'Reinvest returns to trigger exponential curve',
    'Rule of 72 estimates doubling time instantly',
  ],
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

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 24, backgroundColor: transparentBg ? 'transparent' : '#132A1F', border: '8px solid #78350F', padding: 36, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.34)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: '#FDE047', letterSpacing: '0.12em', marginBottom: 8 }}>{lessonTag}</div>
        <div style={{ fontSize: 34, fontWeight: 900, color: '#F8FAFC', marginBottom: 22, paddingBottom: 14, borderBottom: `2px dashed ${theme.accent}` }}>
          {title}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {points.map((pt, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 8), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={pt} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', transform: `translateX(${interpolate(p, [0, 1], [-24, 0])}px)`, opacity: p }}>
                <span style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: theme.accent, color: '#FFFFFF', fontSize: 14, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {idx + 1}
                </span>
                <span style={{ fontSize: 19, fontWeight: 700, color: '#E2E8F0' }}>{pt}</span>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

