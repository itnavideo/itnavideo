import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const RadialHubSpoke: React.FC<SvgAssetProps> = ({
  size = 240,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.69)}
    viewBox="0 0 320 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 128 92 L 96 64 M 192 92 L 224 64 M 128 128 L 96 156 M 192 128 L 224 156"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.6}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <circle
      cx="160"
      cy="110"
      r="36"
      pathLength={100}
      fill={color}
      fillOpacity={0.2}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <rect x="18" y="22" width="84" height="44" rx="10" fill={color} fillOpacity={0.1} stroke={color} strokeWidth={strokeWidth} />
    <rect x="218" y="22" width="84" height="44" rx="10" fill={color} fillOpacity={0.1} stroke={color} strokeWidth={strokeWidth} />
    <rect x="18" y="154" width="84" height="44" rx="10" fill={color} fillOpacity={0.1} stroke={color} strokeWidth={strokeWidth} />
    <rect x="218" y="154" width="84" height="44" rx="10" fill={color} fillOpacity={0.1} stroke={color} strokeWidth={strokeWidth} />
  </svg>
);

