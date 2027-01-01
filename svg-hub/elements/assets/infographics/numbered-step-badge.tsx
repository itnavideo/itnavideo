import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const NumberedStepBadge: React.FC<SvgAssetProps> = ({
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
      r="74"
      stroke={color}
      strokeOpacity={0.35}
      strokeWidth={1.6}
      strokeDasharray="6 6"
    />
    <path
      d="M 90 28 L 144 59 V 121 L 90 152 L 36 121 V 59 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </svg>
);

