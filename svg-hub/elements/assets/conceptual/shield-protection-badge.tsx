import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ShieldProtectionBadge: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 1.05)}
    viewBox="0 0 180 190"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 90 20 L 146 42 V 92 C 146 130, 122 156, 90 170 C 58 156, 34 130, 34 92 V 42 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 66 94 L 82 110 L 116 74"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth + 0.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

