import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MOTION_CURVES } from '@/video-components/16x9/designSystem';

export interface BlackoutRetentionCardProps {
  word: string;
  triggerFrame?: number;
  durationFrames?: number; // default: 36 frames (~1.2 seconds)
}

export function BlackoutRetentionCard({
  word,
  triggerFrame = 0,
  durationFrames = 36,
}: BlackoutRetentionCardProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const relFrame = frame - triggerFrame;
  if (relFrame < 0 || relFrame > durationFrames) return null;

  // Gentle breathing scale: starts at 1.05 and settles slightly to 1.00
  const zoomSpring = spring({
    frame: relFrame,
    fps,
    config: { damping: 16, mass: 0.8 },
  });

  const scale = interpolate(zoomSpring, [0, 1], [1.06, 1.0]);

  // Fast in and out opacity flash with editorial easing
  const opacity = interpolate(
    relFrame,
    [0, 3, durationFrames - 4, durationFrames],
    [0, 1, 1, 0],
    { easing: MOTION_CURVES.easeOutExpo, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#000000',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 60,
        opacity,
        pointerEvents: 'none',
      }}
    >
      {/* Centered High-Contrast Editorial Typography */}
      <div
        style={{
          transform: `scale(${scale})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <span
          style={{
            fontFamily: 'Lora, "Playfair Display", Georgia, serif',
            fontSize: 88,
            fontWeight: 900,
            letterSpacing: '0.12em',
            color: '#FFFFFF',
            textTransform: 'uppercase',
            textAlign: 'center',
            textShadow: '0 6px 24px rgba(0, 0, 0, 0.45)',
          }}
        >
          {word}
        </span>

        {/* Minimal Underline Accent */}
        <div
          style={{
            width: 84,
            height: 4,
            backgroundColor: '#EA580C',
            borderRadius: 2,
            boxShadow: '0 0 14px rgba(234, 88, 12, 0.65)',
          }}
        />
      </div>
    </div>
  );
}

