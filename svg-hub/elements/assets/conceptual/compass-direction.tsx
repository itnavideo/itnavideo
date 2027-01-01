import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CompassDirection: React.FC<SvgAssetProps> = ({
  size = 120,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 160 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle cx={80} cy={80} r={56} fill={color} fillOpacity={0.07} stroke={color} strokeWidth={strokeWidth} />
    <path d="M 80 24 L 80 34 M 80 126 L 80 136 M 24 80 L 34 80 M 126 80 L 136 80" pathLength={100} stroke={color} strokeOpacity={0.55} strokeWidth={strokeWidth} strokeLinecap="round" />
    <path
      d="M 108 52 L 88 88 L 52 108 L 72 72 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <circle cx={80} cy={80} r={5} fill={color} />
  </svg>
);

