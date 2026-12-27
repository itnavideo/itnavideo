import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { register16x9Assets, type AssetManifest16x9 } from '../16x9/register16x9';
import { register9x16Assets, type AssetManifest9x16 } from '../9x16/register9x16';
import type { CreativeAssetIntent } from '@/video-components/core/types';

export type QuestionMarkStyleId =
  | 'floating-question'
  | 'mystery-badge'
  | 'question-card'
  | 'split-qa-mark';

export interface QuestionMarksProps {
  question?: string;
  variant?: QuestionMarkStyleId;
  accentColor?: string;
  fontFamily?: string;
  sceneFrame?: number;
}

export function QuestionMarks({
  question = 'Why does this happen?',
  variant = 'floating-question',
  accentColor = '#EA580C',
  fontFamily = 'Inter, "Plus Jakarta Sans", sans-serif',
  sceneFrame,
}: QuestionMarksProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const p = spring({ frame: Math.max(0, frame), fps, config: { damping: 13, mass: 0.75, stiffness: 175 } });
  const bobY = Math.sin((frame / fps) * Math.PI * 1.4) * 5;
  const tilt = Math.sin((frame / fps) * Math.PI * 1.1) * 4;

  if (variant === 'mystery-badge') {
    return (
      <div
        style={{
          opacity: p,
          transform: `scale(${interpolate(p, [0, 1], [0.75, 1]).toFixed(4)}) rotate(${tilt.toFixed(2)}deg)`,
          width: 88,
          height: 88,
          borderRadius: 999,
          backgroundColor: accentColor,
          color: '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily,
          fontSize: 52,
          fontWeight: 900,
          boxShadow: '0 16px 36px rgba(234, 88, 12, 0.35)',
        }}
      >
        ?
      </div>
    );
  }

  if (variant === 'question-card') {
    return (
      <div
        style={{
          opacity: p,
          transform: `translateY(${interpolate(p, [0, 1], [18, 0]).toFixed(1)}px)`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 16,
          padding: '16px 26px',
          borderRadius: 20,
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          border: '1.5px solid rgba(255,255,255,0.14)',
          boxShadow: '0 20px 44px rgba(0,0,0,0.32)',
          fontFamily,
        }}
      >
        <span
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: accentColor,
            color: '#FFFFFF',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 26,
            fontWeight: 900,
            flexShrink: 0,
          }}
        >
          ?
        </span>
        <span style={{ color: '#FFFFFF', fontSize: 22, fontWeight: 700 }}>{question}</span>
      </div>
    );
  }

  if (variant === 'split-qa-mark') {
    return (
      <div
        style={{
          opacity: p,
          transform: `translateY(${bobY.toFixed(1)}px)`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 12,
          fontFamily,
        }}
      >
        <span style={{ fontSize: 68, fontWeight: 900, color: accentColor, lineHeight: 1 }}>?</span>
        <span style={{ fontSize: 44, fontWeight: 900, color: '#94A3B8', lineHeight: 1, opacity: 0.6 }}>?</span>
        <span style={{ fontSize: 28, fontWeight: 900, color: '#CBD5E1', lineHeight: 1, opacity: 0.4 }}>?</span>
      </div>
    );
  }

  // Default: floating-question
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${bobY.toFixed(1)}px) scale(${interpolate(p, [0, 1], [0.7, 1]).toFixed(4)}) rotate(${tilt.toFixed(2)}deg)`,
        fontFamily,
        fontSize: 96,
        fontWeight: 900,
        color: accentColor,
        lineHeight: 1,
        textShadow: '0 12px 28px rgba(0,0,0,0.18)',
      }}
    >
      ?
    </div>
  );
}

export const QUESTION_MARK_CATALOG: Array<{
  id: string;
  variant: QuestionMarkStyleId;
  label: string;
  description: string;
  intents: CreativeAssetIntent[];
}> = [
  { id: 'question:floating', variant: 'floating-question', label: 'Floating Question Mark', description: 'Animated bobbing curiosity question mark', intents: ['hook', 'story'] },
  { id: 'question:mystery-badge', variant: 'mystery-badge', label: 'Mystery Circle Badge', description: 'Bold circular ? badge for hooks', intents: ['hook', 'concept'] },
  { id: 'question:card', variant: 'question-card', label: 'Question Callout Card', description: 'Dark slate card with ? icon and prompt', intents: ['hook', 'editorial'] },
  { id: 'question:split-qa', variant: 'split-qa-mark', label: 'Triple Question Marks', description: 'Cascading ??? curiosity graphic', intents: ['hook', 'story'] },
];

let registered = false;

export function registerUnifiedQuestionMarks(): void {
  if (registered) return;
  registered = true;

  const build = (): AssetManifest16x9<QuestionMarksProps>[] =>
    QUESTION_MARK_CATALOG.map((entry) => ({
      id: entry.id,
      category: 'graphic',
      label: entry.label,
      description: entry.description,
      intents: entry.intents,
      visualWeight: 'light',
      adaptProps: (req) => ({
        question: req.headingText || 'Why does this happen?',
        variant: entry.variant,
        accentColor: req.runtime?.palette?.accent || '#EA580C',
        sceneFrame: req.runtime?.sceneFrame,
      }),
      component: QuestionMarks,
    }));

  register16x9Assets(build());
  register9x16Assets(build() as AssetManifest9x16<QuestionMarksProps>[]);
}

registerUnifiedQuestionMarks();
