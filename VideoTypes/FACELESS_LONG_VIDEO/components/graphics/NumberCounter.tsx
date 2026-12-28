/**
 * NumberCounter
 *
 * Smooth animated counter with `Easing.out(Easing.exp)` and `tabular-nums`
 * that counts from a start value to an end value while preserving prefixes
 * (e.g. $, ₹, +) and suffixes (e.g. %, x, K, M, +).
 */

import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export interface NumberCounterProps {
  value: string | number;
  startValue?: number;
  durationFrames?: number;
  sceneFrame?: number;
  style?: React.CSSProperties;
}

interface ParsedMetric {
  prefix: string;
  target: number;
  decimals: number;
  useGrouping: boolean;
  suffix: string;
}

function parseMetricString(raw: string | number): ParsedMetric | null {
  const str = String(raw ?? '').trim();
  const match = str.match(/^([^0-9\-+.]*)([\-+]?[\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, numStr, suffix] = match;
  const cleanNum = numStr.replace(/,/g, '');
  const target = Number(cleanNum);
  if (!Number.isFinite(target)) return null;
  const decPart = cleanNum.split('.')[1];
  return {
    prefix,
    target,
    decimals: decPart ? decPart.length : 0,
    useGrouping: numStr.includes(',') || Math.abs(target) >= 1000,
    suffix,
  };
}

export const NumberCounter: React.FC<NumberCounterProps> = ({
  value,
  startValue = 0,
  durationFrames,
  sceneFrame,
  style,
}) => {
  const globalFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;
  const countWindow = Math.max(12, durationFrames ?? Math.round(durationInFrames * 0.6));

  const parsed = parseMetricString(value);
  if (!parsed) {
    return <span style={style}>{String(value)}</span>;
  }

  const progress = interpolate(frame, [0, countWindow], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.exp),
  });

  const currentVal = startValue + (parsed.target - startValue) * progress;
  const formattedNum =
    parsed.decimals > 0
      ? currentVal.toLocaleString('en-US', {
          minimumFractionDigits: parsed.decimals,
          maximumFractionDigits: parsed.decimals,
          useGrouping: parsed.useGrouping,
        })
      : Math.round(currentVal).toLocaleString('en-US', {
          useGrouping: parsed.useGrouping,
        });

  return (
    <span
      style={{
        fontVariantNumeric: 'tabular-nums',
        display: 'inline-block',
        ...style,
      }}
    >
      {`${parsed.prefix}${formattedNum}${parsed.suffix}`}
    </span>
  );
};
