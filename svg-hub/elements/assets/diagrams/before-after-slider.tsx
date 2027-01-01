import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const BeforeAfterSlider: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 240))}
    viewBox="0 0 240 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 120 22 L 32 22 C 25.4 22, 20 27.4, 20 34 L 20 106 C 20 112.6, 25.4 118, 32 118 L 120 118 Z"
      fill={color}
      fillOpacity={0.05}
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 120 22 L 208 22 C 214.6 22, 220 27.4, 220 34 L 220 106 C 220 112.6, 214.6 118, 208 118 L 120 118 Z"
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path d="M 120 14 L 120 126" pathLength={100} stroke={color} strokeWidth={strokeWidth * 1.1} strokeLinecap="round" />
    <circle cx={120} cy={70} r={14} fill={color} fillOpacity={0.28} stroke={color} strokeWidth={strokeWidth} />
    <path d="M 115 66 L 111 70 L 115 74 M 125 66 L 129 70 L 125 74" pathLength={100} stroke={color} strokeWidth={strokeWidth * 0.9} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

