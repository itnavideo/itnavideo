import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const BarChartGrowth: React.FC<SvgAssetProps> = ({
  size = 220,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.73)}
    viewBox="0 0 260 190"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 24 162 H 236"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.4}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <rect x="40" y="122" width="32" height="40" rx="6" fill={color} fillOpacity={0.1} stroke={color} strokeWidth={strokeWidth} />
    <rect x="88" y="96" width="32" height="66" rx="6" fill={color} fillOpacity={0.15} stroke={color} strokeWidth={strokeWidth} />
    <rect x="136" y="70" width="32" height="92" rx="6" fill={color} fillOpacity={0.22} stroke={color} strokeWidth={strokeWidth} />
    <rect x="184" y="42" width="32" height="120" rx="6" fill={color} fillOpacity={0.3} stroke={color} strokeWidth={strokeWidth} />
    <path
      d="M 48 96 L 104 68 L 152 46 L 204 20"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 188 18 L 206 19 L 201 36"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

