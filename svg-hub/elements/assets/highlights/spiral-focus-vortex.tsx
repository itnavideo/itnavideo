import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const SpiralFocusVortex: React.FC<SvgAssetProps> = ({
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
    <path
      d="M 80 80 C 80 70, 92 70, 92 80 C 92 96, 66 96, 66 80 C 66 56, 108 56, 108 80 C 108 114, 50 114, 50 80 C 50 38, 126 38, 126 80 C 126 128, 34 128, 34 80"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
    />
    <circle cx={80} cy={80} r={4} fill={color} />
  </svg>
);

