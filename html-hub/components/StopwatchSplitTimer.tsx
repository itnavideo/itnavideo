import React from 'react';
import { useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface StopwatchSplitTimerProps extends HtmlComponentBaseProps {
  title?: string;
  laps?: Array<{ lap: string; time: string; delta: string }>;
}

export const StopwatchSplitTimer: React.FC<StopwatchSplitTimerProps> = ({
  title = 'Sprint Split Telemetry',
  laps = [
    { lap: 'LAP 01', time: '00:11.42', delta: '-0.18s' },
    { lap: 'LAP 02', time: '00:11.19', delta: '-0.41s' },
    { lap: 'LAP 03', time: '00:10.94', delta: 'BEST' },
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
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  const secs = Math.floor(frame / 30);
  const cs = Math.floor(((frame % 30) / 30) * 100);
  const clockStr = `00:${String(10 + secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 28, alignItems: 'center' }}>
        <div style={{ padding: 26, borderRadius: 20, backgroundColor: theme.surfaceAlt, border: `1.5px solid ${theme.accent}`, textAlign: 'center' }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>CHRONOGRAPH</div>
          <div style={{ fontSize: 48, fontWeight: 900, color: theme.textPrimary, fontFamily: 'monospace' }}>{clockStr}</div>
          <div style={{ fontSize: 13, color: '#10B981', fontWeight: 800, marginTop: 8 }}>● RECORDING SPLIT</div>
        </div>
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, color: theme.textPrimary, marginBottom: 16 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {laps.map((l) => (
              <div key={l.lap} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
                <span style={{ fontSize: 13, fontWeight: 900, color: theme.textSecondary }}>{l.lap}</span>
                <span style={{ fontSize: 18, fontWeight: 900, color: theme.textPrimary, fontFamily: 'monospace' }}>{l.time}</span>
                <span style={{ fontSize: 12, fontWeight: 900, color: '#10B981' }}>{l.delta}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

