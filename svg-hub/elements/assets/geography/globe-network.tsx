import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const GlobeNetwork: React.FC<SvgAssetProps> = ({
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
    <circle
      cx={80}
      cy={80}
      r={54}
      fill={color}
      fillOpacity={0.07}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <ellipse
      cx={80}
      cy={80}
      rx={25}
      ry={54}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth * 0.9}
    />
    <path
      d="M 80 26 L 80 134"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={strokeWidth * 0.8}
    />
    <path
      d="M 26 80 L 134 80"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth * 0.9}
    />
    <path
      d="M 34 52 Q 80 64 126 52"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={strokeWidth * 0.85}
      strokeLinecap="round"
    />
    <path
      d="M 34 108 Q 80 96 126 108"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={strokeWidth * 0.85}
      strokeLinecap="round"
    />
    <circle cx={60} cy={56} r={3.5} fill={color} />
    <circle cx={102} cy={80} r={3.5} fill={color} />
    <circle cx={80} cy={102} r={3.5} fill={color} />
  </svg>
);

