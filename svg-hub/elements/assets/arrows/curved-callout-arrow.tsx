import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CurvedCalloutArrow: React.FC<SvgAssetProps> = ({
  size = 120,
  color = '#EA580C',
  strokeWidth = 4,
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
      d="M 18 96 C 28 48, 72 22, 134 34"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 114 18 L 138 35 L 116 52"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

