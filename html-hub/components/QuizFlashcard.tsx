import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface QuizFlashcardProps extends HtmlComponentBaseProps {
  question?: string;
  options?: string[];
  correctIndex?: number;
}

export const QuizFlashcard: React.FC<QuizFlashcardProps> = ({
  question = 'Which protocol secures encrypted web traffic over HTTPS?',
  options = ['FTP', 'TLS / SSL', 'Telnet', 'POP3'],
  correctIndex = 1,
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

  const reveal = frame >= 30;
  const pop = reveal ? spring({ frame: frame - 30, fps, config: { damping: 12, stiffness: 150 } }) : 0;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={960}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>INTERACTIVE QUIZ</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: theme.textPrimary, marginBottom: 22 }}>{question}</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {options.map((opt, idx) => {
            const isCorrect = idx === correctIndex;
            const active = reveal && isCorrect;
            return (
              <div
                key={opt}
                style={{
                  padding: '16px 20px',
                  borderRadius: 16,
                  backgroundColor: active ? '#10B98122' : theme.surfaceAlt,
                  border: `2px solid ${active ? '#10B981' : theme.border}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  transform: active ? `scale(${interpolate(pop, [0, 1], [1, 1.03])})` : 'none',
                }}
              >
                <span style={{ fontSize: 17, fontWeight: 800, color: active ? '#10B981' : theme.textPrimary }}>
                  {String.fromCharCode(65 + idx)}. {opt}
                </span>
                {active && <span style={{ fontSize: 13, fontWeight: 900, color: '#10B981' }}>✓ CORRECT</span>}
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

