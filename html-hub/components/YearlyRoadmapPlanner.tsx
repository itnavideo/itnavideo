import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface YearlyTrackItem {
  label: string;
  startMonth: number;
  spanMonths: number;
  milestoneMonth?: number;
  tone?: 'accent' | 'emerald' | 'sky' | 'violet';
}

export interface YearlyRoadmapPlannerProps extends HtmlComponentBaseProps {
  yearTitle?: string;
  subtitle?: string;
  tracks?: YearlyTrackItem[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const QUARTERS = ['Q1 · Foundation', 'Q2 · Growth', 'Q3 · Scale', 'Q4 · Dominance'];
const DEFAULT_TRACKS: YearlyTrackItem[] = [
  { label: 'Core Channel & Systems', startMonth: 0, spanMonths: 3, milestoneMonth: 2, tone: 'sky' },
  { label: 'Daily Shorts + Long-Form', startMonth: 2, spanMonths: 5, milestoneMonth: 5, tone: 'accent' },
  { label: 'Sponsorships & Brand Deals', startMonth: 5, spanMonths: 4, milestoneMonth: 8, tone: 'emerald' },
  { label: 'Digital Products & Scale', startMonth: 7, spanMonths: 5, milestoneMonth: 11, tone: 'violet' },
];

export const YearlyRoadmapPlanner: React.FC<YearlyRoadmapPlannerProps> = ({
  yearTitle = '2027 Annual Growth Roadmap',
  subtitle = 'Q1–Q4 Strategic Milestones & Execution',
  tracks = DEFAULT_TRACKS,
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

  const sweepPct = interpolate(frame, [8, 70], [8, 86], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const toneColor = (tone?: YearlyTrackItem['tone']) => {
    if (tone === 'emerald') return '#10B981';
    if (tone === 'sky') return '#0EA5E9';
    if (tone === 'violet') return '#8B5CF6';
    return theme.accent;
  };

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
    <div
      style={{
        width: '100%',
        maxWidth: 1440,
        margin: '0 auto',
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: theme.surface,
        border: `1.5px solid ${theme.border}`,
        boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
        userSelect: 'none',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          padding: '22px 30px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: theme.surfaceAlt,
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
            {yearTitle}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 600, color: theme.textSecondary }}>
            {subtitle}
          </p>
        </div>
        <span
          style={{
            padding: '7px 16px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 800,
            backgroundColor: 'rgba(16,185,129,0.16)',
            color: '#10B981',
          }}
        >
          12-Month Plan
        </span>
      </div>

      {/* Quarter Headers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', borderBottom: `1px solid ${theme.border}` }}>
        {QUARTERS.map((q, qIdx) => (
          <div
            key={q}
            style={{
              padding: '12px 16px',
              fontSize: 13,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              textAlign: 'center',
              color: theme.textPrimary,
              borderRight: qIdx < 3 ? `1px solid ${theme.border}` : 'none',
            }}
          >
            {q}
          </div>
        ))}
      </div>

      {/* 12 Month Columns */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', borderBottom: `1px solid ${theme.border}` }}>
        {MONTHS.map((m, idx) => (
          <div
            key={m}
            style={{
              padding: '9px 0',
              textAlign: 'center',
              fontSize: 12,
              fontWeight: 700,
              color: theme.textSecondary,
              borderRight: idx < 11 ? `1px solid ${theme.border}` : 'none',
            }}
          >
            {m}
          </div>
        ))}
      </div>

      {/* Gantt Tracks */}
      <div style={{ position: 'relative', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {tracks.map((tr, idx) => {
          const delay = 6 + idx * 9;
          const barProg = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 120 } });
          const leftPct = (tr.startMonth / 12) * 100;
          const fullWidthPct = (tr.spanMonths / 12) * 100;
          const animWidthPct = fullWidthPct * interpolate(barProg, [0, 1], [0.15, 1]);
          const color = toneColor(tr.tone);

          return (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, padding: '0 4px' }}>
                <span style={{ color: theme.textPrimary }}>{tr.label}</span>
                <span style={{ color }}>
                  {MONTHS[tr.startMonth]} – {MONTHS[Math.min(11, tr.startMonth + tr.spanMonths - 1)]}
                </span>
              </div>
              <div
                style={{
                  position: 'relative',
                  height: 44,
                  borderRadius: 12,
                  overflow: 'hidden',
                  backgroundColor: theme.surfaceAlt,
                  border: `1px solid ${theme.border}`,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 6,
                    bottom: 6,
                    left: `${leftPct}%`,
                    width: `${animWidthPct}%`,
                    backgroundColor: color,
                    borderRadius: 9,
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 14px',
                    boxSizing: 'border-box',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {tr.label}
                  </span>
                </div>
                {typeof tr.milestoneMonth === 'number' ? (
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: `calc(${((tr.milestoneMonth + 0.5) / 12) * 100}% - 9px)`,
                      transform: 'translateY(-50%) rotate(45deg)',
                      height: 18,
                      width: 18,
                      backgroundColor: '#FFFFFF',
                      border: `3px solid ${color}`,
                      opacity: barProg,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                    }}
                  />
                ) : null}
              </div>
            </div>
          );
        })}

        {/* Vertical Year Progress Line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: 2,
            left: `${sweepPct}%`,
            backgroundColor: theme.accent,
            boxShadow: `0 0 10px ${theme.accent}`,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
      </div>
    </div>
    </MotionFrameContainer>
  );
};
