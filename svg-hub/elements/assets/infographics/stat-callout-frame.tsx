import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const StatCalloutFrame: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 220))}
    viewBox="0 0 220 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={24}
      y={24}
      width={172}
      height={92}
      rx={12}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 44 24 L 118 24"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 2.1}
      strokeLinecap="round"
    />
    <circle cx={42} cy={44} r={4} fill={color} />
    <path
      d="M 54 44 L 106 44"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.5}
      strokeWidth={strokeWidth * 0.9}
      strokeLinecap="round"
    />
  </svg>
);

