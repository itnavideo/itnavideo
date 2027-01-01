import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const MatrixQuadrantGrid: React.FC<SvgAssetProps> = ({
  size = 240,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.78)}
    viewBox="0 0 280 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect x="34" y="26" width="96" height="74" rx="10" fill={color} fillOpacity={0.14} stroke={color} strokeWidth={strokeWidth} />
    <rect x="150" y="26" width="96" height="74" rx="10" fill={color} fillOpacity={0.24} stroke={color} strokeWidth={strokeWidth} />
    <rect x="34" y="120" width="96" height="74" rx="10" fill={color} fillOpacity={0.06} stroke={color} strokeWidth={strokeWidth} />
    <rect x="150" y="120" width="96" height="74" rx="10" fill={color} fillOpacity={0.12} stroke={color} strokeWidth={strokeWidth} />
    <path d="M 140 206 V 14 M 134 21 L 140 13 L 146 21" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 14 110 H 266 M 259 104 L 267 110 L 259 116" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

