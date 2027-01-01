import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CauseEffectFlow: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (120 / 260))}
    viewBox="0 0 260 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={16}
      y={28}
      width={86}
      height={64}
      rx={10}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 110 60 L 148 60"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
    />
    <path
      d="M 138 50 L 150 60 L 138 70"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect
      x={158}
      y={28}
      width={86}
      height={64}
      rx={10}
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth={strokeWidth}
    />
  </svg>
);

