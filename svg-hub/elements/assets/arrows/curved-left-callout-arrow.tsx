import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CurvedLeftCalloutArrow: React.FC<SvgAssetProps> = ({
  size = 120,
  color = '#EA580C',
  strokeWidth = 2.4,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.75)}
    viewBox="0 0 160 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 142 96 C 132 48, 88 22, 26 34"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 46 18 L 22 35 L 44 52"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

