import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface WeeklyDayColumn {
  day: string;
  dateNum: number;
  isToday?: boolean;
  loadPct: number;
  tasks: Array<{ title: string; time: string; tone?: 'accent' | 'emerald' | 'sky' }>;
}

export interface WeeklySprintCalendarProps extends HtmlComponentBaseProps {
  weekTitle?: string;
  sprintBadge?: string;
  days?: WeeklyDayColumn[];
}

const DEFAULT_DAYS: WeeklyDayColumn[] = [
  { day: 'Mon', dateNum: 12, loadPct: 80, tasks: [{ title: 'Topic Research', time: '9:00 AM', tone: 'sky' }, { title: 'Outline Script', time: '2:00 PM', tone: 'accent' }] },
  { day: 'Tue', dateNum: 13, loadPct: 90, tasks: [{ title: 'Record Audio', time: '10:00 AM', tone: 'emerald' }, { title: 'B-Roll Curation', time: '3:00 PM', tone: 'sky' }] },
  { day: 'Wed', dateNum: 14, isToday: true, loadPct: 95, tasks: [{ title: 'AI Workforce', time: '9:30 AM', tone: 'accent' }, { title: '1080p Render', time: '1:00 PM', tone: 'emerald' }, { title: 'QA Audit', time: '4:00 PM', tone: 'accent' }] },
  { day: 'Thu', dateNum: 15, loadPct: 70, tasks: [{ title: 'Shorts Cutdowns', time: '11:00 AM', tone: 'sky' }, { title: 'Thumbnail Test', time: '3:30 PM', tone: 'accent' }] },
  { day: 'Fri', dateNum: 16, loadPct: 65, tasks: [{ title: 'Publish Video', time: '5:00 PM', tone: 'emerald' }] },
  { day: 'Sat', dateNum: 17, loadPct: 40, tasks: [{ title: 'Community Reply', time: '11:00 AM', tone: 'sky' }] },
  { day: 'Sun', dateNum: 18, loadPct: 30, tasks: [{ title: 'Weekly Review', time: '6:00 PM', tone: 'emerald' }] },
];

export const WeeklySprintCalendar: React.FC<WeeklySprintCalendarProps> = ({
  weekTitle = 'Weekly Production Sprint',
  sprintBadge = 'Week 03 · Jan 12 – 18',
  days = DEFAULT_DAYS,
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

  const toneColor = (tone?: 'accent' | 'emerald' | 'sky') => {
    if (tone === 'emerald') return { bg: 'rgba(16,185,129,0.16)', text: '#10B981' };
    if (tone === 'sky') return { bg: 'rgba(14,165,233,0.16)', text: '#0EA5E9' };
    return { bg: 'rgba(234,88,12,0.18)', text: theme.accent };
  };

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
    <div
      style={{
        width: '100%',
        maxWidth: 1460,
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
          padding: '20px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: theme.surfaceAlt,
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
            {weekTitle}
          </h3>
          <span
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 800,
              backgroundColor: 'rgba(234,88,12,0.14)',
              color: theme.accent,
            }}
          >
            {sprintBadge}
          </span>
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: theme.textSecondary }}>
          7-Day Execution View
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
        {days.slice(0, 7).map((col, idx) => {
          const delay = idx * 5;
          const pop = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 135 } });
          const colOpacity = interpolate(frame, [delay, delay + 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const colY = interpolate(pop, [0, 1], [18, 0]);

          return (
            <div
              key={col.day}
              style={{
                padding: 16,
                minHeight: 380,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: colOpacity,
                transform: `translateY(${colY}px)`,
                borderRight: idx < 6 ? `1px solid ${theme.border}` : 'none',
                backgroundColor: col.isToday
                  ? theme.isDark
                    ? 'rgba(234,88,12,0.08)'
                    : 'rgba(234,88,12,0.04)'
                  : 'transparent',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBottom: 10,
                    borderBottom: `1px solid ${theme.border}`,
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: col.isToday ? theme.accent : theme.textSecondary }}>
                    {col.day}
                  </span>
                  <span
                    style={{
                      height: 30,
                      width: 30,
                      borderRadius: '50%',
                      fontSize: 13,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: col.isToday ? theme.accent : theme.surfaceAlt,
                      color: col.isToday ? '#FFFFFF' : theme.textPrimary,
                    }}
                  >
                    {col.dateNum}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {col.tasks.map((t, tIdx) => {
                    const tc = toneColor(t.tone);
                    const tDelay = delay + 10 + tIdx * 6;
                    const tOp = interpolate(frame, [tDelay, tDelay + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
                    return (
                      <div
                        key={tIdx}
                        style={{
                          borderRadius: 12,
                          padding: '10px 12px',
                          opacity: tOp,
                          backgroundColor: tc.bg,
                          borderLeft: `3px solid ${tc.text}`,
                        }}
                      >
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 800, lineHeight: 1.3, color: theme.textPrimary }}>
                          {t.title}
                        </p>
                        <span style={{ display: 'block', marginTop: 4, fontSize: 11, fontWeight: 700, color: tc.text }}>
                          {t.time}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: theme.textSecondary }}>
                  <span>Load</span>
                  <span>{col.loadPct}%</span>
                </div>
                <div style={{ height: 6, borderRadius: 999, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      borderRadius: 999,
                      width: `${col.loadPct}%`,
                      backgroundColor: col.isToday ? theme.accent : '#10B981',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </MotionFrameContainer>
  );
};
