import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface TravelItineraryCardProps extends HtmlComponentBaseProps {
  destination?: string;
  days?: Array<{ day: string; title: string; spot: string }>;
}

export const TravelItineraryCard: React.FC<TravelItineraryCardProps> = ({
  destination = 'Swiss Alps · 3-Day Explorer',
  days = [
    { day: 'DAY 01', title: 'Zurich Old Town & Lake', spot: 'Arrival & Walking Tour' },
    { day: 'DAY 02', title: 'Jungfraujoch Summit', spot: 'Alpine Scenic Rail' },
    { day: 'DAY 03', title: 'Lucerne Chapel Bridge', spot: 'Cruise & Departure' },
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>TRIP PLANNER</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 22 }}>{destination}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
          {days.map((d, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 7), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={d.day} style={{ padding: 20, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, transform: `translateY(${interpolate(p, [0, 1], [18, 0])}px)`, opacity: p }}>
                <div style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 8, backgroundColor: `${theme.accent}22`, color: theme.accent, fontSize: 12, fontWeight: 900, marginBottom: 10 }}>
                  {d.day}
                </div>
                <div style={{ fontSize: 19, fontWeight: 800, color: theme.textPrimary, marginBottom: 6 }}>{d.title}</div>
                <div style={{ fontSize: 14, color: theme.textSecondary }}>📍 {d.spot}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

