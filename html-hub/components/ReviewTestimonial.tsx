import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ReviewTestimonialProps extends HtmlComponentBaseProps {
  quote?: string;
  author?: string;
  role?: string;
  metricBadge?: string;
}

export const ReviewTestimonial: React.FC<ReviewTestimonialProps> = ({
  quote = 'Itnavideo cut our video production time from 6 hours per episode down to 10 minutes — and retention jumped by 38%.',
  author = 'Aarav Mehta',
  role = 'YouTube Educator · 420K Subscribers',
  metricBadge = '+38% Retention',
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
  const starsLit = Math.min(5, Math.floor(interpolate(frame, [4, 24], [1, 5.9], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })));

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, padding: '42px 48px', backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <span key={s} style={{ fontSize: 26, color: s <= starsLit ? '#F59E0B' : theme.border }}>★</span>
            ))}
          </div>
          <span style={{ padding: '6px 14px', borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.16)', color: '#10B981', fontSize: 13, fontWeight: 900 }}>
            {metricBadge}
          </span>
        </div>

        <p style={{ margin: 0, fontSize: 28, fontWeight: 700, lineHeight: 1.4, color: theme.textPrimary }}>
          “{quote}”
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 12, borderTop: `1px solid ${theme.border}` }}>
          <div style={{ width: 46, height: 46, borderRadius: '50%', backgroundColor: theme.accent, color: '#FFFFFF', fontWeight: 900, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {author.split(' ').map((w) => w[0]).join('').slice(0, 2)}
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: theme.textPrimary }}>{author}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: theme.textSecondary }}>{role}</div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

