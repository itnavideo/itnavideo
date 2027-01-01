import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ExponentialJCurve: React.FC<SvgAssetProps> = ({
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
    <path d="M 32 22 L 32 124 L 194 124" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path
      d="M 36 118 C 96 116, 138 104, 178 26"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.35}
      strokeLinecap="round"
    />
    <path
      d="M 164 32 L 179 24 L 184 40"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx={128} cy={92} r={5.5} fill={color} fillOpacity={0.28} stroke={color} strokeWidth={strokeWidth} />
  </svg>
);

