import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface TimelineMilestone {
  year: string;
  title: string;
  desc: string;
}

export interface TimelineJourneyProps extends HtmlComponentBaseProps {
  title?: string;
  milestones?: TimelineMilestone[];
}

const DEFAULT_MILESTONES: TimelineMilestone[] = [
  { year: 'Step 01', title: 'Upload Audio', desc: 'Drop voiceover or record live' },
  { year: 'Step 02', title: 'AI Direction', desc: 'Workforce plans scenes & B-roll' },
  { year: 'Step 03', title: 'Kinetic Sync', desc: 'Captions & SFX align to words' },
  { year: 'Step 04', title: '1080p Export', desc: 'Cloud render ready in minutes' },
];

export const TimelineJourney: React.FC<TimelineJourneyProps> = ({
  title = 'End-to-End Production Journey',
  milestones = DEFAULT_MILESTONES,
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

  const linePct = interpolate(frame, [6, 46], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 24,
          padding: 40,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: 36,
        }}
      >
        <h3 style={{ margin: 0, fontSize: 32, fontWeight: 900, textAlign: 'center', color: theme.textPrimary, letterSpacing: '-0.02em' }}>
          {title}
        </h3>

        <div style={{ position: 'relative', paddingTop: 28 }}>
          {/* Progress Connector Line */}
          <div style={{ position: 'absolute', top: 48, left: '8%', right: '8%', height: 4, backgroundColor: theme.border, borderRadius: 99 }}>
            <div style={{ height: '100%', width: `${linePct}%`, backgroundColor: theme.accent, borderRadius: 99 }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${milestones.length}, minmax(0, 1fr))`, gap: 20, position: 'relative', zIndex: 2 }}>
            {milestones.map((m, idx) => {
              const delay = 8 + idx * 9;
              const pop = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 14, stiffness: 150 } });
              const op = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              return (
                <div key={idx} style={{ opacity: op, transform: `translateY(${interpolate(pop, [0, 1], [16, 0])}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      backgroundColor: theme.accent,
                      color: '#FFFFFF',
                      fontSize: 16,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: `0 0 0 6px ${theme.surface}`,
                    }}
                  >
                    {idx + 1}
                  </div>
                  <div style={{ padding: 18, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, width: '100%', boxSizing: 'border-box' }}>
                    <span style={{ fontSize: 12, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color: theme.accent }}>
                      {m.year}
                    </span>
                    <h4 style={{ margin: '6px 0 4px', fontSize: 18, fontWeight: 800, color: theme.textPrimary }}>{m.title}</h4>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: theme.textSecondary }}>{m.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

