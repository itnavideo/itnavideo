import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const DiagonalArrowUpRight: React.FC<SvgAssetProps> = ({
  size = 130,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 180))}
    viewBox="0 0 180 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M 38 118 L 138 30" pathLength={100} stroke={color} strokeWidth={strokeWidth * 1.35} strokeLinecap="round" />
    <path d="M 106 28 L 140 28 L 140 62" pathLength={100} stroke={color} strokeWidth={strokeWidth * 1.35} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 28 96 L 62 66" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth * 0.9} strokeLinecap="round" />
    <path d="M 62 126 L 96 96" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth * 0.9} strokeLinecap="round" />
  </svg>
);

