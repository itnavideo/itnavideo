import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const DocumentPageBrief: React.FC<SvgAssetProps> = ({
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
    <path
      d="M 34 22 C 34 18.7, 36.7 16, 40 16 L 100 16 L 126 42 L 126 148 C 126 151.3, 123.3 154, 120 154 L 40 154 C 36.7 154, 34 151.3, 34 148 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 100 16 L 100 36 C 100 39.3, 102.7 42, 106 42 L 126 42"
      pathLength={100}
      fill={color}
      fillOpacity={0.18}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <rect
      x={48}
      y={40}
      width={38}
      height={10}
      rx={3}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth * 0.8}
    />
    <path
      d="M 48 68 L 112 68"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 48 86 L 112 86"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 48 104 L 112 104"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 48 122 L 88 122"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.6}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

