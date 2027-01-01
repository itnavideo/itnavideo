import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const RoadmapWindingPath: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 240))}
    viewBox="0 0 240 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 32 124 C 95 124, 72 80, 125 80 C 178 80, 152 34, 206 34"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.35}
      strokeDasharray="6 5"
      strokeWidth={strokeWidth * 1.4}
      strokeLinecap="round"
    />
    <path
      d="M 32 124 C 95 124, 72 80, 125 80 C 160 80, 164 56, 178 44"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.2}
      strokeLinecap="round"
    />
    <circle cx={32} cy={124} r={7} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={strokeWidth} />
    <circle cx={125} cy={80} r={7} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={strokeWidth} />
    <circle cx={206} cy={34} r={6} fill={color} />
    <path
      d="M 206 34 L 206 10 L 226 17 L 206 24"
      pathLength={100}
      fill={color}
      fillOpacity={0.25}
      stroke={color}
      strokeWidth={strokeWidth * 0.9}
      strokeLinejoin="round"
    />
  </svg>
);

