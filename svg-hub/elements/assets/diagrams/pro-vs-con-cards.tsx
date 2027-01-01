import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ProVsConCards: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 250))}
    viewBox="0 0 250 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={18}
      y={34}
      width={96}
      height={98}
      rx={10}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle cx={66} cy={34} r={14} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={strokeWidth} />
    <path
      d="M 59 34 L 64 39 L 73 29"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect
      x={136}
      y={34}
      width={96}
      height={98}
      rx={10}
      fill={color}
      fillOpacity={0.05}
      stroke={color}
      strokeOpacity={0.6}
      strokeWidth={strokeWidth}
    />
    <circle cx={184} cy={34} r={14} fill={color} fillOpacity={0.12} stroke={color} strokeOpacity={0.7} strokeWidth={strokeWidth} />
    <path
      d="M 178 28 L 190 40 M 190 28 L 178 40"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.8}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
    />
  </svg>
);

