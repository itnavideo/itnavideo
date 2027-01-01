import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CornerBracketFrame: React.FC<SvgAssetProps> = ({
  size = 240,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.64)}
    viewBox="0 0 280 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M 20 56 V 26 C 20 21, 24 18, 28 18 H 62" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 218 18 H 252 C 256 18, 260 21, 260 26 V 56" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 20 124 V 154 C 20 159, 24 162, 28 162 H 62" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 218 162 H 252 C 256 162, 260 159, 260 154 V 124" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

