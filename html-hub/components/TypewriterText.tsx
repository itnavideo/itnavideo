import React from 'react';
import { useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface TypewriterTextProps extends HtmlComponentBaseProps {
  label?: string;
  text?: string;
  subline?: string;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  label = 'LIVE SCRIPT STREAM',
  text = 'Turn raw voiceovers into studio-grade 16:9 motion graphics automatically.',
  subline = 'Deterministic character-by-character frame reveal',
  palette,
  sceneFrame,
  animationPreset = 'fade',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const visibleChars = Math.min(text.length, Math.max(4, Math.floor(frame * 1.4)));
  const shown = text.slice(0, visibleChars);
  const cursorVisible = Math.floor(frame / 12) % 2 === 0;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div
        style={{
          borderRadius: 24,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          padding: 36,
          boxShadow: '0 22px 60px rgba(0,0,0,0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>{label}</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary, fontFamily: 'monospace' }}>
            {visibleChars}/{text.length} chars
          </span>
        </div>
        <div style={{ fontSize: 34, fontWeight: 800, color: theme.textPrimary, lineHeight: 1.35, minHeight: 100 }}>
          {shown}
          <span style={{ display: 'inline-block', width: 4, height: 34, backgroundColor: theme.accent, marginLeft: 4, verticalAlign: 'middle', opacity: cursorVisible ? 1 : 0 }} />
        </div>
        <div style={{ marginTop: 18, fontSize: 14, color: theme.textSecondary }}>{subline}</div>
      </div>
    </MotionFrameContainer>
  );
};

