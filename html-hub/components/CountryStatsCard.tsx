import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CountryStatsCardProps extends HtmlComponentBaseProps {
  country?: string;
  flag?: string;
  capital?: string;
  stats?: Array<{ label: string; value: string }>;
}

export const CountryStatsCard: React.FC<CountryStatsCardProps> = ({
  country = 'Japan',
  flag = '🇯🇵',
  capital = 'Capital: Tokyo',
  stats = [
    { label: 'POPULATION', value: '124.5M' },
    { label: 'GDP (NOMINAL)', value: '$4.2T' },
    { label: 'HIGH-SPEED RAIL', value: '3,040 km' },
    { label: 'TIMEZONE', value: 'UTC +9' },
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

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 120 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={980}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 24 }}>
          <div style={{ fontSize: 56, transform: `scale(${interpolate(p, [0, 1], [0.8, 1])})` }}>{flag}</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>COUNTRY PROFILE</div>
            <div style={{ fontSize: 34, fontWeight: 900, color: theme.textPrimary }}>{country}</div>
            <div style={{ fontSize: 15, color: theme.textSecondary, fontWeight: 600 }}>{capital}</div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 }}>
          {stats.map((s) => (
            <div key={s.label} style={{ padding: 18, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: theme.textSecondary, marginBottom: 8 }}>{s.label}</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: theme.accent }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

