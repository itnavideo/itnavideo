import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const RejectionCrossMark: React.FC<SvgAssetProps> = ({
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
      r="62"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 64 64 L 116 116 M 116 64 L 64 116"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth + 1.2}
      strokeLinecap="round"
    />
  </svg>
);

