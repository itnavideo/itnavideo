import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CrownAuthorityBadge: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 190))}
    viewBox="0 0 190 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 32 104 L 24 44 L 64 72 L 95 28 L 126 72 L 166 44 L 158 104 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <rect x={32} y={110} width={126} height={12} rx={5} fill={color} fillOpacity={0.24} stroke={color} strokeWidth={strokeWidth * 0.9} />
    <circle cx={95} cy={24} r={4.5} fill={color} />
    <circle cx={23} cy={40} r={3.5} fill={color} fillOpacity={0.8} />
    <circle cx={167} cy={40} r={3.5} fill={color} fillOpacity={0.8} />
  </svg>
);

