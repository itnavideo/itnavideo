import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const PodiumRankingSteps: React.FC<SvgAssetProps> = ({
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
    <path d="M 22 130 L 218 130" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth} strokeLinecap="round" />
    <rect x={34} y={76} width={54} height={54} rx={6} fill={color} fillOpacity={0.1} stroke={color} strokeOpacity={0.75} strokeWidth={strokeWidth} />
    <rect x={93} y={48} width={54} height={82} rx={6} fill={color} fillOpacity={0.2} stroke={color} strokeWidth={strokeWidth} />
    <rect x={152} y={92} width={54} height={38} rx={6} fill={color} fillOpacity={0.07} stroke={color} strokeOpacity={0.6} strokeWidth={strokeWidth} />
    <path
      d="M 120 14 L 123 22 L 131 22 L 125 27 L 127 35 L 120 30 L 113 35 L 115 27 L 109 22 L 117 22 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth * 0.85}
      strokeLinejoin="round"
    />
  </svg>
);

