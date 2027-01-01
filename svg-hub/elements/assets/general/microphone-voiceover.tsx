import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const MicrophoneVoiceover: React.FC<SvgAssetProps> = ({
  size = 120,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (170 / 160))}
    viewBox="0 0 160 170"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={60}
      y={22}
      width={40}
      height={68}
      rx={20}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path d="M 68 46 L 92 46 M 68 58 L 92 58" pathLength={100} stroke={color} strokeOpacity={0.5} strokeWidth={strokeWidth * 0.85} strokeLinecap="round" />
    <path
      d="M 46 72 C 46 98, 62 110, 80 110 C 98 110, 114 98, 114 72"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path d="M 80 110 L 80 140 M 56 140 L 104 140" pathLength={100} stroke={color} strokeWidth={strokeWidth * 1.1} strokeLinecap="round" />
  </svg>
);

