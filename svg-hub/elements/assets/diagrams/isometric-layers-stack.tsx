import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const IsometricLayersStack: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (165 / 210))}
    viewBox="0 0 210 165"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 105 20 L 178 52 L 105 84 L 32 52 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 32 82 L 105 114 L 178 82"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.8}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 32 112 L 105 144 L 178 112"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

