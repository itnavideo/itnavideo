import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const GaugeMeterDial: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2.2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 220))}
    viewBox="0 0 220 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 28 112 A 82 82 0 0 1 192 112"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.22}
      strokeWidth={strokeWidth * 3.2}
      strokeLinecap="round"
    />
    <path
      d="M 28 112 A 82 82 0 0 1 168 54"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 3.2}
      strokeLinecap="round"
    />
    <path
      d="M 46 112 A 64 64 0 0 1 174 112"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.25}
      strokeWidth={strokeWidth * 0.7}
      strokeDasharray="3 5"
      strokeLinecap="round"
    />
    <path d="M 38 112 L 45 112" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 58 61 L 63 66" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 110 40 L 110 47" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 162 61 L 157 66" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path d="M 182 112 L 175 112" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path
      d="M 110 112 L 156 66"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.25}
      strokeLinecap="round"
    />
    <circle
      cx={110}
      cy={112}
      r={8}
      fill={color}
      fillOpacity={0.18}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle cx={110} cy={112} r={3} fill={color} />
  </svg>
);

