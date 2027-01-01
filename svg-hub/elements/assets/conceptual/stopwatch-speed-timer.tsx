import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const StopwatchSpeedTimer: React.FC<SvgAssetProps> = ({
  size = 120,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (170 / 160))}
    viewBox="0 0 160 170"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M 66 16 L 94 16 M 80 16 L 80 30" pathLength={100} stroke={color} strokeWidth={strokeWidth * 1.1} strokeLinecap="round" />
    <path d="M 124 44 L 132 36" pathLength={100} stroke={color} strokeWidth={strokeWidth * 1.1} strokeLinecap="round" />
    <circle cx={80} cy={90} r={54} fill={color} fillOpacity={0.07} stroke={color} strokeWidth={strokeWidth} />
    <path d="M 80 90 L 80 46 A 44 44 0 0 1 124 90 Z" fill={color} fillOpacity={0.22} />
    <path d="M 80 90 L 108 62" pathLength={100} stroke={color} strokeWidth={strokeWidth * 1.15} strokeLinecap="round" />
    <circle cx={80} cy={90} r={4.5} fill={color} />
  </svg>
);

