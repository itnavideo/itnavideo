import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const SparkleBurstAccent: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 180 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 86 24 C 89 64, 102 77, 142 80 C 102 83, 89 96, 86 136 C 83 96, 70 83, 30 80 C 70 77, 83 64, 86 24 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 140 24 C 141.5 38, 146 42.5, 160 44 C 146 45.5, 141.5 50, 140 64 C 138.5 50, 134 45.5, 120 44 C 134 42.5, 138.5 38, 140 24 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.2}
      stroke={color}
      strokeWidth={Math.max(1.5, strokeWidth - 0.3)}
      strokeLinejoin="round"
    />
    <path
      d="M 44 122 C 45 131, 48 134, 57 135 C 48 136, 45 139, 44 148 C 43 139, 40 136, 31 135 C 40 134, 43 131, 44 122 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.2}
      stroke={color}
      strokeWidth={Math.max(1.5, strokeWidth - 0.3)}
      strokeLinejoin="round"
    />
  </svg>
);

