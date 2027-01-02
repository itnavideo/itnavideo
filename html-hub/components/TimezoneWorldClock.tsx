import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface TimezoneWorldClockProps extends HtmlComponentBaseProps {
  title?: string;
  cities?: Array<{ city: string; zone: string; time: string; period: string }>;
}

export const TimezoneWorldClock: React.FC<TimezoneWorldClockProps> = ({
  title = 'Global Team Timezones',
  cities = [
    { city: 'New York', zone: 'EST · UTC-5', time: '09:30 AM', period: 'Day' },
    { city: 'London', zone: 'GMT · UTC+0', time: '02:30 PM', period: 'Day' },
    { city: 'Dubai', zone: 'GST · UTC+4', time: '06:30 PM', period: 'Evening' },
    { city: 'Tokyo', zone: 'JST · UTC+9', time: '11:30 PM', period: 'Night' },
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1040}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>WORLD CLOCK</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 22 }}>{title}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
          {cities.map((c, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 5), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={c.city} style={{ padding: 20, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, transform: `translateY(${interpolate(p, [0, 1], [14, 0])}px)`, opacity: p }}>
                <div style={{ fontSize: 18, fontWeight: 900, color: theme.textPrimary }}>{c.city}</div>
                <div style={{ fontSize: 12, color: theme.textSecondary, marginBottom: 14 }}>{c.zone}</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: theme.accent, fontFamily: 'monospace' }}>{c.time}</div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#10B981', marginTop: 6 }}>{c.period}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

