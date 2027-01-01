import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const IcebergDepthDiagram: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (175 / 210))}
    viewBox="0 0 210 175"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect x={16} y={64} width={178} height={96} rx={10} fill={color} fillOpacity={0.04} />
    <path
      d="M 16 64 L 194 64"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.65}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 74 64 L 104 16 L 104 64 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 104 16 L 136 64 L 104 64 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 74 64 L 48 104 L 104 156 L 104 64 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 136 64 L 162 104 L 104 156 L 104 64 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </svg>
);

