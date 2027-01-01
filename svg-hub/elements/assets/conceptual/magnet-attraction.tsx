import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const MagnetAttraction: React.FC<SvgAssetProps> = ({
  size = 130,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (160 / 200))}
    viewBox="0 0 200 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <g transform="rotate(-28 96 86)">
      <path
        d="M 52 58 L 52 94 A 38 38 0 0 0 128 94 L 128 58 L 108 58 L 108 94 A 18 18 0 0 1 72 94 L 72 58 Z"
        pathLength={100}
        fill={color}
        fillOpacity={0.1}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M 52 58 L 72 58 L 72 72 L 52 72 Z"
        pathLength={100}
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M 108 58 L 128 58 L 128 72 L 108 72 Z"
        pathLength={100}
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M 62 76 L 62 94 A 28 28 0 0 0 118 94 L 118 76"
        pathLength={100}
        stroke={color}
        strokeOpacity={0.3}
        strokeWidth={strokeWidth * 0.7}
        strokeDasharray="3 4"
        strokeLinecap="round"
      />
      <path
        d="M 70 42 C 80 34, 100 34, 110 42"
        pathLength={100}
        stroke={color}
        strokeOpacity={0.7}
        strokeWidth={strokeWidth * 0.9}
        strokeLinecap="round"
      />
      <path
        d="M 58 28 C 76 16, 104 16, 122 28"
        pathLength={100}
        stroke={color}
        strokeOpacity={0.45}
        strokeWidth={strokeWidth * 0.85}
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <path
        d="M 86 30 L 91 20 L 89 32 L 95 24"
        pathLength={100}
        stroke={color}
        strokeWidth={strokeWidth * 0.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={42} cy={40} r={3} fill={color} fillOpacity={0.75} />
      <circle cx={136} cy={34} r={2.5} fill={color} fillOpacity={0.55} />
      <circle cx={90} cy={12} r={2.2} fill={color} fillOpacity={0.45} />
    </g>
  </svg>
);

