import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CelebrationConfettiBurst: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (160 / 190))}
    viewBox="0 0 190 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 95 46 L 103 68 L 126 70 L 108 85 L 114 108 L 95 95 L 76 108 L 82 85 L 64 70 L 87 68 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path d="M 42 36 C 50 42, 54 50, 62 54" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <path d="M 148 36 C 140 42, 136 50, 128 54" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <path d="M 30 92 C 40 88, 46 94, 54 90" pathLength={100} stroke={color} strokeOpacity={0.75} strokeWidth={strokeWidth} strokeLinecap="round" />
    <path d="M 160 92 C 150 88, 144 94, 136 90" pathLength={100} stroke={color} strokeOpacity={0.75} strokeWidth={strokeWidth} strokeLinecap="round" />
    <circle cx={95} cy={22} r={4} fill={color} />
    <circle cx={52} cy={126} r={3.5} fill={color} fillOpacity={0.7} />
    <circle cx={138} cy={126} r={3.5} fill={color} fillOpacity={0.7} />
    <circle cx={162} cy={62} r={2.5} fill={color} fillOpacity={0.5} />
    <circle cx={28} cy={62} r={2.5} fill={color} fillOpacity={0.5} />
  </svg>
);

