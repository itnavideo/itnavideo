/**
 * AudioWaveformProgress
 *
 * Static audio waveform with real-time playback progress fill.
 * Adapted for Remotion 4.0.467 using `@remotion/media-utils` (`useWindowedAudioData`
 * + `getWaveformPortion`), with a deterministic fallback pattern while audio loads.
 */

import React, { useId, useMemo } from 'react';
import { getWaveformPortion, useWindowedAudioData } from '@/services/engine/media-utils';
import { useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export interface AudioWaveformProgressProps {
  src: string;
  amplitude?: number;
  barGap?: number;
  numberOfBars?: number;
  playedColor?: string;
  unplayedColor?: string;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

export const AudioWaveformProgress: React.FC<AudioWaveformProgressProps> = ({
  src,
  amplitude = 1,
  barGap = 5,
  numberOfBars = 64,
  playedColor = '#EA580C',
  unplayedColor = '#CBD5E1',
  width = 900,
  height = 140,
  style,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const durationInSeconds = Math.max(1, durationInFrames / Math.max(1, fps));
  const rawId = useId();
  const gradientId = `audio-waveform-progress-${rawId.replaceAll(':', '')}`;

  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    fps,
    frame: 0,
    src,
    windowInSeconds: Math.min(180, durationInSeconds),
  });

  const roundedNumberOfBars = Math.max(12, Math.min(96, Math.round(numberOfBars)));

  const waveform = useMemo(() => {
    if (!audioData) {
      // Deterministic visual fallback so frames render cleanly before decode completes
      return Array.from({ length: roundedNumberOfBars }, (_, i) => ({
        index: i,
        amplitude: 0.18 + 0.52 * Math.abs(Math.sin(i * 0.48) * Math.cos(i * 0.19)),
      }));
    }

    return getWaveformPortion({
      audioData,
      dataOffsetInSeconds,
      durationInSeconds: Math.min(180, durationInSeconds),
      numberOfSamples: roundedNumberOfBars,
      startTimeInSeconds: 0,
    });
  }, [audioData, dataOffsetInSeconds, durationInSeconds, roundedNumberOfBars]);

  const progress = Math.max(0, Math.min(1, frame / Math.max(1, durationInFrames - 1)));
  const resolvedBarGap = Math.max(0, Math.min(8, barGap));
  const innerWidth = Math.max(100, width - 16);
  const barWidth = Math.max(
    2,
    (innerWidth - resolvedBarGap * (roundedNumberOfBars - 1)) / roundedNumberOfBars
  );
  const maxBarHeight = Math.max(24, height * 0.78);
  const centerY = height / 2;

  return (
    <div
      style={{
        boxSizing: 'border-box',
        width,
        height,
        ...style,
      }}
    >
      <svg height={height} viewBox={`0 0 ${width} ${height}`} width={width}>
        <defs>
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1={8}
            x2={width - 8}
            y1={0}
            y2={0}
          >
            <stop offset="0%" stopColor={playedColor} />
            <stop offset={`${progress * 100}%`} stopColor={playedColor} />
            <stop offset={`${progress * 100}%`} stopColor={unplayedColor} />
            <stop offset="100%" stopColor={unplayedColor} />
          </linearGradient>
        </defs>
        {waveform.map((sample, index) => {
          const barHeight = Math.max(
            6,
            Math.min(maxBarHeight, Math.sqrt(Math.max(0, sample.amplitude)) * maxBarHeight * amplitude)
          );

          return (
            <rect
              key={sample.index}
              fill={`url(#${gradientId})`}
              height={barHeight}
              rx={Math.min(barWidth / 2, barHeight / 2)}
              width={barWidth}
              x={8 + index * (barWidth + resolvedBarGap)}
              y={centerY - barHeight / 2}
            />
          );
        })}
      </svg>
    </div>
  );
};
