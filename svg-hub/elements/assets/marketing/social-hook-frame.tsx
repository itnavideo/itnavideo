import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const SocialHookFrame: React.FC<SvgAssetProps> = ({
  size = 130,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 180))}
    viewBox="0 0 180 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={28}
      y={16}
      width={124}
      height={118}
      rx={14}
      fill={color}
      fillOpacity={0.07}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <rect
      x={38}
      y={26}
      width={104}
      height={72}
      rx={8}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={strokeWidth * 0.8}
    />
    <path
      d="M 82 50 L 104 62 L 82 74 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.32}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 44 114 C 44 110, 49 109, 51 112 C 53 109, 58 110, 58 114 C 58 118, 51 122, 51 122 C 51 122, 44 118, 44 114 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.3}
      stroke={color}
      strokeWidth={strokeWidth * 0.85}
      strokeLinejoin="round"
    />
    <path d="M 70 116 L 118 116" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth * 0.9} strokeLinecap="round" />
  </svg>
);

