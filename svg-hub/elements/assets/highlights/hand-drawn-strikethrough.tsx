import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const HandDrawnStrikethrough: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (110 / 240))}
    viewBox="0 0 240 110"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 24 72 C 74 58, 158 44, 214 32"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.5}
      strokeLinecap="round"
    />
    <path
      d="M 34 38 C 86 52, 162 66, 208 78"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth * 1.35}
      strokeLinecap="round"
    />
  </svg>
);

