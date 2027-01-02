import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SocialMediaCardPackProps extends HtmlComponentBaseProps {
  platform?: 'youtube' | 'instagram' | 'linkedin';
  handle?: string;
  title?: string;
  caption?: string;
  metricCount?: number;
  ctaText?: string;
}

export const SocialMediaCardPack: React.FC<SocialMediaCardPackProps> = ({
  platform = 'youtube',
  handle = '@itnavideo',
  title = 'How AI Directs 1080p Faceless Videos',
  caption = 'Real-time kinetic captions, smart B-roll & audio mastering.',
  metricCount = 128400,
  ctaText = 'Subscribe',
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

  const count = Math.round(
    metricCount * interpolate(frame, [6, 40], [0.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  ).toLocaleString('en-US');

  const isSubscribed = frame >= 34;
  const btnPop = spring({ frame: Math.max(0, frame - 34), fps, config: { damping: 12, stiffness: 180 } });
  const platformColor = platform === 'youtube' ? '#EF4444' : platform === 'linkedin' ? '#0284C7' : '#EC4899';

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div
        style={{
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.24)',
        }}
      >
        <div style={{ padding: '22px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${theme.border}`, backgroundColor: theme.surfaceAlt }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ height: 48, width: 48, borderRadius: '50%', backgroundColor: platformColor, color: '#FFFFFF', fontWeight: 900, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {platform.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 17, fontWeight: 800, color: theme.textPrimary }}>{handle}</span>
                <span style={{ height: 18, width: 18, borderRadius: '50%', backgroundColor: '#0EA5E9', color: '#FFFFFF', fontSize: 11, fontWeight: 900, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>✓</span>
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: theme.textSecondary }}>{count} Followers</span>
            </div>
          </div>

          <span
            style={{
              padding: '10px 22px',
              borderRadius: 999,
              fontSize: 14,
              fontWeight: 900,
              backgroundColor: isSubscribed ? '#10B981' : platformColor,
              color: '#FFFFFF',
              transform: `scale(${isSubscribed ? interpolate(btnPop, [0, 1], [0.92, 1.05]) : 1})`,
            }}
          >
            {isSubscribed ? `${ctaText}d ✓` : ctaText}
          </span>
        </div>

        <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
            {title}
          </h3>
          <p style={{ margin: 0, fontSize: 17, fontWeight: 500, color: theme.textSecondary }}>
            {caption}
          </p>
          <div style={{ display: 'flex', gap: 16, paddingTop: 8 }}>
            {['👍 14.2K Likes', '💬 890 Comments', '↗ 3.1K Shares'].map((stat) => (
              <span
                key={stat}
                style={{
                  padding: '8px 16px',
                  borderRadius: 12,
                  backgroundColor: theme.surfaceAlt,
                  border: `1px solid ${theme.border}`,
                  fontSize: 14,
                  fontWeight: 700,
                  color: theme.textPrimary,
                }}
              >
                {stat}
              </span>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

