import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const BeforeAfterBridge: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 260))}
    viewBox="0 0 260 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={18}
      y={52}
      width={80}
      height={64}
      rx={10}
      fill={color}
      fillOpacity={0.04}
      stroke={color}
      strokeOpacity={0.55}
      strokeDasharray="5 4"
      strokeWidth={strokeWidth}
    />
    <path
      d="M 58 46 C 94 14, 166 14, 200 44"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
    />
    <path
      d="M 192 34 L 202 45 L 188 47"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect
      x={162}
      y={52}
      width={80}
      height={64}
      rx={10}
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth={strokeWidth}
    />
  </svg>
);

