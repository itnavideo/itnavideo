import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ComparisonBalanceScale: React.FC<SvgAssetProps> = ({
  size = 200,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.69)}
    viewBox="0 0 260 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 130 16 V 28"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <circle cx="130" cy="14" r="3.5" fill={color} />
    <path
      d="M 130 34 V 146"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <rect
      x="96"
      y="146"
      width="68"
      height="10"
      rx="5"
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 80 162 H 180"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 46 58 L 214 40"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <circle
      cx="130"
      cy="49"
      r="7"
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle cx="130" cy="49" r="2.5" fill={color} />
    <path
      d="M 46 58 L 26 108 M 46 58 L 66 108"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.7}
      strokeWidth={Math.max(1.8, strokeWidth - 0.5)}
      strokeLinecap="round"
    />
    <rect
      x="36"
      y="94"
      width="20"
      height="14"
      rx="3"
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth={Math.max(1.8, strokeWidth - 0.5)}
    />
    <path
      d="M 20 108 C 28 124, 64 124, 72 108 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 214 40 L 194 90 M 214 40 L 234 90"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.7}
      strokeWidth={Math.max(1.8, strokeWidth - 0.5)}
      strokeLinecap="round"
    />
    <circle
      cx="214"
      cy="82"
      r="7"
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth={Math.max(1.8, strokeWidth - 0.5)}
    />
    <path
      d="M 188 90 C 196 106, 232 106, 240 90 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </svg>
);

