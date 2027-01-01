import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const DoubleChevronBoost: React.FC<SvgAssetProps> = ({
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
      r={56}
      fill={color}
      fillOpacity={0.09}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle
      cx={80}
      cy={80}
      r={44}
      stroke={color}
      strokeOpacity={0.3}
      strokeDasharray="4 4"
      strokeWidth={strokeWidth * 0.8}
    />
    <path
      d="M 56 78 L 80 54 L 104 78"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.45}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 56 104 L 80 80 L 104 104"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.7}
      strokeWidth={strokeWidth * 1.45}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

