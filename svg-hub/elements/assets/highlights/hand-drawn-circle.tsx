import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const HandDrawnCircle: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 4,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.55)}
    viewBox="0 0 220 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 164 26 C 122 10, 38 14, 20 56 C 4 92, 68 108, 128 104 C 186 100, 208 66, 194 38 C 182 16, 134 14, 96 22"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

