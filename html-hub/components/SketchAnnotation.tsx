import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SketchAnnotationProps extends HtmlComponentBaseProps {
  headline?: string;
  highlightWord?: string;
  note?: string;
}

export const SketchAnnotation: React.FC<SketchAnnotationProps> = ({
  headline = 'Retention jumps by',
  highlightWord = '3.4x',
  note = 'Key insight! Animated highlighter + margin callout',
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

  const sweepW = interpolate(Math.min(frame, 28), [0, 28], [0, 100]);
  const dash = interpolate(Math.min(frame, 36), [0, 36], [220, 0]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 38, boxShadow: '0 22px 60px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '1.4fr 0.8fr', gap: 28, alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 14 }}>EDITORIAL ANNOTATION</div>
          <div style={{ fontSize: 40, fontWeight: 900, color: theme.textPrimary, lineHeight: 1.25 }}>
            {headline}{' '}
            <span style={{ position: 'relative', display: 'inline-block', padding: '0 10px' }}>
              <span style={{ position: 'absolute', left: 0, bottom: 4, height: '42%', width: `${sweepW}%`, backgroundColor: `${theme.accent}44`, borderRadius: 6 }} />
              <span style={{ position: 'relative', color: theme.accent }}>{highlightWord}</span>
            </span>
          </div>
        </div>
        <div style={{ borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1.5px dashed ${theme.accent}`, padding: 20 }}>
          <svg width="80" height="36" viewBox="0 0 80 36" style={{ marginBottom: 8 }}>
            <path d="M 72 6 Q 36 4 10 26 M 10 26 L 22 25 M 10 26 L 15 15" fill="none" stroke={theme.accent} strokeWidth="3.5" strokeLinecap="round" strokeDasharray="220" strokeDashoffset={dash} />
          </svg>
          <div style={{ fontSize: 15, fontWeight: 700, color: theme.textPrimary, lineHeight: 1.45 }}>{note}</div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

