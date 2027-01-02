import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface WeatherForecastCardProps extends HtmlComponentBaseProps {
  city?: string;
  temp?: string;
  condition?: string;
  days?: Array<{ day: string; icon: string; high: string }>;
}

export const WeatherForecastCard: React.FC<WeatherForecastCardProps> = ({
  city = 'Tokyo, Japan',
  temp = '24°C',
  condition = 'Clear & Sunny · UV 5',
  days = [
    { day: 'Mon', icon: '☀️', high: '24°' },
    { day: 'Tue', icon: '⛅', high: '22°' },
    { day: 'Wed', icon: '☀️', high: '26°' },
    { day: 'Thu', icon: '🌧️', high: '19°' },
    { day: 'Fri', icon: '☀️', high: '25°' },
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={980}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#38BDF8', letterSpacing: '0.1em' }}>WEATHER TELEMETRY</div>
            <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{city}</div>
            <div style={{ fontSize: 15, color: theme.textSecondary, marginTop: 4 }}>{condition}</div>
          </div>
          <div style={{ fontSize: 58, fontWeight: 900, color: theme.accent }}>{temp}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`, gap: 12 }}>
          {days.map((d, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 4), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={d.day} style={{ padding: 16, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, textAlign: 'center', transform: `translateY(${interpolate(p, [0, 1], [14, 0])}px)`, opacity: p }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: theme.textSecondary }}>{d.day}</div>
                <div style={{ fontSize: 28, margin: '8px 0' }}>{d.icon}</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: theme.textPrimary }}>{d.high}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

