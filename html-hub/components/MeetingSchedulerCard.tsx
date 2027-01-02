import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface MeetingSchedulerCardProps extends HtmlComponentBaseProps {
  hostName?: string;
  meetingTitle?: string;
  durationLabel?: string;
  platformLabel?: string;
  timezoneLabel?: string;
  selectedDateLabel?: string;
  timeSlots?: string[];
  confirmedSlotIndex?: number;
}

const DEFAULT_SLOTS = ['09:30 AM', '11:00 AM', '02:00 PM', '04:30 PM'];

export const MeetingSchedulerCard: React.FC<MeetingSchedulerCardProps> = ({
  hostName = 'Strategy Call',
  meetingTitle = 'Product & Growth Sync',
  durationLabel = '30 min',
  platformLabel = 'Google Meet',
  timezoneLabel = 'IST (UTC+5:30)',
  selectedDateLabel = 'Thu, Jan 15',
  timeSlots = DEFAULT_SLOTS,
  confirmedSlotIndex = 1,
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

  const winEnter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const scale = interpolate(winEnter, [0, 1], [0.95, 1]);
  const isConfirmed = frame >= 36;
  const confirmPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 14, stiffness: 160 },
  });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={propScale} maxWidth={1040}>
    <div
      style={{
        width: '100%',
        maxWidth: 1180,
        margin: '0 auto',
        transform: `scale(${scale})`,
        userSelect: 'none',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.15fr',
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
        }}
      >
        {/* Left: Meeting Info Panel */}
        <div
          style={{
            padding: 36,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: theme.surfaceAlt,
            borderRight: `1px solid ${theme.border}`,
            gap: 24,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  height: 52,
                  width: 52,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  fontWeight: 900,
                  fontSize: 18,
                  backgroundColor: theme.accent,
                  flexShrink: 0,
                }}
              >
                SC
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: theme.textSecondary }}>
                  {hostName}
                </p>
                <h3 style={{ margin: '2px 0 0', fontSize: 28, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
                  {meetingTitle}
                </h3>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 8 }}>
              {[
                { label: 'Duration', val: durationLabel },
                { label: 'Location', val: platformLabel },
                { label: 'Time Zone', val: timezoneLabel },
                { label: 'Selected Date', val: selectedDateLabel },
              ].map((row) => (
                <div key={row.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 16 }}>
                  <span style={{ fontWeight: 600, color: theme.textSecondary }}>{row.label}</span>
                  <span style={{ fontWeight: 700, color: theme.textPrimary }}>{row.val}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              borderRadius: 14,
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: isConfirmed ? 'rgba(16,185,129,0.16)' : theme.surface,
              border: `1px solid ${isConfirmed ? '#10B981' : theme.border}`,
              transform: isConfirmed ? `scale(${interpolate(confirmPop, [0, 1], [0.96, 1])})` : undefined,
            }}
          >
            <span style={{ fontSize: 14, fontWeight: 800, color: isConfirmed ? '#10B981' : theme.textSecondary }}>
              {isConfirmed ? `Confirmed · ${timeSlots[confirmedSlotIndex]}` : 'Selecting time slot...'}
            </span>
            <span style={{ fontSize: 14, fontWeight: 900, color: isConfirmed ? '#10B981' : theme.accent }}>
              {isConfirmed ? '✓ Invite Sent' : 'Live'}
            </span>
          </div>
        </div>

        {/* Right: Time Slots & Confirmation */}
        <div style={{ padding: 36, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 15, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: theme.textPrimary }}>
              Available Slots
            </span>
            <span style={{ fontSize: 14, fontWeight: 700, color: theme.accent }}>
              {selectedDateLabel}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {timeSlots.map((slot, idx) => {
              const delay = 8 + idx * 6;
              const slotOp = interpolate(frame, [delay, delay + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              const isSelected = idx === confirmedSlotIndex && frame >= 26;

              return (
                <div
                  key={slot}
                  style={{
                    borderRadius: 14,
                    padding: '16px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontWeight: 800,
                    fontSize: 18,
                    opacity: slotOp,
                    backgroundColor: isSelected ? theme.accent : theme.surfaceAlt,
                    border: `1px solid ${isSelected ? theme.accent : theme.border}`,
                    color: isSelected ? '#FFFFFF' : theme.textPrimary,
                  }}
                >
                  <span>{slot}</span>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>
                    {isSelected ? (isConfirmed ? 'Booked ✓' : 'Selected') : 'Select →'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
    </MotionFrameContainer>
  );
};
