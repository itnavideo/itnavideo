import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const TargetBullseye: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.9)}
    viewBox="0 0 200 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle
      cx="92"
      cy="96"
      r="64"
      pathLength={100}
      fill={color}
      fillOpacity={0.05}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle
      cx="92"
      cy="96"
      r="42"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle
      cx="92"
      cy="96"
      r="20"
      pathLength={100}
      fill={color}
      fillOpacity={0.2}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle cx="92" cy="96" r="6" fill={color} />
    <path
      d="M 92 96 L 166 26"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 148 26 L 166 26 L 166 44 M 136 38 L 154 38 L 154 56"
      pathLength={100}
      stroke={color}
      strokeWidth={Math.max(2, strokeWidth - 0.3)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

