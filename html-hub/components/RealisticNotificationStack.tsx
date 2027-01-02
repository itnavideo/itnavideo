import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface NotificationCardItem {
  app: string;
  title: string;
  body: string;
  time: string;
  tone?: 'accent' | 'emerald' | 'sky';
}

export interface RealisticNotificationStackProps extends HtmlComponentBaseProps {
  heading?: string;
  items?: NotificationCardItem[];
}

const DEFAULT_NOTIFICATIONS: NotificationCardItem[] = [
  { app: 'Stripe', title: 'New Pro Subscription', body: 'Annual Creator Plan (+$290.00)', time: 'Just now', tone: 'emerald' },
  { app: 'YouTube', title: 'Milestone Reached', body: '100,000 views on your latest video', time: '4m ago', tone: 'accent' },
  { app: 'Itnavideo', title: '1080p Render Ready', body: 'Your Faceless 16:9 export completed', time: '12m ago', tone: 'sky' },
  { app: 'Analytics', title: 'Retention Spike', body: '76% average view duration in first 30s', time: '28m ago', tone: 'emerald' },
];

export const RealisticNotificationStack: React.FC<RealisticNotificationStackProps> = ({
  heading = 'Live Activity Feed',
  items = DEFAULT_NOTIFICATIONS,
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

  const badgeColor = (tone?: NotificationCardItem['tone']) => {
    if (tone === 'emerald') return '#10B981';
    if (tone === 'sky') return '#0EA5E9';
    return theme.accent;
  };

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={760}>
    <div className="w-full max-w-[760px] mx-auto select-none space-y-3.5">
      {heading ? (
        <div className="px-1 flex items-center justify-between">
          <span className="text-sm font-extrabold uppercase tracking-wider" style={{ color: theme.textSecondary }}>
            {heading}
          </span>
          <span className="text-xs font-bold" style={{ color: theme.accent }}>
            {items.length} Updates
          </span>
        </div>
      ) : null}

      {items.map((item, idx) => {
        const delay = 4 + idx * 10;
        const pop = spring({
          frame: Math.max(0, frame - delay),
          fps,
          config: { damping: 16, stiffness: 145 },
        });
        const opacity = interpolate(frame, [delay, delay + 8], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const translateY = interpolate(pop, [0, 1], [22, 0]);
        const scale = interpolate(pop, [0, 1], [0.96, 1]);

        return (
          <div
            key={idx}
            className="rounded-2xl px-5 py-4 shadow-xl flex items-center gap-4"
            style={{
              opacity,
              transform: `translateY(${translateY}px) scale(${scale})`,
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
            }}
          >
            <div
              className="h-11 w-11 rounded-xl flex items-center justify-center text-white font-black text-lg shrink-0 shadow-md"
              style={{ backgroundColor: badgeColor(item.tone) }}
            >
              {item.app.slice(0, 1).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: badgeColor(item.tone) }}>
                  {item.app}
                </span>
                <span className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
                  {item.time}
                </span>
              </div>
              <p className="text-lg font-extrabold truncate mt-0.5" style={{ color: theme.textPrimary }}>
                {item.title}
              </p>
              <p className="text-sm font-medium truncate" style={{ color: theme.textSecondary }}>
                {item.body}
              </p>
            </div>
          </div>
        );
      })}
    </div>
    </MotionFrameContainer>
  );
};

