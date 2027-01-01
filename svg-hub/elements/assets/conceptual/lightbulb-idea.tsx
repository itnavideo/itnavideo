import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const LightbulbIdea: React.FC<SvgAssetProps> = ({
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
    <path
      d="M 100 14 V 26 M 44 38 L 53 47 M 156 38 L 147 47 M 26 88 H 38 M 162 88 H 174"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 76 124 C 76 112, 60 102, 60 80 C 60 58, 78 42, 100 42 C 122 42, 140 58, 140 80 C 140 102, 124 112, 124 124 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M 90 124 V 96 L 84 86 L 100 94 L 116 86 L 110 96 V 124"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.75}
      strokeWidth={Math.max(1.8, strokeWidth - 0.5)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 80 134 H 120 M 84 144 H 116 M 90 154 H 110"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

