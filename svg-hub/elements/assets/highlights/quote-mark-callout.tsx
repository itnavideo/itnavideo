import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const QuoteMarkCallout: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.78)}
    viewBox="0 0 180 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 24 24 V 116"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={strokeWidth + 1}
      strokeLinecap="round"
    />
    <path
      d="M 52 72 C 52 50, 66 36, 84 32 L 88 44 C 76 48, 70 56, 70 66 H 84 V 102 H 52 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 106 72 C 106 50, 120 36, 138 32 L 142 44 C 130 48, 124 56, 124 66 H 138 V 102 H 106 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </svg>
);

