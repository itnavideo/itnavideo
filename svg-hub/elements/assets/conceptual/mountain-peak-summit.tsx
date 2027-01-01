import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const MountainPeakSummit: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 220))}
    viewBox="0 0 220 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 22 132 L 94 36 L 146 104 L 166 78 L 202 132 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path
      d="M 76 60 L 88 68 L 96 60 L 105 68 L 114 62"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.65}
      strokeWidth={strokeWidth * 0.85}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 94 36 L 94 14 L 116 21 L 94 28"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth * 0.9}
      strokeLinejoin="round"
    />
  </svg>
);

