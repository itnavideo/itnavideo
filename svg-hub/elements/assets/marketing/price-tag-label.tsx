import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const PriceTagLabel: React.FC<SvgAssetProps> = ({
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
    <path
      d="M 32 74 L 92 22 L 148 22 C 153 22, 157 26, 157 31 L 157 86 L 97 138 C 93 141, 87 141, 84 137 L 32 85 C 28 82, 28 77, 32 74 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <circle cx={132} cy={46} r={7} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={strokeWidth} />
    <path d="M 64 82 L 104 46" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth * 0.9} strokeLinecap="round" />
  </svg>
);

