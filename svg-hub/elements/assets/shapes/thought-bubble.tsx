import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ThoughtBubble: React.FC<SvgAssetProps> = ({
  size = 160,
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
      d="M 56 106 C 34 106, 20 92, 20 74 C 20 58, 32 46, 48 44 C 52 25, 70 14, 92 16 C 106 8, 128 10, 140 24 C 158 20, 178 30, 182 48 C 196 52, 204 66, 200 82 C 196 98, 180 106, 162 106 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle
      cx="62"
      cy="124"
      r="9"
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle
      cx="40"
      cy="142"
      r="5.5"
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
    />
  </svg>
);

