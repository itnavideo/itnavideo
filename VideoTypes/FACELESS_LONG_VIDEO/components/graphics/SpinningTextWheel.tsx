/**
 * SpinningTextWheel
 *
 * 3D cylindrical text wheel that spins through options and smoothly
 * decelerates onto the highlighted first selection.
 * Adapted for Remotion 4.0.467.
 */

import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export interface SpinningTextWheelProps {
  items?: string | string[];
  accentColor?: string;
  textColor?: string;
  fontFamily?: string;
  fontSize?: number;
  width?: number;
  height?: number;
  sceneFrame?: number;
  style?: React.CSSProperties;
}

const DEFAULT_ITEMS = ['Focus', 'Clarity', 'Speed', 'Rhythm', 'Craft', 'Impact'];

export const SpinningTextWheel: React.FC<SpinningTextWheelProps> = ({
  items = DEFAULT_ITEMS,
  accentColor = '#EA580C',
  textColor = '#182033',
  fontFamily = 'Inter, sans-serif',
  fontSize = 64,
  width = 560,
  height = 240,
  sceneFrame,
  style,
}) => {
  const globalFrame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;

  const rawList = Array.isArray(items)
    ? items
    : String(items)
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
  const values = rawList.length > 0 ? rawList : DEFAULT_ITEMS;

  const progress = spring({
    fps,
    frame,
    config: {
      mass: 8,
      damping: 180,
      stiffness: 180,
    },
    durationInFrames: Math.max(24, Math.round(durationInFrames * 0.72)),
  });

  const rotation = interpolate(progress, [0, 1], [1, 0]);
  const radius = Math.round(height * 0.5);

  return (
    <div
      style={{
        color: textColor,
        fontFamily,
        fontSize,
        fontWeight: 800,
        height,
        lineHeight: 1.05,
        maskImage:
          'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 1) 28%, rgba(0, 0, 0, 1) 72%, transparent 100%)',
        overflow: 'hidden',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 1) 28%, rgba(0, 0, 0, 1) 72%, transparent 100%)',
        perspective: 9000,
        position: 'relative',
        width,
        ...style,
      }}
    >
      {values.map((value, index) => {
        const wheelIndex = index / values.length + rotation;
        const angle = wheelIndex * Math.PI * 2;
        const rotateX = wheelIndex * 360;
        const isSettledSelected = index === 0;
        const settledMix = isSettledSelected
          ? interpolate(progress, [0.85, 1], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          : 0;

        return (
          <div
            key={`${index}-${value}`}
            style={{
              alignItems: 'center',
              backfaceVisibility: 'hidden',
              display: 'flex',
              height: '100%',
              justifyContent: 'center',
              left: 0,
              opacity: isSettledSelected
                ? interpolate(progress, [0.82, 1], [0.28, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                : 0.28,
              color: settledMix > 0.65 ? accentColor : textColor,
              position: 'absolute',
              top: 0,
              perspective: 1000,
              transform: `translateZ(${Math.cos(angle) * radius}px) translateY(${Math.sin(angle) * radius}px) rotateX(${rotateX}deg)`,
              width: '100%',
            }}
          >
            <div
              style={{
                backfaceVisibility: 'hidden',
                textAlign: 'center',
                transform: `rotateX(${-rotateX}deg)`,
                width: '100%',
                whiteSpace: 'nowrap',
              }}
            >
              {value}
            </div>
          </div>
        );
      })}
    </div>
  );
};

