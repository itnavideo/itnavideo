import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const PuzzleConnection: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (130 / 210))}
    viewBox="0 0 210 130"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 26 42 L 48 42 C 48 31, 64 31, 64 42 L 88 42 L 88 60 C 102 60, 102 78, 88 78 L 88 98 L 26 98 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path
      d="M 104 42 L 128 42 C 128 31, 144 31, 144 42 L 172 42 L 172 98 L 104 98 L 104 78 C 118 78, 118 60, 104 60 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.07}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path
      d="M 96 22 L 96 30"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.6}
      strokeWidth={strokeWidth * 0.9}
      strokeLinecap="round"
    />
    <path
      d="M 96 108 L 96 116"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.6}
      strokeWidth={strokeWidth * 0.9}
      strokeLinecap="round"
    />
  </svg>
);

