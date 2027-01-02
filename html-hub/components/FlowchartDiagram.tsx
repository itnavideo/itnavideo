import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface FlowchartDiagramProps extends HtmlComponentBaseProps {
  title?: string;
  nodes?: Array<{ title: string; sub: string; tone?: 'sky' | 'accent' | 'emerald' }>;
}

const DEFAULT_NODES = [
  { title: 'Input Audio', sub: 'MP3 / WAV / Voice', tone: 'sky' as const },
  { title: 'AI Workforce', sub: 'Directs Scenes & B-Roll', tone: 'accent' as const },
  { title: 'Quality Gate', sub: 'Audio & Frame Audit', tone: 'sky' as const },
  { title: '1080p Export', sub: 'Cloud MP4 Ready', tone: 'emerald' as const },
];

export const FlowchartDiagram: React.FC<FlowchartDiagramProps> = ({
  title = 'Automated System Flowchart',
  nodes = DEFAULT_NODES,
  palette,
  sceneFrame,
  animationPreset = 'slide',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const toneHex = (t?: 'sky' | 'accent' | 'emerald') => (t === 'emerald' ? '#10B981' : t === 'sky' ? '#0EA5E9' : theme.accent);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <h3 style={{ margin: 0, fontSize: 30, fontWeight: 900, textAlign: 'center', color: theme.textPrimary }}>{title}</h3>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          {nodes.map((n, idx) => {
            const delay = 5 + idx * 8;
            const pop = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 15, stiffness: 140 } });
            const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const color = toneHex(n.tone);
            return (
              <React.Fragment key={n.title}>
                <div style={{ flex: 1, opacity: op, transform: `translateY(${interpolate(pop, [0, 1], [14, 0])}px)`, padding: '22px 18px', borderRadius: 16, backgroundColor: theme.surfaceAlt, borderTop: `4px solid ${color}`, border: `1px solid ${theme.border}`, borderTopColor: color, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, fontWeight: 900, color, letterSpacing: '0.08em' }}>NODE 0{idx + 1}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: theme.textPrimary, marginTop: 6 }}>{n.title}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: theme.textSecondary, marginTop: 4 }}>{n.sub}</div>
                </div>
                {idx < nodes.length - 1 ? (
                  <span style={{ fontSize: 26, fontWeight: 900, color: theme.accent, opacity: op }}>→</span>
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

