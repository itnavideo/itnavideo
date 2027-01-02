import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SpeechBubblePackProps extends HtmlComponentBaseProps {
  bubbles?: Array<{ speaker: string; text: string; tone: 'question' | 'answer' | 'callout' }>;
}

export const SpeechBubblePack: React.FC<SpeechBubblePackProps> = ({
  bubbles = [
    { speaker: 'Viewer', text: 'Wait — can AI direct scenes automatically?', tone: 'question' },
    { speaker: 'Director', text: 'Yes! Every cut, chart & caption syncs to speech.', tone: 'answer' },
    { speaker: 'Result', text: '3.2x higher watch time on 16:9!', tone: 'callout' },
  ],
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

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 32, boxShadow: '0 22px 60px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {bubbles.map((b, idx) => {
          const p = spring({ frame: Math.max(0, frame - idx * 14), fps, config: { damping: 13, stiffness: 140 } });
          const isRight = b.tone === 'answer';
          const isCallout = b.tone === 'callout';
          return (
            <div
              key={b.speaker}
              style={{
                alignSelf: isCallout ? 'center' : isRight ? 'flex-end' : 'flex-start',
                maxWidth: '78%',
                padding: '16px 22px',
                borderRadius: 20,
                backgroundColor: isCallout ? theme.accent : isRight ? '#0284C7' : theme.surfaceAlt,
                border: `1.5px solid ${isCallout ? theme.accent : isRight ? '#0284C7' : theme.border}`,
                color: isCallout || isRight ? '#FFFFFF' : theme.textPrimary,
                transform: `scale(${interpolate(p, [0, 1], [0.85, 1])}) translateY(${interpolate(p, [0, 1], [16, 0])}px)`,
                opacity: p,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 900, opacity: 0.78, letterSpacing: '0.08em', marginBottom: 4 }}>{b.speaker.toUpperCase()}</div>
              <div style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.4 }}>{b.text}</div>
            </div>
          );
        })}
      </div>
    </MotionFrameContainer>
  );
};

