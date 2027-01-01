import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const GrowthTrendArrow: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 4,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.72)}
    viewBox="0 0 220 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 24 26 V 134 H 198"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.3}
      strokeWidth={Math.max(2, strokeWidth - 1)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 38 116 L 82 88 L 118 98 L 184 36"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 162 34 L 186 34 L 184 58"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

