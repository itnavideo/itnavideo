import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const MagnifyingGlassDiscovery: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle
      cx="86"
      cy="86"
      r="52"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 56 64 C 64 52, 78 48, 92 50"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={Math.max(1.6, strokeWidth - 0.4)}
      strokeLinecap="round"
    />
    <path
      d="M 124 124 L 166 166"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth + 4}
      strokeLinecap="round"
    />
  </svg>
);

