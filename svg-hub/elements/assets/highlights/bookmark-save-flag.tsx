import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const BookmarkSaveFlag: React.FC<SvgAssetProps> = ({
  size = 115,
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
      d="M 40 22 C 40 18.7, 42.7 16, 46 16 L 104 16 C 107.3 16, 110 18.7, 110 22 L 110 148 L 75 120 L 40 148 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 75 48 L 78.5 57 L 88 57.5 L 80.5 63.5 L 83 73 L 75 67.5 L 67 73 L 69.5 63.5 L 62 57.5 L 71.5 57 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth * 0.85}
      strokeLinejoin="round"
    />
  </svg>
);

