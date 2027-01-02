import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface ChatMessageItem {
  sender: 'left' | 'right';
  author: string;
  text: string;
  time?: string;
}

export interface RealisticChatThreadProps extends HtmlComponentBaseProps {
  channelTitle?: string;
  messages?: ChatMessageItem[];
}

const DEFAULT_MESSAGES: ChatMessageItem[] = [
  { sender: 'left', author: 'Creator', text: 'Editing 10-minute videos manually takes forever.', time: '10:14 AM' },
  { sender: 'right', author: 'Itnavideo AI', text: 'Just drop your voiceover — scenes, B-roll & captions sync automatically.', time: '10:15 AM' },
  { sender: 'left', author: 'Creator', text: 'Wait, even sound effects and music ducking?', time: '10:15 AM' },
  { sender: 'right', author: 'Itnavideo AI', text: 'Yes — ready in 1080p in under 2 minutes.', time: '10:16 AM' },
];

export const RealisticChatThread: React.FC<RealisticChatThreadProps> = ({
  channelTitle = 'Studio Thread',
  messages = DEFAULT_MESSAGES,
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
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={920}>
    <div
      className="w-full max-w-[920px] mx-auto rounded-2xl overflow-hidden shadow-2xl select-none"
      style={{
        backgroundColor: theme.surface,
        border: `1px solid ${theme.border}`,
      }}
    >
      <div
        className="px-6 py-4 flex items-center justify-between"
        style={{
          borderBottom: `1px solid ${theme.border}`,
          backgroundColor: theme.surfaceAlt,
        }}
      >
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 rounded-full bg-emerald-500" />
          <span className="text-base font-extrabold" style={{ color: theme.textPrimary }}>
            {channelTitle}
          </span>
        </div>
        <span className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Live Conversation
        </span>
      </div>

      <div className="p-6 space-y-4">
        {messages.map((msg, idx) => {
          const delay = 6 + idx * 14;
          const pop = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 16, stiffness: 150 },
          });
          const opacity = interpolate(frame, [delay, delay + 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const y = interpolate(pop, [0, 1], [16, 0]);
          const isRight = msg.sender === 'right';

          return (
            <div
              key={idx}
              className={`flex flex-col ${isRight ? 'items-end' : 'items-start'}`}
              style={{ opacity, transform: `translateY(${y}px)` }}
            >
              <span className="text-[11px] font-bold mb-1 px-1" style={{ color: theme.textSecondary }}>
                {msg.author} {msg.time ? `· ${msg.time}` : ''}
              </span>
              <div
                className="max-w-[78%] px-5 py-3.5 rounded-2xl text-base font-semibold leading-snug shadow-sm"
                style={{
                  backgroundColor: isRight
                    ? theme.accent
                    : theme.isDark
                      ? 'rgba(30, 41, 59, 0.9)'
                      : '#F1F5F9',
                  color: isRight ? '#FFFFFF' : theme.textPrimary,
                  borderBottomRightRadius: isRight ? '4px' : undefined,
                  borderBottomLeftRadius: !isRight ? '4px' : undefined,
                }}
              >
                {msg.text}
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </MotionFrameContainer>
  );
};

