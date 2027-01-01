import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const VennOverlapDiagram: React.FC<SvgAssetProps> = ({
  size = 220,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.64)}
    viewBox="0 0 280 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle
      cx="104"
      cy="90"
      r="66"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle
      cx="176"
      cy="90"
      r="66"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 140 35 A 66 66 0 0 1 140 145 A 66 66 0 0 1 140 35 Z"
      fill={color}
      fillOpacity={0.2}
    />
  </svg>
);

