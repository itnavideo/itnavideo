import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ChatDialogueExchange: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 230))}
    viewBox="0 0 230 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 20 22 C 20 17.6, 23.6 14, 28 14 L 136 14 C 140.4 14, 144 17.6, 144 22 L 144 58 C 144 62.4, 140.4 66, 136 66 L 46 66 L 30 78 L 34 66 L 28 66 C 23.6 66, 20 62.4, 20 58 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 86 80 C 86 75.6, 89.6 72, 94 72 L 202 72 C 206.4 72, 210 75.6, 210 80 L 210 116 C 210 120.4, 206.4 124, 202 124 L 196 124 L 200 136 L 184 124 L 94 124 C 89.6 124, 86 120.4, 86 116 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </svg>
);

