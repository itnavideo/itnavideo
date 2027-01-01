import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const MegaphoneAnnouncement: React.FC<SvgAssetProps> = ({
  size = 130,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 200))}
    viewBox="0 0 200 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 46 66 L 128 36 L 128 106 L 46 86 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path
      d="M 46 66 L 34 69 L 34 83 L 46 86"
      pathLength={100}
      fill={color}
      fillOpacity={0.2}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <ellipse
      cx={128}
      cy={71}
      rx={5}
      ry={35}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 56 89 L 64 118 C 65 122, 76 121, 75 116 L 69 92"
      pathLength={100}
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path
      d="M 144 55 C 152 63, 152 79, 144 87"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 157 44 C 170 57, 170 85, 157 98"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.7}
      strokeWidth={strokeWidth * 0.9}
      strokeLinecap="round"
    />
    <path
      d="M 170 34 C 186 52, 186 90, 170 108"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.4}
      strokeWidth={strokeWidth * 0.85}
      strokeDasharray="4 4"
      strokeLinecap="round"
    />
  </svg>
);

