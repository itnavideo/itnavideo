import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CurvedRightDownArrow: React.FC<SvgAssetProps> = ({
  size = 130,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 180))}
    viewBox="0 0 180 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 28 30 C 96 26, 134 52, 134 114"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
    />
    <path
      d="M 116 96 L 134 116 L 152 96"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

