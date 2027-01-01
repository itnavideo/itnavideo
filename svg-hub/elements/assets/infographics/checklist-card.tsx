import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const ChecklistCard: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 1.22)}
    viewBox="0 0 180 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x="28"
      y="24"
      width="124"
      height="180"
      rx="14"
      pathLength={100}
      fill={color}
      fillOpacity={0.06}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <rect
      x="64"
      y="12"
      width="52"
      height="18"
      rx="7"
      fill={color}
      fillOpacity={0.18}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <rect x="44" y="50" width="18" height="18" rx="5" stroke={color} strokeOpacity={0.45} strokeWidth={Math.max(1.8, strokeWidth - 0.6)} />
    <path d="M 48 59 L 52 63 L 60 54" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 72 59 H 134" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <rect x="44" y="86" width="18" height="18" rx="5" stroke={color} strokeOpacity={0.45} strokeWidth={Math.max(1.8, strokeWidth - 0.6)} />
    <path d="M 48 95 L 52 99 L 60 90" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 72 95 H 124" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <rect x="44" y="122" width="18" height="18" rx="5" stroke={color} strokeOpacity={0.45} strokeWidth={Math.max(1.8, strokeWidth - 0.6)} />
    <path d="M 48 131 L 52 135 L 60 126" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 72 131 H 132" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <rect x="44" y="158" width="18" height="18" rx="5" stroke={color} strokeOpacity={0.45} strokeWidth={Math.max(1.8, strokeWidth - 0.6)} />
    <path d="M 48 167 L 52 171 L 60 162" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 72 167 H 116" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

