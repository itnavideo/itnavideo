import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const BatteryEnergyLevel: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (120 / 210))}
    viewBox="0 0 210 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={24}
      y={24}
      width={148}
      height={72}
      rx={12}
      fill={color}
      fillOpacity={0.07}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 172 44 L 180 44 C 183 44, 185 46, 185 49 L 185 71 C 185 74, 183 76, 180 76 L 172 76"
      pathLength={100}
      fill={color}
      fillOpacity={0.2}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <rect
      x={36}
      y={36}
      width={34}
      height={48}
      rx={6}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth * 0.9}
    />
    <rect
      x={80}
      y={36}
      width={34}
      height={48}
      rx={6}
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth={strokeWidth * 0.9}
    />
    <rect
      x={124}
      y={36}
      width={34}
      height={48}
      rx={6}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeOpacity={0.45}
      strokeDasharray="4 4"
      strokeWidth={strokeWidth * 0.85}
    />
  </svg>
);

