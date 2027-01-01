import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const PadlockSecurity: React.FC<SvgAssetProps> = ({
  size = 120,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 160))}
    viewBox="0 0 160 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 54 66 L 54 46 A 26 26 0 0 1 106 46 L 106 66"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.15}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect
      x={36}
      y={66}
      width={88}
      height={66}
      rx={12}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <rect
      x={43}
      y={73}
      width={74}
      height={52}
      rx={8}
      stroke={color}
      strokeOpacity={0.25}
      strokeWidth={strokeWidth * 0.7}
    />
    <circle
      cx={80}
      cy={93}
      r={7}
      fill={color}
      fillOpacity={0.25}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 80 100 L 80 113"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.2}
      strokeLinecap="round"
    />
  </svg>
);

