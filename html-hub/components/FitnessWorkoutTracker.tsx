import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface FitnessWorkoutTrackerProps extends HtmlComponentBaseProps {
  workoutName?: string;
  stats?: Array<{ label: string; value: string; pct: number; color: string }>;
}

export const FitnessWorkoutTracker: React.FC<FitnessWorkoutTrackerProps> = ({
  workoutName = 'HIIT Endurance Session',
  stats = [
    { label: 'Active Calories', value: '640 kcal', pct: 86, color: '#EA580C' },
    { label: 'Distance', value: '8.4 km', pct: 78, color: '#38BDF8' },
    { label: 'Avg Pace', value: '4:42 /km', pct: 90, color: '#10B981' },
    { label: 'Peak HR Zone', value: '168 BPM', pct: 84, color: '#EF4444' },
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
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 6 }}>ATHLETIC PERFORMANCE</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 22 }}>{workoutName}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
          {stats.map((s, idx) => {
            const p = spring({ frame: Math.max(0, frame - idx * 5), fps, config: { damping: 14, stiffness: 120 } });
            return (
              <div key={s.label} style={{ padding: 20, borderRadius: 18, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: theme.textSecondary, marginBottom: 8 }}>{s.label}</div>
                <div style={{ fontSize: 26, fontWeight: 900, color: s.color, marginBottom: 12 }}>{s.value}</div>
                <div style={{ height: 8, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
                  <div style={{ width: `${interpolate(p, [0, 1], [0, s.pct])}%`, height: '100%', backgroundColor: s.color, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

