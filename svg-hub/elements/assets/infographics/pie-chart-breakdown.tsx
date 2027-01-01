import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const PieChartBreakdown: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.95)}
    viewBox="0 0 200 190"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 92 102 L 92 34 A 68 68 0 1 0 160 102 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 92 102 L 44 150"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={Math.max(1.6, strokeWidth - 0.5)}
      strokeLinecap="round"
    />
    <path
      d="M 104 90 L 104 22 A 68 68 0 0 1 172 90 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </svg>
);

