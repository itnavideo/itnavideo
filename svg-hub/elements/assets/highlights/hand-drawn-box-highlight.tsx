import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const HandDrawnBoxHighlight: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (130 / 240))}
    viewBox="0 0 240 130"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 26 30 C 86 24, 156 26, 214 29 C 217 58, 216 82, 212 102 C 154 106, 84 105, 25 100 C 22 74, 23 50, 26 30 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.05}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 32 26 C 92 22, 160 23, 218 27"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={strokeWidth * 0.75}
      strokeLinecap="round"
    />
  </svg>
);

