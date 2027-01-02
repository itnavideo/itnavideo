import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface RealisticTableProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
  headers?: string[];
  rows?: Array<{
    cells: string[];
    highlight?: boolean;
  }>;
  highlightColumn?: number;
}

const DEFAULT_HEADERS = ['Feature', 'Traditional Editing', 'Itnavideo AI'];
const DEFAULT_ROWS = [
  { cells: ['Script to Video Time', '4–6 Hours', 'Under 2 Minutes'] },
  { cells: ['Word-Synced Captions', 'Manual Keyframes', 'Auto Karaoke Sync'] },
  { cells: ['B-Roll & Visual Match', 'Stock Search + Cut', 'AI Directed Scenes'], highlight: true },
  { cells: ['Audio Ducking & SFX', 'Manual Mixer', 'Auto -14dB Ducking'] },
  { cells: ['Cloud 1080p Export', 'Local CPU Render', 'Cloud Serverless'] },
];

export const RealisticTable: React.FC<RealisticTableProps> = ({
  title = 'Side-by-Side Comparison',
  subtitle = 'Structured breakdown with real-time row reveal',
  headers = DEFAULT_HEADERS,
  rows = DEFAULT_ROWS,
  highlightColumn = headers.length - 1,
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

  const cardEnter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const cardScale = interpolate(cardEnter, [0, 1], [0.96, 1]);
  const cardOpacity = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
    <div
      className="w-full max-w-[1060px] mx-auto select-none"
      style={{
        opacity: cardOpacity,
        transform: `scale(${cardScale})`,
      }}
    >
      <div
        className="rounded-2xl overflow-hidden shadow-2xl"
        style={{
          backgroundColor: theme.surface,
          border: `1px solid ${theme.border}`,
        }}
      >
        {/* Header Bar */}
        <div
          className="px-7 py-5 flex items-center justify-between gap-4"
          style={{
            borderBottom: `1px solid ${theme.border}`,
            backgroundColor: theme.surfaceAlt,
          }}
        >
          <div>
            <h3
              className="text-2xl font-extrabold tracking-tight leading-tight"
              style={{ color: theme.textPrimary }}
            >
              {title}
            </h3>
            {subtitle ? (
              <p className="text-sm font-medium mt-1" style={{ color: theme.textSecondary }}>
                {subtitle}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
          </div>
        </div>

        {/* Crisp Hairline Table */}
        <table className="w-full border-collapse text-left">
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}` }}>
              {headers.map((h, colIdx) => {
                const isWinnerCol = colIdx === highlightColumn;
                return (
                  <th
                    key={colIdx}
                    className="px-7 py-4 text-xs font-bold uppercase tracking-wider"
                    style={{
                      color: isWinnerCol ? theme.accent : theme.textSecondary,
                      backgroundColor: isWinnerCol
                        ? theme.isDark
                          ? 'rgba(234, 88, 12, 0.10)'
                          : 'rgba(234, 88, 12, 0.06)'
                        : 'transparent',
                    }}
                  >
                    {h}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => {
              const rowDelay = 8 + rowIdx * 7;
              const rowProg = spring({
                frame: Math.max(0, frame - rowDelay),
                fps,
                config: { damping: 18, stiffness: 140 },
              });
              const rowOpacity = interpolate(frame, [rowDelay, rowDelay + 8], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              const rowY = interpolate(rowProg, [0, 1], [14, 0]);

              return (
                <tr
                  key={rowIdx}
                  style={{
                    opacity: rowOpacity,
                    transform: `translateY(${rowY}px)`,
                    borderBottom: rowIdx < rows.length - 1 ? `1px solid ${theme.border}` : 'none',
                    backgroundColor: row.highlight
                      ? theme.isDark
                        ? 'rgba(255, 255, 255, 0.04)'
                        : 'rgba(15, 23, 42, 0.025)'
                      : 'transparent',
                  }}
                >
                  {row.cells.map((cell, colIdx) => {
                    const isWinnerCol = colIdx === highlightColumn;
                    return (
                      <td
                        key={colIdx}
                        className={`px-7 py-4 text-base ${colIdx === 0 ? 'font-bold' : 'font-semibold'}`}
                        style={{
                          color: isWinnerCol ? theme.textPrimary : colIdx === 0 ? theme.textPrimary : theme.textSecondary,
                          backgroundColor: isWinnerCol
                            ? theme.isDark
                              ? 'rgba(234, 88, 12, 0.08)'
                              : 'rgba(234, 88, 12, 0.04)'
                            : 'transparent',
                        }}
                      >
                        {isWinnerCol ? (
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-black text-white"
                              style={{ backgroundColor: theme.accent }}
                            >
                              ✓
                            </span>
                            <span>{cell}</span>
                          </span>
                        ) : (
                          cell
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
    </MotionFrameContainer>
  );
};

