import React from 'react';
import { useVideoDesignSystem } from '@/Visual Library/engine/16x9/designSystem';
import { frameProgress, resolveTextAlignFlex } from '@/Visual Library/engine/16x9/shared/headingMotion';
import {
  computeAdaptiveHeadingSize,
  resolveHeadingAccent,
} from '@/Visual Library/engine/16x9/shared/headingTypography';
import type { MainHeadingProps } from '@/Visual Library/engine/16x9/headings/types';

/**
 * 9. TerminalCursorHeading
 * Composition: Technical prompt prefix ("> ") + crisp headline + blinking block cursor.
 * Animation: Progressive character-by-character typewriter reveal with deterministic cursor blink.
 */
export function TerminalCursorHeading({
  text,
  headingFont = 'JetBrains Mono, Montserrat, monospace',
  palette,
  accentTone = 'emerald',
  sceneFrame,
  durationSec,
  align = 'left',
  fontSize,
  maxWidth = 1400,
  className = '',
  style = {},
}: MainHeadingProps) {
  const ds = useVideoDesignSystem({ sceneFrame, durationSec, palette });
  const accent = resolveHeadingAccent(ds.accents, accentTone, palette?.accent);
  const { textAlign } = resolveTextAlignFlex(align);
  const size = fontSize ?? computeAdaptiveHeadingSize(text, 66);

  const clean = text.trim();
  const typingProgress = frameProgress(ds.localFrame, 2, Math.min(34, 8 + clean.length * 0.7));
  const visibleChars = Math.max(1, Math.floor(typingProgress * clean.length));
  const typed = clean.slice(0, visibleChars);
  const cursorVisible = ds.localFrame % 16 < 9;

  return (
    <div
      className={className}
      style={{
        maxWidth,
        textAlign,
        fontFamily: headingFont,
        fontSize: `${size}px`,
        fontWeight: 800,
        lineHeight: 1.16,
        letterSpacing: '-0.02em',
        color: ds.surface.textPrimary,
        ...style,
      }}
    >
      <span style={{ color: accent.solid, marginRight: '14px' }}>&gt;</span>
      <span>{typed}</span>
      <span
        style={{
          display: 'inline-block',
          width: `${Math.round(size * 0.42)}px`,
          height: `${Math.round(size * 0.84)}px`,
          backgroundColor: accent.solid,
          marginLeft: '8px',
          verticalAlign: 'middle',
          opacity: cursorVisible ? 1 : 0,
          borderRadius: '3px',
        }}
      />
    </div>
  );
}
