import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CalloutDotLeader: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (120 / 220))}
    viewBox="0 0 220 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <circle
      cx={36}
      cy={86}
      r={12}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={strokeWidth * 0.8}
    />
    <circle cx={36} cy={86} r={5} fill={color} />
    <path
      d="M 45 77 L 88 34 L 194 34"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 96 44 L 164 44"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.35}
      strokeWidth={strokeWidth * 0.75}
      strokeLinecap="round"
    />
  </svg>
);

