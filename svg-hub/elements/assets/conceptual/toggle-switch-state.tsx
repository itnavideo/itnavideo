import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ToggleSwitchState: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (110 / 200))}
    viewBox="0 0 200 110"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={28}
      y={25}
      width={144}
      height={60}
      rx={30}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle
      cx={142}
      cy={55}
      r={22}
      fill={color}
      fillOpacity={0.32}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 134 55 L 140 61 L 151 49"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.15}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

