import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface BookSummaryCardProps extends HtmlComponentBaseProps {
  bookTitle?: string;
  author?: string;
  takeaways?: string[];
  readTime?: string;
}

export const BookSummaryCard: React.FC<BookSummaryCardProps> = ({
  bookTitle = 'Atomic Habits',
  author = 'James Clear',
  takeaways = [
    '1% daily improvement compounds to 37x in a year',
    'Make good habits obvious, attractive, easy & satisfying',
    'Systems beat goals for long-term identity change',
  ],
  readTime = '5 MIN SUMMARY',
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 120 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1000}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.7fr 1.3fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 260, borderRadius: 18, background: `linear-gradient(155deg, ${theme.accent}, #B45309)`, padding: 24, color: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', transform: `scale(${interpolate(p, [0, 1], [0.92, 1])})`, boxShadow: `0 20px 44px ${theme.accent}44` }}>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.1em', opacity: 0.9 }}>{readTime}</div>
          <div>
            <div style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.1, marginBottom: 8 }}>{bookTitle}</div>
            <div style={{ fontSize: 14, fontWeight: 700, opacity: 0.9 }}>by {author}</div>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 12 }}>KEY BOOK TAKEAWAYS</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {takeaways.map((t, idx) => (
              <div key={t} style={{ padding: '14px 18px', borderRadius: 14, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 16, fontWeight: 700, color: theme.textPrimary }}>
                <span style={{ color: theme.accent, fontWeight: 900, marginRight: 8 }}>0{idx + 1}.</span>
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

