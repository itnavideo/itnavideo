import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface RealisticTerminalProps extends HtmlComponentBaseProps {
  windowTitle?: string;
  command?: string;
  outputLines?: Array<{ text: string; tone?: 'info' | 'success' | 'accent' }>;
}

const DEFAULT_OUTPUT = [
  { text: '→ Transcribing voiceover (Groq Whisper)... 1.2s', tone: 'info' as const },
  { text: '→ AI Workforce directing 12 unique scenes...', tone: 'accent' as const },
  { text: '→ Syncing captions, BGM ducking & SFX...', tone: 'info' as const },
  { text: '✓ Exported 1080p MP4 ready for YouTube', tone: 'success' as const },
];

export const RealisticTerminal: React.FC<RealisticTerminalProps> = ({
  windowTitle = 'itnavideo-cli — zsh',
  command = 'npx itnavideo render --preset 16x9 --quality studio',
  outputLines = DEFAULT_OUTPUT,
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
  const typedChars = Math.floor(
    interpolate(frame, [4, 34], [0, command.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );

  const toneColor = (tone?: 'info' | 'success' | 'accent') => {
    if (tone === 'success') return '#34D399';
    if (tone === 'accent') return theme.accent;
    return theme.isDark ? '#CBD5E1' : '#334155';
  };

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={propScale} maxWidth={1040}>
    <div
      className="w-full max-w-[1040px] mx-auto select-none rounded-2xl overflow-hidden shadow-2xl border"
      style={{
        transform: `scale(${scale})`,
        backgroundColor: transparentBg ? 'transparent' : theme.isDark ? '#0D1117' : theme.surface,
        borderColor: theme.border,
      }}
    >
      {/* macOS Titlebar */}
      <div className="px-5 py-3.5 bg-[#161B22] border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#FF5F56]" />
          <span className="h-3 w-3 rounded-full bg-[#FFBD2E]" />
          <span className="h-3 w-3 rounded-full bg-[#27C93F]" />
        </div>
        <span className="text-xs font-mono font-semibold text-slate-400">{windowTitle}</span>
        <div className="w-12" />
      </div>

      {/* Terminal Body */}
      <div className="p-7 font-mono text-lg space-y-4">
        <div className="flex items-center gap-2.5 text-slate-100">
          <span className="text-emerald-400 font-bold">$</span>
          <span>{command.slice(0, typedChars)}</span>
          {typedChars < command.length ? (
            <span className="inline-block w-2.5 h-5 bg-orange-400" />
          ) : null}
        </div>

        <div className="space-y-2.5 pt-2">
          {outputLines.map((line, idx) => {
            const delay = 36 + idx * 10;
            const op = interpolate(frame, [delay, delay + 6], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return (
              <div key={idx} className="text-base font-semibold" style={{ opacity: op, color: toneColor(line.tone) }}>
                {line.text}
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </MotionFrameContainer>
  );
};

