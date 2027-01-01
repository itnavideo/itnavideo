import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const KeyUnlockSolution: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (110 / 210))}
    viewBox="0 0 210 110"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle
      cx={54}
      cy={55}
      r={26}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle
      cx={54}
      cy={55}
      r={10}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 40 41 A 20 20 0 0 1 68 41"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={strokeWidth * 0.8}
      strokeLinecap="round"
    />
    <path
      d="M 80 55 L 180 55"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.25}
      strokeLinecap="round"
    />
    <path
      d="M 148 55 L 148 73"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.25}
      strokeLinecap="round"
    />
    <path
      d="M 172 55 L 172 79 L 158 79"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

