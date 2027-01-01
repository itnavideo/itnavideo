import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const DualLineChart: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 220))}
    viewBox="0 0 220 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M 30 22 L 30 124 L 194 124" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path
      d="M 36 102 C 74 98, 126 104, 186 112"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.45}
      strokeDasharray="5 4"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 36 104 C 76 92, 124 66, 184 30"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.3}
      strokeLinecap="round"
    />
    <circle cx={184} cy={30} r={5} fill={color} />
  </svg>
);

