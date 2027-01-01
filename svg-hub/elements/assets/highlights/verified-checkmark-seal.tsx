import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const VerifiedCheckmarkSeal: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 180 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle
      cx="90"
      cy="90"
      r="68"
      stroke={color}
      strokeOpacity={0.3}
      strokeWidth={1.6}
      strokeDasharray="6 6"
    />
    <circle
      cx="90"
      cy="90"
      r="56"
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 62 92 L 80 110 L 118 70"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth + 1.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

