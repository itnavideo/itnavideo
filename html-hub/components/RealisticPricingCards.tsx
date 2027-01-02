import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface PricingTier {
  name: string;
  price: string;
  period?: string;
  badge?: string;
  highlighted?: boolean;
  features: string[];
}

export interface RealisticPricingCardsProps extends HtmlComponentBaseProps {
  title?: string;
  tiers?: PricingTier[];
}

const DEFAULT_TIERS: PricingTier[] = [
  {
    name: 'Starter',
    price: '$0',
    period: '/mo',
    features: ['2 Free Trial Videos', 'Auto Captions', '720p Preview'],
  },
  {
    name: 'Creator Pro',
    price: '$29',
    period: '/mo',
    badge: 'Most Popular',
    highlighted: true,
    features: ['50 Credits / Month', '1080p Cloud Export', 'AI Workforce Director', 'Zero Watermark'],
  },
  {
    name: 'Agency',
    price: '$79',
    period: '/mo',
    features: ['200 Credits / Month', 'Priority Cloud Render', 'Brand Kits & Voices'],
  },
];

export const RealisticPricingCards: React.FC<RealisticPricingCardsProps> = ({
  title = 'Choose Your Plan',
  tiers = DEFAULT_TIERS,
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
    <div style={{ width: '100%', maxWidth: 1060, margin: '0 auto', userSelect: 'none', display: 'flex', flexDirection: 'column', gap: 24 }}>
      {title ? (
        <h3 style={{ margin: 0, fontSize: 32, fontWeight: 800, textAlign: 'center', letterSpacing: '-0.02em', color: theme.textPrimary }}>
          {title}
        </h3>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 22, alignItems: 'stretch' }}>
        {tiers.slice(0, 3).map((tier, idx) => {
          const delay = 4 + idx * 8;
          const pop = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 16, stiffness: 130 },
          });
          const opacity = interpolate(frame, [delay, delay + 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const y = interpolate(pop, [0, 1], [24, 0]);
          const isPro = Boolean(tier.highlighted);

          return (
            <div
              key={idx}
              className="rounded-2xl p-6 shadow-xl flex flex-col justify-between relative"
              style={{
                opacity,
                transform: `translateY(${y}px) ${isPro ? 'scale(1.03)' : ''}`,
                backgroundColor: theme.surface,
                border: isPro ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
              }}
            >
              {tier.badge ? (
                <span
                  className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full text-xs font-black text-white shadow"
                  style={{ backgroundColor: theme.accent }}
                >
                  {tier.badge}
                </span>
              ) : null}

              <div>
                <p className="text-sm font-extrabold uppercase tracking-wider" style={{ color: isPro ? theme.accent : theme.textSecondary }}>
                  {tier.name}
                </p>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-5xl font-black tracking-tight" style={{ color: theme.textPrimary }}>
                    {tier.price}
                  </span>
                  {tier.period ? (
                    <span className="text-sm font-bold" style={{ color: theme.textSecondary }}>
                      {tier.period}
                    </span>
                  ) : null}
                </div>

                <ul className="mt-6 space-y-3">
                  {tier.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-center gap-2.5 text-sm font-semibold" style={{ color: theme.textPrimary }}>
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black text-white shrink-0"
                        style={{ backgroundColor: isPro ? theme.accent : '#10B981' }}
                      >
                        ✓
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className="mt-6 py-2.5 rounded-xl text-center text-sm font-extrabold"
                style={{
                  backgroundColor: isPro ? theme.accent : theme.surfaceAlt,
                  color: isPro ? '#FFFFFF' : theme.textPrimary,
                  border: isPro ? 'none' : `1px solid ${theme.border}`,
                }}
              >
                {isPro ? 'Get Started' : 'Select Plan'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </MotionFrameContainer>
  );
};

