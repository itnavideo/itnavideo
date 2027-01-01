import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const HighlighterMarkerSwipe: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (90 / 240))}
    viewBox="0 0 240 90"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 22 48 C 68 38, 168 36, 218 44"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.28}
      strokeWidth={24}
      strokeLinecap="round"
    />
    <path
      d="M 28 54 C 78 46, 164 44, 212 50"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

