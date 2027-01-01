import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const RocketLaunch: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <g transform="rotate(45 100 100)">
      <path
        d="M 100 22 C 122 46, 126 88, 120 132 H 80 C 74 88, 78 46, 100 22 Z"
        pathLength={100}
        fill={color}
        fillOpacity={0.12}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M 85 52 H 115"
        stroke={color}
        strokeOpacity={0.45}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <circle
        cx="100"
        cy="78"
        r="12"
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={strokeWidth}
      />
      <path
        d="M 79 102 L 56 128 L 78 130"
        pathLength={100}
        fill={color}
        fillOpacity={0.18}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M 121 102 L 144 128 L 122 130"
        pathLength={100}
        fill={color}
        fillOpacity={0.18}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M 88 138 C 88 156, 100 174, 100 174 C 100 174, 112 156, 112 138"
        pathLength={100}
        fill={color}
        fillOpacity={0.28}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);

