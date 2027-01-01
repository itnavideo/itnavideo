import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const HourglassTime: React.FC<SvgAssetProps> = ({
  size = 120,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (170 / 150))}
    viewBox="0 0 150 170"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 36 22 L 114 22"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.35}
      strokeLinecap="round"
    />
    <path
      d="M 36 148 L 114 148"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.35}
      strokeLinecap="round"
    />
    <path
      d="M 46 22 L 46 42 C 46 66, 70 76, 70 85 C 70 94, 46 104, 46 128 L 46 148"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 104 22 L 104 42 C 104 66, 80 76, 80 85 C 80 94, 104 104, 104 128 L 104 148"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 52 50 C 60 54, 90 54, 98 50 C 94 64, 80 74, 75 78 C 70 74, 56 64, 52 50 Z"
      fill={color}
      fillOpacity={0.18}
    />
    <path
      d="M 75 84 L 75 122"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.8}
      strokeWidth={strokeWidth * 0.9}
      strokeDasharray="3 4"
      strokeLinecap="round"
    />
    <path
      d="M 50 144 C 54 126, 66 120, 75 120 C 84 120, 96 126, 100 144 Z"
      fill={color}
      fillOpacity={0.28}
    />
  </svg>
);

