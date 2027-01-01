import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CurvedLoopPointer: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.64)}
    viewBox="0 0 220 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 24 106 C 58 106, 98 86, 102 58 C 106 34, 80 28, 74 48 C 68 70, 102 88, 184 52"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 164 42 L 188 50 L 174 72"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

