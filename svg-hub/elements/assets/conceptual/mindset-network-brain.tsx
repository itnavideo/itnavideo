import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const MindsetNetworkBrain: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.2,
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
      d="M 98 34 C 76 26, 52 38, 48 60 C 32 68, 28 96, 44 114 C 42 136, 62 152, 86 146 C 92 150, 98 148, 98 140 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 102 34 C 124 26, 148 38, 152 60 C 168 68, 172 96, 156 114 C 158 136, 138 152, 114 146 C 108 150, 102 148, 102 140 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 64 68 L 80 86 L 62 112 M 136 68 L 120 86 L 138 112"
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="64" cy="68" r="4" fill={color} />
    <circle cx="80" cy="86" r="4" fill={color} />
    <circle cx="62" cy="112" r="4" fill={color} />
    <circle cx="136" cy="68" r="4" fill={color} />
    <circle cx="120" cy="86" r="4" fill={color} />
    <circle cx="138" cy="112" r="4" fill={color} />
  </svg>
);

