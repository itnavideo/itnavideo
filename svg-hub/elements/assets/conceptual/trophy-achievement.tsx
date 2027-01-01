import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const TrophyAchievement: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M 48 20 C 49 27, 51 29, 58 30 C 51 31, 49 33, 48 40 C 47 33, 45 31, 38 30 C 45 29, 47 27, 48 20 Z" fill={color} fillOpacity={0.65} />
    <path d="M 152 20 C 153 27, 155 29, 162 30 C 155 31, 153 33, 152 40 C 151 33, 149 31, 142 30 C 149 29, 151 27, 152 20 Z" fill={color} fillOpacity={0.65} />
    <rect
      x="54"
      y="30"
      width="92"
      height="10"
      rx="5"
      fill={color}
      fillOpacity={0.18}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 60 40 H 140 L 130 88 C 126 108, 114 120, 100 120 C 86 120, 74 108, 70 88 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 100 58 L 105 70 L 118 71 L 108 79 L 111 92 L 100 85 L 89 92 L 92 79 L 82 71 L 95 70 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={Math.max(1.6, strokeWidth - 0.4)}
      strokeLinejoin="round"
    />
    <path
      d="M 58 46 C 34 46, 30 78, 56 88 L 68 90"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 142 46 C 166 46, 170 78, 144 88 L 132 90"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 94 120 L 90 144 H 110 L 106 120"
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <rect
      x="70"
      y="144"
      width="60"
      height="14"
      rx="4"
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <rect
      x="56"
      y="158"
      width="88"
      height="16"
      rx="5"
      fill={color}
      fillOpacity={0.24}
      stroke={color}
      strokeWidth={strokeWidth}
    />
  </svg>
);

