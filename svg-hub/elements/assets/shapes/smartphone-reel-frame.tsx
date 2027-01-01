import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const SmartphoneReelFrame: React.FC<SvgAssetProps> = ({
  size = 110,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (180 / 140))}
    viewBox="0 0 140 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={32}
      y={14}
      width={76}
      height={152}
      rx={14}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path d="M 58 26 L 82 26" pathLength={100} stroke={color} strokeOpacity={0.6} strokeWidth={strokeWidth * 1.1} strokeLinecap="round" />
    <path
      d="M 60 76 L 86 90 L 60 104 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path d="M 56 154 L 84 154" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

