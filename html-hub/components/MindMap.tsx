import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface MindMapProps extends HtmlComponentBaseProps {
  centerTopic?: string;
  branches?: Array<{ label: string; sub: string; color: string }>;
}

const DEFAULT_BRANCHES = [
  { label: 'Hook Strategy', sub: 'Pattern interrupt in 3s', color: '#EA580C' },
  { label: 'Visual Pacing', sub: 'New visual every 4s', color: '#0EA5E9' },
  { label: 'Audio Clarity', sub: 'Voice + -14dB BGM', color: '#10B981' },
  { label: 'Kinetic Text', sub: 'Word-level emphasis', color: '#8B5CF6' },
];

export const MindMap: React.FC<MindMapProps> = ({
  centerTopic = 'Viral Video Engine',
  branches = DEFAULT_BRANCHES,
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

  const positions = [
    { left: 40, top: 40 },
    { right: 40, top: 40 },
    { left: 40, bottom: 40 },
    { right: 40, bottom: 40 },
  ];

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1180}>
      <div style={{ borderRadius: 24, padding: 32, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', position: 'relative', height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg viewBox="0 0 1000 360" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {[[180, 85], [820, 85], [180, 275], [820, 275]].map(([x, y], idx) => (
            <path
              key={idx}
              d={`M 500 180 Q ${(500 + x) / 2} 180 ${x} ${y}`}
              fill="none"
              stroke={branches[idx]?.color || theme.accent}
              strokeWidth="3"
              strokeDasharray="400"
              strokeDashoffset={400 * (1 - interpolate(frame, [4 + idx * 5, 22 + idx * 5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))}
            />
          ))}
        </svg>

        {/* Center Core Node */}
        <div style={{ position: 'relative', zIndex: 5, padding: '22px 34px', borderRadius: 20, backgroundColor: theme.accent, color: '#FFFFFF', fontSize: 24, fontWeight: 900, boxShadow: '0 16px 36px rgba(234,88,12,0.35)' }}>
          {centerTopic}
        </div>

        {/* Branch Nodes */}
        {branches.slice(0, 4).map((b, idx) => {
          const delay = 10 + idx * 6;
          const pop = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 14, stiffness: 150 } });
          const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          return (
            <div
              key={b.label}
              style={{
                position: 'absolute',
                ...positions[idx],
                width: 260,
                padding: '16px 20px',
                borderRadius: 16,
                backgroundColor: theme.surfaceAlt,
                border: `2px solid ${b.color}`,
                opacity: op,
                transform: `scale(${interpolate(pop, [0, 1], [0.88, 1])})`,
                boxShadow: '0 10px 26px rgba(0,0,0,0.16)',
              }}
            >
              <div style={{ fontSize: 17, fontWeight: 800, color: theme.textPrimary }}>{b.label}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: theme.textSecondary, marginTop: 4 }}>{b.sub}</div>
            </div>
          );
        })}
      </div>
    </MotionFrameContainer>
  );
};

