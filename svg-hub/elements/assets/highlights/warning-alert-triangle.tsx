import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const WarningAlertTriangle: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.9)}
    viewBox="0 0 200 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 88 30 C 93 20, 107 20, 112 30 L 172 138 C 177 148, 170 160, 158 160 H 42 C 30 160, 23 148, 28 138 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 100 68 V 112"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth + 0.5}
      strokeLinecap="round"
    />
    <circle cx="100" cy="134" r="4" fill={color} />
  </svg>
);

