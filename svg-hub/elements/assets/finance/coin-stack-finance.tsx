import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CoinStackFinance: React.FC<SvgAssetProps> = ({
  size = 130,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 180))}
    viewBox="0 0 180 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 32 96 L 32 118 A 28 10 0 0 0 88 118 L 88 96"
      pathLength={100}
      fill={color}
      fillOpacity={0.07}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 32 107 A 28 10 0 0 0 88 107"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
    />
    <ellipse
      cx={60}
      cy={96}
      rx={28}
      ry={10}
      fill={color}
      fillOpacity={0.18}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 92 48 L 92 118 A 28 10 0 0 0 148 118 L 148 48"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 92 65.5 A 28 10 0 0 0 148 65.5"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 92 83 A 28 10 0 0 0 148 83"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 92 100.5 A 28 10 0 0 0 148 100.5"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
    />
    <ellipse
      cx={120}
      cy={48}
      rx={28}
      ry={10}
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <ellipse
      cx={120}
      cy={48}
      rx={17}
      ry={5.5}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={strokeWidth * 0.75}
    />
  </svg>
);

