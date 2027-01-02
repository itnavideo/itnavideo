import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface KanbanColumn {
  title: string;
  tone?: 'slate' | 'accent' | 'emerald';
  cards: Array<{ title: string; tag: string }>;
}

export interface RealisticTaskBoardProps extends HtmlComponentBaseProps {
  boardTitle?: string;
  columns?: KanbanColumn[];
}

const DEFAULT_COLUMNS: KanbanColumn[] = [
  {
    title: 'To Do',
    tone: 'slate',
    cards: [
      { title: 'Research Viral Hook', tag: 'Script' },
      { title: 'Record 2m Voiceover', tag: 'Audio' },
    ],
  },
  {
    title: 'In Progress',
    tone: 'accent',
    cards: [
      { title: 'AI Scene Direction', tag: 'Active' },
      { title: 'Sync Sound Effects', tag: 'Mix' },
    ],
  },
  {
    title: 'Completed',
    tone: 'emerald',
    cards: [
      { title: '1080p Cloud Export', tag: 'Done' },
      { title: 'Publish to YouTube', tag: 'Live' },
    ],
  },
];

export const RealisticTaskBoard: React.FC<RealisticTaskBoardProps> = ({
  boardTitle = 'Production Workflow',
  columns = DEFAULT_COLUMNS,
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

  const dotColor = (tone?: KanbanColumn['tone']) => {
    if (tone === 'emerald') return '#10B981';
    if (tone === 'accent') return theme.accent;
    return '#64748B';
  };

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
    <div style={{ width: '100%', maxWidth: 1060, margin: '0 auto', userSelect: 'none', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h3 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', padding: '0 4px', color: theme.textPrimary }}>
        {boardTitle}
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 22 }}>
        {columns.slice(0, 3).map((col, cIdx) => {
          const colDelay = cIdx * 6;
          const colOpacity = interpolate(frame, [colDelay, colDelay + 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          return (
            <div
              key={cIdx}
              className="rounded-2xl p-4 space-y-3 shadow-lg"
              style={{
                opacity: colOpacity,
                backgroundColor: theme.surfaceAlt,
                border: `1px solid ${theme.border}`,
              }}
            >
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: dotColor(col.tone) }} />
                  <span className="text-sm font-extrabold uppercase tracking-wider" style={{ color: theme.textPrimary }}>
                    {col.title}
                  </span>
                </div>
                <span className="text-xs font-bold" style={{ color: theme.textSecondary }}>
                  {col.cards.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {col.cards.map((card, idx) => {
                  const delay = 10 + cIdx * 6 + idx * 8;
                  const pop = spring({
                    frame: Math.max(0, frame - delay),
                    fps,
                    config: { damping: 16, stiffness: 145 },
                  });
                  const cardOp = interpolate(frame, [delay, delay + 7], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
                  const cardY = interpolate(pop, [0, 1], [14, 0]);

                  return (
                    <div
                      key={idx}
                      className="rounded-xl p-4 shadow-sm space-y-2"
                      style={{
                        opacity: cardOp,
                        transform: `translateY(${cardY}px)`,
                        backgroundColor: theme.surface,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      <span
                        className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-extrabold"
                        style={{
                          backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                          color: dotColor(col.tone),
                        }}
                      >
                        {card.tag}
                      </span>
                      <p className="text-base font-bold" style={{ color: theme.textPrimary }}>
                        {card.title}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </MotionFrameContainer>
  );
};

