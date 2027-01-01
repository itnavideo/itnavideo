import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const DoubleBrushUnderline: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.33)}
    viewBox="0 0 240 80"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 16 40 Q 120 26, 224 36"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 38 56 Q 130 46, 206 52"
      pathLength={100}
      stroke={color}
      strokeWidth={Math.max(2.5, strokeWidth - 1.5)}
      strokeOpacity={0.75}
      strokeLinecap="round"
    />
  </svg>
);

