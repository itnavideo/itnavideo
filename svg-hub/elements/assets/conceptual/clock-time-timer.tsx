import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ClockTimeTimer: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 1.05)}
    viewBox="0 0 180 190"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x="76"
      y="14"
      width="28"
      height="10"
      rx="5"
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path d="M 90 24 V 34" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <path
      d="M 90 100 L 90 44 A 56 56 0 0 1 146 100 Z"
      fill={color}
      fillOpacity={0.18}
    />
    <circle
      cx="90"
      cy="100"
      r="64"
      pathLength={100}
      fill={color}
      fillOpacity={0.04}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 90 44 V 50 M 90 150 V 156 M 34 100 H 40 M 140 100 H 146"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={Math.max(1.8, strokeWidth - 0.5)}
      strokeLinecap="round"
    />
    <path
      d="M 90 100 V 58 M 90 100 L 124 100"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="90" cy="100" r="4.5" fill={color} />
  </svg>
);

