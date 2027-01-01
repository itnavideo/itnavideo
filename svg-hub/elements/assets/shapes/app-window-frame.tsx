import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const AppWindowFrame: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (160 / 230))}
    viewBox="0 0 230 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={20}
      y={20}
      width={190}
      height={120}
      rx={12}
      fill={color}
      fillOpacity={0.07}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path d="M 20 46 L 210 46" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth} />
    <circle cx={38} cy={33} r={3.5} fill={color} />
    <circle cx={51} cy={33} r={3.5} fill={color} fillOpacity={0.6} />
    <circle cx={64} cy={33} r={3.5} fill={color} fillOpacity={0.35} />
    <rect x={82} y={28} width={92} height={10} rx={4} fill={color} fillOpacity={0.14} />
  </svg>
);

