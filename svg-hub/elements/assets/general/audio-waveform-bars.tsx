import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const AudioWaveformBars: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (120 / 220))}
    viewBox="0 0 220 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M 34 50 L 34 70" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth * 2.2} strokeLinecap="round" />
    <path d="M 56 38 L 56 82" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth * 2.2} strokeLinecap="round" />
    <path d="M 78 24 L 78 96" pathLength={100} stroke={color} strokeWidth={strokeWidth * 2.2} strokeLinecap="round" />
    <path d="M 100 42 L 100 78" pathLength={100} stroke={color} strokeOpacity={0.8} strokeWidth={strokeWidth * 2.2} strokeLinecap="round" />
    <path d="M 122 18 L 122 102" pathLength={100} stroke={color} strokeWidth={strokeWidth * 2.2} strokeLinecap="round" />
    <path d="M 144 34 L 144 86" pathLength={100} stroke={color} strokeOpacity={0.85} strokeWidth={strokeWidth * 2.2} strokeLinecap="round" />
    <path d="M 166 44 L 166 76" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth * 2.2} strokeLinecap="round" />
    <path d="M 188 52 L 188 68" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth * 2.2} strokeLinecap="round" />
  </svg>
);

