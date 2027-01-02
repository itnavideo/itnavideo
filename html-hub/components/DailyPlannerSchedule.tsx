import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface DailyTimeBlock {
  startHour: number;
  durationHours: number;
  title: string;
  tag: string;
  tone?: 'accent' | 'emerald' | 'sky' | 'violet';
  attendees?: string[];
}

export interface DailyPlannerScheduleProps extends HtmlComponentBaseProps {
  dateLabel?: string;
  daySubtitle?: string;
  blocks?: DailyTimeBlock[];
  priorities?: string[];
}

const DEFAULT_BLOCKS: DailyTimeBlock[] = [
  { startHour: 9, durationHours: 1.5, title: 'Deep Work: Script & Hook Architecture', tag: 'Focus Block', tone: 'accent' },
  { startHour: 11, durationHours: 1, title: 'Creative Team Standup', tag: 'Google Meet', tone: 'sky', attendees: ['AK', 'SR', 'MJ'] },
  { startHour: 13, durationHours: 1.5, title: 'Record Voiceover & B-Roll Review', tag: 'Production', tone: 'emerald' },
  { startHour: 15, durationHours: 1, title: 'Analytics & Retention Audit', tag: 'Growth', tone: 'violet' },
];

const DEFAULT_PRIORITIES = [
  'Finalize 16:9 retention hook',
  'Approve thumbnail A/B test',
  'Schedule YouTube upload 6 PM',
];

function formatHour(h: number): string {
  const hr = Math.floor(h);
  const ampm = hr >= 12 ? 'PM' : 'AM';
  const display = hr > 12 ? hr - 12 : hr === 0 ? 12 : hr;
  return `${display}:00 ${ampm}`;
}

