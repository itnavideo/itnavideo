import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CloudSyncNetwork: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 210))}
    viewBox="0 0 210 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 62 112 L 154 112 C 171 112, 184 99, 184 83 C 184 68, 173 56, 158 54 C 152 33, 133 18, 110 18 C 84 18, 63 37, 60 62 C 42 64, 28 78, 28 96 C 28 105, 36 112, 46 112 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.09}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path d="M 92 92 L 92 60 M 82 70 L 92 60 L 102 70" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 122 60 L 122 92 M 112 82 L 122 92 L 132 82" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

