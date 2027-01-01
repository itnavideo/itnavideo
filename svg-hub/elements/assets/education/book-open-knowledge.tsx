import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const BookOpenKnowledge: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 200))}
    viewBox="0 0 200 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 100 34 C 80 24, 52 24, 28 32 L 28 108 C 52 100, 80 100, 100 110 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path
      d="M 100 34 C 120 24, 148 24, 172 32 L 172 108 C 148 100, 120 100, 100 110 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path
      d="M 22 40 L 22 114 C 50 106, 80 108, 100 116 C 120 108, 150 106, 178 114 L 178 40"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.5}
      strokeWidth={strokeWidth * 0.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M 42 50 C 56 46, 74 47, 86 52" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 42 66 C 56 62, 74 63, 86 68" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 42 82 C 56 78, 70 79, 80 83" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 114 52 C 126 47, 144 46, 158 50" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 114 68 C 126 63, 144 62, 158 66" pathLength={100} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 114 84 C 126 79, 140 78, 150 82" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path
      d="M 138 103 L 138 126 L 145 120 L 152 126 L 152 104"
      pathLength={100}
      fill={color}
      fillOpacity={0.28}
      stroke={color}
      strokeWidth={strokeWidth * 0.9}
      strokeLinejoin="round"
    />
  </svg>
);

