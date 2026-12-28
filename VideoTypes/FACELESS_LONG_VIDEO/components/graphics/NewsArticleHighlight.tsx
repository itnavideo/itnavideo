/**
 * NewsArticleHighlight
 *
 * Centered editorial/news headline with animated passage highlights
 * and summary copy, adapted for Remotion 4.0.467 using `HandwritingHighlight`
 * (zero `@remotion/rough-notation` or Studio Interactive dependency).
 */

import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from '@/services/engine/runtime';
import { HandwritingHighlight } from './HandwritingHighlight';

export interface NewsArticleHighlightProps {
  category?: string;
  headline: string;
  summary?: string;
  highlightedWords?: string[];
  accentColor?: string;
  highlightColor?: string;
  headingFont?: string;
  isDark?: boolean;
  sceneFrame?: number;
  style?: React.CSSProperties;
}

export const NewsArticleHighlight: React.FC<NewsArticleHighlightProps> = ({
  category = 'EDITORIAL BRIEF',
  headline,
  summary = '',
  highlightedWords = [],
  accentColor = '#A0432D',
  highlightColor = 'rgba(255, 224, 76, 0.62)',
  headingFont = "Georgia, 'Times New Roman', serif",
  isDark = false,
  sceneFrame,
  style,
}) => {
  const globalFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;

  const entryOpacity = interpolate(frame, [0, 12], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitOpacity = interpolate(
    frame,
    [Math.max(12, durationInFrames - 20), Math.max(13, durationInFrames - 1)],
    [1, 0],
    {
      easing: Easing.in(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  // Highlight up to 2 key words cleanly
  const keywords = (highlightedWords || [])
    .map((w) => String(w || '').trim())
    .filter((w) => w.length >= 2)
    .slice(0, 2);

  const renderHeadlineWithHighlights = () => {
    if (keywords.length === 0) return headline;
    const escaped = keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = headline.split(regex);
    let highlightCounter = 0;

    return parts.map((part, idx) => {
      const isMatch = keywords.some((k) => k.toLowerCase() === part.toLowerCase());
      if (!isMatch) {
        return <span key={`txt-${idx}`}>{part}</span>;
      }
      const delay = 14 + highlightCounter * 16;
      highlightCounter++;
      return (
        <HandwritingHighlight
          key={`hl-${idx}`}
          text={part}
          color={highlightColor}
          variant="marker_box"
          delayFrames={delay}
          drawDurationFrames={16}
        />
      );
    });
  };

  const textPrimary = isDark ? '#F8FAFC' : '#181816';
  const textSecondary = isDark ? '#CBD5E1' : '#4C4C48';

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        display: 'flex',
        justifyContent: 'center',
        overflow: 'hidden',
        padding: '0 8%',
        ...style,
      }}
    >
      <article
        style={{
          boxSizing: 'border-box',
          color: textPrimary,
          display: 'flex',
          flexDirection: 'column',
          maxWidth: 1320,
          width: '100%',
          opacity: entryOpacity * exitOpacity,
          padding: '40px 56px',
        }}
      >
        <div
          style={{
            color: accentColor,
            fontFamily: 'Inter, Arial, Helvetica, sans-serif',
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: 2.6,
            textTransform: 'uppercase',
          }}
        >
          {category}
        </div>

        <h1
          style={{
            fontFamily: headingFont,
            fontSize: 66,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            lineHeight: 1.08,
            margin: '14px 0 18px',
            overflowWrap: 'break-word',
          }}
        >
          {renderHeadlineWithHighlights()}
        </h1>

        {summary && (
          <p
            style={{
              color: textSecondary,
              fontFamily: headingFont,
              fontSize: 26,
              lineHeight: 1.42,
              margin: 0,
              maxWidth: 1080,
            }}
          >
            {summary}
          </p>
        )}
      </article>
    </AbsoluteFill>
  );
};