export const DailyPlannerSchedule: React.FC<DailyPlannerScheduleProps> = ({
  dateLabel = 'Thursday, Jan 15',
  daySubtitle = 'Daily Time-Blocking Schedule',
  blocks = DEFAULT_BLOCKS,
  priorities = DEFAULT_PRIORITIES,
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale: propScale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  const startHour = 8;
  const endHour = 17;
  const hourHeight = 62;
  const totalHeight = (endHour - startHour) * hourHeight;

  const winEnter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const scale = interpolate(winEnter, [0, 1], [0.96, 1]);
  const opacity = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });

  const liveHour = interpolate(frame, [10, 90], [9.25, 14.4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const nowTop = (liveHour - startHour) * hourHeight;

  const tonePalette = (tone?: DailyTimeBlock['tone']) => {
    if (tone === 'emerald') return { bg: 'rgba(16,185,129,0.16)', border: '#10B981', text: '#10B981' };
    if (tone === 'sky') return { bg: 'rgba(14,165,233,0.16)', border: '#0EA5E9', text: '#0EA5E9' };
    if (tone === 'violet') return { bg: 'rgba(124,58,237,0.16)', border: '#8B5CF6', text: '#8B5CF6' };
    return { bg: 'rgba(234,88,12,0.18)', border: theme.accent, text: theme.accent };
  };

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={propScale} maxWidth={1060}>
    <div
      style={{
        width: '100%',
        maxWidth: 1420,
        margin: '0 auto',
        opacity,
        transform: `scale(${scale})`,
        userSelect: 'none',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.6fr 0.9fr',
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
        }}
      >
        {/* Left: Hourly Day Calendar */}
        <div style={{ borderRight: `1px solid ${theme.border}`, minWidth: 0 }}>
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
            <div>
              <h3 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
                {dateLabel}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 600, color: theme.textSecondary }}>
                {daySubtitle}
              </p>
            </div>
            <span
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 800,
                backgroundColor: 'rgba(234,88,12,0.15)',
                color: theme.accent,
              }}
            >
              5.0h Deep Work
            </span>
          </div>

          <div style={{ position: 'relative', height: totalHeight + 28, padding: '14px 20px', boxSizing: 'border-box' }}>
            {/* Hour Grid Lines */}
            {Array.from({ length: endHour - startHour + 1 }).map((_, idx) => {
              const hr = startHour + idx;
              return (
                <div
                  key={hr}
                  style={{
                    position: 'absolute',
                    left: 20,
                    right: 20,
                    top: 14 + idx * hourHeight,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <span
                    style={{
                      width: 82,
                      fontSize: 13,
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      color: theme.textSecondary,
                      flexShrink: 0,
                    }}
                  >
                    {formatHour(hr)}
                  </span>
                  <div style={{ flex: 1, height: 1, backgroundColor: theme.border }} />
                </div>
              );
            })}

            {/* Time Blocks (strictly cleared past 82px hour rail + 16px gap) */}
            {blocks.map((blk, idx) => {
              const delay = 8 + idx * 9;
              const pop = spring({
                frame: Math.max(0, frame - delay),
                fps,
                config: { damping: 16, stiffness: 145 },
              });
              const blkOp = interpolate(frame, [delay, delay + 7], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              const top = 14 + (blk.startHour - startHour) * hourHeight + 3;
              const height = Math.max(48, blk.durationHours * hourHeight - 6);
              const tp = tonePalette(blk.tone);
              const isCurrent = liveHour >= blk.startHour && liveHour <= blk.startHour + blk.durationHours;

              return (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: 114,
                    right: 24,
                    top,
                    height,
                    opacity: blkOp,
                    transform: `translateX(${interpolate(pop, [0, 1], [16, 0])}px)`,
                    backgroundColor: tp.bg,
                    borderLeft: `4px solid ${tp.border}`,
                    borderRadius: 12,
                    padding: '8px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    boxSizing: 'border-box',
                    boxShadow: isCurrent ? `0 0 0 1.5px ${tp.border}` : undefined,
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: tp.text }}>
                        {blk.tag}
                      </span>
                      {isCurrent ? (
                        <span style={{ padding: '2px 7px', borderRadius: 6, backgroundColor: '#F43F5E', fontSize: 10, fontWeight: 900, color: '#FFFFFF' }}>
                          NOW
                        </span>
                      ) : null}
                    </div>
                    <p style={{ margin: '2px 0 0', fontSize: 16, fontWeight: 800, color: theme.textPrimary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {blk.title}
                    </p>
                  </div>
                  {blk.attendees ? (
                    <div style={{ display: 'flex', flexShrink: 0 }}>
                      {blk.attendees.map((av, aIdx) => (
                        <span
                          key={av}
                          style={{
                            height: 30,
                            width: 30,
                            marginLeft: aIdx > 0 ? -8 : 0,
                            borderRadius: '50%',
                            border: `2px solid ${theme.surface}`,
                            backgroundColor: '#0284C7',
                            color: '#FFFFFF',
                            fontSize: 11,
                            fontWeight: 900,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {av}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}

            {/* Live Current Time Sweep Line */}
            <div
              style={{
                position: 'absolute',
                left: 102,
                right: 20,
                top: 14 + nowTop,
                display: 'flex',
                alignItems: 'center',
                pointerEvents: 'none',
                zIndex: 20,
              }}
            >
              <span style={{ height: 10, width: 10, borderRadius: '50%', backgroundColor: '#F43F5E', marginLeft: -5 }} />
              <div style={{ flex: 1, height: 2, backgroundColor: '#F43F5E', boxShadow: '0 0 8px rgba(244,63,94,0.8)' }} />
            </div>
          </div>
        </div>

        {/* Right: Daily Priorities & Energy Meter */}
        <div
          style={{
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: theme.surfaceAlt,
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: theme.accent }}>
                Top 3 Priorities
              </span>
              <h4 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 800, color: theme.textPrimary }}>
                Must-Win Today
              </h4>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {priorities.map((item, idx) => {
                const checkFrame = 28 + idx * 18;
                const isChecked = frame >= checkFrame;
                return (
                  <div
                    key={idx}
                    style={{
                      borderRadius: 14,
                      padding: '14px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    <span
                      style={{
                        height: 22,
                        width: 22,
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12,
                        fontWeight: 900,
                        flexShrink: 0,
                        backgroundColor: isChecked ? '#10B981' : 'transparent',
                        border: isChecked ? 'none' : `2px solid ${theme.border}`,
                        color: '#FFFFFF',
                      }}
                    >
                      {isChecked ? '✓' : ''}
                    </span>
                    <span
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: theme.textPrimary,
                        textDecoration: isChecked ? 'line-through' : 'none',
                        opacity: isChecked ? 0.65 : 1,
                      }}
                    >
                      {item}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              borderRadius: 14,
              padding: 16,
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
              <span style={{ color: theme.textSecondary }}>Daily Execution</span>
              <span style={{ color: '#10B981' }}>
                {Math.min(100, Math.round(interpolate(frame, [10, 80], [25, 92], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })))}%
              </span>
            </div>
            <div style={{ height: 8, borderRadius: 999, overflow: 'hidden', backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
              <div
                style={{
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor: '#10B981',
                  width: `${interpolate(frame, [10, 80], [25, 92], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
    </MotionFrameContainer>
  );
};
