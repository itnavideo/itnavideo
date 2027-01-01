import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const FunnelConversionDiagram: React.FC<SvgAssetProps> = ({
  size = 240,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.66)}
    viewBox="0 0 320 210"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 20 18 H 300 L 276 64 H 44 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 48 74 H 272 L 248 120 H 72 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.18}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 76 130 H 244 L 226 172 H 94 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 160 178 V 198 M 152 191 L 160 199 L 168 191"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

