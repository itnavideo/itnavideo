import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CalendarEventItem {
  day: number;
  label: string;
  tone?: 'accent' | 'emerald' | 'sky';
}

export interface RealisticCalendarProps extends HtmlComponentBaseProps {
  monthLabel?: string;
  yearLabel?: string;
  daysInMonth?: number;
  startOffset?: number;
  activeDay?: number;
  events?: CalendarEventItem[];
  summaryNote?: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_EVENTS: CalendarEventItem[] = [
  { day: 3, label: 'Hook Draft', tone: 'sky' },
  { day: 9, label: 'Publish #1', tone: 'emerald' },
  { day: 15, label: 'Launch Day', tone: 'accent' },
  { day: 22, label: 'Analytics', tone: 'sky' },
  { day: 28, label: 'Scale Up', tone: 'emerald' },
];

export const RealisticCalendar: React.FC<RealisticCalendarProps> = ({
  monthLabel = 'January',
  yearLabel = '2027',
  daysInMonth = 31,
  startOffset = 4,
  activeDay = 15,
  events = DEFAULT_EVENTS,
  summaryNote = 'Consistent schedule compounds results',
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

  const containerEnter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const containerScale = interpolate(containerEnter, [0, 1], [0.95, 1]);
  const containerOpacity = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });

  const eventMap = new Map<number, CalendarEventItem>();
  for (const ev of events) eventMap.set(ev.day, ev);

  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const activePop = spring({ frame: Math.max(0, frame - 22), fps, config: { damping: 12, stiffness: 160 } });
  const activeScale = interpolate(activePop, [0, 1], [0.9, 1.04]);

  const toneStyle = (tone?: CalendarEventItem['tone']) => {
    if (tone === 'emerald') return { bg: 'rgba(16, 185, 129, 0.16)', text: '#10B981' };
    if (tone === 'sky') return { bg: 'rgba(14, 165, 233, 0.16)', text: '#0EA5E9' };
    return { bg: 'rgba(234, 88, 12, 0.18)', text: theme.accent };
  };

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1040}>
    <div
      className="w-full max-w-[1040px] mx-auto select-none"
      style={{ opacity: containerOpacity, transform: `scale(${containerScale})` }}
    >
      <div
        className="rounded-2xl overflow-hidden shadow-2xl"
        style={{
          backgroundColor: theme.surface,
          border: `1px solid ${theme.border}`,
        }}
      >
        {/* Top Calendar Header */}
        <div
          className="px-7 py-5 flex items-center justify-between"
          style={{
            borderBottom: `1px solid ${theme.border}`,
            backgroundColor: theme.surfaceAlt,
          }}
        >
          <div className="flex items-baseline gap-3">
            <h3 className="text-3xl font-extrabold tracking-tight" style={{ color: theme.textPrimary }}>
              {monthLabel}
            </h3>
            <span className="text-xl font-bold" style={{ color: theme.textSecondary }}>
              {yearLabel}
            </span>
          </div>
          <div
            className="px-3.5 py-1.5 rounded-full text-xs font-bold"
            style={{
              backgroundColor: theme.isDark ? 'rgba(234, 88, 12, 0.18)' : 'rgba(234, 88, 12, 0.10)',
              color: theme.accent,
            }}
          >
            {summaryNote}
          </div>
        </div>

        {/* Weekday Header Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', borderBottom: `1px solid ${theme.border}` }}>
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              style={{ padding: '10px 12px', textAlign: 'center', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: theme.textSecondary }}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
          {Array.from({ length: totalCells }).map((_, idx) => {
            const dayNum = idx - startOffset + 1;
            const isValid = dayNum >= 1 && dayNum <= daysInMonth;
            const ev = isValid ? eventMap.get(dayNum) : undefined;
            const isActive = isValid && dayNum === activeDay;
            const cellDelay = 6 + Math.floor(idx / 7) * 4;
            const cellOpacity = interpolate(frame, [cellDelay, cellDelay + 8], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const badgeTone = toneStyle(ev?.tone);

            return (
              <div
                key={idx}
                className="min-h-[82px] p-2.5 flex flex-col justify-between relative"
                style={{
                  opacity: isValid ? cellOpacity : 0.35,
                  borderRight: (idx + 1) % 7 !== 0 ? `1px solid ${theme.border}` : 'none',
                  borderBottom: idx < totalCells - 7 ? `1px solid ${theme.border}` : 'none',
                  backgroundColor: isActive
                    ? theme.isDark
                      ? 'rgba(234, 88, 12, 0.14)'
                      : 'rgba(234, 88, 12, 0.08)'
                    : 'transparent',
                  transform: isActive ? `scale(${activeScale})` : undefined,
                  zIndex: isActive ? 5 : 1,
                }}
              >
                {isValid ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                          isActive ? 'text-white shadow-md' : ''
                        }`}
                        style={{
                          backgroundColor: isActive ? theme.accent : 'transparent',
                          color: isActive ? '#FFFFFF' : theme.textPrimary,
                        }}
                      >
                        {dayNum}
                      </span>
                      {isActive ? (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: theme.accent }}
                        />
                      ) : null}
                    </div>
                    {ev ? (
                      <div
                        className="mt-1 px-2 py-1 rounded-md text-[11px] font-bold truncate"
                        style={{
                          backgroundColor: badgeTone.bg,
                          color: badgeTone.text,
                        }}
                      >
                        {ev.label}
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </MotionFrameContainer>
  );
};

